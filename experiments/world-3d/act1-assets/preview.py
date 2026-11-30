"""Open the actual game directly and attach display-only ART-A1 samples in this browser session."""
import argparse
import json
from pathlib import Path
import sys
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve().parent
ROOT = HERE.parents[2]
sys.path.insert(0, str(ROOT/'topview/tests'))
from native_entry import enter_capture
from world3d_review import check_routes

SCENES=('ramp','stairs','bedrock','timber','forest','guardians','yard','gate','landing','procession','ritual')
REVIEW_SOURCE='/experiments/world-3d/act1-assets/preview.mjs'
HOOK='''  const {prepareAct1Preview}=await import("%s");
  const queryA1=new URLSearchParams(location.search);
  const reviewA1=await prepareAct1Preview({THREE,world,props,packet,map,terrain},
    queryA1.get('a1Scene'), queryA1.get('a1Base')!=='1');
''' % REVIEW_SOURCE


def configure(page):
    def hook(route):
        response=route.fetch()
        code=response.text()
        anchor="  const screen=document.createElement('canvas');"
        ctor='      this.worldStats={device};'
        if code.count(anchor)!=1 or code.count(ctor)!=1:
            raise AssertionError('Update the ART-A1 preview anchor for this game build.')
        route.fulfill(response=response,body=code.replace(anchor,HOOK+anchor)
                      .replace(ctor,ctor+'\n      this.act1Review=reviewA1;'))
    def local(route):
        path=urlsplit(route.request.url).path.lstrip('/')
        file=ROOT/path
        if not file.is_file():
            route.abort()
            return
        content_types={'.mjs':'text/javascript','.glb':'model/gltf-binary','.webp':'image/webp'}
        route.fulfill(path=file,content_type=content_types.get(file.suffix))
    page.route('**/world3d-view.mjs',hook)
    page.route('**/experiments/world-3d/act1-assets/*.mjs',local)
    page.route('**/topview/assets/world3d/act1/*',local)


def url(base,scene,baseline=False):
    old=urlsplit(base)
    query=dict(parse_qsl(old.query))
    query.setdefault('look','afternoon')
    query.update(a1Scene=scene,a1Base='1' if baseline else '0')
    return urlunsplit(old._replace(query=urlencode(query)))


def begin(browser,base,scene,baseline):
    ctx=browser.new_context(viewport={'width':1180,'height':760},device_scale_factor=1)
    page=ctx.new_page()
    errors=[]
    page.on('pageerror',lambda err:errors.append(str(err)))
    page.on('console',lambda msg:errors.append(msg.text) if 'Shader Error' in msg.text else None)
    configure(page)
    page.goto(url(base,scene,baseline),wait_until='domcontentloaded')
    enter_capture(page)
    page.wait_for_function('HonroApp.scene?.act1Review && HonroApp.scene.worldStats.frame>4')
    page.locator('#turn-banner').wait_for(state='hidden')
    page.locator('#equipment-acquired').wait_for(state='hidden')
    return ctx,page,errors


def position(page,zoom=1.7,yaw=0,pitch=44):
    previous=page.evaluate('''([zoom,yaw,pitch])=>{
      const s=HonroApp.scene;
      s.storyTween=s.storyFrame=s.goalFocus=null;
      if(s.resetCameraAngle){
        s.resetCameraAngle();
        if(yaw||pitch!==44)s.orbitCamera(yaw/.36,(pitch-44)/.28);
      } else if(yaw||pitch!==44) throw Error('Orbit requires the M3.2 game build');
      s.centerAt(s.act1Review.focus.x,s.act1Review.focus.y,true);
      s.manual=true;s.placeCamera(s.cx,s.cy,zoom);
      return s.worldStats.frame;
    }''',[zoom,yaw,pitch])
    page.wait_for_function('frame=>HonroApp.scene.worldStats.frame>=frame+4',arg=previous)


def record(page):
    return page.evaluate('''()=>{
      const s=HonroApp.scene,w=s.worldStats;
      const fields=['device','elevationRevision','collisionTriangles','calls','triangles','lastShadowCalls',
                    'lastShadowTriangles','textures','width','height','actors','lookProfile'];
      return {stats:Object.fromEntries(fields.filter(k=>k in w).map(k=>[k,w[k]])),
        camera:{cx:s.cx,cy:s.cy,zoom:s.zoomLevel,yaw:s.viewYaw,pitch:s.viewPitch},assets:s.act1Review.stats};
    }''')


def sample(page):
    return page.evaluate('''async()=>{
      const times=[];let previous;
      const start=performance.now();
      await new Promise(resolve=>requestAnimationFrame(function tick(t){
        if(previous)times.push(t-previous);
        previous=t;
        if(performance.now()-start<4000)requestAnimationFrame(tick);else resolve();
      }));
      times.sort((a,b)=>a-b);
      return {frames:times.length,medianMs:times[Math.floor(times.length*.5)],p95Ms:times[Math.floor(times.length*.95)]};
    }''')


def main():
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('--base',default='http://127.0.0.1:8785/topview/world3d.html')
    p.add_argument('--browser',type=Path,required=True)
    p.add_argument('--out',type=Path,required=True)
    p.add_argument('--scenes',choices=SCENES,nargs='+',default=SCENES)
    p.add_argument('--baseline',action='store_true')
    p.add_argument('--far',action='store_true')
    p.add_argument('--orbit',action='store_true')
    p.add_argument('--routes',action='store_true')
    p.add_argument('--timing',action='store_true')
    p.add_argument('--show',action='store_true')
    args=p.parse_args()
    args.out.mkdir(exist_ok=True,parents=True)
    result={}
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=args.browser,headless=False)
        for scene in args.scenes:
            ctx,page,errors=begin(browser,args.base,scene,args.baseline)
            views=[('base',1.70,0,44)]
            if args.far:
                views.append(('far',1.156,0,44))
            if args.orbit:
                yaw={'ramp':-48,'stairs':54,'bedrock':-48,'timber':-48}.get(scene,-110)
                views.append(('orbit',1.156,yaw,28))
            result[scene]={}
            for name,zoom,yaw,pitch in views:
                position(page,zoom,yaw,pitch)
                shot=f'{scene}-{name}'
                page.screenshot(path=args.out/f'{shot}.jpg',quality=94,animations='disabled')
                result[scene][name]=record(page)
            if args.timing:
                position(page)
                result[scene]['timing']=sample(page)
            if args.routes and scene=='ramp':
                steps=[]
                check_routes(page,steps,lambda:None,'grades')
                result[scene]['routes']=steps
            assert not errors,errors
            (args.out/'views.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n',encoding='utf8')
            print(scene,result[scene]['base']['stats'],flush=True)
            if args.show:
                input('Press Enter in this console to close the preview.\n')
            ctx.close()
        browser.close()


if __name__=='__main__':
    main()
