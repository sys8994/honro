"""Focused public HCE V7 smoke; works on localhost or deployed Pages."""
import base64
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
    page.goto(url+"?sodan=v7",wait_until="domcontentloaded")
    loaded("sodan")
    assert "V10" in page.locator("#model-version").inner_text()
    assert float(page.locator("#slider-eyeSpacing").input_value()) > 1
    assert float(page.locator("#slider-headWidth").get_attribute("max")) == 2.5
    assert float(page.locator("#slider-foreheadProjection").input_value()) < -0.4
    assert float(page.locator("#slider-radixProjection").input_value()) > 0.3
    assert page.locator('button[data-mode="adjust"]').get_attribute("aria-pressed")=="true"
    slider=page.locator("#slider-headWidth")
    assert slider.is_enabled() and float(slider.input_value())==0
    assert len(page.locator("#clip option").all())==52
    # Actual WebGL output before and during input (not only JSON/GLB hash).
    stage=page.locator("#stage")
    canvas=page.locator("#canvas")
    page.wait_for_function("!!document.querySelector('#stage').dataset.drawnRevision")
    page.wait_for_function("document.querySelector('#reference').naturalWidth===1024",timeout=15000)
    def draw_after(operation):
        rev=int(stage.get_attribute('data-drawn-revision'))
        operation()
        page.wait_for_function("(r)=>Number(document.querySelector('#stage').dataset.drawnRevision)>r",arg=rev)
        return canvas.screenshot()
    def changed_pixels(a,b):
        return page.evaluate('''async ([a,b])=>{
          const decode=async s=>{const blob=await (await fetch('data:image/png;base64,'+s)).blob();return createImageBitmap(blob)};
          const [x,y]=await Promise.all([decode(a),decode(b)]),c=document.createElement('canvas');
          c.width=x.width;c.height=x.height;const ctx=c.getContext('2d',{willReadFrequently:true});
          ctx.drawImage(x,0,0);const u=ctx.getImageData(0,0,c.width,c.height).data;
          ctx.clearRect(0,0,c.width,c.height);ctx.drawImage(y,0,0);const v=ctx.getImageData(0,0,c.width,c.height).data;
          let n=0;for(let i=0;i<u.length;i+=4)if(Math.max(Math.abs(u[i]-v[i]),Math.abs(u[i+1]-v[i+1]),Math.abs(u[i+2]-v[i+2]))>12)n++;
          return {count:n,ratio:n/(c.width*c.height)};
        }''',[base64.b64encode(a).decode(),base64.b64encode(b).decode()])
    # Audit a single-control move relative to the real V10 render, not only
    # global max displacement/hash. Restore each baseline before the next.
    for name,value in [('eyeSpacing',-1.25),('noseLength',0.65),('lipProjection',0.65)]:
        baseline=draw_after(lambda:page.locator('#v10-preset').click())
        target=page.locator('#slider-'+name)
        previous=float(target.input_value())
        after=draw_after(lambda:target.evaluate('(e,v)=>{e.value=String(v);e.dispatchEvent(new Event("input",{bubbles:true}))}',value))
        change=changed_pixels(baseline,after)
        print('R4 PIXEL_RESPONSE',name,change)
        assert change['count']>100 and change['ratio']>.0005, (name,change)
        actual=float(target.input_value())
        assert abs(actual-previous)>.1
        if name=='eyeSpacing':
            assert -1.25<actual<0 and '안전' in page.locator('#shape-status').inner_text()
        target.evaluate('(e)=>e.dispatchEvent(new Event("change",{bubbles:true}))')
        assert float(target.input_value())==actual
    draw_after(lambda:page.locator('#v10-preset').click())
    # Numeric input follows the same guarded update path as the slider.
    number=page.locator('#slider-headWidth').locator('xpath=ancestor::div[contains(@class,"slider-row")]').locator('input[type=number]')
    number.fill('1.25');number.press('Tab')
    assert float(slider.input_value())==1.25
    draw_after(lambda:page.locator('#v10-preset').click())
    if os.environ.get('HCE_VISUAL_LOG')=='1':
        # Compact true WebGL render evidence for this review branch only.
        shots=[]
        for angle in ('front','threeQuarter'):
            draw_after(lambda:page.locator(f'button[data-angle="{angle}"]').click())
            for version in (9,10):
                shots.append(draw_after(lambda:page.locator(f'#v{version}-preset').click()))
        montage=page.evaluate('''async shots=>{const c=document.createElement('canvas');c.width=720;c.height=720;const ctx=c.getContext('2d');
          ctx.fillStyle='#20242b';ctx.fillRect(0,0,720,720);
          for(let i=0;i<shots.length;i++){const img=await createImageBitmap(await (await fetch('data:image/png;base64,'+shots[i])).blob());
            const s=Math.min(360/img.width,336/img.height),x=(i%2)*360+(360-img.width*s)/2,y=Math.floor(i/2)*360+24;
            ctx.drawImage(img,x,y,img.width*s,img.height*s);ctx.fillStyle='white';ctx.font='16px sans-serif';ctx.fillText((i%2?'V10':'V9')+(i<2?' front':' 45 deg'),(i%2)*360+10,Math.floor(i/2)*360+19);}
          return c.toDataURL('image/jpeg',.67).split(',')[1];}''',[base64.b64encode(s).decode() for s in shots])
        print('HCE_VISUAL_MONTAGE='+montage)
        draw_after(lambda:page.locator('button[data-angle="front"]').click())
        draw_after(lambda:page.locator('#v10-preset').click())
    before=canvas.screenshot()
    revision=int(stage.get_attribute("data-drawn-revision"))
    slider.evaluate("(e)=>{e.value='1.45';e.dispatchEvent(new Event('input',{bubbles:true}))}")
    page.wait_for_function("(r)=>Number(document.querySelector('#stage').dataset.drawnRevision)>r",arg=revision)
    during=canvas.screenshot()
    assert before!=during, "slider input did not alter actual WebGL canvas"
    slider.evaluate("(e)=>e.dispatchEvent(new Event('change',{bubbles:true}))")
    saved=download("#save")
    data=json.loads(saved)
    assert data["sessions"]["sodan"]["candidateId"]=="sodan-v7-bind-r4"
    assert data["sessions"]["sodan"]["parameters"]["headWidth"]==1.45
    assert hashlib.sha256(download("#save-glb")).hexdigest()!=source_hash
    page.wait_for_function("document.querySelector('#draft-status').textContent.includes('자동 저장 완료')")
    page.reload(wait_until="domcontentloaded")
    loaded("sodan")
    assert float(page.locator("#slider-headWidth").input_value())==1.45
    page.locator("#reset").click()
    assert hashlib.sha256(download("#save-glb")).hexdigest()==source_hash
    page.locator("#v8-preset").click()
    assert float(page.locator("#slider-foreheadProjection").input_value()) < -0.4
    assert hashlib.sha256(download("#save-glb")).hexdigest()!=source_hash
    page.locator("#v9-preset").click()
    assert abs(float(page.locator("#slider-eyeSpacing").input_value())-.45)<1e-6
    page.locator("#v10-preset").click()
    assert float(page.locator("#slider-eyeSpacing").input_value()) > 1
    page.locator("#file-input").set_input_files({"name":"v7.json","mimeType":"application/json","buffer":saved})
    page.wait_for_function("Number(document.querySelector('#slider-headWidth')?.value)===1.45")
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
print("HCE V7 compatibility mode, V10 preset, live WebGL input, JSON/GLB, V8/V9, reset, reload, import, four heroes, legacy: PASS")
