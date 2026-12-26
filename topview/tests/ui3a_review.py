"""Shared steps of the browser reviews: title, tavern, camp window and departure."""
from playwright.sync_api import sync_playwright

from ui2_review import record_health, watch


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


def open_camp(page, touch=False):
    press(page, '.rest-screen [data-action=camp]', touch)
    page.wait_for_selector('.armory')


def tab(page, name, touch=False):
    press(page, f'#maintenance-tab-{name}', touch)
