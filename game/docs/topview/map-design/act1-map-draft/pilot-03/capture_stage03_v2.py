"""Inspect actual refined stage in stock map editor and F5; screenshots are unaltered."""
import json, os, runpy, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path.cwd()
OUT=Path(sys.argv[1])
H=runpy.run_path(str(ROOT/'topview/tests/map-draft-browser.py'))
receipt=json.loads((OUT/'stage03.final.receipt.json').read_text())
report={'captures':{},'source':'stock HONRO editor, unaltered canvas screenshots','campaign':'not connected'}
def save():
    (OUT/'browser-report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
def anchor(name):
    a=next(x for x in receipt['anchors'] if x['id']==name)
    return (a['x'],a['y'])
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/google-chrome'),args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':1600,'height':1000},device_scale_factor=1,reduced_motion='reduce',accept_downloads=True)
    page.set_default_timeout(45000)
    ed=H['Editor'](page,'http://127.0.0.1:3000',OUT)
    ed.import_map(OUT/'stage03.hmap.json')
    report['editorIssues']=ed.status()['issues']
    report['pageErrors']=ed.errors
    assert not report['editorIssues'],report['editorIssues']
    H['clear_grid'](ed)
    if page.locator('[data-eye=locations]').get_attribute('data-visible')=='true':
        ed.click('[data-eye=locations]')
    def shot(name,point=None,pitch=52,zoom=0,rotate=0):
        ed.click('#quick-tools [data-action=resetCamera]')
        ed.pitch(pitch)
        if rotate: ed.camera_drag(rotate,0)
        if point:
            screen=ed.coords(point)
            box=ed.world.bounding_box()
            fx,fy=box['x']+box['width']*.5,box['y']+box['height']*.5
            ed.camera_drag(fx-screen[0],fy-screen[1],button='right')
            page.mouse.move(fx,fy)
            for _ in range(zoom):
                page.mouse.wheel(0,-165)
                ed.settle()
        report['captures'][name]=H['photo'](ed,OUT/(name+'.jpg'))
        save()
    shot('01-overview',pitch=55)
    shot('02-oblique',pitch=39,rotate=260)
    shot('03-topdown',pitch=78)
    shot('04-dock-and-river',(34,51),pitch=44,zoom=2)
    shot('05-ledger-village',anchor('ledger'),pitch=44,zoom=2)
    shot('06-ridge-and-valley',(48,27),pitch=35,zoom=2)
    shot('07-river-long-view',(61,58),pitch=29,zoom=1,rotate=200)
    try:
        game,frame=H['open_battle'](ed)
        H['battle_photo'](game,OUT/'08-f5-free-battle.jpg')
        report['f5']='entered'
        report['actualSimulationStep']=frame.evaluate('HonroApp.engine.simulationStep')
    except Exception as error:
        report['f5']='failed'
        report['f5Error']=str(error)
        try:
            report['playStatus']=page.locator('#play-status').inner_text(timeout=3000)
        except Exception: pass
    save()
    browser.close()
    if report['f5']!='entered':
        raise SystemExit('F5 validation not passed')
