"""Visual QA only: deterministic stock viewport camera poses, never a gameplay runtime API."""
import json, math, os, runpy, sys, traceback
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path.cwd()
OUT=Path(sys.argv[1]); stage=int(sys.argv[2]); tag=f'{stage:02}'
folder=OUT/'topview/editable/cte'/f'act1-{tag}'
out=OUT/'topview/evidence/mr-map'/tag
H=runpy.run_path(str(ROOT/'topview/tests/map-draft-browser.py'))
facts=json.loads((folder/'rest-authoring.receipt.json').read_text())
report={'stage':stage,'source':'stock HONRO editor; ephemeral test-only camera pose hook','runtime':'not implemented by MR-MAP','captures':{}}
def save(): (out/'framed-browser-report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/google-chrome'),args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':1440,'height':900},device_scale_factor=1,reduced_motion='reduce',accept_downloads=True)
    page.set_default_timeout(45000)
    def instrument(route):
        response=route.fetch()
        body=response.text()
        needle='window.HonroCteEditor={'
        assert body.count(needle)==1
        route.fulfill(response=response,body=body.replace(needle,'window.MRMapReviewCamera=pose=>view.restoreCamera(pose);\n  '+needle))
    page.route('**/topview/editor/editor.mjs*',instrument)
    try:
        ed=H['Editor'](page,'http://127.0.0.1:3000',out)
        ed.import_map(folder/'final.hmap.json')
        report['editorIssues']=ed.status()['issues']; assert not report['editorIssues']
        H['clear_grid'](ed)
        if page.locator('[data-eye=locations]').get_attribute('data-visible')=='true': ed.click('[data-eye=locations]')
        a=facts['departure']['from']; b=facts['departure']['to']; dx=b[0]-a[0]; dy=b[1]-a[1]
        norm=math.hypot(dx,dy); dx/=norm;dy/=norm
        yaw=math.atan2(-dx,-dy)
        def shot(name,point,span,pitch,offset=0,advance=0):
            pose={'target':[point[0]+dx*advance,point[2]+.5,point[1]+dy*advance],'span':span,'yaw':yaw+offset,'pitch':math.radians(pitch)}
            page.evaluate('(pose)=>window.MRMapReviewCamera(pose)',pose)
            ed.settle()
            H['photo'](ed,out/(name+'.jpg'))
            report['captures'][name]=pose;save()
        shot('09-rest-framed',facts['center'],16,44,.30,1)
        shot('10-rest-oblique-framed',facts['center'],19,38,-.48,2)
        if stage==1:
            temp=OUT/'scratch/01-preview.hmap.json'
            if temp.exists():
                ed.import_map(temp)
                report['previewActorIssues']=ed.status()['issues']
                shot('11-tavern-actor-framed',facts['center'],17,38,.25,0)
                report['previewScope']='Noncanonical seolo and village_woman candidate; no innkeeper behavior.'
                ed.import_map(folder/'final.hmap.json')
            samples=facts['departure']['samples']
            for name,i in [('12-tavern-path',0),('13-tavern-border',len(samples)//2),('14-tavern-combat-entry',len(samples)-1)]:
                shot(name,samples[i],15,38,.30,1)
        if stage==7:
            game,frame=H['open_battle'](ed)
            H['battle_photo'](game,out/'15-f5-stage07.jpg')
            report['f5']='entered'
            report['simulationStep']=frame.evaluate('HonroApp.engine.simulationStep')
        report['pageErrors']=ed.errors
    except Exception as e:
        report['error']=str(e);report['trace']=traceback.format_exc();raise
    finally:
        save();browser.close()
