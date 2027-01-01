"""Verify tavern object controls and continuous entry in the CTE campaign."""

import argparse
import hashlib
import json
import os
from pathlib import Path
from urllib.parse import urljoin

from playwright.sync_api import Error as PlaywrightError, sync_playwright
from ui2_review import record_health, watch
from ui3a_review import enter_rest, hold_departure_skip, press, settle_rest, shot

parser = argparse.ArgumentParser()
parser.add_argument('base', help='Public Topview URL')
parser.add_argument('out', type=Path)
parser.add_argument('--portrait', action='store_true')
parser.add_argument('--skip', action='store_true')
parser.add_argument('--boot-only', action='store_true', help='Check only the ordinary title boot; no journey, screenshots or video')
parser.add_argument('--face-editor', action='store_true', help='Open HCE from the ordinary title debug panel')
parser.add_argument('--video', action='store_true')
parser.add_argument('--software-ci', action='store_true', help='Keep CSS layout and reduce only the raster size on SwiftShader')
args = parser.parse_args()
args.out.mkdir(parents=True, exist_ok=True)

def check_boot(page, args, events):
    page.goto(args.base, wait_until='domcontentloaded')
    page.wait_for_function("""() => {
      const app=window.HonroApp, button=document.querySelector('.honro-title .title-actions button[data-action]');
      return app?.screen==='title' && button && button.dataset.action!=='title-early-new' && !button.disabled && !button.closest('[inert]') &&
        button.getBoundingClientRect().width>0;
    }""", timeout=90000)
    # Exercise the public native core, including its first clear and cap.
    growth = page.evaluate("""() => {
      const C=window.HONRO_CORE, hero=C.freshHero('archer');
      C.grantXP(hero,180);
      const level=C.levelOf(hero), earned=hero.xp-C.xpAtLevel(level), need=C.xpToNext(level);
      return [level,earned,need,need-earned,C.pointsEarned(hero),C.MAX_LEVEL,C.XP_CAP];
    }""")
    assert growth == [2,45,135,90,4,80,849184], growth
    if args.face_editor:
        page.locator('.honro-title [data-action=settings]').click()
        page.locator('[data-action=settings-page][data-id=records]').click()
        page.locator('[data-action=settings-page][data-id=debug]').click()
        assert not page.locator('#debug-mode-setting').is_checked()
        assert page.get_by_role('link', name='맵에디터 열기 ↗').is_visible()
        face = page.get_by_role('link', name='캐릭터 에디터 열기 ↗')
        assert face.get_attribute('href') == args.base.rstrip('/') + '/topview/face-editor/'
        with page.expect_popup() as popup:
            face.click()
        editor = popup.value
        editor.wait_for_selector('#stage[data-character="sodan"][data-drawn-generation="0"]', timeout=90000)
        clips = editor.evaluate(
            "async () => await (await fetch('./candidates.json')).json()")
        assert {candidate['evaluatorVersion'] for candidate in clips.values()} == {'HCE/4.0'}
        actors = editor.evaluate("async () => await (await fetch('../assets/characters3d/manifest.json')).json()")
        for hero in ('sodan', 'seolo', 'hwigyeom', 'damheo'):
            if hero != 'sodan':
                editor.locator('#hero').select_option(hero)
            editor.wait_for_selector(f'#stage[data-character="{hero}"][data-drawn-generation="0"]', timeout=90000)
            if hero == 'sodan':
                assert clips[hero]['id'] == 'sodan-f03-user-r3'
                assert urljoin(editor.url, clips[hero]['finishAsset']) == urljoin(args.base, actors[hero]['glb'])
                with editor.expect_download() as download:
                    editor.locator('#save-glb').click()
                assert hashlib.sha256(download.value.path().read_bytes()).hexdigest() == actors[hero]['glbSha256']
                assert '사용자 기본 얼굴' in editor.locator('#model-version').inner_text()
                assert editor.locator('#save-glb').is_visible()
                assert editor.locator('#slider-faceWidth').is_enabled()
                # Approved coefficients from sodan/f03-r6/user-face-20261212.json.
                assert float(editor.locator('#slider-faceWidth').input_value()) == -0.0895
                assert float(editor.locator('#slider-foreheadProjection').input_value()) == -0.1377
                assert float(editor.locator('#slider-lowerCheek').input_value()) == 1
                assert not editor.locator('#v8-preset').is_visible()
                assert editor.locator('[data-choice="0"]').is_visible()
            else:  # seolo, hwigyeom, damheo: the editor opens the shipping GLB itself
                assert clips[hero]['runtime'] and '인게임' in editor.locator('#model-version').inner_text()
                assert editor.locator('#slider-faceWidth').is_enabled()
                assert float(editor.locator('#slider-faceWidth').input_value()) == 0
                assert clips[hero]['glbSha256'] == actors[hero]['glbSha256']
                assert urljoin(editor.url, clips[hero]['asset']) == urljoin(args.base, actors[hero]['glb'])
                assert editor.locator('#save-glb').is_visible()
                with editor.expect_download() as download:
                    editor.locator('#save-glb').click()
                assert hashlib.sha256(download.value.path().read_bytes()).hexdigest() == actors[hero]['glbSha256']
            # HCE exports the original GLB, but previews the complete game pack.
            # Damheo's StakeDraw and StakeThrow only exist in the latter.
            motion = actors[hero]['motion']
            options = editor.locator('#clip option').evaluate_all('rows=>rows.map(row=>row.value)')
            assert sorted(options) == sorted(motion['clips']), (hero, options)
            assert set(clips[hero]['clips']).issubset(options), hero
            asset = clips[hero]
            url = urljoin(editor.url, asset.get('finishAsset', asset['asset']))
            digest = asset.get('finishSha256', asset['glbSha256'])
            resources = editor.evaluate("performance.getEntriesByType('resource').map(row=>row.name)")
            assert url + '?v=' + digest[:12] in resources, (hero, url)
            pack = urljoin(url, motion['pack']) + '?v=' + motion['sha256'][:12]
            assert pack in resources, (hero, pack)
        assert not page.locator('#debug-mode-setting').is_checked()
        editor.close()
    record_health(page, events)
    (args.out/'boot.json').write_text(json.dumps({'status':'PASS','scope':'ordinary title boot and HCE debug entry' if args.face_editor else 'ordinary title boot only',
        'screen':page.evaluate('HonroApp.screen'),'growth':growth,'health':events}, indent=2), encoding='utf-8')


def check_tavern(page, context, args, events):
    width = page.viewport_size['width']
    enter_rest(page, args.base, args.portrait)
    scene = page.locator('.ui2-rest-view[data-ready=true][data-rest-location=rest-act1-01]')
    assert scene.count() == 1
    assert not page.locator('.rest-actions').count()
    press(page, '[data-rest-object=campfire] [data-action=camp]', args.portrait)
    assert page.locator('.armory').is_visible()
    press(page, '[data-action=maintenance-close]', args.portrait)
    settle_rest(page, args.portrait)
    assert not page.locator('.rest-person-label').count()
    press(page, '.rest-person[data-action=rest-talk]', args.portrait)
    assert page.evaluate('HonroApp.dialogue?.restClass') == 'archer'
    settle_rest(page, args.portrait)
    assert not page.locator('.rest-talk-bubble').count()
    press(page, '.rest-world-object[data-rest-object=journal] button', args.portrait)
    page.locator('.journey-overlay').wait_for()
    page.keyboard.press('Escape')
    assert not page.locator('.rest-world-object[data-rest-object=practice], [data-action=training]').count()
    assert page.evaluate("HonroApp.screen === 'rest' && !HonroApp.engine && !HonroApp.profile.honroBattle")
    assert page.locator('.rest-world-object button').evaluate_all(
        'buttons=>buttons.every(b=>{const r=b.getBoundingClientRect();return r.width>=44&&r.height>=44;})')
    shot(page, args.out, 'tavern')

    page.evaluate("window.restCanvas = document.querySelector('.ui2-rest-view canvas.tv-world3d')")
    press(page, '.rest-world-object[data-rest-object=departure] [data-action=rest-departure]', args.portrait)
    assert not page.locator('#modal [data-action=journey-enter]:visible').count()
    page.wait_for_selector('.ui2-rest-view[data-departing]')
    start = page.evaluate('performance.now()')
    assert page.evaluate('!HonroApp.engine && !HonroApp.profile.honroBattle')
    if args.skip:
        press(page, '.ui2-rest-skip', args.portrait)
        assert scene.get_attribute('data-departing') is not None, 'A tap skipped the departure'
        box = page.locator('.ui2-rest-skip').bounding_box()
        assert 0 <= box['y'] <= 24 and 0 <= width - box['x'] - box['width'] <= 24, box
        x, y = box['x'] + box['width'] / 2, box['y'] + box['height'] / 2
        if args.portrait:
            touch = context.new_cdp_session(page)
            points = [{'x': x, 'y': y}]
            touch.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': points})
            page.wait_for_timeout(350)
            touch.send('Input.dispatchTouchEvent', {'type': 'touchCancel', 'touchPoints': []})
            page.wait_for_timeout(1750)
            assert scene.get_attribute('data-departing') is not None, 'A cancelled hold skipped the departure'
            touch.detach()
        hold_departure_skip(page, args.portrait)
    else:
        page.wait_for_function("HonroApp.ui2Rest.renderer.stats().distance >= 3", timeout=600000 if args.software_ci else 60000, polling=250)
        shot(page, args.out, 'path')
        # Both the exact baseline and candidate need about 315–319 wall seconds
        # on SwiftShader because the real presentation clock caps each step.
        # Keep the same beats, clocks, input and outcome assertions; only the
        # explicitly selected software-CI runner gets a larger wait budget.
        wait_budget = 600000 if args.software_ci else 120000
        page.wait_for_function("HonroApp.ui2Rest.renderer.stats().frame?.beats?.lantern === 0", timeout=wait_budget, polling=250)
        page.wait_for_function("HonroApp.ui2Rest.renderer.stats().frame?.beats?.ready === 1", timeout=wait_budget, polling=250)
        shot(page, args.out, 'low-ready')
        page.wait_for_function("HonroApp.screen==='battle'", timeout=420000, polling=250)
    mounted = page.evaluate('performance.now()')
    page.wait_for_function("HonroApp.screen==='battle' && HonroApp.scene?.worldStats?.frame>=1 && !HonroApp.sceneEntry && HonroApp.profile.honroBattle", timeout=60000)
    outcome = page.evaluate("""start => {
      const e=HonroApp.engine;
      return {round:e.b.round,stage:e.b.honroStage,foot:e.actorWorld(e.active),
        sameCanvas:restCanvas===document.querySelector('.battle canvas.tv-world3d'),
        savedSession:HonroApp.profile.honroBattle?.session===e.b.session&&
          HonroProfileStore.validTurn(HonroApp.profile.honroBattle)&&
          HonroProfileStore.create().initial.honroBattle?.session===e.b.session,
        elapsedMs:Math.round(performance.now()-start),revision:e.b.tvElevationRevision};
    }""", start)
    assert page.evaluate("HonroApp.engine.b.tvCteCampaign === 'cte-act1'")
    assert outcome['round'] == 1 and outcome['stage'] == 1 and outcome['sameCanvas'] and outcome['savedSession'], outcome
    assert abs(outcome['foot']['x'] - 11.2) < .03 and abs(outcome['foot']['y'] - 46.8) < .03, outcome
    shot(page, args.out, 'entry')
    for _ in range(16):
        if not page.evaluate('!!HonroApp.dialogue'):
            break
        next_line = page.locator('[data-action=dialogue-next]:visible:enabled,.ui1-cinematic-actions button:visible:enabled').last
        (next_line.tap if args.portrait else next_line.click)(timeout=20000)
    page.wait_for_function('HonroApp.canInput() && performance.now()>=(HonroApp.journeyInputAfter||0)')
    press(page, '#objective-text', args.portrait)
    page.locator('#modal .battle-help-dialog').wait_for(timeout=10000)
    record_health(page, events)
    outcome.update(viewport=page.viewport_size, skipped=args.skip, mountMs=round(mounted-start), health=events)
    (args.out / 'flow.json').write_text(json.dumps(outcome, indent=2) + '\n', encoding='utf-8')
    print(outcome, flush=True)


def failure_diagnostics(page, events, responses, attempt):
    try:
        state = page.evaluate("""() => ({
          screen: window.HonroApp?.screen,
          dss: document.querySelector('.title-dss')?.dataset.dssState,
          distance: window.HonroApp?.ui2Rest?.renderer?.stats()?.distance,
          departure: (() => {
            const s = window.HonroApp?.ui2Rest?.renderer?.stats();
            return s && {frames:s.frames,quality:s.drawQuality,elapsed:s.frame?.elapsed,
              frameMs:s.frame?.frameMs,timelineStepMs:s.frame?.timelineStepMs,beats:s.frame?.beats};
          })(),
          notice: document.querySelector('#notice:not([hidden])')?.textContent,
          marks: performance.getEntriesByType('mark').map(x=>[x.name,Math.round(x.startTime)])
        })""")
    except PlaywrightError as error:
        state = {'unavailable': str(error)}
    return {'attempt': attempt, 'state': state, 'httpErrors': responses, 'health': events}


def run(browser, args):
    width, height = (390, 844) if args.portrait else (960, 640)
    transient_statuses = {408, 429, 500, 502, 503, 504}
    for attempt in (1, 2):
        context = browser.new_context(viewport={'width': width, 'height': height},
            has_touch=args.portrait, is_mobile=args.portrait,
            device_scale_factor=.45 if args.software_ci and not args.portrait else 1,
            record_video_dir=args.out if args.video else None)
        try:
            page = context.new_page()
            events, errors = watch(page), []
            page.on('response', lambda response: errors.append((response.status, response.url))
                    if response.status >= 400 else None)
            try:
                if args.boot_only:
                    check_boot(page, args, events)
                else:
                    check_tavern(page, context, args, events)
                return
            except (AssertionError, PlaywrightError):
                details = failure_diagnostics(page, events, errors, attempt)
                (args.out / f'attempt-{attempt}.json').write_text(json.dumps(details, indent=2), encoding='utf-8')
                print('::notice title=Tavern browser diagnostics::' + json.dumps(details).replace('%', '%25'), flush=True)
                if attempt == 2 or not any(status in transient_statuses and url.startswith(args.base)
                                           for status, url in errors):
                    raise
                print('Retrying the whole scenario after a public HTTP server error.', flush=True)
        finally:
            context.close()


if __name__ == '__main__':
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.environ.get('CHROMIUM'),
            args=['--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
        run(browser, args)
