"""Existing ENV-A2 representative editor map + real GLTF PBR palette render.
QA camera controls are injected only in Playwright responses; no production editor API is added.
"""
import os, json, base64, io, math
from pathlib import Path
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/'_local/env-a2-r2'
OUT.mkdir(parents=True,exist_ok=True)
MODELS=OUT/'models'; MODELS.mkdir(exist_ok=True)
PROPS=ROOT/'topview/assets/world3d/props'
CAT=json.loads((ROOT/'topview/editable/terrain/doodads.json').read_text(encoding='utf-8'))
IDS=[i for i in CAT if i.startswith('cave-')]
BASE=os.environ.get('HONRO_R2_PUBLIC_ROOT','http://127.0.0.1:3000/').rstrip('/')+'/'
PUBLIC='HONRO_R2_PUBLIC_ROOT' in os.environ
def log_image(name,im):
    p=im.copy();p.thumbnail((840,560))
    b=io.BytesIO();p.convert('RGB').save(b,'JPEG',quality=62,optimize=True)
    print('R2_IMAGE '+name+' '+base64.b64encode(b.getvalue()).decode(),flush=True)
def capture(page,name):
    path=OUT/(name+'.png')
    page.locator('#world').screenshot(path=str(path),timeout=90000)
    im=Image.open(path)
    print('R2_SCENE',name,im.size,page.evaluate('HonroCteEditor.state().render.calls'),flush=True)
    log_image(name,im)
def route_editor(route):
    response=route.fetch()
    source=response.text()
    anchor='snapshot:()=>structuredClone(map),'
    if anchor not in source: raise RuntimeError('editor QA anchor absent')
    injected="""snapshot:()=>structuredClone(map),
    r2Review:(p)=>{
      view.sculptCamera(false);view.setOptions({grid:false,heights:false,walk:false,view:'game'});
      view.restoreCamera({target:p.target,span:p.span,yaw:p.yaw,pitch:p.pitch});
      if(p.free){view.sculptCamera(true);view.sculptPose(p.free[0],p.free[1]);}
    },
    r2BridgeReview:async(style)=>{
      const {createMap}=await import('./terrain-edit.mjs');
      const {CAVE_BRIDGE_STYLES}=await import('../src/cte/cave-structures.mjs');
      const sample=createMap({id:'env-a2-r2-structure-review',width:18,height:12,cellMeters:1,material:'rock'});
      sample.environment.look='cave';
      for(let y=0;y<=12;y++)for(let x=5;x<=11;x++)sample.terrain.heights[y*19+x]=-3;
      sample.structures=[{id:'span',kind:'bridge',style,start:[4,6],end:[12,6],width:CAVE_BRIDGE_STYLES[style].width,deckLift:.03}];
      setMap(sample,{unsaved:true});view.setOptions({grid:false,heights:false,walk:false,view:'game'});
      view.restoreCamera({target:[8,-.3,6],span:8.5,yaw:.48,pitch:.58});
    },
    """
    route.fulfill(response=response,body=source.replace(anchor,injected,1))
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/google-chrome'),args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':1920,'height':1200},device_scale_factor=1.25)
    errors=[]; http_errors=[]; models={}
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.on('console',lambda msg:errors.append(msg.text) if msg.type=='error' and ('shader' in msg.text.lower() or 'webglprogram' in msg.text.lower() or 'gltfloader' in msg.text.lower()) else None)
    def response(r):
        if '/props/cave-' in r.url and '.glb' in r.url: models[r.url.split('/')[-1].split('?')[0]]=r.status
        if r.status>=400 and ('cave-r2' in r.url or '/props/cave-' in r.url):http_errors.append((r.status,r.url))
    page.on('response',response);page.on('dialog',lambda d:d.accept())
    page.route('**/editor/editor.mjs',route_editor)
    page.goto(BASE+'topview/editor/',wait_until='domcontentloaded')
    page.wait_for_function('!!window.HonroCteEditor?.r2Review',timeout=90000)
    page.locator('#menus details').filter(has=page.locator('summary',has_text='테스트')).locator('summary').click()
    page.locator('#menus [data-action=envA2P2]').click()
    page.wait_for_function('HonroCteEditor.snapshot().mapId==="env-a2-p2-lab"',timeout=90000)
    page.wait_for_load_state('networkidle',timeout=90000)
    page.wait_for_timeout(1800)
    issues=page.evaluate('HonroCteEditor.state().issues')
    assert not issues,issues
    scene_list=[
      ('01-entrance',{'target':[30.8,1.25,6.2],'span':10,'yaw':.95,'pitch':.53}),
      ('02-chamber',{'target':[10,1.9,8],'span':9,'yaw':0,'pitch':.45,'free':[{'x':6.0,'y':8.0,'z':1.8},{'x':13.5,'y':8.0,'z':1.8}]}),
      ('02b-underground-water',{'target':[21.8,.2,17.5],'span':8.4,'yaw':.85,'pitch':.48}),
      ('03-village',{'target':[38.5,1.45,10.2],'span':12,'yaw':.48,'pitch':.62}),
      ('04-jamunsa-buddha',{'target':[36.5,5.1,27.7],'span':16,'yaw':.20,'pitch':.40}),
      ('05-mukjong-abyss',{'target':[23.5,5.4,24.8],'span':21,'yaw':.28,'pitch':.51}),
    ]
    for name,pose in scene_list:
        page.evaluate('p=>HonroCteEditor.r2Review(p)',pose)
        page.wait_for_timeout(650)
        capture(page,name)
    if not PUBLIC:
        # All 34 actual GLBs under the real Three.js PBR renderer, with mounted items oriented as used.
        page.evaluate("""async()=>{
          const {THREE,GLTFLoader}=await import('../characters/world-api.mjs');
          const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
          renderer.setPixelRatio(1);renderer.setSize(512,512);
          renderer.toneMapping=THREE.NeutralToneMapping;renderer.toneMappingExposure=1.12;
          const loader=new GLTFLoader();
          window.r2Asset=async(id)=>{
            const asset=await loader.loadAsync('../assets/world3d/props/'+id+'.glb');
            const scene=new THREE.Scene();scene.background=new THREE.Color('#252b2a');
            const hemi=new THREE.HemisphereLight(0xc6d0df,0x88827a,2.0);
            const key=new THREE.DirectionalLight(0xffdfba,2.2);key.position.set(-3,5,4);
            const rim=new THREE.DirectionalLight(0xb8d8f0,.85);rim.position.set(3,2,-4);
            scene.add(hemi,key,rim,asset.scene);
            if(['cave-stalactite','cave-root'].includes(id))asset.scene.rotation.x=Math.PI;
            if(['cave-work-lamp','cave-flowstone','cave-vine'].includes(id))asset.scene.rotation.x=Math.PI/2;
            asset.scene.updateMatrixWorld(true);
            const box=new THREE.Box3().setFromObject(asset.scene),size=box.getSize(new THREE.Vector3()),center=box.getCenter(new THREE.Vector3());
            const max=Math.max(size.x,size.y,size.z),cam=new THREE.PerspectiveCamera(36,1,.01,max*30+10);
            cam.position.copy(center).add(new THREE.Vector3(.70,.55,1.22).normalize().multiplyScalar(max*2.25));
            cam.lookAt(center);
            renderer.render(scene,cam);
            const image=renderer.domElement.toDataURL('image/png');
            const meshCount=asset.scene.children.length;
            const geometry=new Set(),materials=new Set(),textures=new Set();
            asset.scene.traverse(o=>{if(o.isMesh){geometry.add(o.geometry);for(const m of [].concat(o.material)){materials.add(m);for(const k of ['map','normalMap','roughnessMap','metalnessMap'])if(m[k])textures.add(m[k]);}}});
            geometry.forEach(x=>x.dispose());materials.forEach(x=>x.dispose());textures.forEach(x=>x.dispose());
            return {image,meshCount,size:size.toArray()};
          };
        }""")
        for id in IDS:
            row=page.evaluate('id=>r2Asset(id)',id)
            assert row['meshCount']>0,id
            im=Image.open(io.BytesIO(base64.b64decode(row['image'].split(',',1)[1]))).convert('RGB')
            im.save(MODELS/(id+'.png'))
            thumb=im.resize((128,128),Image.Resampling.LANCZOS)
            target=ROOT/'topview/assets'/CAT[id]['thumbnail']
            if target.suffix=='.svg':
                buf=io.BytesIO();thumb.save(buf,'PNG',optimize=True)
                target.write_text('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><image width="128" height="128" href="data:image/png;base64,'+base64.b64encode(buf.getvalue()).decode()+'"/></svg>',encoding='utf-8')
            else:thumb.save(target,'WEBP',quality=90)
            print('R2_ASSET',id,row['meshCount'],row['size'],flush=True)
        for n,start in enumerate(range(0,len(IDS),12),1):
            ids=IDS[start:start+12];cols=4;rows=math.ceil(len(ids)/cols);w=250;h=264
            sheet=Image.new('RGB',(cols*w,rows*h),'#252b2a');d=ImageDraw.Draw(sheet)
            for i,id in enumerate(ids):
                x=(i%cols)*w;y=(i//cols)*h
                im=Image.open(MODELS/(id+'.png')).resize((w,w),Image.Resampling.LANCZOS)
                sheet.paste(im,(x,y));d.text((x+6,y+w+1),id.removeprefix('cave-'),fill='#eeeeee')
            sheet.save(OUT/('model-sheet-'+str(n)+'.png'));log_image('model-sheet-'+str(n),sheet)
        # Actual existing CTE structure paths, not stand-in meshes.
        for style in ['cave-timber','cave-stone','cave-platform']:
            page.evaluate('style=>HonroCteEditor.r2BridgeReview(style)',style)
            page.wait_for_load_state('networkidle',timeout=90000);page.wait_for_timeout(650)
            assert not page.evaluate('HonroCteEditor.state().issues')
            capture(page,'structure-'+style)
            im=Image.open(OUT/('structure-'+style+'.png')).convert('RGB')
            # Preserve the full shot in the artifact, use a square center crop for the existing palette.
            side=min(im.size);x=(im.width-side)//2;y=(im.height-side)//2
            im.crop((x,y,x+side,y+side)).resize((128,128),Image.Resampling.LANCZOS).save(PROPS/'cave-thumbnails'/(style+'.webp'),'WEBP',quality=90)
    assert not errors,errors
    assert not http_errors,http_errors
    for id in ['cave-lean-house','cave-stone-house','cave-jamunsa','cave-relief-buddha','cave-mukjong-hung']:
        assert models.get(id+'.glb')==200,(id,models)
    print('R2_RENDER_OK',len(models),'model requests; actual editor images and WebGL PBR palette generated',flush=True)
    browser.close()
