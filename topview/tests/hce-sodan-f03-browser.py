"""User default, actual face edits, R6 JSON migration and prior-draft preservation."""
import hashlib
import json
import os
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright

url = sys.argv[1].rstrip('/') + '/topview/face-editor/'
root = Path(__file__).resolve().parents[2]
manifest = json.loads((root / 'topview/face-editor/candidates.json').read_text())
source_hash = manifest['sodan']['neutralSha256']
game_hash = hashlib.sha256((root / 'topview/assets/characters3d/sodan.glb').read_bytes()).hexdigest()
old_hash = manifest['sodan']['r6']['glbSha256']
user = json.loads((root / 'art/characters3d/sodan/f03-r6/user-face-20261211.json').read_text())
old_user = user
user = json.loads((root / 'art/characters3d/sodan/f03-r6/user-face-20261212.json').read_text())
preset = user['parameters']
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

    def click_drawn(selector):
        rev = int(page.locator('#stage').get_attribute('data-drawn-revision'))
        page.locator(selector).click()
        page.wait_for_function('(r)=>Number(document.querySelector("#stage").dataset.drawnRevision)>r', arg=rev)

    def views(prefix):
        if not evidence:
            return
        for angle in ['front', 'threeQuarter', 'side', 'back']:
            click_drawn(f'[data-angle="{angle}"]')
            page.locator('#canvas').screenshot(path=str(evidence / (prefix + '-' + angle + '.png')))
        click_drawn('[data-frame="body"]')
        click_drawn('[data-angle="front"]')
        page.locator('#canvas').screenshot(path=str(evidence / (prefix + '-body.png')))
        click_drawn('[data-frame="face"]')

    page.goto(url, wait_until='domcontentloaded')
    loaded()
    if evidence:
        page.screenshot(path=str(evidence / 'user-default.png'))
    assert '사용자 기본 얼굴' in page.locator('#model-version').inner_text()
    assert page.locator('button[data-mode="adjust"]').get_attribute('aria-pressed') == 'true'
    assert page.locator('#save-glb').is_visible()
    assert not page.locator('#v8-preset').is_visible()
    assert not page.locator('#v9-preset').is_visible()
    assert not page.locator('#v10-preset').is_visible()
    assert len(page.locator('#clip option').all()) == 52
    initial = json.loads(download('#save'))
    user_bundle = json.dumps({**initial, 'selected': 'sodan',
        'sessions': {**initial['sessions'], 'sodan': user}}).encode()
    old_bundle = json.dumps({**initial, 'selected': 'sodan', 'sessions': {**initial['sessions'], 'sodan': old_user}}).encode()
    assert initial['sessions']['sodan']['candidateId'] == 'sodan-f03-user-r3'
    assert initial['sessions']['sodan']['parameters'] == preset
    default_glb = download('#save-glb')
    assert hashlib.sha256(default_glb).hexdigest() == game_hash == manifest['sodan']['finishSha256']
    assert game_hash != source_hash
    if evidence:
        (evidence / 'sodan-user-final.glb').write_bytes(default_glb)
        (evidence / 'user-default.json').write_text(json.dumps(initial, ensure_ascii=False, indent=2))
    views('after')
    if evidence and os.environ.get('HCE_SURFACE_DIAGNOSTIC') == '1':
        # Same production viewer, pose, lights and parameters. Only the
        # diagnostic material changes to separate surface normals from maps.
        for material in ['no-normal', 'clay']:
            page.evaluate('''async ({material,parameters})=>{
              const {loadHero,makeViewer,initialCamera,cameraAngles}=await import('./view.mjs');
              const data=await loadHero('sodan');
              data.model.scene.traverse(mesh=>{
                if(!mesh.isMesh)return;
                mesh.material=mesh.material.clone();
                mesh.material.normalMap=null;
                if(material==='clay'){
                  mesh.material.map=null;mesh.material.vertexColors=false;
                  mesh.material.emissiveMap=null;mesh.material.emissive.set(0);
                  mesh.material.color.set(0xa3a3a3);mesh.material.roughness=.85;
                  mesh.material.metalness=0;mesh.material.roughnessMap=null;mesh.material.metalnessMap=null;
                }
                mesh.material.needsUpdate=true;
              });
              const canvas=document.createElement('canvas');canvas.id='surface-diagnostic';
              canvas.style.cssText='position:fixed;left:0;top:0;width:870px;height:504px;z-index:10000;background:#30383a';
              document.body.append(canvas);
              const viewer=makeViewer(canvas,data);viewer.pose('Idle',0);
              window.surfaceDiagnostic={viewer,canvas,parameters,initialCamera,cameraAngles,data};
            }''', {'material': material, 'parameters': preset})
            for angle in ['side', 'threeQuarter']:
                page.evaluate('''angle=>{
                  const d=window.surfaceDiagnostic,[yaw,pitch]=d.cameraAngles[angle];
                  d.viewer.draw([d.canvas],[d.parameters],{...d.initialCamera(),yaw,pitch,framing:'face'},[]);
                }''', angle)
                page.locator('#surface-diagnostic').screenshot(path=str(evidence / ('diagnostic-' + material + '-' + angle + '.png')))
            page.evaluate('''()=>{
              const d=window.surfaceDiagnostic;
              d.data.model.scene.traverse(m=>{if(m.isMesh){m.geometry.dispose();m.material.dispose();}});
              d.viewer.renderer.dispose();d.canvas.remove();delete window.surfaceDiagnostic;
            }''')
    before = page.locator('#canvas').screenshot()
    change('faceWidth', .5)
    assert before != page.locator('#canvas').screenshot(), 'Slider did not change the rendered face'
    edited = download('#save')
    assert json.loads(edited)['sessions']['sodan']['parameters']['faceWidth'] == .5
    edited_glb = download('#save-glb')
    assert edited_glb != default_glb
    saved()
    page.reload(wait_until='domcontentloaded')
    loaded()
    assert float(page.locator('#slider-faceWidth').input_value()) == .5
    assert download('#save-glb') == edited_glb
    page.locator('#reset').click()
    assert hashlib.sha256(download('#save-glb')).hexdigest() == source_hash
    page.locator('#sliders-panel').evaluate('(e)=>e.open=true')
    page.locator('#user-preset').click()
    assert download('#save-glb') == default_glb
    page.locator('#file-input').set_input_files({'name': 'r6.json', 'mimeType': 'application/json', 'buffer': edited})
    page.wait_for_function('Number(document.querySelector("#slider-faceWidth")?.value)===.5')
    assert download('#save-glb') == edited_glb
    page.locator('#file-input').set_input_files({'name': 'user-r6.json', 'mimeType': 'application/json', 'buffer': user_bundle})
    page.wait_for_function('(v)=>Number(document.querySelector("#slider-faceWidth")?.value)===v', arg=preset['faceWidth'])
    migrated = json.loads(download('#save'))['sessions']['sodan']
    assert migrated['candidateId'] == 'sodan-f03-user-r3'
    assert migrated['parameters'] == preset
    assert migrated['history'] == user['history']
    assert migrated['cursor'] == user['cursor']
    assert migrated['lockedIds'] == user['lockedIds']
    assert download('#save-glb') == default_glb
    saved()
    page.set_viewport_size({'width': 390, 'height': 844})
    click_drawn('[data-angle="side"]')
    if evidence:
        page.screenshot(path=str(evidence / 'user-mobile-side.png'), full_page=True)

    # Old R6 edits stay under their own key. Only other heroes carry forward.
    page = browser.new_page(accept_downloads=True, viewport={'width': 1280, 'height': 900})
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(url + '?sodan=r6', wait_until='domcontentloaded')
    loaded()
    assert hashlib.sha256(download('#save-glb')).hexdigest() == old_hash
    page.locator('#file-input').set_input_files({'name': 'original-r6.json', 'mimeType': 'application/json', 'buffer': old_bundle})
    page.wait_for_function('Number(document.querySelector("#slider-lowerCheek")?.value)===1')
    views('before')
    change('faceWidth', .6)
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
    assert carried['sessions']['sodan']['parameters'] == preset
    assert carried['sessions']['seolo']['parameters']['chinWidth'] == .25
    assert download('#save-glb') == default_glb
    # The original R6 draft and its other-character edits remain readable.
    page.goto(url + '?sodan=r6', wait_until='domcontentloaded')
    loaded('seolo')
    page.locator('#hero').select_option('sodan')
    loaded()
    assert float(page.locator('#slider-faceWidth').input_value()) == .6
    assert not errors, errors
    browser.close()

print('HCE user default / repaired base / actual WebGL edits / JSON+GLB / reset+preset+reload / latest 30-step session and original R6 history / isolated drafts: PASS')
