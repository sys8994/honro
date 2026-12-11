"""Render review screenshots of a CTE HMAP in the real map editor (game view).

Usage: python topview/tools/capture-cte-stage.py <map.hmap.json> <poses.json> <out-dir> [base-url]
poses.json: [{"name":"01-overview","target":[x,z,y],"span":60,"yaw":0.6,"pitch":0.9}, ...]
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
      view.restoreCamera({target:p.target,span:p.span,yaw:p.yaw,pitch:p.pitch});},
    """
def route_editor(route):
    response = route.fetch(); body = response.text()
    anchor = 'snapshot:()=>structuredClone(map),'
    if anchor not in body: raise RuntimeError('editor QA anchor absent')
    route.fulfill(response=response, body=body.replace(anchor, INJECT, 1))
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM', '/usr/bin/google-chrome'),
        args=['--no-sandbox', '--disable-dev-shm-usage', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'])
    page = browser.new_page(viewport={'width': 1600, 'height': 1000}, device_scale_factor=1)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.on('dialog', lambda d: d.accept())
    page.route('**/editor/editor.mjs', route_editor)
    page.goto(base + 'topview/editor/', wait_until='domcontentloaded')
    page.wait_for_function('!!window.HonroCteEditor?.qaReview', timeout=120000)
    page.evaluate('t=>HonroCteEditor.qaLoad(t)', src.read_text(encoding='utf-8'))
    page.wait_for_load_state('networkidle', timeout=180000)
    page.wait_for_timeout(2500)
    issues = page.evaluate('HonroCteEditor.state().issues')
    print('ISSUES', json.dumps(issues, ensure_ascii=False)[:1500])
    for pose in poses:
        page.evaluate('p=>HonroCteEditor.qaReview(p)', pose)
        page.wait_for_timeout(int(pose.get('wait', 1500)))
        path = out / (pose['name'] + '.png')
        page.locator('#world').screenshot(path=str(path), timeout=180000)
        print('SHOT', path)
    print('ERRORS', errors[:10])
    browser.close()
