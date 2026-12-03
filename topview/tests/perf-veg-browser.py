"""One focused real-editor/F5 run per revision, pinned camera and forest fixtures."""
import argparse
import hashlib
import json
import math
import os
from pathlib import Path
import re
import runpy
import statistics
import time

from playwright.sync_api import sync_playwright

TESTS = Path(__file__).resolve().parent
PREVIOUS = runpy.run_path(str(TESTS / 'cte18-browser.py'))
Editor = PREVIOUS['HydrologyEditor']
open_battle, battle_point = PREVIOUS['open_battle'], PREVIOUS['battle_point']
wait_for_walk, close_battle = PREVIOUS['wait_for_walk'], PREVIOUS['close_battle']

METER = r"""
(() => {
  const ctx = new WeakMap();
  const measure = window.vegMeasure = {
    phase:null, phases:{}, info:null,
    begin(name){this.phase=name;return this.phases[name]={frames:[],cpu:{},gpu:[],starts:[],buffer:{calls:0,bytes:0}};},
    stop(){this.phase=null;},
    cpu(name,t){const p=this.phases[this.phase];if(p)(p.cpu[name]??=[]).push(performance.now()-t);},
    draw(renderer, kind, fn, read) {
      const gl=renderer.getContext();
      let state=ctx.get(gl);
      if(!state){
        const ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');
        const debug=gl.getExtension('WEBGL_debug_renderer_info');
        state={ext,pending:[],disjoint:0};
        this.info={kind,timerAvailable:!!ext,renderer:gl.getParameter(debug?.UNMASKED_RENDERER_WEBGL??gl.RENDERER),
          samples:gl.getParameter(gl.SAMPLES),shadowEnabled:renderer.shadowMap.enabled,devicePixelRatio};
        ctx.set(gl,state);
      }
      const p=this.phases[this.phase];
      if(!p)return fn();
      const ext=state.ext;
      if(ext && state.pending.length){
        if(gl.getParameter(ext.GPU_DISJOINT_EXT)){
          state.disjoint++;
          for(const [q] of state.pending)gl.deleteQuery(q);
          state.pending=[];
        } else while(state.pending.length && gl.getQueryParameter(state.pending[0][0],gl.QUERY_RESULT_AVAILABLE)){
          const [q,owner]=state.pending.shift();
          owner.gpu.push(gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6);
          gl.deleteQuery(q);
        }
        this.info.disjoint=state.disjoint;
      }
      const query=ext&&state.pending.length<6&&this.phase.includes('camera')?gl.createQuery():null;
      if(query)gl.beginQuery(ext.TIME_ELAPSED_EXT,query);
      const start=performance.now();
      try{return fn();}
      finally{
        const submit=performance.now()-start;
        if(query){gl.endQuery(ext.TIME_ELAPSED_EXT);state.pending.push([query,p]);}
        p.frames.push({start,submit,...renderer.info.render,...renderer.info.memory,...read?.()});
      }
    },
  };
  const proto=WebGL2RenderingContext.prototype, upload=proto.bufferSubData;
  proto.bufferSubData=function(target,dst,data,srcOffset,length){
    const p=measure.phases[measure.phase];
    if(p&&target===this.ARRAY_BUFFER){
      p.buffer.calls++;
      p.buffer.bytes+=(length??(data.length-(srcOffset??0)))*(data.BYTES_PER_ELEMENT??1);
    }
    return upload.apply(this,arguments);
  };
  for(const type of ['pointerdown','pointermove','pointerup']){
    addEventListener(type,e=>{
      const p=measure.phases[measure.phase];
      if(p&&e.target.id==='world'&&type!=='pointermove')p.starts.push({type,t:performance.now()});
    },true);
  }
})();
"""


def attach_meter(page, prepare_battle=lambda body: body):
    page.add_init_script(METER)

    def replace_one(source, old, new):
        assert old in source, old
        return source.replace(old,new,1)

    def instrument(name, fn):
        loaded = {}

        def route(intercepted):
            request = intercepted.request
            if request.url not in loaded:
                headers = {k:v for k,v in request.headers.items() if k not in ['if-none-match','if-modified-since']}
                response = intercepted.fetch(headers=headers)
                assert response.ok,(request.url,response.status)
                loaded[request.url] = (response,fn(response.text()))
            response,body = loaded[request.url]
            intercepted.fulfill(response=response,body=body,headers={**response.headers,'cache-control':'no-store'})
        page.route('**/'+name+'.mjs',route)

    def scopes(body, names, exported=False):
        wrappers = []
        for name in names:
            pattern = (r'export ' if exported else '') + rf'(async )?function {name}\('
            match = re.search(pattern,body)
            if not match:
                continue
            asynchronous = bool(match.group(1))
            declaration = match.group(1) or ''
            # Keep original function references for other callbacks and recurse
            # through the wrapper for internal callers of the public function.
            original = declaration + f'function measured_{name}('
            body = body[:match.start()] + original + body[match.end():]
            wait = 'await ' if asynchronous else ''
            wrapper = (('export ' if exported else '') + declaration + f'function {name}(...args){{'
                f'const t=performance.now();try{{return {wait}measured_{name}(...args);}}'
                f'finally{{window.vegMeasure.cpu("{name}",t);}}}}')
            if exported:
                wrappers.append(wrapper)
            else:
                body = body[:match.start()] + wrapper + '\n' + body[match.start():]
        return body+'\n'+'\n'.join(wrappers)

    def editor_view(body):
        return replace_one(body,'renderer.render(scene,camera);',
            """window.vegMeasure.inspectProps=ids=>{
              const counts={};
              for(const group of [props,buildings])group.traverse(mesh=>{
                if(mesh.isInstancedMesh!==true||!mesh.visible||!mesh.layers.test(camera.layers))return;
                const count=(mesh.geometry.index?.count??mesh.geometry.attributes.position.count)/3;
                for(const id of ids)if(mesh.userData.objectIds?.includes(id))
                  counts[id]=(counts[id]??0)+count;
              });
              return counts;
            };
            window.vegMeasure.draw(renderer,'editor',()=>renderer.render(scene,camera),()=>{
              const ids=new Set(); let propTriangles=0,propBatches=0,propBytes=0;
              for(const group of [props,buildings])group.traverse(mesh=>{
                if(mesh.isInstancedMesh!==true)return;
                propBytes+=mesh.instanceMatrix.array.byteLength;
                if(!mesh.visible||!mesh.layers.test(camera.layers))return;
                const count=(mesh.geometry.index?.count??mesh.geometry.attributes.position.count)/3;
                propTriangles+=count*mesh.count; propBatches++;
                const meshIds=mesh.userData.objectIds;
                if(meshIds)for(let i=0;i<mesh.count;i++)if(meshIds[i])ids.add(meshIds[i]);
              });
              return {propTriangles,propBatches,propBytes,propIds:ids.size,measureIds:[...ids].filter(id=>id.startsWith('prop-'))};
            });""")

    def battle_view(body):
        return replace_one(body,'lighting.render(camera,actors,this.marks3d,this,e.b,this.sky,time);',
            """window.vegMeasure.draw(renderer,'battle',
              ()=>lighting.render(camera,actors,this.marks3d,this,e.b,this.sky,time),()=>lighting.stats());""")

    instrument('editor/viewport',editor_view)
    instrument('src/world3d-view',lambda body:battle_view(prepare_battle(body)))
    instrument('editor/editor',lambda body:scopes(body,[
        'placeEntity','hitAt','objectAt','validatePlacement','drawMinimap','updateOverlay','refreshMap','flushMap','flushChanges','finishQueued']))
    instrument('editor/document',lambda body:scopes(body,['mapHistory'],True))
    instrument('src/cte/map',lambda body:scopes(body,[
        'buildCtePacket','resolveCtePlacement','resolveCteHydrology'],True))
    instrument('src/world3d-props',lambda body:scopes(body,['buildWorldProps'],True))


def start(page, phase):
    page.evaluate('name=>{vegMeasure.begin(name);}',phase)


def stop(page, phase):
    return page.evaluate('name=>{vegMeasure.stop();return vegMeasure.phases[name];}',phase)


def distribution(values):
    if not values:
        return None
    data = sorted(values)
    return {'n':len(data),'p50':round(statistics.median(data),3),
            'p95':round(data[max(0,math.ceil(len(data)*.95)-1)],3),'total':round(sum(data),3)}


def summarize(samples):
    frames = samples['frames']
    names = ['calls','triangles','geometries','textures','propIds','propBatches','propTriangles','propBytes',
             'shadowCalls','shadowTriangles','shadowBakes','lastShadowCalls','lastShadowTriangles']
    return {
        'submitMs':distribution([f['submit'] for f in frames]),
        'drawIntervalMs':distribution([b['start']-a['start'] for a,b in zip(frames,frames[1:])]),
        'gpuMs':distribution(samples['gpu']),
        'webgl':{k:frames[-1][k] for k in names if frames and k in frames[-1]},
        'cpuMs':{k:distribution(v) for k,v in samples['cpu'].items()},
        'arrayBufferSubData':samples['buffer'],
    }


def variant(editor, directory, count):
    path = directory / f'pine-pass-{count}.hmap.json'
    source = json.loads(path.read_bytes())
    editor.import_map(path)
    editor.click('#quick-tools [data-action=resetCamera]')
    if editor.page.locator('#quick-tools [data-action=grid]').get_attribute('aria-pressed') == 'true':
        editor.click('#quick-tools [data-action=grid]')
    if editor.page.locator('[data-eye=locations]').get_attribute('data-visible') == 'true':
        editor.click('[data-eye=locations]')
    editor.page.mouse.move(3,3)
    editor.settle()
    assert editor.snap()==source,editor.notice()
    assert not editor.status()['issues'],editor.status()['issues']
    return source,hashlib.sha256(path.read_bytes()).hexdigest()


def shots(editor, directory, cohort):
    page = editor.page
    artifact = directory/f'editor-{cohort}.jpg'
    editor.key('Escape')
    page.mouse.move(4,4)
    editor.settle()
    editor.world.screenshot(path=artifact,type='jpeg',quality=91)


def close_view(editor, directory):
    # A fixed shoreline site puts the same pine, granite and ground at near
    # scale while retaining the rest of the forest as background.
    page = editor.page
    site=editor.coords((42.8,15.3))
    page.mouse.move(*site)
    for _ in range(6):
        page.mouse.wheel(0,-240)
        editor.settle()
    editor.key('Escape')
    page.mouse.move(4,4)
    editor.settle()
    status=editor.status()
    mesh_triangles=page.evaluate("()=>vegMeasure.inspectProps(['shore-6','pine-0189','pine-0291','pine-0357'])")
    editor.world.screenshot(path=directory/'editor-close.jpg',type='jpeg',quality=94)
    return {'camera':status['camera'],'render':status.get('render',{}).get('props'),'meshTriangles':mesh_triangles}


def camera_perf(editor):
    page = editor.page
    editor.key('c')
    camera = editor.status()['camera']
    rect = editor.world.bounding_box()
    x,y = rect['x']+rect['width']*.50, rect['y']+rect['height']*.50
    # Keep several independent real event/render pairs without synchronously
    # waiting for every frame. View, angle, motion and DPR match both builds.
    start(page,'camera')
    page.mouse.move(x,y)
    page.mouse.down(button='right')
    page.mouse.move(x+20,y-8,steps=4)
    page.mouse.up(button='right')
    page.mouse.down()
    page.mouse.move(x-30,y+13,steps=6)
    page.mouse.up()
    page.mouse.wheel(0,-140)
    editor.settle()
    page.mouse.wheel(0,140)
    editor.settle()
    measured = summarize(stop(page,'camera'))
    frame_work=editor.status().get('render',{}).get('frameCpuMs')
    if frame_work and measured['submitMs']:
        measured['editorDrawWorkMs']=distribution(frame_work[-measured['submitMs']['n']:])
    editor.click('#quick-tools [data-action=resetCamera]')
    return {'startingCamera':camera,'operations':'right-pan, left-orbit, wheel zoom/unzoom',**measured}


def brush_perf(editor, source, single=True):
    page = editor.page
    editor.pitch(78)
    editor.click('[data-layer=doodads]')
    editor.click('[data-asset=pine_a]')
    settings = page.locator('#palette details').filter(has_text='배치 설정')
    if settings.get_attribute('open') is None:
        settings.locator('summary').click()
    editor.field('scale',.8,'#palette')
    editor.key('b')
    assert editor.status()['mode']=='paint',editor.status()
    if single:
        points = [(16.5,46.5)]
        phase = 'single'
    else:
        points = [(x+.5,46.5) for x in range(15,40)]
        phase = 'stroke'
    coords=[editor.coords(point) for point in points]
    before=len(source['entities'])
    page.mouse.move(*coords[0])
    editor.settle()
    previous=editor.status()
    start(page,phase)
    started=time.perf_counter()
    page.mouse.down()
    for x,y in coords[1:]:
        page.mouse.move(x,y)
    page.mouse.up()
    input_ms=(time.perf_counter()-started)*1000
    page.wait_for_function(
        'n=>HonroCteEditor.snapshot().entities.length>=n',arg=before+len(points),timeout=40000)
    editor.settle()
    result=editor.snap()
    new=result['entities'][before:]
    assert len(new)==len(points),new
    assert not editor.status()['issues'],editor.status()['issues']
    try:
        page.wait_for_function('''({phase,ids})=>vegMeasure.phases[phase].frames.some(f=>
          ids.every(id=>f.measureIds.some(other=>other===id)))''',
          arg={'phase':phase,'ids':[row['id'] for row in new]},timeout=2500)
    except Exception:
        pass
    samples=stop(page,phase)
    first=samples['starts'][0]['t']
    up=samples['starts'][-1]['t']
    ids={row['id'] for row in new}
    final=next((f for f in samples['frames'] if ids.issubset(set(f['measureIds']))),None)
    any_new=[f for f in samples['frames'] if ids.intersection(set(f['measureIds']))]
    latency = {
        'pointerToFirstPropDrawMs':round(any_new[0]['start']-first,3) if any_new else None,
        'pointerUpToAllPropsDrawMs':round(max(0,final['start']-up),3) if final else None,
        'wallInputDispatchMs':round(input_ms,3),
        'pointerHoldMs':round(up-first,3),
        'firstDrawScope':'model IDs in visible instanced groups at actual WebGL draw entry',
    }
    current=editor.status()
    start(page,'undo')
    editor.key('Control+z')
    assert editor.snap()==source,editor.notice()
    undo=summarize(stop(page,'undo'))
    editor.key('Control+y')
    assert editor.snap()==result,editor.notice()
    if not single:
        editor.key('Delete')
        deleted=editor.snap()
        assert len(deleted['entities'])==len(result['entities'])-1,editor.notice()
        editor.key('Control+z')
        assert editor.snap()==result,editor.notice()
    editor.key('Control+z')
    assert editor.snap()==source,editor.notice()
    return {'placed':len(points),'latency':latency,'compile':current['compile'],
            'beforeEdits':previous.get('objectEdits'),'afterEdits':current.get('objectEdits'),
            'beforeRendering':previous.get('render',{}).get('props'),
            'afterRendering':current.get('render',{}).get('props'),
            'undo':undo,**summarize(samples)}


SHOT = r"""()=>{
  const a=HonroApp,e=a.engine,u=e.active,s=HONRO_CORE.SKILLS.A01;
  const limits=e.aimElevation(u,s), angle=180;
  const elevation=limits.min, power=.12, heading=angle*Math.PI/180;
  a.selected='A01';
  e.face(u,Math.cos(heading),-Math.sin(heading));
  e.setAimElevation(u,s,elevation);
  a.dirty=true;
  const prediction=e.predict(u,s,angle,power,undefined,true,false,elevation);
  window.forestShot={guide:prediction.firstContact?.xyz,surface:prediction.terrain};
  const before=e.onWorldContact;
  e.onWorldContact=(p,h)=>{
    before?.(p,h);
    forestShot.impact??={xyz:h.xyz,skill:p.skill,surface:h.worldSurface?.id??h.terrain?.id??h.id};
  };
  const fire=e.fire;
  e.fire=function(...args){
    if(args[3])forestShot.ai={skill:args[0],side:this.active.side};
    return fire.apply(this,args);
  };
  return {angle,elevation,power,fired:e.fire('A01',angle,power,false,undefined,elevation),step:e.simulationStep};
}"""


def mouse_shot(editor, game, frame, folder, aim=(35.5,30.5), tactical=False):
    frame.wait_for_function('HonroApp.canInput() && HonroApp.engine.active.side===0',timeout=65000)
    game.locator('#battlecanvas').focus()
    if not tactical or not frame.evaluate('HonroApp.scene.aimMode()'):
        editor.page.keyboard.press('z')
    if tactical and frame.evaluate('HonroApp.scene.artilleryView'):
        game.locator('#aim3d-view').click()
        frame.wait_for_function('!HonroApp.scene.artilleryView')
    target=battle_point(editor,game,frame,aim,button='left')
    frame.evaluate('''()=>{
      const a=HonroApp,e=a.engine,fire=e.fire,prior=e.onWorldContact;
      window.forestUiShot={};
      e.fire=function(id,angle,power,ai,order,elevation){
        if(!ai){
          const prediction=this.predict(this.active,HONRO_CORE.SKILLS[id],angle,power,undefined,true,false,elevation);
          Object.assign(forestUiShot,{id,angle,power,elevation,guide:prediction.firstContact?.xyz,
            displayPower:a.scene.xyzPreview?.power,displayAngle:a.scene.xyzPreview?.angle,displayElevation:a.scene.xyzPreview?.elevation});
        }
        return fire.call(this,id,angle,power,ai,order,elevation);
      };
      e.onWorldContact=(p,h)=>{
        prior?.(p,h);
        if(p.skill===forestUiShot.id)forestUiShot.actual??=h.xyz;
      };
    }''')
    fire=game.locator('#fire')
    frame.wait_for_function('!document.querySelector("#fire").disabled')
    rect=fire.bounding_box()
    editor.page.mouse.move(rect['x']+rect['width']/2,rect['y']+rect['height']/2)
    editor.page.mouse.down()
    try:
        frame.wait_for_function('HonroApp.spatialCharge?.power>.16',timeout=25000)
    finally:
        editor.page.mouse.up()
    try:
        frame.wait_for_function('window.forestUiShot?.actual',timeout=65000)
    except Exception as error:
        raise AssertionError(frame.evaluate('''()=>({receipt:forestUiShot,phase:HonroApp.engine.b.phase,
          point:HonroApp.engine.actorWorld(HonroApp.engine.active)})''')) from error
    receipt=frame.evaluate('forestUiShot')
    assert receipt['id']=='A01' and receipt['angle']==receipt['displayAngle'],receipt
    assert receipt['power']==receipt['displayPower'] and receipt['elevation']==receipt['displayElevation'],receipt
    error=math.dist([receipt['guide'][k] for k in 'xyz'],[receipt['actual'][k] for k in 'xyz'])
    assert error<.04,receipt
    game.locator('#battlecanvas').locator('..').screenshot(path=folder/'f5-mouse-shot.jpg',type='jpeg',quality=90)
    return {'target':target,'guideImpactErrorM':error,**receipt}


def battle_perf(editor, source, folder, count, ui=False):
    started = time.perf_counter()
    game,frame = open_battle(editor)
    elapsed = (time.perf_counter()-started)*1000
    canvas=game.locator('#battlecanvas')
    rect=canvas.bounding_box()
    x,y=rect['x']+rect['width']*.55,rect['y']+rect['height']*.4
    start(frame,'battle-camera')
    editor.page.mouse.move(x,y,steps=7)
    editor.page.mouse.wheel(0,-110)
    editor.page.mouse.move(x-75,y+35,steps=7)
    frame.wait_for_timeout(1000)
    measured=summarize(stop(frame,'battle-camera'))
    camera = frame.evaluate('()=>{const s=HonroApp.scene;return {yaw:s.viewYaw,pitch:s.viewPitch,zoom:s.zoomLevel,cx:s.cx,cy:s.cy};}')
    output={'loadToInputMs':round(elapsed,3),'camera':measured,'endingCamera':camera,
            'native':frame.evaluate('HonroApp.scene.worldStats'),'device':frame.evaluate('vegMeasure.info')}
    if count==500:
        canvas.locator('..').screenshot(path=folder/'f5-500.jpg',type='jpeg',quality=91)
        goal=[39.5,31.5]
        output['moveTarget']=battle_point(editor,game,frame,goal)
        output['walk']=wait_for_walk(frame,goal)
        output['fire']=frame.evaluate(SHOT)
        assert output['fire']['fired'] and output['fire']['step']==1/30,output['fire']
        frame.wait_for_function('!!window.forestShot?.impact?.xyz',timeout=40000)
        output['shot']=frame.evaluate('forestShot')
        if output['shot'].get('guide'):
            d=math.dist([output['shot']['guide'][k] for k in 'xyz'],[output['shot']['impact']['xyz'][k] for k in 'xyz'])
            assert d<.04,output['shot']
            output['guideImpactErrorM']=d
        if ui:
            output['mouseShot']=mouse_shot(editor,game,frame,folder)
    close_battle(editor,source)
    return output


def artillery_view(editor, source, folder):
    game,frame=open_battle(editor)
    battlefield=game.locator('#battlecanvas')
    game.locator('#combat-skills .skill-button').first.click()
    if not frame.evaluate('HonroApp.scene.aimMode()'):
        game.locator('#move-lock').click()
    frame.wait_for_function('HonroApp.scene.aimMode() && !!HonroApp.scene.xyzPreview?.prediction?.points?.length',
                            timeout=30000)
    toggle=game.locator('#aim3d-view')
    if frame.evaluate('HonroApp.scene.artilleryView'):
        toggle.click()
        frame.wait_for_function('!HonroApp.scene.artilleryView',timeout=30000)
    previous_frame=frame.evaluate('HonroApp.scene.worldStats.frame')
    toggle.click()
    frame.wait_for_function('f=>HonroApp.scene.artilleryVisible&&HonroApp.scene.worldStats.frame>f',
                            arg=previous_frame,timeout=30000)
    battlefield.locator('..').screenshot(path=folder/'f5-artillery.jpg',type='jpeg',quality=91)
    artillery=frame.evaluate('''()=>({active:HonroApp.scene.artilleryView,
      visible:HonroApp.scene.artilleryVisible,blocked:HonroApp.scene.artilleryBlocked,
      props:HonroApp.scene.worldStats.propLod,frame:HonroApp.scene.worldStats.frame})''')
    toggle.click()
    frame.wait_for_function('!HonroApp.scene.artilleryView',timeout=30000)
    close_battle(editor,source)
    return artillery


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base', required=True)
    parser.add_argument('--label',choices=['before','after'],required=True)
    parser.add_argument('--fixtures',type=Path,required=True)
    parser.add_argument('--out',type=Path,required=True)
    parser.add_argument('--sizes',type=int,nargs='+',default=[0,50,100,300,500,1000])
    parser.add_argument('--close-only',action='store_true')
    parser.add_argument('--with-close',action='store_true')
    parser.add_argument('--aim-only',action='store_true')
    args=parser.parse_args()
    args.out.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw:
        flags=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']
        browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),args=flags)
        page=browser.new_page(viewport={'width':1280,'height':800},device_scale_factor=1,
                              accept_downloads=True,reduced_motion='reduce')
        page.set_default_timeout(35000)
        attach_meter(page)
        ed=Editor(page,args.base,args.out)
        report={'label':args.label,'chromium':browser.version,'viewport':[1280,800],'devicePixelRatio':1,
                'flags':flags,'reducedMotion':True,'sizes':{}}
        existing = args.out/'run.json'
        if existing.exists():
            prior = json.loads(existing.read_bytes())
            assert prior['label']==args.label and prior['chromium']==browser.version
            report['sizes'].update(prior['sizes'])
        if args.aim_only:
            source,sha=variant(ed,args.fixtures,500)
            aim=artillery_view(ed,source,args.out)
            (args.out/'aim-camera.json').write_text(json.dumps({**aim,'fixtureSHA256':sha},indent=2)+'\n')
        if args.close_only or args.with_close:
            _,sha=variant(ed,args.fixtures,500)
            detail=close_view(ed,args.out)
            (args.out/'close-camera.json').write_text(json.dumps({**detail,'fixtureSHA256':sha},indent=2)+'\n')
        for count in ([] if args.close_only or args.aim_only else args.sizes):
            print(f'{args.label} {count} start',flush=True)
            source,sha=variant(ed,args.fixtures,count)
            row={'fixtureSHA256':sha,'editor':camera_perf(ed),'compile':ed.status()['compile']}
            if count in [300,500]:
                shots(ed,args.out,count)
            if count in [50,500]:
                row['single']=brush_perf(ed,source)
            if count==500:
                row['stroke']=brush_perf(ed,source,single=False)
            if count in [500,1000]:
                row['battle']=battle_perf(ed,source,args.out,count,args.label=='after')
            print(f'{args.label} {count} finished',flush=True)
            report['sizes'][count]=row
            report['editorDevice']=page.evaluate('vegMeasure.info')
            report['pageErrors']=ed.errors
            (args.out/'run.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
        assert not ed.errors,ed.errors
        browser.close()


if __name__=='__main__':
    main()
