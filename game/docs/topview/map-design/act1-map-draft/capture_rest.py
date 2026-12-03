"""Actual stock HONRO map editor camera checks for MR-MAP exterior authoring.
Not the common rest runtime. Preview NPC is deliberately absent from canonical HMAP."""
import json, os, runpy, sys, traceback
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path.cwd()
OUT=Path(sys.argv[1]); stage=int(sys.argv[2]); tag=f'{stage:02}'
folder=OUT/'topview/editable/cte'/f'act1-{tag}'
out=OUT/'topview/evidence/mr-map'/tag
H=runpy.run_path(str(ROOT/'topview/tests/map-draft-browser.py'))
facts=json.loads((folder/'rest-authoring.receipt.json').read_text())
report={'stage':stage,'source':'actual stock editor','runtime':'not implemented by MR-MAP','captures':{}}
def save(): (out/'browser-report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/google-chrome'),args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':1440,'height':900},device_scale_factor=1,reduced_motion='reduce',accept_downloads=True)
    page.set_default_timeout(45000)
    try:
        ed=H['Editor'](page,'http://127.0.0.1:3000',out)
        ed.import_map(folder/'final.hmap.json')
        report['editorIssues']=ed.status()['issues']
        assert not report['editorIssues'],report['editorIssues']
        H['clear_grid'](ed)
        if page.locator('[data-eye=locations]').get_attribute('data-visible')=='true': ed.click('[data-eye=locations]')
        def shot(name,point=None,zoom=0,pitch=45,rotation=0):
            ed.click('#quick-tools [data-action=resetCamera]')
            ed.pitch(pitch)
            if rotation: ed.camera_drag(rotation,0)
            if point:
                coords=ed.coords(tuple(point[:2]),point[2] if len(point)>2 else 0)
                box=ed.world.bounding_box(); fx,fy=box['x']+box['width']*.5,box['y']+box['height']*.5
                ed.camera_drag(fx-coords[0],fy-coords[1],button='right')
                page.mouse.move(fx,fy)
                for _ in range(zoom):
                    page.mouse.wheel(0,-228);ed.settle()
            report['captures'][name]=H['photo'](ed,out/(name+'.jpg'));save()
        shot('01-overview',pitch=55)
        shot('02-rest-ground',facts['center'],zoom=5,pitch=40)
        shot('03-rest-oblique',facts['center'],zoom=5,pitch=34,rotation=180)
        if stage==1:
            samples=facts['departure']['samples']
            for name,i in [('04-tavern-departure',0),('05-border',len(samples)//2),('06-combat-entry',len(samples)-1)]:
                shot(name,samples[i],zoom=5,pitch=36)
            temp=OUT/'scratch/01-preview.hmap.json'
            if temp.exists():
                ed.import_map(temp)
                report['previewActorIssues']=ed.status()['issues']
                shot('07-actor-visual-preview',facts['center'],zoom=5,pitch=34)
                report['previewScope']='Noncanonical visualization only: candidate village_woman and seolo on terrain. Not actual innkeeper animation or campaign.'
        # Representative F5 after changing world origin, not rest runtime.
        if stage in (1,3,9):
            ed.import_map(folder/'final.hmap.json')
            game,frame=H['open_battle'](ed)
            H['battle_photo'](game,out/'08-f5.jpg')
            report['f5']='entered'
            report['simulationStep']=frame.evaluate('HonroApp.engine.simulationStep')
        report['pageErrors']=ed.errors
    except Exception as e:
        report['error']=str(e);report['trace']=traceback.format_exc()
    finally:
        save();browser.close()
