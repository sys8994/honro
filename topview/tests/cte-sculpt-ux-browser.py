"""Representative public editor input regression; no screenshots or game playthrough."""
import os, json, math, tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright

with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/google-chrome'),
        args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':1440,'height':900},accept_downloads=True)
    page.on('dialog',lambda d:d.accept())
    errors=[]
    page.on('pageerror',lambda e:errors.append(str(e)))
    root=os.environ.get('HONRO_SCULPT_PUBLIC_ROOT','http://127.0.0.1:3000/').rstrip('/')+'/'
    page.goto(root+'topview/editor/',wait_until='domcontentloaded')
    page.wait_for_function('!!window.HonroCteEditor',timeout=90000)
    def snap(): return page.evaluate('HonroCteEditor.snapshot()')
    def state(): return page.evaluate('HonroCteEditor.state()')
    def point(x,y,z):
        p=page.evaluate('([x,y,z])=>HonroCteEditor.screen(x,y,z)',[x,y,z])
        return p['x'],p['y']
    def settle(): page.evaluate('()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)))')
    def click(sel): page.locator(sel).first.click();settle()
    def key(k): page.locator('#world').focus();page.keyboard.press(k);settle()
    def field(k,v):
        loc=page.locator('[data-setting='+k+']')
        loc.fill(str(v));loc.press('Tab')
    def drag(a,b,button='left'):
        page.mouse.move(*a);page.mouse.down(button=button)
        page.mouse.move(*b,steps=8);page.mouse.up(button=button);settle()
    raw=page.evaluate("""async()=> {
        const {createMap}=await import(new URL('./terrain-edit.mjs',location.href).href);
        return JSON.stringify(createMap({id:'cte-sculpt-ux-qa',title:'Sculpt QA',width:32,height:32,cellMeters:1,initialHeight:0,material:'grass'}));
    }""")
    page.locator('#map-file').set_input_files({'name':'sculpt.hmap.json','mimeType':'application/json','buffer':raw.encode()})
    page.wait_for_function('HonroCteEditor.snapshot().mapId==="cte-sculpt-ux-qa"')
    before=snap()
    # Check that right mouse really grabs the scene in normal mode.
    p=point(16,16,0);drag(p,(p[0]+45,p[1]+25),'right')
    q=point(16,16,0)
    assert q[0]>p[0]+20 and q[1]>p[1]+10,(p,q)
    print('Normal mode pan direction PASS',flush=True)
    click('#quick-tools [data-action=resetCamera]')
    click('[data-cte-x2-mode]')
    p=point(16,16,0);cam=state()['camera']['free']
    drag(p,(p[0]+45,p[1]+25),'right')
    q=point(16,16,0);after_cam=state()['camera']['free']
    assert abs(q[0]-p[0]-45)<6 and abs(q[1]-p[1]-25)<6,(p,q)
    assert all(abs(a-b)<1e-8 for a,b in zip(cam['direction'].values(),after_cam['direction'].values()))
    drag(q,(q[0]+15,q[1]+10),'middle')
    assert state()['camera']['free']['direction']!=after_cam['direction']
    print('Free camera grab pan and middle drag rotation PASS',flush=True)
    click('#quick-tools [data-action=resetCamera]')
    page.locator('[data-setting=sculptTool]').select_option('pull')
    field('sculptRadius',1);field('sculptDepth',.6)
    a=point(12.5,16.5,0);b=point(19.5,16.5,0)
    page.mouse.move(*a)
    page.wait_for_function('HonroCteEditor.sculptBrush()?.valid&&HonroCteEditor.sculpt()?.ground')
    assert page.evaluate('HonroCteEditor.sculptBrush().visible')
    key(']')
    page.wait_for_function('HonroCteEditor.sculptBrush()?.radius===1.5')
    key('[')
    drag(a,b)
    page.wait_for_function('HonroCteEditor.snapshot().terrain.heights.some(z=>z>0)')
    raised=snap()
    page.wait_for_function('HonroCteEditor.sculptBrush()?.visible')
    assert raised['terrain']['materials']==before['terrain']['materials']
    assert not raised['terrain'].get('volumeSculpt')
    w=raised['grid']['width']+1
    for x in (12,19):
        assert any(raised['terrain']['heights'][y*w+i]>0 for y in range(13,20) for i in range(x-2,x+3)),x
    key('Control+z')
    page.wait_for_function('(s)=>JSON.stringify(HonroCteEditor.snapshot())===JSON.stringify(s)',arg=before)
    key('Control+Shift+z')
    page.wait_for_function('(s)=>JSON.stringify(HonroCteEditor.snapshot())===JSON.stringify(s)',arg=raised)
    # Direct single-click lower and Escape rollback.
    page.locator('[data-setting=sculptTool]').select_option('push')
    p=point(24.5,16.5,0);page.mouse.click(*p);settle()
    page.wait_for_function('HonroCteEditor.snapshot().terrain.heights.some(z=>z<0)')
    lowered=snap()
    p=point(24.5,22.5,0);page.mouse.move(*p);page.mouse.down();page.mouse.move(p[0]+15,p[1],steps=4)
    page.keyboard.press('Escape');page.mouse.up();settle()
    assert snap()==lowered
    print('Ground cursor/radius, direct raise/lower, continuous stroke and history PASS',flush=True)
    # Real X2 face stroke on the built-in closed body, separate from the heightfield.
    page.locator('#menus details').filter(has=page.locator('summary',has_text='테스트')).locator('summary').click()
    click('#menus [data-action=x2Lab]')
    page.wait_for_function('HonroCteEditor.snapshot().mapId==="cte-x2-sculpt-lab"')
    body_before=snap()
    field('sculptRadius',.5);field('sculptDepth',.6)
    page.locator('[data-setting=sculptTool]').select_option('push')
    a=point(3.4,9.65,1.5);b=point(3.4,9.65,4.1)
    page.mouse.move(*a)
    page.wait_for_function('HonroCteEditor.sculptBrush()?.valid&&HonroCteEditor.sculpt()?.removed>0',timeout=30000)
    drag(a,b)
    page.wait_for_function('(n)=>HonroCteEditor.snapshot().terrainBodies[0].ops.length>n+1',arg=len(body_before['terrainBodies'][0]['ops']),timeout=90000)
    after=snap()
    assert after['terrainBodies'][1]==body_before['terrainBodies'][1]
    assert after['terrain']==body_before['terrain']
    print('Closed body: multiple actual sculpt operations, other body and heightmap preserved',flush=True)
    key('Control+z')
    page.wait_for_function('(s)=>JSON.stringify(HonroCteEditor.snapshot())===JSON.stringify(s)',arg=body_before)
    key('Control+Shift+z')
    page.wait_for_function('(s)=>JSON.stringify(HonroCteEditor.snapshot())===JSON.stringify(s)',arg=after)
    click('[data-cte-x2-mode]')
    click('#menus details:first-child summary')
    with page.expect_download() as dl: click('#menus [data-action=export]')
    with tempfile.TemporaryDirectory() as tmp:
        path=Path(tmp)/'stroke.hmap.json';dl.value.save_as(path)
        assert json.loads(path.read_text(encoding='utf-8-sig'))==after
        page.locator('#map-file').set_input_files(str(path))
        # serializeCteMap recursively sorts keys. Wait for actual import, then
        # compare the full parsed object, not insertion-order JSON strings.
        page.wait_for_function('(name)=>document.querySelector("#notice").textContent===name+" 열림"',arg=path.name)
        assert snap()==after, 'saved source differs after import'
    assert not errors,errors
    assert not state()['issues'],state()['issues']
    print('Sculpt UX: normal/free grab pan, rotate, brush cursor/size, ground click/drag/material, volume drag, undo/redo/cancel/save PASS',flush=True)
    browser.close()
