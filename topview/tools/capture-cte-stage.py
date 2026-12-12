"""Render review screenshots of a CTE HMAP in the real map editor (game view).

Usage: python topview/tools/capture-cte-stage.py <map.hmap.json> <poses.json> <out-dir> [base-url]
poses.json: [{"name":"01-overview","target":[x,z,y],"span":60,"yaw":0.6,"pitch":0.9}, ...]
For the free camera, use "eye" and "look" in world [x,y,z] instead of orbit fields.
HONRO_CTE_SKY=1 previews the in-game sky, horizon, distance fog and lighting.
Camera control is injected only into the Playwright response; no production API is added.
"""
import json, os, sys
from pathlib import Path
from playwright.sync_api import sync_playwright

src, poses, out = Path(sys.argv[1]), json.loads(Path(sys.argv[2]).read_text(encoding='utf-8')), Path(sys.argv[3])
base = (sys.argv[4] if len(sys.argv) > 4 else 'http://127.0.0.1:3000/').rstrip('/') + '/'
out.mkdir(parents=True, exist_ok=True)
INJECT = """snapshot:()=>structuredClone(map),
    qaLoad:(text)=>{setMap(readSource(text),{unsaved:true});},
    qaReview:(p)=>{view.sculptCamera(false);view.setOptions({grid:false,heights:false,walk:false,view:'game'});
      if(p.eye){
        const world=([x,y,z])=>({x,y,z});
        view.sculptCamera(true);view.sculptPose(world(p.eye),world(p.look));return;
      }
      view.restoreCamera({target:p.target,span:p.span,yaw:p.yaw,pitch:p.pitch});},
    """
def route_editor(route):
    response = route.fetch(); body = response.text()
    anchor = 'snapshot:()=>structuredClone(map),'
    if anchor not in body: raise RuntimeError('editor QA anchor absent')
    route.fulfill(response=response, body=body.replace(anchor, INJECT, 1))
# Optional still review in this one page, after loading the actual HMAP. Use
# the game renderers directly, leaving the editor and compiled surfaces intact.
def route_viewport(route):
    response = route.fetch()
    body = """import {worldLight} from '../src/world3d-light.mjs';
import {createWorldSky,prepareForestCanopy} from '../src/world3d-sky.mjs';
import {fieldZoom} from '../src/perspective.mjs';
import {tacticalFov,tacticalMapPixelsPerMeter} from '../src/tactical-camera.mjs';
""" + response.text()
    start = '  function draw(now) {'
    draw = 'localEnvironmentLighting(packet.environmentZones,target,sun,hemi,()=>renderer.render(scene,camera));'
    if start not in body or draw not in body:
        raise RuntimeError('viewport QA anchor absent')
    body = body.replace(start, """
  let lighting,sky;
  window.qaExterior=async()=>{
    await terrain.ready;
    const canopy=await prepareForestCanopy();
    const ground=landscape.children.find(g=>g.userData.terrain==='cteGround');
    sky=createWorldSky(scene,map.meta.stage,packet,ground,art,canopy,terrain.textures);
    scene.remove(hemi,sun);
    domainMarks.visible=false;
    lighting=worldLight(scene,renderer,landscape,props,null,true,null,source.environment.look,packet.placements,packet.environmentZones);
    schedule();
  };
""" + start, 1)
    body = body.replace(draw, """if(lighting){
      const normal=wh/(2*Math.tan(tacticalFov*Math.PI/360)*fieldZoom(ww,wh).normal*tacticalMapPixelsPerMeter);
      const offset=free?0:Math.max(0,camera.position.distanceTo(target)-normal);
      lighting.render(camera,new Map(),null,null,null,sky,now/1000,undefined,offset,target);
    }else """ + draw, 1)
    route.fulfill(response=response, body=body)

with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM', '/usr/bin/google-chrome'),
        args=['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport={'width': 1600, 'height': 1000}, device_scale_factor=1)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('dialog', lambda d: d.accept())
    exterior = os.environ.get('HONRO_CTE_SKY') == '1'
    if exterior:
        page.route('**/editor/viewport.mjs', route_viewport)
    page.route('**/editor/editor.mjs', route_editor)
    page.goto(base + 'topview/editor/', wait_until='domcontentloaded')
    page.wait_for_function('!!window.HonroCteEditor?.qaReview', timeout=120000)
    page.evaluate('t=>HonroCteEditor.qaLoad(t)', src.read_text(encoding='utf-8'))
    page.wait_for_load_state('networkidle', timeout=180000)
    page.wait_for_timeout(2500)
    issues = page.evaluate('HonroCteEditor.state().issues')
    print('ISSUES', json.dumps(issues, ensure_ascii=False)[:1500])
    if exterior:
        page.evaluate('window.qaExterior()')
    for pose in poses:
        page.evaluate('p=>HonroCteEditor.qaReview(p)', pose)
        page.wait_for_timeout(int(pose.get('wait', 1500)))
        path = out / (pose['name'] + '.png')
        page.locator('#world').screenshot(path=str(path), timeout=180000)
        print('SHOT', path)
    print('ERRORS', errors[:10])
    browser.close()
