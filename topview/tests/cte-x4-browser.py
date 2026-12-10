"""X4 technical GUI smoke; no game stage or AI tests."""
import os,json,tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/google-chrome'),args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':1440,'height':900},accept_downloads=True)
    page.on('dialog',lambda d:d.accept())
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    root=os.environ.get('HONRO_X4_PUBLIC_ROOT','http://127.0.0.1:3000/').rstrip('/')+'/'
    page.goto(root+'topview/editor/',wait_until='domcontentloaded')
    page.wait_for_function('!!window.HonroCteEditor',timeout=90000)
    page.locator('#menus details:first-child summary').click()
    page.locator('#menus [data-action=new]').click()
    page.locator('[name=mapType][value=floating]').check()
    page.locator('[name=volumePreset]').select_option('central-island')
    page.locator('[name=volumeSeed]').fill('1701')
    page.locator('[data-dialog-preview=new-map]').click()
    page.locator('#dialog-confirm').click()
    page.wait_for_function('HonroCteEditor.snapshot().authoring?.terrainPreset?.preset==="central-island"',timeout=90000)
    before=page.evaluate('HonroCteEditor.snapshot()')
    assert len(before['terrainBodies'])==1 and all(before['terrain']['voidMask'])
    assert not before['entities']
    page.locator('[data-cte-x4-bodies]').click()
    page.locator('[name=operation]').select_option('transform')
    page.locator('[name=dz]').fill('5')
    page.locator('[name=scale]').fill('0.8')
    page.locator('#dialog-confirm').click()
    page.wait_for_function('HonroCteEditor.snapshot().terrainBodies[0].transform?.offset[2]===5')
    after=page.evaluate('HonroCteEditor.snapshot()')
    page.locator('#world').focus()
    page.keyboard.press('Control+z')
    page.wait_for_function('!HonroCteEditor.snapshot().terrainBodies[0].transform')
    page.keyboard.press('Control+Shift+z')
    page.wait_for_function('HonroCteEditor.snapshot().terrainBodies[0].transform?.offset[2]===5')
    assert page.evaluate('HonroCteEditor.snapshot()')==after
    page.locator('#menus details:first-child summary').click()
    with page.expect_download() as dl:
        page.locator('#menus [data-action=export]').click()
    with tempfile.TemporaryDirectory() as tmp:
        path=Path(tmp)/'roundtrip.hmap.json'
        dl.value.save_as(path)
        assert json.loads(path.read_text(encoding='utf-8-sig'))==after
        page.locator('#map-file').set_input_files(str(path))
        page.wait_for_function('HonroCteEditor.snapshot().terrainBodies[0].transform?.offset[2]===5')
        assert page.evaluate('HonroCteEditor.snapshot()')==after
    assert not page.evaluate('HonroCteEditor.state().issues')
    assert not errors,errors
    print('X4 actual GUI floating preset, 3D preview, transform, undo/redo, export/reopen: PASS',flush=True)
    page.locator('#menus details:first-child summary').click()
    page.locator('#menus [data-action=new]').click()
    page.locator('[name=mapType][value=cave]').check()
    page.locator('[name=volumePreset]').select_option('pillar-cavern')
    page.locator('[name=volumeSeed]').fill('1701')
    page.locator('[data-dialog-reroll]').click()
    seed=int(page.locator('[name=volumeSeed]').input_value())
    assert seed!=1701
    page.locator('[data-dialog-preview=cave-section]').click()
    page.locator('#dialog-confirm').click()
    page.wait_for_function('HonroCteEditor.snapshot().authoring?.terrainPreset?.preset==="pillar-cavern"')
    assert page.evaluate('HonroCteEditor.snapshot().authoring.terrainPreset.seed')==seed
    page.locator('[data-cte-x4-interior]').click()
    assert page.evaluate('HonroCteEditor.state().mode')=='sculpt'
    assert not page.evaluate('HonroCteEditor.state().issues')
    page.locator('[data-cte-x2-mode]').click()
    page.locator('#menus details:first-child summary').click()
    page.locator('#menus [data-action=new]').click()
    page.locator('[name=mapType][value=floating]').check()
    page.locator('[name=volumePreset]').select_option('empty')
    page.locator('[data-dialog-preview=new-map]').click()
    page.locator('#dialog-confirm').click()
    page.wait_for_function('HonroCteEditor.snapshot().authoring?.terrainPreset?.preset==="empty"')
    assert page.evaluate('HonroCteEditor.snapshot().terrainBodies.length===0')
    assert not page.evaluate('HonroCteEditor.state().issues')
    assert not errors,errors
    print('X4 actual GUI cave reroll/section/interior and empty preview/create: PASS',flush=True)
    browser.close()
