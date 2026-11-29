"""Verify an already rendered boss stays visible during a worker frame gap."""
import argparse
import json
from pathlib import Path
from shutil import which

from playwright.sync_api import sync_playwright
from verify_field import FOCUS, wait_play


BOSS = 'midboss-stage6'


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('base')
    parser.add_argument('out', type=Path)
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=which('chromium'), args=[
            '--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader',
            '--enable-unsafe-swiftshader',
        ])
        page = browser.new_page(viewport={'width': 1180, 'height': 760}, reduced_motion='reduce')
        page.goto(args.base, wait_until='domcontentloaded')
        page.wait_for_function('!!window.HonroApp?.profile', timeout=50000)
        page.evaluate('''async()=>{
          await HonroCampaignLoader.ensureStage(6);
          for(let i=1;i<6;i++)HonroApp.profile.cleared[i]={visits:1};
          HonroApp.launch(6);
        }''')
        wait_play(page)
        page.evaluate(FOCUS, dict(id=BOSS, zoom=1.70, bearing=1))
        page.wait_for_function('''id=>HonroApp.scene.visibleActors.some(v=>v.u.id===id&&v.art.model)''', arg=BOSS)
        result = page.evaluate('''async id=>{
          const scene=HonroApp.scene, runtime=HonroTopview.characterBench;
          const current=()=>scene.visibleActors.find(v=>v.u.id===id)?.art;
          const before=current(), art=runtime.art;
          const pause=()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
          // Give the compositor the same missing atlas entry it sees during a camera gap.
          runtime.art=function(key){return key===id?undefined:art.call(this,key);};
          await pause();
          const waiting=current();
          runtime.art=art;
          await pause();
          return {original:before?.key,presentDuringGap:waiting===before&&waiting?.model,
                  activeAfterGap:!!current()?.model};
        }''', BOSS)
        (args.out / 'presence.json').write_text(json.dumps(result, indent=2) + '\n')
        page.locator('#battlecanvas').screenshot(path=args.out / 'presence.png')
        assert result.get('presentDuringGap') and result['activeAfterGap'], result
        browser.close()


if __name__ == '__main__':
    main()
