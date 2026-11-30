"""Resume a real XY save through the production title, including an in-flight arrow."""
import argparse
import json
import os
from pathlib import Path

from playwright.sync_api import sync_playwright

from native_entry import enter_chapter
from world3d_review import ready

NORMAL = 'honro-topview-1-profile-v1'
REVIEW = 'honro-yeonmok-world3d-review-v1'
DIAGNOSTIC = 'honro-topview-xy-diagnostic-v1'


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base', required=True)
    parser.add_argument('--out', required=True, type=Path)
    args = parser.parse_args()
    report = {}
    with sync_playwright() as play:
        browser = play.chromium.launch(executable_path=os.getenv('CHROMIUM', '/usr/bin/chromium'), args=[
            '--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader',
            '--enable-unsafe-swiftshader',
        ])
        page = browser.new_page(viewport={'width': 1180, 'height': 760}, device_scale_factor=1)
        page.goto(args.base + '?view=xy', wait_until='domcontentloaded')
        enter_chapter(page)
        ready(page)
        fixture = page.evaluate("""key=>{
          const a=HonroApp,e=a.engine,u=e.active;
          if(HonroTopview.profileKey!==key || e.usesWorldCombat)throw Error('Diagnostic must run XY');
          if(!e.fire('A01',u.angle,.54))throw Error('Failed to seed an in-flight XY shot');
          const p=e.b.projectiles[0];
          if(!p?.planar||p.xyz)throw Error('Expected original XY projectile');
          a.profile.settings.minimapVisible=false;
          a.dirty=true;
          a.flushBattleSave();
          return {save:localStorage.getItem(key),shot:e.b.shot,projectile:p.id,active:e.b.active,round:e.b.round,
            hp:u.hp,x:u.x,y:u.y,focus:u.focus,eventLog:e.b.honroState.eventLog};
        }""", DIAGNOSTIC)
        page.close()
        expected = {key: value for key, value in fixture.items() if key != 'save'}
        page = browser.new_page(viewport={'width': 1180, 'height': 760}, device_scale_factor=1)
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        seed = json.dumps([NORMAL, REVIEW, fixture['save']])
        page.add_init_script('''(([normal,review,save])=>{
          localStorage.setItem(normal,save);
          localStorage.setItem(review,'isolated-review-control');
        })(''' + seed + ')')
        page.goto(args.base, wait_until='domcontentloaded')
        page.wait_for_function("document.querySelector('.honro-title [data-action=continue]')")
        # Observe the first mounted state before animation or combat can advance the saved arrow.
        page.evaluate("""()=>{const mount=HonroApp.mount;HonroApp.mount=function(...args){
          const out=mount.apply(this,args),e=this.engine,u=e.active,p=e.b.projectiles[0];
          window.promotionResume={shot:e.b.shot,projectile:p?.id,active:e.b.active,round:e.b.round,
            hp:u.hp,x:u.x,y:u.y,focus:u.focus,eventLog:e.b.honroState.eventLog,
            xyz:p?.xyz?.version,settings:this.profile.settings.minimapVisible,
            profileKey:HonroTopview.profileKey,world:e.usesWorldCombat};return out;
        };}""")
        page.locator('.honro-title [data-action=continue]').first.click()
        page.wait_for_function("HonroApp.scene?.worldStats?.shadowBakes > 0")
        report['resumed'] = page.evaluate('promotionResume')
        assert all(report['resumed'][key] == value for key, value in expected.items()), (expected, report)
        assert report['resumed']['xyz'] == 1 and report['resumed']['world'], report
        assert report['resumed']['settings'] is False and report['resumed']['profileKey'] == NORMAL, report
        report['art'] = page.evaluate("""()=>{const s=HonroApp.scene.worldStats;
          return {pass:s.artPass,profile:s.lookProfile,minutes:s.lookMinutes,bakes:s.shadowBakes,size:s.shadowSize};
        }""")
        assert report['art']['size'] > 0 and report['art']['minutes'] is not None, report
        assert page.evaluate('key=>localStorage.getItem(key)', REVIEW) == 'isolated-review-control'
        assert not errors, errors
        args.out.mkdir(parents=True, exist_ok=True)
        page.screenshot(path=str(args.out / 'production-lighting.jpg'), quality=86)
        (args.out / 'promotion.json').write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
        print(json.dumps(report, ensure_ascii=False), flush=True)
        browser.close()


if __name__ == '__main__':
    main()
