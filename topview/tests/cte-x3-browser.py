"""One Chromium session: representative X3 lab load/section/F5; no screenshots."""
import os, json, tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/google-chrome'),
        args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':1440,'height':900},accept_downloads=True)
    page.on('dialog',lambda d:d.accept())
    root=os.environ.get('HONRO_X3_PUBLIC_ROOT','http://127.0.0.1:3000/').rstrip('/')+'/'
    page.goto(root+'topview/editor/',wait_until='domcontentloaded')
    page.wait_for_function('!!window.HonroCteEditor',timeout=90000)
    public=bool(os.environ.get('HONRO_X3_PUBLIC_ROOT'))
    for lab in (('cave',) if public else ('cave','floating','mixed')):
        button=page.locator('[data-action=x3'+lab.title()+']')
        if not button.is_visible():
            page.locator('summary').filter(has_text='테스트').first.click()
        button.click()
        page.wait_for_function('(lab)=>HonroCteEditor.snapshot().mapId==="cte-x3-"+lab+"-lab"',arg=lab)
        assert not page.evaluate('HonroCteEditor.state().issues'),page.evaluate('HonroCteEditor.state().issues')
        before=page.evaluate('HonroCteEditor.snapshot()')
        section=page.locator('[data-setting=sectionEnabled]')
        if section.count() and not section.is_visible(): section.locator('xpath=ancestor::details[1]/summary').first.click()
        section.check()
        page.locator('[data-setting=sectionZ]').fill('2')
        assert page.evaluate('HonroCteEditor.snapshot()')==before
        page.locator('[data-setting=sectionEnabled]').uncheck()
        page.locator('#world').focus()
        page.keyboard.press('F5')
        page.wait_for_function('document.querySelector("#play-status").textContent==="실제 전투"',timeout=120000)
        print('X3 actual browser F5 ready:',lab,flush=True)
        page.locator('[data-action=closePlay]').click()
        page.wait_for_function('document.querySelector("#playtest").hidden')
    if public:
        browser.close()
        raise SystemExit(0)
    # Exercise the normal editor (not a lab recipe or a debug write API).
    # Import an ordinary, dry, unsculpted heightmap through the file picker.
    raw=page.evaluate("""async()=> {
        const {createMap}=await import(new URL('./terrain-edit.mjs',location.href).href);
        return JSON.stringify(createMap({id:'cte-x3-gui-dry',title:'GUI QA',width:16,height:16,cellMeters:1,initialHeight:0,material:'grass'}));
    }""")
    page.locator('#map-file').set_input_files({'name':'gui.hmap.json','mimeType':'application/json','buffer':raw.encode()})
    page.wait_for_function('HonroCteEditor.snapshot().mapId==="cte-x3-gui-dry"')
    page.locator('[data-cte-x2-mode]').click()
    page.locator('[data-setting=sculptTool]').select_option('region')
    page.locator('[data-setting=sculptRadius]').fill('1')
    page.locator('[data-setting=sculptRadius]').press('Tab')
    def center():
        return page.evaluate('HonroCteEditor.screen(8.5,8.5,0)')
    def mouse_at():
        p=center()
        page.mouse.move(p['x'],p['y'])
        return p
    p=mouse_at()
    page.wait_for_function('!!HonroCteEditor.sculpt()?.candidate?.cells')
    region=page.evaluate('HonroCteEditor.sculpt().candidate')
    page.mouse.click(p['x'],p['y'])
    page.wait_for_function('!!HonroCteEditor.snapshot().terrain.volumeSculpt')
    assert page.evaluate('HonroCteEditor.snapshot().terrain.volumeSculpt')==region
    page.locator('[data-setting=sculptTool]').select_option('push')
    page.locator('[data-setting=sculptThrough]').check()
    page.locator('[data-setting=sculptRadius]').fill('1.2')
    page.locator('[data-setting=sculptRadius]').press('Tab')
    page.locator('[data-setting=sculptDepth]').fill('1.5')
    page.locator('[data-setting=sculptDepth]').press('Tab')
    p=mouse_at()
    page.wait_for_function('HonroCteEditor.sculpt()?.added>0&&HonroCteEditor.sculpt()?.removed>0')
    preview=page.evaluate('HonroCteEditor.sculpt().candidate')
    page.mouse.down()
    page.mouse.up()
    page.wait_for_function('HonroCteEditor.snapshot().terrain.volumeSculpt.ops.length===1')
    assert page.evaluate('HonroCteEditor.snapshot().terrain.volumeSculpt')==preview
    assert not page.evaluate('HonroCteEditor.state().issues')
    page.keyboard.press('Control+z')
    page.wait_for_function('HonroCteEditor.snapshot().terrain.volumeSculpt.ops.length===0')
    page.keyboard.press('Control+Shift+z')
    page.wait_for_function('HonroCteEditor.snapshot().terrain.volumeSculpt.ops.length===1')
    assert page.evaluate('HonroCteEditor.snapshot().terrain.volumeSculpt')==preview
    # Cancel a real brush stroke, then exercise actual JSON export/import.
    before=page.evaluate('HonroCteEditor.snapshot()')
    p=mouse_at()
    page.mouse.down()
    page.keyboard.press('Escape')
    page.mouse.up()
    assert page.evaluate('HonroCteEditor.snapshot()')==before
    page.locator('[data-cte-x2-mode]').click()
    assert page.evaluate('HonroCteEditor.state().mode')!='sculpt'
    page.locator('#menus details:first-child summary').click()
    with page.expect_download() as dl:
        page.locator('[data-action=export]').click()
    with tempfile.TemporaryDirectory() as tmp:
        path=Path(tmp)/'roundtrip.hmap.json'
        dl.value.save_as(path)
        assert json.loads(path.read_text(encoding='utf-8-sig'))==before
        page.locator('#map-file').set_input_files(str(path))
        page.wait_for_function('HonroCteEditor.snapshot().terrain.volumeSculpt.ops.length===1')
        assert page.evaluate('HonroCteEditor.snapshot()')==before
    print('X3 actual GUI region, brush preview/commit, undo/redo, cancel, export/import, Height Map mode: PASS',flush=True)
    browser.close()
