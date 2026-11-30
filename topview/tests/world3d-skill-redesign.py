"""Exercise priority skill casts on the existing Yeonmok collision and browser runtime."""
import argparse
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
from native_entry import enter_chapter
from world3d_review import ready

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--base', required=True)
parser.add_argument('--out', type=Path, required=True)
parser.add_argument('--waves', action='store_true')
parser.add_argument('--expansion', action='store_true')
parser.add_argument('--capture', action='store_true')
args = parser.parse_args()
args.out.mkdir(parents=True, exist_ok=True)
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'), args=[
        '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader',
    ])
    video = {'record_video_dir': args.out / 'video'} if args.capture else {}
    context = browser.new_context(viewport={'width': 1180, 'height': 760}, **video)
    page = context.new_page()
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(args.base, wait_until='domcontentloaded')
    enter_chapter(page)
    ready(page)
    page.wait_for_function('HonroApp.scene?.world3d && HonroApp.scene.worldStats.frame > 0')
    page.evaluate('([waves,capture,expansion])=>{window.worldSkillIncludeWaves=waves;window.worldSkillCapture=capture;window.worldSkillExpansion=expansion;}',[args.waves,args.capture,args.expansion])
    result = page.evaluate(Path(__file__).with_name('world3d-skill-redesign.js').read_text(encoding='utf-8'))
    (args.out / 'priority.json').write_text(json.dumps(result, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
    if args.capture:
        clips = []
        for id in ('A09', 'M11', 'M12', 'S05'):
            staged = page.evaluate('id=>window.stageSkillEvidence(id)', id)
            page.wait_for_function('HonroApp.scene.pred !== null')
            page.screenshot(path=args.out / (id+'-aim.png'))
            start = page.evaluate('performance.now()')
            fired = page.evaluate('([id,angle,power])=>HonroApp.engine.fire(id,angle,power)',[id,staged['angle'],staged['power']])
            assert fired, id
            if id == 'A09':
                page.wait_for_function('HonroApp.engine.b.projectiles.some(p=>p.worldArc&&p.age>.34)')
            else:
                page.wait_for_function('window.attackShapeReceipt')
            page.screenshot(path=args.out / (id+'-cast.png'))
            page.wait_for_timeout(450)
            clips.append({'skill':id,'startMs':start,'endMs':page.evaluate('performance.now()')})
        result['capture'] = clips
        context.close()
        result['video'] = str(page.video.path())
    result['browserErrors'] = errors
    (args.out / 'priority.json').write_text(json.dumps(result, ensure_ascii=False, indent=2)+'\n', encoding='utf-8')
    failed = {name: case['error'] for name, case in result['cases'].items() if not case['pass']}
    print(json.dumps({'failed': failed, 'passed': len(result['cases'])-len(failed), 'errors': errors}, ensure_ascii=False))
    if failed or errors:
        raise SystemExit(1)
