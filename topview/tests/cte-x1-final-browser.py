"""X1 final: focused real editor interactions and two same-camera captures."""
import os, json, tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright

base=os.environ.get('X1_BASE','http://127.0.0.1:3000/')
out=Path(os.environ.get('X1_OUT','/tmp/cte-x1-final'))
out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/google-chrome'),
        args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':1440,'height':900},accept_downloads=True)
    page.on('dialog',lambda d:d.accept())
    page.goto(base+'topview/editor/',wait_until='domcontentloaded')
    page.wait_for_function('!!window.HonroCteEditor',timeout=90000)
    def snap(): return page.evaluate('HonroCteEditor.snapshot()')
    def state(): return page.evaluate('HonroCteEditor.state()')
    def settle(): page.evaluate('()=>new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)))')
    def click(sel):
        page.locator(sel).first.click()
        settle()
    def key(s):
        page.locator('#world').focus()
        page.keyboard.press(s)
        settle()
    def xy(x,y):
        p=page.evaluate('([x,y])=>HonroCteEditor.screen(x,y)',[x,y])
        return p['x'],p['y']
    def at(x,y):
        page.mouse.click(*xy(x,y))
        settle()
    def parity(label):
        result=page.evaluate("""async ()=>{
          const E=HonroCteEditor,s=E.snapshot(),u=new URL('./',location.href);
          const {buildCtePacket}=await import(new URL('../src/cte/map.mjs',u));
          const {buildWorldCollision}=await import(new URL('../src/world3d-collision.mjs',u));
          const catalog=await fetch(new URL('../editable/terrain/doodads.json',u)).then(r=>r.json());
          const p=buildCtePacket(s,catalog,{draft:true}),c=buildWorldCollision(p);
          let max=0,mismatches=0;
          for(let y=3.2;y<7;y+=.63)for(let x=3.2;x<11;x+=.61){
            const a=c.support(x,y,Infinity,f=>f.kind==='ground');
            const screen=E.screen(x,y,a.z);
            const b=E.pick(screen.x,screen.y,{surface:'ground',inspect:false});
            if(!b){mismatches++;continue;}
            max=Math.max(max,Math.hypot(x-b.x,y-b.y,a.z-b.z));
          }
          const placement=p.placements.every(row=>{const a=E.placement(row.id);
            return a&&Math.abs(a.z-row.z)<1e-7&&a.x===row.x&&a.y===row.y;});
          return {max,mismatches,placement,stats:p.cte.surfaceProfileStats,issues:p.diagnostics};
        }""")
        assert result['mismatches']==0 and result['max']<1e-4 and result['placement'],(label,result)
        assert not result['issues'],(label,result)
        print('X1 editor parity',label,json.dumps(result),flush=True)
        return result
    click('summary:text-is("CTE-X1 암반 비교")')
    click('[data-cte-x1-lab]')
    click('#quick-tools [data-action=fit]')
    page.mouse.move(10,10);settle()
    page.wait_for_timeout(600)
    page.locator('#world').screenshot(path=out/'legacy.png')
    before=snap()
    click('[data-cte-x1-toggle]')
    page.mouse.move(10,10);settle()
    page.wait_for_timeout(600)
    page.locator('#world').screenshot(path=out/'x1.png')
    baseline=parity('profile on')['stats']['eligibleCells']
    assert baseline==32
    # Real brush: same horizontal screen segment, sparse vs dense pointer events.
    click('[data-tool-group=sculpt]')
    click('[data-tool=raise]')
    page.locator('[data-setting=randomness]').press('End')
    page.locator('[data-setting=amount]').fill('0.05')
    start,end=xy(4.5,4.5),xy(9.5,4.5)
    def stroke(steps,cancel=False):
        page.mouse.move(*start);page.mouse.down()
        page.mouse.move(*end,steps=steps)
        if cancel: page.keyboard.press('Escape')
        page.mouse.up();settle()
    original=snap()
    stroke(1);sparse=snap()
    assert sparse['terrain']['heights']!=original['terrain']['heights']
    key('Control+z');assert snap()==original
    stroke(17);dense=snap()
    assert sparse==dense,'same straight drag must not depend on pointer event frequency'
    key('Control+z');assert snap()==original
    stroke(7,True);assert snap()==original,'Escape must restore the stroke snapshot'
    print('X1 drag frequency / cancel PASS',flush=True)
    # Actual placement and inspector edits trigger the existing row queue.
    click('[data-layer=doodads]')
    click('[data-asset=rock_small]')
    at(4.5,4.5)
    row=snap()['entities'][-1]
    assert parity('prop added')['stats']['eligibleCells']<baseline
    key('Enter')
    page.locator('#inspector [name=x]').fill('9.5')
    page.locator('#inspector [name=y]').fill('5.5')
    click('#inspector button[type=submit]')
    parity('prop moved')
    key('Delete')
    assert not snap()['entities']
    assert parity('prop deleted')['stats']['eligibleCells']==baseline
    key('Control+z')
    parity('prop deletion undo')
    key('Control+y')
    assert parity('prop deletion redo')['stats']['eligibleCells']==baseline
    click('[data-layer=units]')
    if not page.locator('[data-asset=lookout]').first.is_visible():
        page.locator('#asset-category').select_option('building')
    click('[data-asset=lookout]')
    at(4.5,4.5)
    assert parity('building added')['stats']['eligibleCells']<baseline
    key('Enter')
    page.locator('#inspector [name=x]').fill('9.5')
    page.locator('#inspector [name=y]').fill('5.5')
    click('#inspector button[type=submit]')
    parity('building moved')
    key('Delete')
    assert parity('building deleted')['stats']['eligibleCells']==baseline
    click('[data-layer=locations]')
    click('#quick-tools [data-mode=paint]')
    page.mouse.move(*xy(4,3));page.mouse.down();page.mouse.move(*xy(5,4),steps=4);page.mouse.up();settle()
    assert len(snap()['locations'])==1
    assert parity('location added')['stats']['eligibleCells']<baseline
    page.locator('#inspector [name=x]').fill('9')
    page.locator('#inspector [name=y]').fill('5')
    click('#inspector button[type=submit]')
    parity('location moved')
    key('Delete')
    assert parity('location deleted')['stats']['eligibleCells']==baseline
    click('[data-layer=terrain]')
    def file_menu(action):
        click('#menus details:first-child summary')
        click('[data-action='+action+']')
    before=snap()
    with page.expect_download() as download: file_menu('export')
    saved=out/'roundtrip.hmap.json';download.value.save_as(saved)
    assert json.loads(saved.read_text())==before
    with page.expect_file_chooser() as chooser: file_menu('import')
    chooser.value.set_files(saved)
    page.wait_for_function('!HonroCteEditor.state().dirty')
    settle();assert snap()==before
    parity('saved/reopened')
    print('X1 final real editor PASS',flush=True)
    browser.close()
