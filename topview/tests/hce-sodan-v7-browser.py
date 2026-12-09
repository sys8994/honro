"""Focused public HCE V7 smoke; works on localhost or deployed Pages."""
import hashlib
import json
import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

base = sys.argv[1].rstrip("/")
url = base + "/topview/face-editor/"
source_hash = "ce57221c8bfb7facd0e02a703f8951f4d5c7677e992de6ec0bd1224021ae53f1"
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get("CHROME_BIN","/usr/bin/google-chrome"),
                                args=["--no-sandbox","--use-gl=angle","--use-angle=swiftshader","--enable-unsafe-swiftshader"])
    page = browser.new_page(accept_downloads=True, viewport={"width":1280,"height":900})
    errors = []
    page.on("pageerror",lambda e:errors.append(str(e)))
    def loaded(hero):
        page.wait_for_selector(f'#stage[data-character="{hero}"][data-drawn-generation]',timeout=120000)
        page.wait_for_function("document.querySelector('#stage').getAttribute('aria-busy') === 'false'")
    def download(button):
        with page.expect_download(timeout=60000) as event:
            page.locator(button).click()
        return Path(event.value.path()).read_bytes()
    page.goto(url,wait_until="domcontentloaded")
    loaded("sodan")
    assert "V8" in page.locator("#model-version").inner_text()
    assert float(page.locator("#slider-foreheadProjection").input_value()) < -0.4
    assert float(page.locator("#slider-radixProjection").input_value()) > 0.4
    assert page.locator('button[data-mode="adjust"]').get_attribute("aria-pressed")=="true"
    slider=page.locator("#slider-headWidth")
    assert slider.is_enabled() and float(slider.input_value())==0
    assert len(page.locator("#clip option").all())==52
    slider.evaluate("(e)=>{e.value='0.45';e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))}")
    saved=download("#save")
    data=json.loads(saved)
    assert data["sessions"]["sodan"]["candidateId"]=="sodan-v7-bind-r2"
    assert data["sessions"]["sodan"]["parameters"]["headWidth"]==.45
    assert hashlib.sha256(download("#save-glb")).hexdigest()!=source_hash
    page.wait_for_function("document.querySelector('#draft-status').textContent.includes('자동 저장 완료')")
    page.reload(wait_until="domcontentloaded")
    loaded("sodan")
    assert float(page.locator("#slider-headWidth").input_value())==.45
    page.locator("#reset").click()
    assert hashlib.sha256(download("#save-glb")).hexdigest()==source_hash
    page.locator("#v8-preset").click()
    assert float(page.locator("#slider-foreheadProjection").input_value()) < -0.4
    assert hashlib.sha256(download("#save-glb")).hexdigest()!=source_hash
    page.locator("#file-input").set_input_files({"name":"v7.json","mimeType":"application/json","buffer":saved})
    page.wait_for_function("Number(document.querySelector('#slider-headWidth')?.value)===0.45")
    for hero in ("seolo","hwigyeom","damheo","sodan"):
        if page.locator("#hero").input_value()!=hero:
            page.locator("#hero").select_option(hero)
        loaded(hero)
    page.goto(url+"?sodan=legacy",wait_until="domcontentloaded")
    loaded("seolo")
    page.locator("#hero").select_option("sodan")
    loaded("sodan")
    assert "R3" in page.locator("#model-version").inner_text()
    assert not page.locator("#save-glb").is_visible()
    assert not errors, errors
    browser.close()
print("HCE V7 browser default, adjust, JSON/GLB, reset, reload, import, four heroes, legacy: PASS")
