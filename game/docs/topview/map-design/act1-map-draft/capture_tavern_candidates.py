"""Use the actual map editor and the existing QA-only camera pose hook.
Natural ground/vegetation candidates, BEFORE any construction or yard paint."""
import json, math, os, runpy, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path.cwd(); OUT=Path(sys.argv[1])
H=runpy.run_path(str(ROOT/'topview/tests/map-draft-browser.py'))
reports=[]
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/google-chrome'),args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':1440,'height':900},device_scale_factor=1,reduced_motion='reduce',accept_downloads=True)
    page.set_default_timeout(35000)
    def instrument(route):
        response=route.fetch(); body=response.text()
        needle='window.HonroCteEditor={'
        assert body.count(needle)==1
        route.fulfill(response=response,body=body.replace(needle,'window.MRMapReviewCamera=pose=>view.restoreCamera(pose);\n  '+needle))
    page.route('**/topview/editor/editor.mjs*',instrument)
    ed=H['Editor'](page,'http://127.0.0.1:3000',OUT)
    for file in sorted((OUT/'candidates').glob('*.hmap.json')):
        name=file.name.removesuffix('.hmap.json')
        meta=json.loads((file.parent/(name+'.json')).read_text())
        report={'id':name,'site':meta.get('site'),'phase':meta.get('phase')}
        try:
            ed.import_map(file)
            report['issues']=ed.status()['issues'];assert not report['issues']
            H['clear_grid'](ed)
            if page.locator('[data-eye=locations]').get_attribute('data-visible')=='true': ed.click('[data-eye=locations]')
            cam=(meta.get('site') or {}).get('camera') or meta.get('camera') or {'target':[-1,0.5,40],'yaw':1.5,'pitch':.55,'span':20}
            page.evaluate('(pose)=>window.MRMapReviewCamera(pose)',cam);ed.settle()
            H['photo'](ed,OUT/'candidates'/(name+'-ground.jpg'))
            # Higher overview of the *same site*, still the actual terrain.
            cam2={**cam,'span':26,'pitch':math.radians(50)}
            page.evaluate('(pose)=>window.MRMapReviewCamera(pose)',cam2);ed.settle()
            H['photo'](ed,OUT/'candidates'/(name+'-context.jpg'))
            report['pageErrors']=ed.errors
        except Exception as e: report['error']=str(e)
        reports.append(report)
        (OUT/'candidate-render-report.json').write_text(json.dumps(reports,ensure_ascii=False,indent=2)+'\n')
    browser.close()
