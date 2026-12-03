"""CTE3 actual stock editor and free battle capture. Does not certify campaign."""
import json, os, runpy, sys
from pathlib import Path
from playwright.sync_api import sync_playwright
ROOT=Path.cwd()
OUT=Path(sys.argv[1])
stages=[int(s) for s in sys.argv[2:]]
H=runpy.run_path(str(ROOT/'topview/tests/map-draft-browser.py'))
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/google-chrome'),args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    for stage in stages:
        tag=f'{stage:02}'
        source=OUT/'topview/editable/cte'/f'act1-{tag}'/'final.hmap.json'
        out=OUT/'topview/evidence/cte3'/tag
        if not source.exists(): continue
        page=browser.new_page(viewport={'width':1440,'height':900},device_scale_factor=1,reduced_motion='reduce',accept_downloads=True)
        page.set_default_timeout(45000)
        report={'stage':stage,'source':'actual stock map editor and F5','campaign':'not validated'}
        try:
            ed=H['Editor'](page,'http://127.0.0.1:3000',out)
            ed.import_map(source)
            report['editorIssues']=ed.status()['issues'];assert not report['editorIssues'],report['editorIssues']
            H['clear_grid'](ed)
            if page.locator('[data-eye=locations]').get_attribute('data-visible')=='true': ed.click('[data-eye=locations]')
            ed.click('#quick-tools [data-action=resetCamera]')
            ed.pitch(55)
            H['photo'](ed,out/'01-overview.jpg')
            ed.pitch(37);ed.camera_drag(225,0)
            H['photo'](ed,out/'02-oblique.jpg')
            # Actual F5 loading, no synthetic screenshots.
            game,frame=H['open_battle'](ed)
            H['battle_photo'](game,out/'03-f5.jpg')
            report['f5']='entered'
            report['step']=frame.evaluate('HonroApp.engine.simulationStep')
            report['pageErrors']=ed.errors
        except Exception as e:
            report['error']=str(e)
            try: report['playStatus']=page.locator('#play-status').inner_text(timeout=3000)
            except Exception: pass
        finally:
            (out/'browser-report.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
            page.close()
    browser.close()
