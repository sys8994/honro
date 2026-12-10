"""One representative ENV-A2 authoring and F5 gate."""
import os,json,tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/google-chrome'),args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':1440,'height':900},accept_downloads=True)
    errors=[]
    model_responses={}
    def model_response(r):
        if '/props/cave-' in r.url and '.glb' in r.url: model_responses[r.url.split('/')[-1].split('?')[0]]=r.status
    page.on('response',model_response)
    page.on('dialog',lambda d:d.accept())
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda msg:errors.append(msg.text) if msg.type=='error' and ('shader' in msg.text.lower() or 'webglprogram' in msg.text.lower()) else None)
    page.goto('http://127.0.0.1:3000/topview/editor/',wait_until='domcontentloaded')
    page.wait_for_function('!!window.HonroCteEditor',timeout=90000)
    page.locator('#menus details').filter(has=page.locator('summary',has_text='테스트')).locator('summary').click()
    page.locator('#menus [data-action=envA2P2]').click()
    page.wait_for_function('HonroCteEditor.snapshot().mapId==="env-a2-p2-lab"',timeout=90000)
    page.locator('#palette [data-setting=regionFilter]').select_option('cave')
    assert page.locator('[data-material=limestone-dry]').count()==1
    page.locator('[data-material=rock-wet]').click()
    point=page.evaluate('HonroCteEditor.screen(32.5,9.5,0)')
    page.mouse.click(point['x'],point['y'])
    page.wait_for_function('HonroCteEditor.snapshot().terrain.visualMaterials[9*44+32]==="rock-wet"',timeout=90000)
    page.locator('#world').focus()
    page.keyboard.press('Control+z')
    page.wait_for_function('HonroCteEditor.snapshot().terrain.visualMaterials[9*44+32]==="limestone-dry"')
    page.keyboard.press('Control+Shift+z')
    page.wait_for_function('HonroCteEditor.snapshot().terrain.visualMaterials[9*44+32]==="rock-wet"')
    after=page.evaluate('HonroCteEditor.snapshot()')
    page.locator('#menus details:first-child summary').click()
    with page.expect_download() as dl: page.locator('#menus [data-action=export]').click()
    with tempfile.TemporaryDirectory() as tmp:
        path=Path(tmp)/'env-a2.hmap.json'
        dl.value.save_as(path)
        assert json.loads(path.read_text(encoding='utf-8-sig'))==after
        page.locator('#map-file').set_input_files(str(path))
        page.wait_for_function('HonroCteEditor.snapshot().terrain.visualMaterials[9*44+32]==="rock-wet"')
        assert page.evaluate('HonroCteEditor.snapshot()')==after
    page.locator('#world').focus()
    page.keyboard.press('F5')
    page.wait_for_function('document.querySelector("#play-status").textContent==="실제 전투"',timeout=180000)
    assert not errors,errors
    for model in ['cave-stone-house.glb','cave-lean-house.glb','cave-oil-lamp.glb']:
        assert model_responses.get(model)==200,model_responses
    assert not page.evaluate('HonroCteEditor.state().issues')
    print('ENV-A2 mixed specimen, actual paint, undo/redo, HMAP export/reopen, F5 ready, shader errors: PASS',flush=True)
    browser.close()
