"""Profile the early Chapter 8 mourner on the real campaign map and roster."""
import argparse
import json
import os
import subprocess
from pathlib import Path

from playwright.sync_api import sync_playwright


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base', required=True)
    parser.add_argument('--out', required=True, type=Path)
    parser.add_argument('--hz', type=int, choices=(60, 30), help='Override the world step for this comparison')
    parser.add_argument('--reference', help='Replay the AI modules from a local Git commit')
    parser.add_argument('--queue', action='store_true', help='Also profile a full Chapter 8 enemy queue')
    parser.add_argument('--trajectories', action='store_true', help='Profile representative player trajectories and guides')
    parser.add_argument('--skills', action='store_true', help='Also profile all active player skills on the Chapter 8 roster')
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)

    with sync_playwright() as pw:
        flags = ['--use-angle=d3d11'] if os.name == 'nt' else [
            '--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--enable-unsafe-swiftshader']
        browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM'), args=flags)
        page = browser.new_page(viewport={'width': 900, 'height': 580})
        if args.reference:
            for path in ('topview/generated/native.json', 'topview/src/engine.mjs',
                         'topview/src/world3d-combat.mjs', 'topview/src/world3d-collision.mjs',
                         'topview/src/terrain.mjs', 'topview/src/flight.mjs'):
                source = subprocess.check_output(['git', 'show', f'{args.reference}:{path}'])
                content_type = 'application/json' if path.endswith('.json') else 'text/javascript'

                def serve(route, request, body=source, mime=content_type):
                    route.fulfill(content_type=mime, body=body)

                page.route(f'**/{path}', serve)

        page.goto(args.base, wait_until='domcontentloaded')
        page.wait_for_function('!!window.HonroApp', timeout=65000)
        page.evaluate("""async ()=>{
          const a=HonroApp;await HonroCampaignLoader.ensureStage(8);
          for(let id=1;id<8;id++)a.profile.cleared[id]={visits:1};
          a.launch(8);
        }""")
        page.wait_for_function('HonroApp.scene?.worldStats?.frame>0', timeout=65000)
        page.evaluate("""()=>{for(let i=0;i<20&&HonroApp.dialogue;i++)HonroStory.finish(HonroApp);}""")
        if args.hz:
            page.evaluate('hz=>HonroApp.engine.combat3d.step=1/hz', args.hz)
        result = page.evaluate(Path(__file__).with_name('world3d-enemy-performance.js').read_text(), args.queue)
        result['player'] = page.evaluate(Path(__file__).with_name('world3d-chapter8-skills.js').read_text(), args.skills)
        if args.trajectories:
            result['trajectories'] = page.evaluate(Path(__file__).with_name('world3d-traj-metrics.js').read_text())
        result['device'] = page.evaluate('HonroApp.scene.worldStats.device')
        assert page.evaluate('!HonroApp.lastError && !HonroApp.crashShown')
        browser.close()

    (args.out/'enemy-performance.json').write_text(json.dumps(result, indent=2)+'\n')
    print(json.dumps([(row['scenario'], row['summary']) for row in result['traces']], ensure_ascii=False), flush=True)
    if not args.reference:
        assert all(row['summary']['probes'] <= 5 and row['summary']['movementProbes'] == 0
                   for row in result['traces'])
        if args.queue:
            queue = result['queue']
            assert queue['finished'] and queue['queueProbes'] == 0, queue
            assert any(cast['actor'] == 's8-6' and cast['id'] == 'HBM01' for cast in queue['casts']), queue
        assert all(row['summary']['finished'] for row in result['traces']), 'An isolated enemy turn did not end'
        near = [row for row in result['traces'] if row['scenario'].startswith('near ')]
        assert {cast['id'] for row in near for cast in row['casts']} == {'HMO01', 'HMO02'}
        assert any(contact.get('unit') == 'p-archer' for row in near for contact in row['contacts'])
        assert all(row['accepted'] and row['phase'] != 'flight' for row in result['player']['results'])
        rush = next(row for row in result['player']['results'] if row['id'] == 'S15')
        assert not rush['airborne'] and rush['ticks'] * result['step'] < 2, rush


if __name__ == '__main__':
    main()
