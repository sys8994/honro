"""Capture the Full 3D camp and exercise its actual touch/keyboard controls."""
import argparse
import json
import os
from pathlib import Path

from playwright.sync_api import sync_playwright

from ui2_review import record_health, watch

SIZES = [(1440, 900), (1140, 720), (1040, 720), (500, 750), (400, 700),
         (390, 844), (333, 592), (844, 390), (667, 333)]


def press(page, selector, touch=False):
    button = page.locator(selector).first
    (button.tap if touch else button.click)(timeout=20000)


def hold_departure_skip(page, touch=False):
    button = page.locator('.ui2-rest-view[data-departing] ~ .ui2-rest-skip')
    button.wait_for()
    rect = button.bounding_box()
    x, y = rect['x'] + rect['width'] / 2, rect['y'] + rect['height'] / 2
    if touch:
        pointer = page.context.new_cdp_session(page)
        pointer.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y}]})
    else:
        page.mouse.move(x, y)
        page.mouse.down()
    try:
        page.wait_for_function("HonroApp.screen==='battle'", timeout=30000, polling=100)
    finally:
        if touch:
            pointer.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
            pointer.detach()
        else:
            page.mouse.up()


def enter_rest(page, url, touch=False):
    page.goto(url, wait_until='domcontentloaded', timeout=90000)
    page.wait_for_function("window.HonroApp?.screen==='title'", timeout=90000)
    press(page, '.title-actions [data-action=rest]', touch)
    opening = page.locator('#campaign-opening button[aria-label*="건너뛰기"]')
    page.wait_for_function("document.querySelector('#campaign-opening')||HonroApp.screen==='rest'")
    if opening.count():
        page.wait_for_function("document.querySelector('#campaign-opening').dataset.endingBeat!==undefined")
        page.wait_for_timeout(750)
        rect = opening.bounding_box()
        x, y = rect['x'] + rect['width'] / 2, rect['y'] + rect['height'] / 2
        if touch:
            cdp = page.context.new_cdp_session(page)
            cdp.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': x, 'y': y}]})
        else:
            page.mouse.move(x, y)
            page.mouse.down()
        page.wait_for_selector('.rest-screen')
        if touch:
            cdp.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
        else:
            page.mouse.up()
    settle_rest(page, touch)


def settle_rest(page, touch=False):
    page.wait_for_selector('.ui2-rest-view[data-ready=true]', timeout=60000)
    for _ in range(25):
        if not page.evaluate('!!HonroApp.dialogue'):
            break
        press(page, '[data-action=dialogue-next]:visible:enabled', touch)
    assert not page.evaluate('!!HonroApp.dialogue')
    page.wait_for_function("performance.now()>=(HonroApp.journeyInputAfter||0)")


def shot(page, out, name):
    page.screenshot(path=out / (name + '.jpg'), quality=88, timeout=60000)
    print(name, flush=True)


def measure(page):
    return page.evaluate("""()=>{
      const app=HonroApp, panel=document.querySelector('.maintenance-workspace'), body=document.querySelector('#armory');
      const rect=n=>{const r=n.getBoundingClientRect();return [r.x,r.y,r.width,r.height].map(v=>+v.toFixed(2));};
      const row=n=>[...panel.querySelectorAll(n)].map(b=>({
        id:b.dataset.skill||b.dataset.id||b.innerText, rect:rect(b),
        hit:b.disabled||b.contains(document.elementFromPoint(
          b.getBoundingClientRect().x+b.offsetWidth/2,b.getBoundingClientRect().y+b.offsetHeight/2))
      }));
      const view=app.ui2Rest.view;
      return {panel:rect(panel),body:rect(body),rest:rect(view),
        scroll:[body.clientWidth,body.scrollWidth,body.clientHeight,body.scrollHeight],
        tiles:row('[data-action=maintenance-skill]'),tabs:row('[role=tab]'),
        slots:row('[data-action=maintenance-slot]'),
        rank:row('[data-action=maintenance-rank]'),
        grid:getComputedStyle(panel.querySelector('.maintenance-detail-grid')).gridTemplateColumns,
        overflow:[...panel.querySelectorAll('button,.maintenance-detail')].filter(n=>n.scrollWidth>n.clientWidth+1).map(n=>n.innerText)
      };
    }""")


def reset_maintenance_scroll(page):
    page.locator('.maintenance-workspace').evaluate("panel=>{panel.scrollTop=0;panel.querySelector('#armory').scrollTop=0}")


def preview(page, skill, predicate='true', camp=True):
    owner = 'HonroApp.maintenance?.preview?.preview' if camp else 'HonroApp.preview'
    page.wait_for_function(f"""()=>{{
      const p={owner};
      return p?.id==='{skill}'&&p.spatial&&p.stats?.sceneTriangles>0&&p.stats.actors>0&&({predicate});
    }}""", timeout=90000)
    return page.evaluate(f"""()=>{{
      const p={owner};
      return {{id:p.id,rank:p.rank,time:p.age,stats:p.stats,fired:p.fired,
        comparison:!!p.comparison,control:!!p.control,
        hp:p.b?.units.filter(u=>u.side===1).map(u=>[u.hp,u.maxHp]),
        observation:p.canvas.closest('.skill-preview-shell,[data-skill-preview]')?.querySelector('.preview-observation')?.textContent,
        followups:p.demo?.metrics.followups.size,
        pixels:[...p.canvas.getContext('2d').getImageData(32,32,1,1).data]}};
    }}""")


def snapshot(page):
    return page.evaluate("""()=>{
      const a=HonroApp,p=a.profile,h=p.heroes.archer;
      return {points:HONRO_CORE.pointsLeft(h,'archer'),ranks:h.ranks,
        stats:HONRO_CORE.statTrainingRank(h),loadout:p.loadouts.archer,
        equipment:p.equipment.equippedByClass.archer,order:p.playerTurnOrder};
    }""")


def open_maintenance(page, touch=False, cls='archer', tab='skills'):
    press(page, f'.ui2-rest .rest-person[data-action=hero][data-class={cls}]', touch)
    assert page.evaluate('HonroApp.cls') == cls
    assert page.locator('#maintenance-tab-training').get_attribute('aria-selected') == 'true'
    assert not page.locator('.maintenance-crew').count()
    assert page.locator('.maintenance-portrait canvas, .maintenance-portrait img').count()
    if tab != 'training':
        press(page, f'#maintenance-tab-{tab}', touch)


def switch_visible_companions(page, out, width):
    pane = page.locator('.maintenance-rest-pane')
    page.wait_for_function("""()=>{
      const pane=document.querySelector('.maintenance-rest-pane'),canvas=pane?.querySelector('canvas');
      return canvas?.height===pane?.clientHeight;
    }""")
    positions = pane.evaluate("""pane=>{
      const p=pane.getBoundingClientRect();
      return [...pane.querySelectorAll('.rest-person')].map(button=>{
        const body=button.getBoundingClientRect(), label=button.lastElementChild.getBoundingClientRect();
        return {cls:button.dataset.class,hit:button.contains(document.elementFromPoint(
          body.x+body.width/2, body.y+body.height/2)),
          labelFits:label.left>=p.left&&label.right<=p.right&&label.top>=p.top&&label.bottom<=p.bottom};
      });
    }""")
    assert [p['cls'] for p in positions] == ['archer', 'mage', 'knight', 'occultist'], positions
    assert all(p['hit'] and p['labelFits'] for p in positions), positions
    panel = page.locator('.maintenance-workspace').bounding_box()
    scene = pane.bounding_box()
    if width >= 920:
        assert scene['x'] + scene['width'] == panel['x']
    else:
        assert scene['y'] + scene['height'] == panel['y']
    page.evaluate("""window.campScene=document.querySelector('.maintenance-rest-pane');
      window.campView=campScene.querySelector('canvas')""")
    for cls in ['mage', 'knight', 'occultist', 'archer']:
        press(page, f'.maintenance-rest-pane .rest-person[data-class={cls}]')
        assert page.evaluate("""cls=>HonroApp.cls===cls && window.campScene.isConnected
          && window.campView===campScene.querySelector('canvas')""", cls)
        assert pane.locator(f'.rest-person[data-class={cls}]').get_attribute('aria-pressed') == 'true'
        assert page.locator('#maintenance-tab-skills').get_attribute('aria-selected') == 'true'
    shot(page, out, f'{width}-live-camp-switching')
    return positions


def rest_and_journey(page, out, touch):
    bubble = page.locator('.rest-talk-bubble[data-class=archer]')
    assert not page.locator('.ui2-rest .rest-fire').count()
    assert 'unread' in bubble.get_attribute('class')
    assert bubble.bounding_box()['width'] >= 44
    mark = bubble.locator('.rest-talk-mark').bounding_box()
    assert 20 <= mark['width'] <= 37
    if page.viewport_size['height'] <= 400:
        assert mark['width'] < 35
    body = page.locator('.rest-person[data-class=archer]').bounding_box()
    head = bubble.bounding_box()
    assert head['y'] + head['height'] < body['y'] + body['height'] / 2
    shot(page, out, 'companion-and-new-dialogue')
    press(page, '.rest-talk-bubble[data-class=archer]', touch)
    page.wait_for_function("HonroApp.dialogue?.restKind==='optional'&&HonroApp.dialogue.restClass==='archer'")
    settle_rest(page, touch)
    assert 'unread' not in bubble.get_attribute('class')
    page.evaluate("""window.ui3RestNode=document.querySelector('.rest-screen');
      window.ui3Rest=HonroApp.ui2Rest.view.querySelector('canvas')""")
    press(page, '.rest-actions [data-action=journey-book]', touch)
    dialog = page.get_by_role('dialog', name='여정첩')
    assert dialog.is_visible()
    assert not dialog.locator('.journey-exit, .journey-fit').count()
    assert page.evaluate('window.ui3RestNode.inert && window.ui3RestNode.isConnected')
    press(page, '.journey-pin[data-id="1"]', touch)
    page.wait_for_function("HonroApp.journeySelection===1")
    shot(page, out, 'journey-overlay')
    press(page, '[data-journey-close]', touch)
    assert not dialog.count()
    assert page.evaluate("""HonroApp.screen==='rest' && !window.ui3RestNode.inert
      && window.ui3RestNode===document.querySelector('.rest-screen')
      && window.ui3Rest===HonroApp.ui2Rest.view.querySelector('canvas')""")
    assert page.locator('.rest-actions [data-action=journey-book]').evaluate('el=>el===document.activeElement')


def normal(page, url, out, touch):
    events = watch(page)
    enter_rest(page, url, touch)
    rest_and_journey(page, out, touch)
    open_maintenance(page, touch)
    assert page.locator('.maintenance-identity h2').inner_text() == '설오'
    assert page.locator('.maintenance-header .maintenance-slots').count() == 1
    assert page.locator('[data-action=maintenance-equip]').is_disabled()
    assert page.locator('.maintenance-loadout-actions [data-action=maintenance-remove]').is_disabled()
    slot_width = page.locator('.maintenance-loadout').bounding_box()['width']
    assert page.locator('.maintenance-detail').count() == 0
    assert page.locator('[data-action=maintenance-slot]').count() == 4
    initial = snapshot(page)
    press(page, '[data-action=maintenance-skill][data-skill=A02]', touch)
    assert page.locator('[data-action=maintenance-rank][data-id="1"]').is_disabled()
    press(page, '[data-action=maintenance-slot][data-slot="0"]', touch)
    assert not page.locator('[data-action=maintenance-rank]').count()
    hit = preview(page, 'A01', 'p.fired && p.b.units.some(u=>u.side===1&&u.hp<u.maxHp)')
    press(page, '[data-action=maintenance-skill][data-skill=A14]', touch)
    active = preview(page, 'A14', 'p.fired')
    page.evaluate('window.ui3Preview=document.querySelector("#maintenance-preview-canvas")')
    shot(page, out, '01-skill-before-invest')
    press(page, '[data-action=maintenance-rank][data-id="1"]', touch)
    learned = snapshot(page)
    assert learned['points'] == initial['points'] - 1 and learned['ranks']['A14'] == 1
    # The engine fills a missing slot on first learning. Explicit blanks remain blank.
    assert learned['loadout'][1] == 'A14'
    assert page.locator('.maintenance-detail-title .maintenance-rank-track .filled').count() == 1
    assert page.locator('.maintenance-loadout').bounding_box()['width'] == slot_width
    preview(page, 'A14', 'p.rank===1')
    press(page, '[data-action=maintenance-rank][data-id="1"]', touch)
    preview(page, 'A14', 'p.rank===2')
    press(page, '[data-action=maintenance-rank][data-id="-1"]', touch)
    assert snapshot(page) == learned
    assert page.evaluate('window.ui3Preview===document.querySelector("#maintenance-preview-canvas")')
    press(page, '[data-action=maintenance-equip]', touch)
    press(page, '[data-action=maintenance-cancel]:visible', touch)
    assert snapshot(page) == learned
    press(page, '[data-action=maintenance-equip]', touch)
    assert page.locator('[data-action=maintenance-slot][data-slot="1"]').is_disabled()
    press(page, '[data-action=maintenance-slot][data-slot="2"]', touch)
    assert snapshot(page)['loadout'][1:3] == ['', 'A14']
    shot(page, out, '02-skill-equipped')
    press(page, '[data-action=maintenance-rank][data-id="-1"]', touch)
    assert not any(snapshot(page)['loadout'][1:]) and snapshot(page)['points'] == initial['points']
    press(page, '[data-action=maintenance-rank][data-id="1"]', touch)
    press(page, '[data-action=maintenance-slot][data-slot="1"]', touch)
    press(page, '[data-action=maintenance-apply][data-skill=A14]', touch)
    assert snapshot(page)['loadout'][1] == 'A14'
    press(page, '[data-action=maintenance-branch][data-id="2"]', touch)
    press(page, '[data-action=maintenance-skill][data-skill=A05]', touch)
    press(page, '[data-action=maintenance-rank][data-id="1"]', touch)
    press(page, '[data-action=maintenance-equip]', touch)
    press(page, '[data-action=maintenance-slot][data-slot="2"]', touch)
    press(page, '[data-action=maintenance-branch][data-id="0"]', touch)
    press(page, '[data-action=maintenance-equip]', touch)
    press(page, '[data-action=maintenance-slot][data-slot="2"]', touch)
    assert snapshot(page)['loadout'][1:3] == ['A05','A14']
    press(page, '[data-action=maintenance-branch][data-id="2"]', touch)
    press(page, '[data-action=maintenance-remove]', touch)
    assert snapshot(page)['loadout'][1:3] == ['', 'A14']
    press(page, '[data-action=maintenance-rank][data-id="-1"]', touch)
    press(page, '[data-action=maintenance-branch][data-id="3"]', touch)
    press(page, '[data-action=maintenance-skill][data-skill=AP01]', touch)
    passive = preview(page, 'AP01', 'p.fired&&p.demo?.metrics.followups.size>0')
    shot(page, out, '03-passive-preview')
    assert page.locator('[data-action=maintenance-equip]').is_disabled()
    press(page, '[data-action=maintenance-branch][data-id="0"]', touch)
    assert page.locator('[data-action=maintenance-skill][aria-pressed=true]').get_attribute('data-skill') == 'A14'
    selected = page.locator('#maintenance-tab-skills')
    selected.focus()
    page.keyboard.press('ArrowRight')
    assert page.locator('#maintenance-tab-equipment').evaluate('el=>el===document.activeElement')
    press(page, '[data-action=equipment-slot][data-id=personal]', touch)
    press(page, '[data-action=equipment-inspect]', touch)
    if page.locator('[data-action=equipment-remove]').count():
        press(page, '[data-action=equipment-remove]', touch)
    assert snapshot(page)['equipment']['personal'] is None
    assert page.locator('[data-equipment-detail] .equipment-difference').count() == 1
    shot(page, out, '04-equipment-comparison')
    press(page, '[data-action=equipment-equip]', touch)
    assert snapshot(page)['equipment']['personal']
    assert page.locator('.maintenance-equipment img').evaluate_all('''nodes=>nodes.every(n=>{
      const icon=n.getBoundingClientRect(), box=n.parentElement.getBoundingClientRect();
      return icon.top>=box.top && icon.bottom<=box.bottom && icon.width<=box.width;
    })''')
    shot(page, out, '05-equipment-equipped')
    press(page, '#maintenance-tab-training', touch)
    before_stat = snapshot(page)
    press(page, '[data-action=invest-stat]', touch)
    raised = snapshot(page)
    assert raised['stats'] == before_stat['stats'] + 1 and raised['points'] == before_stat['points'] - 1
    shot(page, out, '06-training-invested')
    press(page, '[data-action=invest-stat]', touch)
    assert snapshot(page)['points'] == 0
    assert page.locator('[data-action=invest-stat]').is_disabled()
    press(page, '[data-action=refund-stat]', touch)
    press(page, '[data-action=refund-stat]', touch)
    assert snapshot(page) == before_stat
    press(page, '#maintenance-tab-equipment', touch)
    assert page.locator('[data-action=equipment-inspect][aria-pressed=true]').count() == 1
    press(page, '[data-action=maintenance-close]', touch)
    settle_rest(page, touch)
    assert page.evaluate('window.ui3Rest===HonroApp.ui2Rest.view.querySelector("canvas") && !HonroApp.maintenance.preview')
    saved = snapshot(page)
    enter_rest(page, url, touch)
    assert snapshot(page) == saved
    record_health(page, events)
    return {'initial': initial, 'learned': learned, 'saved': saved, 'active': active, 'basicHit': hit, 'passive': passive, **events}


def fixture(page, url, out):
    events = watch(page)
    enter_rest(page, url)
    original = snapshot(page)
    press(page, '.rest-screen-controls [data-action=settings]')
    press(page, '[data-action=settings-page][data-id=records]')
    press(page, '[data-action=settings-page][data-id=debug]')
    press(page, 'label[for=debug-mode-setting]')
    settle_rest(page)
    press(page, '.rest-actions [data-action=journey-book]')
    press(page, '.journey-pin[data-id="9"]')
    press(page, '[data-action=journey-travel][data-id="9"]')
    settle_rest(page)
    assert page.locator('.ui2-rest .rest-person[data-action=hero]').count() == 4
    # Isolated debug progression supplies the ranks needed for this fixture.
    page.evaluate("""()=>{
      const a=HonroApp,C=HONRO_CORE;
      const h=a.profile.heroes.archer;
      h.xp=C.xpAtLevel(12);
      a.profile.loadouts.archer=['A01','A14','A03','A15'];
    }""")
    open_maintenance(page)
    press(page, '[data-action=maintenance-order-open]')
    order = page.get_by_role('dialog', name='출정 순서 변경')
    assert order.locator('li').count() == 4
    press(page, '[data-action=maintenance-order-move][data-class=archer][data-id="1"]')
    assert order.locator('li').nth(1).locator('strong').inner_text() == '설오'
    press(page, '[data-action=maintenance-order-move][data-class=archer][data-id="-1"]')
    page.keyboard.press('Escape')
    press(page, '[data-action=maintenance-skill][data-skill=A14]')
    preview(page, 'A14')
    metrics = {}
    switching = {}
    for w, h in SIZES:
        page.set_viewport_size({'width': w, 'height': h})
        reset_maintenance_scroll(page)
        assert page.locator('[data-action=maintenance-skill][aria-pressed=true]').get_attribute('data-skill') == 'A14'
        page.wait_for_timeout(150)
        row = measure(page)
        assert row['scroll'][0] == row['scroll'][1] and not row['overflow'], row
        assert len(row['tiles']) == 5 and len(row['slots']) == 4, row
        assert all(min(r['rect'][2:]) >= 43.8 for r in row['tiles']+row['tabs']+row['slots']), row
        assert all(r['hit'] for r in row['tabs']+row['slots']), row
        if not all(r['hit'] for r in row['tiles']):
            tiles = page.locator('[data-action=maintenance-skill]').all()
            for tile in tiles:
                tile.scroll_into_view_if_needed()
                assert tile.evaluate("""el=>{const r=el.getBoundingClientRect();
                  return el.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2));}""")
            reset_maintenance_scroll(page)
        metrics[str(w)] = row
        if w in {1440, 1140, 390, 333, 667}:
            shot(page, out, f'{w}-after')
        if w in {333,667}:
            page.locator('.maintenance-preview').evaluate("n=>n.scrollIntoView({block:'start'})")
            if w == 667:
                canvas = page.locator('#maintenance-preview-canvas').bounding_box()
                panel = page.locator('.maintenance-workspace').bounding_box()
                assert panel['y'] <= canvas['y'] and canvas['y'] + canvas['height'] <= panel['y'] + panel['height']
            shot(page, out, f'{w}-preview-after')
            reset_maintenance_scroll(page)
        if w in {1140,390,667}:
            switching[str(w)] = switch_visible_companions(page, out, w)
    page.set_viewport_size({'width':1140,'height':720})
    for _ in range(7):
        press(page, '[data-action=maintenance-rank][data-id="1"]')
    assert page.locator('[data-action=maintenance-rank][data-id="1"]').is_disabled()
    assert snapshot(page)['ranks']['A14'] == 8
    press(page, '[data-action=maintenance-branch][data-id="3"]')
    press(page, '[data-action=maintenance-skill][data-skill=AP02]')
    passive = preview(page, 'AP02', 'p.fired&&!!p.demo')
    shot(page, out, 'fixture-passive-comparison')
    press(page, '[data-action=maintenance-skill][data-skill=AP05]')
    xyz_passive = preview(page, 'AP05',
                          'p.casts===2&&p.control?.casts===2&&p.events.some(e=>e.damage>0)')
    press(page, '#maintenance-tab-equipment')
    assert page.locator('.maintenance-bag button').count() > 10
    press(page, '[data-action=equipment-inspect]')
    shot(page, out, 'fixture-inventory')
    last = page.locator('[data-action=equipment-inspect]').last
    last.scroll_into_view_if_needed()
    last.click()
    assert page.locator('#armory').evaluate('body=>body.scrollTop') > 0
    assert last.get_attribute('aria-pressed') == 'true'
    press(page, '[data-action=equipment-slot][data-id=common]')
    common = page.locator('[data-action=equipment-inspect]').first.get_attribute('data-id')
    press(page, f'[data-action=equipment-inspect][data-id="{common}"]')
    press(page, '[data-action=equipment-equip]')
    assert snapshot(page)['equipment']['common'] == common
    press(page, '[data-action=maintenance-close]')
    settle_rest(page)
    open_maintenance(page, cls='mage', tab='equipment')
    press(page, f'[data-action=equipment-inspect][data-id="{common}"]')
    press(page, '[data-action=equipment-equip]')
    press(page, '[data-action=equipment-transfer-cancel]')
    assert snapshot(page)['equipment']['common'] == common
    press(page, '[data-action=equipment-equip]')
    press(page, '[data-action=equipment-transfer]')
    assert snapshot(page)['equipment']['common'] is None
    assert page.evaluate('HonroApp.profile.equipment.equippedByClass.mage.common') == common
    press(page, '[data-action=maintenance-close]')
    page.evaluate('HonroApp.setDebugMode(false)')
    settle_rest(page)
    open_maintenance(page)
    assert snapshot(page) == original
    # A separate normal-profile fixture advances only XP to enable the second node.
    page.evaluate("HonroApp.profile.heroes.archer.xp=HONRO_CORE.xpAtLevel(3); HonroApp.showCamp()")
    for skill in ['A14', 'A02']:
        press(page, f'[data-action=maintenance-skill][data-skill={skill}]')
        press(page, '[data-action=maintenance-rank][data-id="1"]')
    press(page, '[data-action=maintenance-skill][data-skill=A14]')
    assert page.locator('[data-action=maintenance-rank][data-id="-1"]').is_disabled()
    assert '선행 기예' in page.locator('.maintenance-rank-note').inner_text()
    record_health(page, events)
    return {'sizes': metrics, 'switching': switching, 'comparison': passive, 'xyzPassive': xyz_passive,
            'prerequisiteRefundBlocked': True, **events}


def practice(page, url, out):
    events = watch(page)
    enter_rest(page, url, True)
    assert not page.locator('.ui2-rest [data-action=training]').count()
    page.evaluate("""() => {
      const app=HonroApp;
      app.profile.cleared[1]={visits:1};app.profile.cleared[2]={visits:1};
      HonroRestJourney.state(app.profile).restStageId=3;
      HonroRestJourney.showRest(app);
    }""")
    page.wait_for_selector('.ui2-rest-view[data-rest-location=rest-act1-03][data-ready=true]', timeout=90000)
    settle_rest(page, True)
    saved = snapshot(page)
    press(page, '.ui2-rest [data-action=training]', True)
    page.wait_for_selector('.maintenance-training-dialog', timeout=90000)
    press(page, '[data-training-action=branch][data-value="0"]', True)
    press(page, '[data-training-action=skill][data-value=A14]', True)
    press(page, '[data-training-action=rank][data-value="4"]', True)
    shot(page, out, '07-practice-skill')
    press(page, '[data-training-action=branch][data-value="3"]', True)
    press(page, '[data-training-action=skill][data-value=AP01]', True)
    press(page, '[data-training-action=passive][data-value=AP01]', True)
    shot(page, out, '08-practice-passive')
    press(page, '[data-training-action=apply]', True)
    page.wait_for_function("HonroApp.trainingSkill==='A14'&&HonroApp.trainingRanks.A14===4&&HonroApp.trainingPassives.AP01")
    assert not page.locator('#modal.open').count()
    assert snapshot(page) == saved
    press(page, '.training-tools [data-training-action=open]', True)
    press(page, '[data-training-action=preview][data-value=A14]', True)
    demo = preview(page, 'A14', 'p.fired', camp=False)
    assert not page.locator('.talent-dialog .skill-detail-actions').count()
    page.keyboard.press('Escape')
    press(page, '.battle-head [data-action=pause]', True)
    press(page, '.pause-menu [data-action=practice-return]', True)
    settle_rest(page, True)
    assert page.locator('.ui2-rest-view[data-rest-location=rest-act1-03]').count()
    assert snapshot(page) == saved
    record_health(page, events)
    return {'practice': demo, **events}


def failure(page, url, out):
    events = watch(page)
    enter_rest(page, url, True)
    routed = []
    path = '**/topview/data/yeonmok-map3.json'
    def missing(route):
        routed.append(route.request.url)
        route.fulfill(status=404, body='injected preview error')
    page.route(path, missing)
    open_maintenance(page, True)
    press(page, '[data-action=maintenance-skill][data-skill=A14]', True)
    page.get_by_role('button', name='다시 시도', exact=True).wait_for(timeout=60000)
    assert routed and page.locator('[data-preview-load]').inner_text().startswith('3D 미리보기를 불러오지 못했습니다.')
    shot(page, out, '09-preview-failed')
    injected_errors = list(events['consoleErrors'])
    assert all('404' in text for text in injected_errors), injected_errors
    events['consoleErrors'].clear()
    page.unroute(path, missing)
    page.get_by_role('button', name='다시 시도', exact=True).tap()
    demo = preview(page, 'A14', 'p.fired')
    shot(page, out, '10-preview-recovered')
    saved = page.evaluate('localStorage.getItem(HonroTopview.profileKey)')
    page.evaluate('window.ui3Save=HonroApp.profileStore.save; HonroApp.profileStore.save=()=>false')
    press(page, '[data-action=maintenance-rank][data-id="1"]', True)
    assert page.locator('.maintenance-save[role=alert]').is_visible()
    assert page.evaluate('localStorage.getItem(HonroTopview.profileKey)') == saved
    page.evaluate('HonroApp.profileStore.save=window.ui3Save')
    press(page, '[data-action=maintenance-save]', True)
    assert not page.locator('.maintenance-save').count()
    assert page.evaluate('localStorage.getItem(HonroTopview.profileKey)') != saved
    press(page, '[data-action=maintenance-skill][data-skill=A02]', True)
    press(page, '[data-action=maintenance-close]', True)
    settle_rest(page, True)
    page.wait_for_function('!HonroApp.maintenance.preview && !document.querySelector("[data-preview-load]")')
    record_health(page, events)
    return {'injected404s': len(routed), 'consoleDuringInjection': injected_errors, 'recovered': demo, 'profileRetry': True, **events}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base', default='http://127.0.0.1:39401/')
    parser.add_argument('--out', type=Path, required=True)
    parser.add_argument('--viewport', type=lambda value: tuple(map(int, value.split('x'))))
    parser.add_argument('--mode', choices=['normal', 'fixture', 'practice', 'failure'], required=True)
    args = parser.parse_args()
    args.out.mkdir(exist_ok=True, parents=True)
    touch = args.mode != 'fixture'
    url = args.base.rstrip('/') + ('/topview/index.html' if args.mode == 'practice' else '/HONRO.html')
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM'),
                                     args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        width, height = args.viewport or ((390, 844) if touch else (1140, 720))
        page = browser.new_page(viewport={'width': width, 'height': height},
                                has_touch=touch, is_mobile=touch, device_scale_factor=1)
        work = {'normal': lambda: normal(page, url, args.out, touch),
                'fixture': lambda: fixture(page, url, args.out),
                'practice': lambda: practice(page, url, args.out),
                'failure': lambda: failure(page, url, args.out)}
        try:
            result = work[args.mode]()
        except Exception:
            debug = page.evaluate("""() => {
              const a=window.HonroApp;
              return {screen:a?.screen,lastError:a?.lastError,notice:document.querySelector('#notice')?.textContent,
                modal:a?.modalKind,tab:a?.campTab,body:document.querySelector('.maintenance-workspace')?.innerText};
            }""")
            print(debug, flush=True)
            shot(page, args.out, f'{args.mode}-failed')
            raise
        (args.out / (args.mode + '.json')).write_text(json.dumps(result, indent=2, ensure_ascii=False)+'\n')
        browser.close()


if __name__ == '__main__':
    main()
