"""Exercise M3.1 via native browser inputs on the production entry point."""
import argparse
import json
import os
from pathlib import Path

from playwright.sync_api import sync_playwright

from native_entry import enter_chapter
from world3d_review import ready


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base', required=True)
    parser.add_argument('--out', required=True, type=Path)
    parser.add_argument('--video', action='store_true')
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM', '/usr/bin/chromium'), args=[
            '--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader',
            '--enable-unsafe-swiftshader',
        ])
        viewport = {'width': 1180, 'height': 760}
        video = {'record_video_dir': str(args.out), 'record_video_size': viewport} if args.video else {}
        context = browser.new_context(viewport=viewport, **video)
        page = context.new_page()
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.goto(args.base, wait_until='domcontentloaded')
        enter_chapter(page)
        ready(page)
        page.wait_for_function('HonroApp.scene?.world3d && HonroApp.canInput()')

        def state():
            return page.evaluate("""()=>{
                const a=HonroApp,{engine:e,scene:s}=a,u=e.active;
                return {actor:u.id,x:u.x,y:u.y,groundY:u.y-u.h*.5,move:u.moveLeft,angle:a.displayAngle(u),worldAngle:u.angle,
                    stride:u.tvStride??0,path:u.tvPath?.at(-1)??null,
                    marker:!!document.querySelector('.tv-move-cursor:not([hidden])'),
                    cx:s.cx,cy:s.cy,zoom:s.zoomLevel,shot:e.b.shot,aim:!!s.aimMode()};
            }""")

        def shot(name):
            page.screenshot(path=str(args.out / (name+'.jpg')), quality=86)

        def point(dx, dy):
            # Read only to find a valid, currently visible physical destination.
            return page.evaluate("""([dx,dy])=>{
                const {scene:s,engine:e}=HonroApp,u=e.active,at={x:u.x+dx,y:u.y-u.h/2+dy};
                const p=s.screenPoint(at.x,at.y),c=s.canvas.getBoundingClientRect();
                const q=s.moveTarget(p.x,p.y);
                if(!q||!HonroTopview.space.legal(q,u.r)||document.elementFromPoint(c.x+p.x,c.y+p.y)!==s.canvas)
                    throw Error('Fixture does not point to walkable ground '+JSON.stringify({at,p,q}));
                return {x:c.x+p.x,y:c.y+p.y,goal:q};
            }""", [dx, dy])

        def equal_position(a, b):
            return all(a[k] == b[k] for k in ('x', 'y', 'move', 'stride'))

        results = {}
        lock = page.locator('#move-lock')
        before = state()
        page.keyboard.down('z')
        page.keyboard.down('z')  # Browser repeat.
        assert lock.get_attribute('aria-pressed') == 'true'
        page.keyboard.up('z')
        page.keyboard.down('ArrowLeft')
        page.wait_for_function('a=>Math.abs(HonroApp.engine.active.angle-a)>.1',arg=before['worldAngle'])
        page.keyboard.up('ArrowLeft')
        aimed = state()
        assert aimed['aim'] and equal_position(before, aimed) and abs(before['worldAngle'] - aimed['worldAngle']) > .1, (before, aimed)
        shot('aim')
        page.keyboard.press('z')
        assert lock.get_attribute('aria-pressed') == 'false'
        page.keyboard.down('Shift')
        assert lock.get_attribute('aria-pressed') == 'true'
        page.keyboard.up('Shift')
        assert lock.get_attribute('aria-pressed') == 'false'
        results['aim'] = {'start': before, 'turned': aimed}

        pause = page.locator('#pause')
        if not pause.count():
            pause = page.locator('[data-action="pause"]').first
        pause.click()
        page.locator('#modal [data-action="settings"]').click()
        page.locator('#modal [data-action="settings-page"][data-id="play"]').click()
        rate = page.locator('#setting-aimTurnScale')
        charge = page.locator('#setting-chargeRateScale')
        rate.focus()
        page.keyboard.press('z')
        assert lock.get_attribute('aria-pressed') == 'false'
        rate.press('End')
        charge.press('Home')
        expected = {'aimTurnScale':2.5, 'chargeRateScale':.4}
        preferences = page.evaluate("""()=>{
            const p=JSON.parse(localStorage.getItem(HonroTopview.profileKey));
            return {aimTurnScale:p.settings.aimTurnScale,chargeRateScale:p.settings.chargeRateScale};
        }""")
        assert preferences == expected, preferences
        shot('settings')
        page.reload(wait_until='domcontentloaded')
        page.wait_for_function('globalThis.HonroApp?.profile?.settings.aimTurnScale===2.5')
        assert page.evaluate('HonroApp.profile.settings.chargeRateScale') == .4
        entry = page.locator('.honro-title [data-action="resume"]')
        if not entry.count():
            entry = page.locator('.honro-title .title-actions button[data-action]').first
        entry.click()
        page.wait_for_function('HonroApp.scene?.world3d&&HonroApp.canInput()')
        pause.click()
        page.locator('#modal [data-action="settings"]').click()
        page.locator('#modal [data-action="settings-page"][data-id="play"]').click()
        page.locator('[data-action="settings-control-reset"]').click()
        assert rate.input_value() == charge.input_value() == '1'
        page.keyboard.press('Escape')
        page.keyboard.press('Escape')
        page.keyboard.press('Escape')
        page.wait_for_function('HonroApp.canInput()')
        results['preferences'] = {'restored':preferences,'reset':True}
        if state()['aim']:
            page.keyboard.press('z')

        before = state()
        page.keyboard.down('w')
        page.keyboard.down('d')
        page.wait_for_function('start=>HonroApp.engine.active.moveLeft<start-12',arg=before['move'])
        page.keyboard.up('w')
        page.keyboard.up('d')
        page.wait_for_timeout(65)
        stopped = state()
        page.wait_for_timeout(230)
        later = state()
        assert equal_position(stopped,later) and stopped['move']<before['move'], (before,stopped,later)
        assert abs((stopped['stride']-before['stride'])/(before['move']-stopped['move']) - 1.5)<.001
        page.keyboard.down('a')
        page.wait_for_function('start=>HonroApp.engine.active.x<start-10',arg=stopped['x'])
        page.keyboard.up('a')
        reverse = state()
        assert reverse['x']<stopped['x'] and reverse['move']<stopped['move']
        results['keys'] = {'start':before,'stopped':stopped,'reverse':reverse}

        a = point(86,26)
        page.mouse.move(a['x'],a['y'])
        page.mouse.down(button='right')
        page.wait_for_function('HonroApp.engine.active.tvPath?.length>0')
        first = state()
        assert first['path'] and first['marker']
        b = point(211,61)
        page.mouse.move(b['x'],b['y'])
        page.wait_for_function("""previous=>{
            const p=HonroApp.engine.active.tvPath?.at(-1);
            return !!p&&Math.hypot(p.x-previous.x,p.y-previous.y)>45;
        }""", arg=first['path'])
        updated = state()
        shot('right-hold')
        assert updated['path']!=first['path']
        page.mouse.move(-10,100)
        page.mouse.up(button='right')
        page.wait_for_function('!HonroApp.engine.active.tvPath?.length')
        arrived = state()
        dx = arrived['x']-updated['path']['x']
        dy = arrived['groundY']-updated['path']['y']
        assert (dx*dx+dy*dy)**.5<5, (arrived,updated)
        results['right'] = {'down':first,'drag':updated,'outsideRelease':arrived}

        a = point(15,-95)
        page.mouse.move(a['x'],a['y'])
        page.mouse.down(button='right')
        page.wait_for_function('HonroApp.engine.active.tvPath?.length')
        page.keyboard.press('z')
        cancelled = state()
        assert cancelled['aim'] and not cancelled['path'] and not cancelled['marker']
        page.mouse.up(button='right')
        page.mouse.click(a['x'],a['y'],button='right')
        assert not state()['path']
        page.keyboard.press('z')

        a = point(89,7)
        page.mouse.move(a['x'],a['y'])
        page.mouse.down(button='right')
        page.wait_for_function('HonroApp.engine.active.tvPath?.length')
        page.wait_for_function('!HonroApp.engine.active.tvPath?.length')
        reached = state()
        page.mouse.up(button='right')
        page.wait_for_timeout(170)
        assert equal_position(reached,state()) and not state()['path'], 'Release reissued the stationary pointer order'
        results['right']['releaseAfterArrival'] = reached

        field = page.locator('#battlecanvas').bounding_box()
        x,y = field['x']+field['width']*.52,field['y']+field['height']*.45
        before = state()
        page.mouse.move(x,y)
        page.mouse.down()
        page.mouse.move(x+86,y+48,steps=4)
        page.mouse.up()
        panned = state()
        assert abs(panned['cx']-before['cx'])+abs(panned['cy']-before['cy'])>1
        page.mouse.wheel(300,300)
        page.wait_for_function('old=>HonroApp.scene.zoomLevel<old',arg=panned['zoom'])
        minimap = page.locator('#minimap').bounding_box()
        page.mouse.click(minimap['x']+minimap['width']*.46,minimap['y']+minimap['height']*.46)
        mini = state()
        assert abs(mini['cx']-panned['cx'])+abs(mini['cy']-panned['cy'])>5
        results['camera'] = {'start':before,'pan':panned,'minimap':mini}

        assert not errors, errors
        (args.out/'controls.json').write_text(json.dumps(results, ensure_ascii=False, indent=2)+'\n')
        context.close()
        if args.video:
            page.video.save_as(args.out/'controls.webm')
            page.video.delete()
        browser.close()
        print('M3.1 production input checks passed', flush=True)


if __name__ == '__main__':
    main()
