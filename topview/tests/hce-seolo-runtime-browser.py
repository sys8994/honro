import os, sys, pathlib, hashlib, json
from playwright.sync_api import sync_playwright
root=pathlib.Path(__file__).resolve().parents[2]
expected=hashlib.sha256((root/'topview/assets/characters3d/seolo.glb').read_bytes()).hexdigest()
out=root/'_local/seolo-hce-review';out.mkdir(parents=True,exist_ok=True)
base=sys.argv[1].rstrip('/')
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('CHROME_BIN','/usr/bin/google-chrome'),args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
 page=browser.new_page(accept_downloads=True,viewport={'width':1280,'height':960})
 errors=[];page.on('pageerror',lambda e: errors.append(str(e)))
 page.goto(base+'/topview/face-editor/')
 page.wait_for_selector('#stage[data-drawn-generation]',timeout=120000)
 page.wait_for_function("document.querySelector('#stage').getAttribute('aria-busy')==='false'")
 page.locator('#hero').select_option('seolo')
 page.wait_for_selector('#stage[data-character="seolo"]',timeout=120000)
 page.wait_for_function("document.querySelector('#stage').getAttribute('aria-busy')==='false'")
 assert '인게임 R6' in page.locator('#model-version').inner_text()
 def download(button):
  with page.expect_download(timeout=60000) as d:page.locator(button).click()
  return pathlib.Path(d.value.path()).read_bytes()
 assert hashlib.sha256(download('#save-glb')).hexdigest()==expected
 page.screenshot(path=str(out/'R6-editor-default.png'))
 page.locator('#group').select_option('eye')
 slider=page.locator('#slider-eyeOpeningHeight')
 rev=page.locator('#stage').get_attribute('data-drawn-revision')
 slider.evaluate("(e)=>{e.value=.65;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));}")
 page.wait_for_function("(r)=>Number(document.querySelector('#stage').dataset.drawnRevision)>Number(r)",arg=rev)
 assert float(slider.input_value())==.65
 assert float(page.locator('#stage').get_attribute('data-drawn-max-mm'))>0
 edited=download('#save-glb')
 assert hashlib.sha256(edited).hexdigest()!=expected
 page.locator('#group').select_option('hair')
 if page.locator('#slider-napeLength').count():
  slider=page.locator('#slider-napeLength')
  rev=page.locator('#stage').get_attribute('data-drawn-revision')
  slider.evaluate("(e)=>{e.value=.8;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));}")
  page.wait_for_function("(r)=>Number(document.querySelector('#stage').dataset.drawnRevision)>Number(r)",arg=rev)
  assert float(slider.input_value())==.8
  edited=download('#save-glb')
 (out/'edited.glb').write_bytes(edited)
 (out/'edited.json').write_bytes(download('#save'))
 page.screenshot(path=str(out/'R6-editor-edited.png'))
 page.locator('#group').select_option('headAll')
 page.locator('#reset').click()
 assert hashlib.sha256(download('#save-glb')).hexdigest()==expected
 assert not errors,errors
 browser.close()
 print('R6 HCE browser: same shipping bytes, real slider, JSON/GLB output, reset PASS')
