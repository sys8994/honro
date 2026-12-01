"""Open Yeonmok and exercise its native combat in isolated battle fixtures."""
import argparse
import json
import os
from pathlib import Path

from playwright.sync_api import sync_playwright

from native_entry import enter_chapter
from world3d_review import ready


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base', required=True, help='Absolute URL of topview/world3d.html')
    parser.add_argument('--out', required=True, type=Path)
    parser.add_argument('--hz', type=int, choices=(60, 30), help='Override the world step for this comparison')
    parser.add_argument('--registry', action='store_true', help='Also audit the full detached skill registry')
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM', '/usr/bin/chromium'), args=[
            '--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader',
            '--enable-unsafe-swiftshader',
        ])
        page = browser.new_page(viewport={'width': 1180, 'height': 760}, device_scale_factor=1)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(args.base, wait_until='domcontentloaded')
        enter_chapter(page)
        ready(page)
        page.wait_for_function('() => HonroApp.scene?.world3d && HonroApp.scene.worldStats.frame > 0')
        if args.hz:
            page.evaluate('hz=>HonroApp.engine.combat3d.step=1/hz', args.hz)
        result = page.evaluate(Path(__file__).with_name('world3d-combat-cases.js').read_text())
        if args.registry:
            registry = page.evaluate(Path(__file__).with_name('world3d-spatial-skills.js').read_text())
            (args.out / 'registry.json').write_text(json.dumps(registry, ensure_ascii=False, indent=2)+'\n')
        result['browserErrors'] = errors
        (args.out / 'combat.json').write_text(json.dumps(result, ensure_ascii=False, indent=2)+'\n')
        browser.close()
    failed = {name: case for name, case in result['cases'].items() if not case['pass']}
    if args.registry:
        missing = [row['skill'] for row in registry['casts'] if not row['pass']]
        print(json.dumps({'failedSkills': missing, **registry['summary']}, ensure_ascii=False), flush=True)
        assert registry['liveUnchanged'] and not missing, {'registry': registry['summary'], 'failedSkills': missing}
    print(json.dumps({'failed': list(failed), 'passed': len(result['cases'])-len(failed)}, ensure_ascii=False), flush=True)
    if failed or errors:
        raise AssertionError({'cases': failed, 'browserErrors': errors})


if __name__=='__main__':
    main()
