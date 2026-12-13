import os, sys, pathlib, hashlib
from playwright.sync_api import sync_playwright
root=pathlib.Path(__file__).resolve().parents[2]
expected=hashlib.sha256((root/'topview/assets/characters3d/damheo.glb').read_bytes()).hexdigest()
out=root/'_local/damheo-hce-review';out.mkdir(parents=True,exist_ok=True)
base=sys.argv[1].rstrip('/')
def ready(page):
 page.wait_for_selector('#stage[data-drawn-generation]',timeout=180000)
 page.wait_for_function("document.querySelector('#stage').getAttribute('aria-busy')==='false'",timeout=180000)
def move(page,id,value):
 slider=page.locator('#slider-'+id)
 rev=page.locator('#stage').get_attribute('data-drawn-revision')
 slider.evaluate("(e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));}",value)
 page.wait_for_function("(r)=>Number(document.querySelector('#stage').dataset.drawnRevision)>Number(r)",arg=rev,timeout=120000)
 assert abs(float(slider.input_value())-value)<1e-9
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('CHROME_BIN','/usr/bin/google-chrome'),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 page=browser.new_page(accept_downloads=True,viewport={'width':1280,'height':960})
 errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
 page.goto(base+'/topview/face-editor/?hero=damheo')
 ready(page)
 page.wait_for_selector('#stage[data-character="damheo"]',timeout=180000)
 assert '인게임' in page.locator('#model-version').inner_text(),page.locator('#model-version').inner_text()
 def download(button):
  with page.expect_download(timeout=120000) as d:page.locator(button).click()
  return pathlib.Path(d.value.path()).read_bytes()
 assert hashlib.sha256(download('#save-glb')).hexdigest()==expected
 page.screenshot(path=str(out/'damheo-editor-default.png'))
 page.locator('#group').select_option('eye');move(page,'eyeOpeningHeight',.65)
 assert float(page.locator('#stage').get_attribute('data-drawn-max-mm'))>0
 page.locator('#group').select_option('brow');move(page,'beardLength',.8)
 page.locator('#group').select_option('hair');move(page,'knotHeight',.8)
 edited=download('#save-glb')
 assert hashlib.sha256(edited).hexdigest()!=expected
 (out/'edited.glb').write_bytes(edited)
 (out/'edited.json').write_bytes(download('#save'))
 page.screenshot(path=str(out/'damheo-editor-edited.png'))
 page.locator('#group').select_option('headAll')
 page.locator('#reset').click()
 assert hashlib.sha256(download('#save-glb')).hexdigest()==expected
 # The previous R3 editor stays reachable on its own identity.
 old=browser.new_page(viewport={'width':1280,'height':960});old.on('pageerror',lambda e: errors.append(str(e)))
 old.goto(base+'/topview/face-editor/?hero=damheo&damheo=legacy');ready(old)
 assert '이전 R3' in old.locator('#model-version').inner_text(),old.locator('#model-version').inner_text()
 old.screenshot(path=str(out/'damheo-editor-previous-r3.png'))
 assert not errors,errors
 browser.close()
 print('Damheo HCE browser: same shipping bytes, real sliders, JSON/GLB output, reset, previous R3 editor PASS')
