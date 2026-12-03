"""Actual CTE viewport, fixed natural-tavern review poses. No runtime cutscene simulation."""
import json, math, os, runpy, sys, traceback
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path.cwd(); OUT=Path(sys.argv[1])
H=runpy.run_path(str(ROOT/'topview/tests/map-draft-browser.py'))
facts=json.loads((OUT/'natural-rest.receipt.json').read_text())
report={'source':'actual stock HONRO map editor with QA-only camera pose hook','captures':{},'runtime':'not tested'}
def save(): (OUT/'browser-report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/google-chrome'),args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':1440,'height':900},device_scale_factor=1,reduced_motion='reduce',accept_downloads=True)
    page.set_default_timeout(40000)
    def instrument(route):
        response=route.fetch();body=response.text();needle='window.HonroCteEditor={'
        assert body.count(needle)==1
        route.fulfill(response=response,body=body.replace(needle,'window.MRMapReviewCamera=pose=>view.restoreCamera(pose);\n  '+needle))
    page.route('**/topview/editor/editor.mjs*',instrument)
    try:
        ed=H['Editor'](page,'http://127.0.0.1:3000',OUT)
        def open_map(path):
            ed.import_map(path)
            assert not ed.status()['issues'],ed.status()['issues']
            H['clear_grid'](ed)
            if page.locator('[data-eye=locations]').get_attribute('data-visible')=='true': ed.click('[data-eye=locations]')
        def capture(name,pose):
            page.evaluate('(pose)=>window.MRMapReviewCamera(pose)',pose);ed.settle()
            H['photo'](ed,OUT/(name+'.jpg'))
            rect=ed.world.bounding_box()
            report['captures'][name]={'pose':pose,'canvas':[rect['width'],rect['height']]};save()
        open_map(OUT/'final.hmap.json')
        report['editorIssues']=ed.status()['issues']
        cam=facts['camera']; preview=OUT/'preview.hmap.json'
        if preview.exists():
            open_map(preview);report['previewActors']=ed.snap()['entities'][-2:]
            capture('01-tavern-low',cam)
            capture('01b-tavern-oblique',{**cam,'yaw':cam['yaw']-.45,'span':12.3})
        else: capture('01-tavern-low',cam)
        open_map(OUT/'final.hmap.json')
        samples=facts['departure']['samples'];a=samples[0];b=samples[-1]
        yaw=math.atan2(a[0]-b[0],a[1]-b[1])
        for name,fraction,span,pitch in [('02-departure',0,12,26),('03-living-boundary',.28,13,27),('04-forest-ascent',.61,14,30),('05-tactical-entry',1,22,44)]:
            point=samples[round((len(samples)-1)*fraction)]
            capture(name,{'target':[point[0],point[2]+.55,point[1]],'yaw':yaw+.28,'pitch':math.radians(pitch),'span':span})
        ed.click('#quick-tools [data-action=resetCamera]');ed.pitch(55)
        H['photo'](ed,OUT/'06-full-map.jpg')
        report['captures']['06-full-map']=ed.status()['camera'];save()
        # Representative portrait framing of the actual editor viewport, not mobile runtime UI.
        if preview.exists():open_map(preview)
        page.set_viewport_size({'width':760,'height':1120});ed.settle()
        capture('07-tavern-portrait',{**cam,'span':14.5})
        report['pageErrors']=ed.errors
    except Exception as e:
        report['error']=str(e);report['trace']=traceback.format_exc();raise
    finally:
        save();browser.close()
