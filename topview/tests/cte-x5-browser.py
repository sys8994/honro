"""X5 representative technical authoring flows, no game or route validation."""
import os,json,tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/google-chrome'),args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':1440,'height':900},accept_downloads=True)
    page.on('dialog',lambda d:d.accept())
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    root=os.environ.get('HONRO_X5_PUBLIC_ROOT','http://127.0.0.1:3000/').rstrip('/')+'/'
    page.goto(root+'topview/editor/',wait_until='domcontentloaded')
    page.wait_for_function('!!window.HonroCteEditor',timeout=90000)
    def newmap():
        page.locator('#menus details:first-child summary').click()
        page.locator('#menus [data-action=new]').click()
    newmap()
    page.locator('[name=startTerrain][value=preset]').check()
    page.locator('[name=preset][value=ridged]').check()
    page.locator('#dialog-confirm').click()
    page.wait_for_function('HonroCteEditor.snapshot().authoring?.randomSurface?.preset==="ridged"')
    general=page.evaluate('HonroCteEditor.snapshot()')
    page.locator('[data-mode=paint]').click()
    page.locator('[data-tool-group=sculpt]').first.click()
    page.locator('[data-tool=raise]').first.click()
    point=page.evaluate("""()=>{const m=HonroCteEditor.snapshot(),x=50,y=50,z=m.terrain.heights[y*(m.grid.width+1)+x];return HonroCteEditor.screen(x,y,z)}""")
    page.mouse.click(point['x'],point['y'])
    page.wait_for_function('(heights)=>HonroCteEditor.snapshot().terrain.heights.some((z,i)=>z!==heights[i])',arg=general['terrain']['heights'])
    page.locator('#menus details').filter(has=page.locator('summary',has_text='테스트')).locator('summary').click()
    page.locator('#menus [data-action=x1Lab]').click()
    page.wait_for_function('HonroCteEditor.snapshot().mapId.includes("cte-x1")')
    page.locator('[data-mode=select]').click()
    points=page.evaluate("""()=>{const m=HonroCteEditor.snapshot(),w=m.grid.width+1,h=m.terrain.heights;return [[3,3],[10,6]].map(([x,y])=>HonroCteEditor.screen(x+.5,y+.5,(h[y*w+x]+h[(y+1)*w+x]+h[y*w+x+1]+h[(y+1)*w+x+1])/4))}""")
    page.mouse.move(points[0]['x'],points[0]['y'])
    page.mouse.down()
    page.mouse.move(points[1]['x'],points[1]['y'],steps=8)
    page.mouse.up()
    page.locator('#palette [data-setting=heightSurfaceKind]').select_option('vertical-joints')
    page.wait_for_function('HonroCteEditor.snapshot().terrain.surfaceProfile?.kind==="vertical-joints"')
    page.locator('#palette [data-setting=heightSurfaceKind]').select_option('none')
    page.wait_for_function('!HonroCteEditor.snapshot().terrain.surfaceProfile')
    newmap()
    page.locator('[name=mapType][value=floating]').check()
    page.locator('[name=volumePreset]').select_option('central-island')
    assert not page.locator('[name=volumeDensity]').is_visible()
    page.locator('#volume-advanced summary').click()
    page.locator('[name=volumeSeed]').fill('1701')
    page.locator('[data-dialog-preview=new-map]').click()
    page.locator('#dialog-confirm').click()
    page.wait_for_function('HonroCteEditor.snapshot().authoring?.terrainPreset?.preset==="central-island"',timeout=90000)
    before=page.evaluate('HonroCteEditor.snapshot()')
    assert before['terrain']['surfaceSeed']==1701
    assert before['terrainBodies'][0]['base']['shape']=='island'
    assert not page.locator('#palette [data-cte-x2-lab]').count()
    page.locator('[data-mode=select]').click()
    point=page.evaluate("""()=>{const b=HonroCteEditor.snapshot().terrainBodies[0].base;
      for(const z of [b.center[2]+b.half[2],b.center[2],b.center[2]-b.half[2]*.4])for(const dx of [0,-.15,.15])for(const dy of [0,-.15,.15]){
        const p=HonroCteEditor.screen(b.center[0]+b.half[0]*dx,b.center[1]+b.half[1]*dy,z);
        if(HonroCteEditor.pick(p.x,p.y,{inspect:false})?.kind==='terrainBody')return p;
      }}""")
    assert point
    page.mouse.click(point['x'],point['y'])
    page.wait_for_function('HonroCteEditor.state().selection.length===1')
    form=page.locator('#inspector-body form')
    z=float(form.locator('[name=z]').input_value())
    form.locator('[name=z]').fill(str(z+5))
    form.locator('[name=scale]').fill('0.8')
    form.locator('button[type=submit]').click()
    page.wait_for_function('HonroCteEditor.snapshot().terrainBodies[0].transform?.offset[2]===5')
    after=page.evaluate('HonroCteEditor.snapshot()')
    page.locator('#world').focus()
    page.keyboard.press('Control+z')
    page.wait_for_function('!HonroCteEditor.snapshot().terrainBodies[0].transform')
    page.keyboard.press('Control+Shift+z')
    page.wait_for_function('HonroCteEditor.snapshot().terrainBodies[0].transform?.offset[2]===5')
    assert page.evaluate('HonroCteEditor.snapshot()')==after
    page.locator('[data-action=duplicateTerrainBody]').click()
    page.wait_for_function('HonroCteEditor.snapshot().terrainBodies.length===2')
    page.locator('#world').focus()
    page.keyboard.press('Control+z')
    page.wait_for_function('HonroCteEditor.snapshot().terrainBodies.length===1')
    page.locator('[data-cte-x2-mode]').click()
    page.locator('[data-setting=sculptTool]').select_option('smooth')
    assert not page.locator('[data-setting=sculptProfileDirection]').count()
    assert not page.locator('[data-setting=sculptPlaneZ]').count()
    old=page.locator('[data-setting=sculptRadius]').input_value()
    page.locator('#world').focus()
    page.keyboard.press(']')
    assert page.locator('[data-setting=sculptRadius]').input_value()!=old
    page.locator('[data-cte-x2-mode]').click()
    page.locator('#menus details:first-child summary').click()
    with page.expect_download() as dl: page.locator('#menus [data-action=export]').click()
    with tempfile.TemporaryDirectory() as tmp:
        path=Path(tmp)/'roundtrip.hmap.json'
        dl.value.save_as(path)
        assert json.loads(path.read_text(encoding='utf-8-sig'))==after
        page.locator('#map-file').set_input_files(str(path))
        page.wait_for_function('HonroCteEditor.snapshot().terrainBodies[0].transform?.offset[2]===5')
        assert page.evaluate('HonroCteEditor.snapshot()')==after
    newmap()
    page.locator('[name=mapType][value=cave]').check()
    page.locator('[name=volumePreset]').select_option('pillar-cavern')
    page.locator('[data-dialog-preview=cave-section]').click()
    page.locator('#dialog-confirm').click()
    page.wait_for_function('HonroCteEditor.snapshot().authoring?.terrainPreset?.preset==="pillar-cavern"')
    page.locator('#palette details').filter(has_text='보기 · 단면').locator('summary').click()
    page.locator('[data-cte-x4-interior]').click()
    # Current master separates the interior viewing camera from editing mode.
    assert page.evaluate('!!HonroCteEditor.state().camera.free')
    assert page.locator('[data-cte-x4-interior]').get_attribute('aria-pressed')=='true'
    assert not errors,errors
    assert not page.evaluate('HonroCteEditor.state().issues')
    print('X5 general preset, height sculpt, profile apply/remove, floating selection, transform, duplicate, undo/redo, brush UI, save/reopen, cave view: PASS',flush=True)
    browser.close()
