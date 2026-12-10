"""R6 default, actual face edits, GLB/JSON round trip and prior-draft preservation."""
import hashlib
import json
import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

url = sys.argv[1].rstrip('/') + '/topview/face-editor/'
source_hash = 'b79ba13dd414b13219742bb81d7eb1570e5b8917e8d77512fb9ee8fa6a8adc55'
evidence = Path(os.environ['HCE_F03_EVIDENCE']) if os.environ.get('HCE_F03_EVIDENCE') else None
if evidence:
    evidence.mkdir(parents=True, exist_ok=True)

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROME_BIN', '/usr/bin/google-chrome'),
        args=['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    page = browser.new_page(accept_downloads=True, viewport={'width': 1280, 'height': 900})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))

    def loaded(hero='sodan'):
        page.wait_for_selector(f'#stage[data-character="{hero}"][data-drawn-generation]', timeout=120000)
        page.wait_for_function("document.querySelector('#stage').getAttribute('aria-busy') === 'false'")

    def download(button):
        with page.expect_download(timeout=60000) as event:
            page.locator(button).click()
        return Path(event.value.path()).read_bytes()

    def change(name, value):
        rev = int(page.locator('#stage').get_attribute('data-drawn-revision'))
        page.locator('#slider-' + name).evaluate('''(e,v)=>{
          e.value=String(v);e.dispatchEvent(new Event('input',{bubbles:true}));
          e.dispatchEvent(new Event('change',{bubbles:true}));
        }''', value)
        page.wait_for_function('(r)=>Number(document.querySelector("#stage").dataset.drawnRevision)>r', arg=rev)
        assert float(page.locator('#slider-' + name).input_value()) == value

    def saved():
        page.wait_for_function("document.querySelector('#draft-status').textContent.includes('자동 저장 완료')")

    page.goto(url, wait_until='domcontentloaded')
    loaded()
    if evidence:
        page.screenshot(path=str(evidence / 'r6-default.png'))
    assert 'R6' in page.locator('#model-version').inner_text()
    assert page.locator('button[data-mode="adjust"]').get_attribute('aria-pressed') == 'true'
    assert page.locator('#save-glb').is_visible()
    assert not page.locator('#v8-preset').is_visible()
    assert not page.locator('#v9-preset').is_visible()
    assert not page.locator('#v10-preset').is_visible()
    assert len(page.locator('#clip option').all()) == 52
    initial = json.loads(download('#save'))
    assert initial['sessions']['sodan']['candidateId'] == 'sodan-f03-r6'
    assert all(value == 0 for value in initial['sessions']['sodan']['parameters'].values())
    assert hashlib.sha256(download('#save-glb')).hexdigest() == source_hash
    before = page.locator('#canvas').screenshot()
    change('faceWidth', .5)
    assert before != page.locator('#canvas').screenshot(), 'Slider did not change the rendered face'
    edited = download('#save')
    assert json.loads(edited)['sessions']['sodan']['parameters']['faceWidth'] == .5
    edited_glb = download('#save-glb')
    assert hashlib.sha256(edited_glb).hexdigest() != source_hash
    saved()
    page.reload(wait_until='domcontentloaded')
    loaded()
    assert float(page.locator('#slider-faceWidth').input_value()) == .5
    assert download('#save-glb') == edited_glb
    page.locator('#reset').click()
    assert hashlib.sha256(download('#save-glb')).hexdigest() == source_hash
    page.locator('#file-input').set_input_files({'name': 'r6.json', 'mimeType': 'application/json', 'buffer': edited})
    page.wait_for_function('Number(document.querySelector("#slider-faceWidth")?.value)===.5')
    assert download('#save-glb') == edited_glb
    page.locator('#reset').click()
    if evidence:
        for angle in ['threeQuarter', 'side']:
            rev = int(page.locator('#stage').get_attribute('data-drawn-revision'))
            page.locator(f'[data-angle="{angle}"]').click()
            page.wait_for_function('(r)=>Number(document.querySelector("#stage").dataset.drawnRevision)>r', arg=rev)
            page.locator('#canvas').screenshot(path=str(evidence / (angle + '.png')))
        page.locator('[data-frame="body"]').click()
        page.locator('[data-angle="front"]').click()
        page.locator('#canvas').screenshot(path=str(evidence / 'body.png'))

    # A separate old-user context starts in V7. R6 keeps those old edits and
    # carries the other heroes forward without applying any V7 face preset.
    page = browser.new_page(accept_downloads=True, viewport={'width': 1280, 'height': 900})
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(url + '?sodan=v7', wait_until='domcontentloaded')
    loaded()
    change('headWidth', .6)
    saved()
    page.locator('#hero').select_option('seolo')
    loaded('seolo')
    page.locator('button[data-mode="adjust"]').click()
    page.locator('#group').select_option('headAll')
    change('chinWidth', .25)
    saved()
    page.goto(url, wait_until='domcontentloaded')
    loaded()
    carried = json.loads(download('#save'))
    assert all(v == 0 for v in carried['sessions']['sodan']['parameters'].values())
    assert carried['sessions']['seolo']['parameters']['chinWidth'] == .25
    assert hashlib.sha256(download('#save-glb')).hexdigest() == source_hash
    # The original V7 draft and its other-character edits remain readable.
    page.goto(url + '?sodan=v7', wait_until='domcontentloaded')
    loaded('seolo')
    page.locator('#hero').select_option('sodan')
    loaded()
    assert float(page.locator('#slider-headWidth').input_value()) == .6
    assert not errors, errors
    browser.close()

print('HCE F03 R6 default / zero GLB identity / actual WebGL edit / JSON+GLB / reset+reload / V7 drafts: PASS')
