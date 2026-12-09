"""Focused X1 test through the actual editor DOM and pointer handlers."""
import os
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),
        args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':1440,'height':900},accept_downloads=True)
    page.on('dialog',lambda dialog: dialog.accept())
    page.goto('http://127.0.0.1:3000/topview/editor/',wait_until='domcontentloaded')
    page.wait_for_function('!!window.HonroCteEditor',timeout=90000)
    def snap(): return page.evaluate('HonroCteEditor.snapshot()')
    def settle(): page.evaluate('()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)))')
    def click(sel):
        page.locator(sel).first.click()
        settle()
    click('summary:text-is("CTE-X1 암반 비교")')
    click('[data-cte-x1-lab]')
    base=snap()
    assert base['grid']['width']==14
    click('[data-cte-x1-toggle]')
    assert snap()['terrain']['surfaceProfile']['kind']
    assert not page.evaluate('HonroCteEditor.state().issues')
    click('[data-cte-x1-toggle]')
    assert snap()==base
    # Current master has a single game camera; use its real projection.
    click('#quick-tools [data-action=fit]')
    if not page.locator('[data-tool=raise]').first.is_visible():
        click('[data-tool-group=sculpt]')
    click('[data-tool=raise]')
    slider=page.locator('[data-setting=randomness]')
    assert slider.input_value()=='0'
    slider.press('End')
    settle()
    assert slider.input_value()=='100'
    assert page.locator('#cte-x1-randomness-value').inner_text()=='100%'
    click('#brush-menu summary')
    click('[data-size="3"]')
    before=snap()
    p=page.evaluate('HonroCteEditor.screen(6.5,4.5,.65)')
    assert page.evaluate('([x,y])=>!!HonroCteEditor.pick(x,y)',[p['x'],p['y']])
    page.mouse.click(p['x'],p['y'])
    settle()
    after=snap()
    assert after['terrain']['heights']!=before['terrain']['heights']
    assert after['authoring']['cteX1LastStroke']['randomness']==100
    page.locator('#world').focus()
    page.keyboard.press('Control+z');settle()
    assert snap()==before
    page.keyboard.press('Control+y');settle()
    assert snap()==after
    print('X1 browser: actual DOM control, scratch profile A/B, height stroke and undo/redo PASS')
    browser.close()
