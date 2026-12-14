"""Review native UI-1 flows in a clean browser without playing a chapter to completion."""
import argparse
import json
import os
from pathlib import Path

from playwright.sync_api import sync_playwright

from native_entry import enter_chapter

VIEWS = {'desktop': (1440, 900), 'landscape': (667, 333), 'portrait': (390, 844), 'narrow': (333, 592)}
PROFILE = 'honro-topview-1-profile-v1'
HINTS = 'honro-topview-context-hints-v1'


def review(browser, args):
    w, h = VIEWS[args.view]
    touch = args.view != 'desktop'
    ctx = browser.new_context(viewport={'width': w, 'height': h}, is_mobile=touch, has_touch=touch,
                              reduced_motion='reduce', device_scale_factor=1)
    page = ctx.new_page()
    page.set_default_timeout(45000)
    errors = []
    page.on('pageerror', lambda exc: errors.append(str(exc)))
    report = {'view': [w, h], 'touchEmulated': touch, 'screens': [], 'errors': errors}
    actions = []
    out = args.out
    cdp = ctx.new_cdp_session(page) if touch else None

    def record(name):
        path = out / (args.view + '-' + name + '.jpg')
        page.screenshot(path=path, quality=85, timeout=60000)
        report['screens'].append(path.name)
        print(args.view, name, flush=True)

    def press(selector):
        el = page.locator(selector).first
        (el.tap if touch else el.click)()

    def point(selector):
        r = page.locator(selector).first.bounding_box()
        assert r, selector
        return r['x'] + r['width'] / 2, r['y'] + r['height'] / 2

    def send(kind, *points):
        cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [
            {'x': x, 'y': y, 'id': index} for index, (x, y) in enumerate(points)]})

    def settle():
        # Keep production dialogue input; this case only advances the opener and entry player.
        for _ in range(26):
            if page.evaluate('!HonroApp.dialogue'):
                return
            control = page.locator('[data-action=dialogue-next]:visible:enabled')
            if control.count():
                press('[data-action=dialogue-next]:visible:enabled')
            else:
                page.wait_for_timeout(250)
        raise AssertionError(page.locator('#dialogue-root').inner_text())

    try:
        page.goto(args.base, wait_until='domcontentloaded')
        page.wait_for_function('!!window.HonroApp?.profile')
        assert page.evaluate("document.documentElement.hasAttribute('data-honro-ui')")
        record('title')
        press('.title-actions [data-action=rest]')
        page.wait_for_selector('#campaign-opening')
        page.wait_for_function("document.querySelector('#campaign-opening img')?.complete")
        record('opening')
        page.evaluate('''()=>{
          const watch=new MutationObserver(()=>{
            if(document.querySelector('.ui1-act-title')){window.ui1ActSeen=true;watch.disconnect();}
          });
          watch.observe(HonroApp.root,{subtree:true,childList:true});
        }''')
        skip = '#campaign-opening button[aria-label*="건너뛰기"]'
        x, y = point(skip)
        if touch:
            send('touchStart', (x, y))
        else:
            page.mouse.move(x, y)
            page.mouse.down()
        page.wait_for_selector('.rest-screen', timeout=18000)
        if touch:
            send('touchEnd')
        else:
            page.mouse.up()
        page.wait_for_function('window.ui1ActSeen')
        if page.locator('.ui1-act-title').is_visible():
            record('act-title')
        settle()
        assert not page.locator('#modal.open').count(), 'Releasing prologue skip opened the underlying rest controls'
        record('rest')
        press('.rest-fire')
        page.wait_for_selector('.camp-screen')
        if not page.locator('.ui1-camp-stats').evaluate('n=>n.open'):
            press('.ui1-camp-stats summary')
        assert page.locator('.hero-summary .stat').count() == 8
        record('camp')
        press('.camp-view-tabs button:has-text("기예")')
        press('.equipped-panel [data-action=slot]')
        page.wait_for_selector('#modal.open .skill-modal-body')
        record('skill')
        page.keyboard.press('Escape')
        page.wait_for_selector('#modal.open', state='detached')
        press('.camp-view-tabs button:has-text("장비")')
        press('[data-action=equipment-slot]')
        press('.equipment-bag-item')
        page.wait_for_selector('[data-equipment-detail]')
        record('equipment')
        press('[data-action=equipment-detail-close]')
        assert not page.locator('[data-equipment-detail]').count()
        press('.equipment-bag-item')
        press('[data-action=equipment-equip]')
        page.wait_for_function('!!HonroApp.profile.equipment.equippedByClass.archer.personal')
        press('.equipment-bag-item')
        press('[data-action=equipment-remove]')
        page.wait_for_function('!HonroApp.profile.equipment.equippedByClass.archer.personal')

        press('.camp-screen .top [data-action=rest]')
        settle()
        press('[data-action=journey-book]')
        page.wait_for_selector('.journey-screen .journey-map-scroll')
        record('journey')
        press('.journey-screen [data-action=rest]')
        settle()
        page.wait_for_function("performance.now()>=(HonroApp.journeyInputAfter||0)")
        press('.rest-actions [data-action=journey-enter]')
        page.wait_for_function('!!HonroApp.engine?.usesWorldCombat && HonroApp.scene?.worldStats?.frame>0')
        if page.locator('.story-overlay').count():
            record('dialogue')
        settle()
        page.wait_for_function('HonroApp.canInput() && !HonroStory.turnPaused(HonroApp)')
        page.wait_for_selector('.ui1-console')
        record('field-move')
        party = page.locator('#hero-switches button[aria-pressed=true]')
        assert party.count() == 1
        assert page.locator('#combat-skills .skill-button').count() == 4
        names = ['#fire','#move-lock','[data-action=defend]','#combat-skills button:first-child','#camera-reset']
        if touch:
            names.append('#joystick')
        else:
            assert page.locator('#joystick').is_hidden()
        areas = {name:page.locator(name).first.bounding_box() for name in names}
        for name, box in areas.items():
            assert box and min(box['width'], box['height']) >= 44, (name, box)
            assert 0 <= box['x'] and 0 <= box['y'] and box['x'] + box['width'] <= w + .5 and box['y'] + box['height'] <= h + .5, (name, box)
        report['controls'] = areas
        start = page.evaluate('HonroApp.engine.active.tvStride || 0')
        if touch:
            x, y = point('#joystick')
            send('touchStart',(x,y))
            send('touchMove',(x+24,y-4))
            page.wait_for_timeout(300)
            send('touchEnd')
        else:
            page.keyboard.down('w')
            page.keyboard.down('d')
            try:
                page.wait_for_function('s=>HonroApp.engine.active.tvStride>s+2', arg=start, timeout=9000)
            finally:
                page.keyboard.up('w')
                page.keyboard.up('d')
        page.wait_for_function('s=>HonroApp.engine.active.tvStride>s+2', arg=start)
        page.wait_for_function('key=>JSON.parse(localStorage.getItem(key))?.done.includes("move")', arg=HINTS)
        actions.append('walk')
        if touch:
            press('#move-lock')
        else:
            page.keyboard.press('z')
        page.wait_for_function("document.querySelector('#move-lock').getAttribute('aria-pressed')==='true'")
        page.wait_for_function('key=>JSON.parse(localStorage.getItem(key))?.done.includes("aim")', arg=HINTS)
        target = page.evaluate('''()=>{const a=HonroApp,t=a.engine.unit('foe-0');
          return a.scene.screenXYZ(a.engine.aimWorld(t));}''')
        box = page.locator('#battlecanvas').bounding_box()
        x, y = box['x']+target['x'], box['y']+target['y']
        if 0 < x < w and 0 < y < h-150:
            if touch:
                page.touchscreen.tap(x,y)
            else:
                page.mouse.click(x,y)
        record('field-aim')
        actions.append('aim')
        x,y = point('#fire')
        if touch:
            send('touchStart', (x,y))
        else:
            page.mouse.move(x,y)
            page.mouse.down()
        page.wait_for_function('HonroApp.charging && +document.getElementById("fire").style.getPropertyValue("--charge")>10')
        assert page.locator('#fire').bounding_box() == areas['#fire']
        record('field-charge')
        if touch:
            send('touchCancel')
        else:
            page.evaluate("window.dispatchEvent(new Event('blur'))")
            page.mouse.up()
        page.wait_for_function('!HonroApp.charging && HonroApp.engine.b.shot===0')
        actions.append('cancel')

        if touch:
            send('touchStart', (x,y))
        else:
            page.mouse.move(x,y)
            page.mouse.down()
        page.wait_for_function('HonroApp.spatialCharge?.power>.23')
        if touch:
            send('touchEnd')
        else:
            page.mouse.up()
        page.wait_for_function('HonroApp.engine.b.shot===1')
        record('field-release')
        report['flight'] = page.evaluate('''()=>({phase:HonroApp.engine.b.phase,
          xyz:HonroApp.engine.b.projectiles.find(p=>p.xyz)?.xyz??null})''')
        page.wait_for_function('!HonroApp.charging && HonroApp.engine.b.round>=2 && HonroApp.canInput()', timeout=120000)
        page.wait_for_function('key=>JSON.parse(localStorage.getItem(key))?.done.includes("fire")', arg=HINTS)
        record('field-next-turn')
        actions.append('release/next turn')
        page.wait_for_function('key=>!!JSON.parse(localStorage.getItem(key))?.honroBattle', arg=PROFILE)
        page.reload(wait_until='domcontentloaded')
        enter_chapter(page, touch)
        settle()
        assert page.evaluate('HonroApp.engine.b.shot>=1 && HonroApp.engine.b.round>=2')
        actions.append('resume')
        press('.battle-head [data-action=pause]')
        assert not page.evaluate('HonroApp.canInput()')
        record('pause')
        press('#modal [data-action=settings]')
        press('[data-action=settings-page][data-id=play]')
        assert page.locator('[data-ui1-hints]').is_checked()
        press('[data-ui1-hints]')
        assert page.evaluate('key=>JSON.parse(localStorage.getItem(key)).on===false', HINTS)
        press('[data-ui1-reset]')
        assert page.evaluate('key=>JSON.parse(localStorage.getItem(key)).done.length===0', HINTS)
        record('settings')
        actions.append('settings/reset')
        page.evaluate('HonroApp.close(); HonroApp.updateHUD(true)')
        assert page.evaluate('key=>JSON.parse(localStorage.getItem(key)).done.length===0', HINTS)
        page.wait_for_selector('.ui1-hint[data-hint=move]:visible')

        if args.view == 'narrow':
            # The campaign joins companions gradually. Stress the layout with four actors on the same running field.
            full = page.evaluate('''()=>{
              const a=HonroApp,e=a.engine,u=e.active;
              u.loadout=['A01','A02','A03','A04'];
              const other=['mage','knight','occultist'];
              for(const [i,cls] of other.entries())e.b.units.push(HONRO_CORE.makeUnit(cls,0,u.x,u.y,{id:'ui-test-'+cls,
                acted:i===1,dead:i===2,hp:i===2?0:190,maxHp:390}));
              a.updateHUD(true);
              const label=document.querySelector('#objective-text');
              if(label)label.textContent='목교를 지나 고갯마루의 산문에 이르고 함께 걷는 이를 무사히 지킨다.';
              return [...document.querySelectorAll('#hero-switches button,#combat-skills button')].map(n=>{
                const r=n.getBoundingClientRect();
                return {left:r.left,right:r.right,width:r.width,height:r.height,label:n.getAttribute('aria-label')};
              });
            }''')
            assert len(full) == 8, full
            assert all(item['left'] >= 0 and item['right'] <= w + .5 and min(item['width'], item['height']) >= 44 for item in full), full
            assert any('행동 완료' in item['label'] for item in full) and any('전투불능' in item['label'] for item in full)
            report['fullPartyDisplayFixture'] = full
            page.evaluate("HonroApp.notify('동행의 상태를 확인하세요.')")
            notice = page.locator('#notice').bounding_box()
            party_row = page.locator('#hero-switches').bounding_box()
            assert notice['y'] + notice['height'] < party_row['y'], (notice, party_row)
            record('full-party-fixture')

        # A controlled presentation receipt keeps the timeline, events and saves out of this test.
        assert page.evaluate('''()=>{
          const a=HonroApp,b=a.engine.b,snapshot=()=>JSON.stringify([b.round,b.shot,b.phase,b.units.map(u=>[u.id,u.hp,u.focus])]);
          const before=snapshot();
          HonroTopview.presentation.setCinematic(a,{speaker:'설오',line:'길 아래를 살펴보자.',skip:()=>{
            HonroTopview.presentation.setCinematic(a,null);
          }});
          return before===snapshot();
        }''')
        assert page.locator('#battle-bottom').evaluate('n=>n.inert')
        assert page.locator('.ui1-cinematic button').evaluate('n=>document.activeElement===n')
        record('subtitle-fixture')
        press('.ui1-cinematic button')
        assert page.locator('#battle-bottom').evaluate('n=>!n.inert')

        # Exercise the existing defeat/result and native retry UI with a controlled terminal state.
        page.evaluate("""()=>{const a=HonroApp,b=a.engine.b;b.phase='lost';b.winnerReason='동행을 지키지 못했다.';a.outcome(true);}""")
        page.wait_for_selector('#modal.open .result')
        record('result-fixture')
        actions.append('controlled result')
        assert not errors, errors
    except Exception:
        report['failureState'] = page.evaluate('''()=>{const a=window.HonroApp;return {screen:a?.screen,
          modal:a?.modalKind,phase:a?.engine?.b?.phase,angle:a?.engine?.active?.angle,stride:a?.engine?.active?.tvStride,
          canInput:a?.canInput(),opening:!!document.querySelector('#campaign-opening'),actSeen:!!window.ui1ActSeen};}''')
        raise
    finally:
        report['actions'] = actions
        (out / (args.view + '.json')).write_text(json.dumps(report, ensure_ascii=False, indent=2))
        ctx.close()


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base', required=True)
    parser.add_argument('--out', type=Path, required=True)
    parser.add_argument('--view', choices=VIEWS, default='desktop')
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as driver:
        browser = driver.chromium.launch(executable_path=os.environ.get('CHROMIUM', '/usr/bin/chromium'),
                                         args=['--no-sandbox', '--disable-dev-shm-usage',
                                               '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        review(browser, args)
        browser.close()
