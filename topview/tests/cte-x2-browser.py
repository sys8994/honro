"""Representative real editor path: face preview, commit, cancel, save/reopen."""
import os, json, tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),
        args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':1440,'height':900},accept_downloads=True)
    page.on('dialog',lambda d:d.accept())
    page.goto('http://127.0.0.1:3000/topview/editor/',wait_until='domcontentloaded')
    page.wait_for_function('!!window.HonroCteEditor',timeout=90000)
    def snap(): return page.evaluate('HonroCteEditor.snapshot()')
    def settle(): page.evaluate('()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)))')
    def click(sel):
        page.locator(sel).first.click()
        settle()
    def point(x,y,z):
        p=page.evaluate('([x,y,z])=>HonroCteEditor.screen(x,y,z)',[x,y,z])
        return p['x'],p['y']
    def preview():
        return page.evaluate('HonroCteEditor.sculpt()')
    def aim(x,y,z):
        q=point(x,y,z);page.mouse.move(*q);settle()
        page.wait_for_function('HonroCteEditor.sculpt()?.removed>0',timeout=15000)
        return q
    click('[data-cte-x2-lab]')
    base=snap()
    assert len(base['terrainBodies'])==2
    assert page.evaluate('HonroCteEditor.state().camera.free!==undefined')
    # Point at left-facing front face beside the actual tunnel opening.
    page.locator('[data-setting=sculptRadius]').fill('.5')
    q=aim(3.4,9.7,2.8)
    p=preview(); assert not p['blocked'] and p['removed']>0,p
    page.mouse.down();page.mouse.move(q[0],q[1]-8);settle()
    p=preview();assert p and not p['blocked'],p
    page.mouse.up();settle()
    a=snap()
    assert a['terrainBodies'][0]==p['candidate']
    assert a['terrainBodies'][1]==base['terrainBodies'][1]
    assert a['terrain']==base['terrain']
    page.locator('#world').focus()
    page.keyboard.press('Control+z');settle();assert snap()==base
    page.keyboard.press('Control+y');settle();assert snap()==a
    click('[data-cte-x2-pose=island]')
    page.locator('[data-setting=sculptTool]').select_option('pull')
    page.locator('[data-setting=sculptDepth]').fill('.35')
    page.locator('[data-setting=sculptRadius]').fill('.5')
    q=aim(18,7,4.6)
    p=preview();assert not p['blocked'],p
    page.mouse.down();page.mouse.move(q[0],q[1]-4);settle()
    page.keyboard.press('Escape');page.mouse.up();settle()
    assert snap()==a
    # Re-run the opposite-direction stroke and verify the committed body.
    page.mouse.move(10,10);settle()
    q=aim(18,7,4.6)
    p=preview();page.mouse.click(*q);settle()
    b=snap()
    assert b['terrainBodies'][1]==p['candidate'] and b['terrainBodies'][0]==a['terrainBodies'][0]
    def file_menu(action):
        click('#menus details:first-child summary')
        click('[data-action='+action+']')
    with tempfile.TemporaryDirectory() as td:
        with page.expect_download() as download: file_menu('export')
        saved=Path(td)/'x2.hmap.json';download.value.save_as(saved)
        assert json.loads(saved.read_text())==b
        with page.expect_file_chooser() as chooser: file_menu('import')
        chooser.value.set_files(saved)
        page.wait_for_function('!HonroCteEditor.state().dirty')
        settle();assert snap()==b
    print('X2 real browser: front-face and underside strokes, preview parity, undo/redo, cancel, save/reopen PASS')
    browser.close()
