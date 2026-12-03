"""Capture the same CTE1.8 maps before/after CTE1.9 in Chromium.

Serve the unmodified checkout and the CTE1.9 checkout on distinct ports.
Use --label before on the former, --label after on the latter. SwiftShader is
used by default. The WebM stream is captured from actual WebGL drawings with
timestamps. MP4 transcoding preserves the observed sample cadence.
"""
import argparse
import base64
from hashlib import sha256
import json
import math
import os
from pathlib import Path
import runpy
import subprocess
import time

from playwright.sync_api import sync_playwright


ROOT = Path(__file__).resolve().parents[2]
EXAMPLES = ROOT / 'topview/evidence/cte18'
CTE18 = runpy.run_path(str(Path(__file__).with_name('cte18-browser.py')))
Editor = CTE18['HydrologyEditor']


CAPTURE_CANVAS = """async({milliseconds, targetRate})=>{
  const canvas=document.querySelector('#world');
  const track=canvas.captureStream(targetRate).getVideoTracks()[0];
  const observer=track.clone();
  const frames=[];
  const reader=globalThis.MediaStreamTrackProcessor
    ?new MediaStreamTrackProcessor({track:observer}).readable.getReader():null;
  const record=new MediaRecorder(new MediaStream([track]),{
    mimeType:'video/webm;codecs=vp8',videoBitsPerSecond:3000000
  });
  const data=[];
  record.ondataavailable=event=>{if(event.data.size)data.push(event.data);};
  const stopped=new Promise((resolve,reject)=>{
    record.onstop=resolve;
    record.onerror=()=>reject(Error('canvas recording failed'));
  });
  let watching;
  if(reader)watching=(async()=>{
    for(;;){
      const {value,done}=await reader.read();
      if(done)break;
      frames.push(value.timestamp/1000000);
      value.close();
    }
  })();
  const start=performance.now();
  record.start();
  await new Promise(resolve=>setTimeout(resolve,milliseconds));
  record.stop();
  await stopped;
  track.stop();
  observer.stop();
  if(reader){
    await reader.cancel();
    await watching;
  }
  const blob=new Blob(data,{type:'video/webm'});
  const encoded=await new Promise((resolve,reject)=>{
    const file=new FileReader();
    file.onload=()=>resolve(file.result.split(',')[1]);
    file.onerror=reject;
    file.readAsDataURL(blob);
  });
  return {encoded,frames,elapsed:(performance.now()-start)/1000,
    width:canvas.width,height:canvas.height,processor:!!reader};
}"""


def capture_clip(ed, name, ms, target_rate):
    ed.page.emulate_media(reduced_motion='no-preference')
    captured = ed.page.evaluate(CAPTURE_CANVAS, {'milliseconds':ms, 'targetRate':target_rate})
    ed.page.emulate_media(reduced_motion='reduce')
    webm = ed.directory / (name + '.webm')
    webm.write_bytes(base64.b64decode(captured.pop('encoded')))
    stream = json.loads(subprocess.check_output(
        ['ffprobe','-v','error','-select_streams','v:0','-show_frames',
         '-show_entries','frame=best_effort_timestamp_time','-of','json',str(webm)],text=True))['frames']
    times = [float(frame['best_effort_timestamp_time']) for frame in stream]
    assert len(times) >= 6 and times[-1]-times[0] >= 5, times
    checksum_rows = subprocess.check_output(
        ['ffmpeg','-v','error','-threads','1','-i',str(webm),'-f','framemd5','-'],text=True).splitlines()
    unique = len({row.split(',')[-1].strip() for row in checksum_rows if not row.startswith('#')})
    assert unique >= 6, unique
    mp4 = ed.directory / (name + '.mp4')
    subprocess.run(
        ['ffmpeg','-v','error','-y','-threads','1','-i',str(webm),'-filter_threads','1',
         '-vf','scale=trunc(iw/2)*2:trunc(ih/2)*2,format=yuv420p','-fps_mode','passthrough',
         '-c:v','libx264','-threads','2','-crf','21','-bf','0','-enc_time_base','1:1000',
         '-video_track_timescale','1000','-movflags','+faststart',str(mp4)],check=True)
    frames = captured['frames']
    captured.update(encoderTimestamps=times,encodedFrames=len(times),uniqueEncodedFrames=unique,
                    duration=round(times[-1]-times[0],3),actualFPS=round((len(times)-1)/(times[-1]-times[0]),2),
                    sourceFrames=len(frames) if frames else len(times))
    return captured


def still(ed, name):
    ed.page.mouse.move(3,3)
    ed.settle()
    ed.world.screenshot(path=ed.directory/(name+'.jpg'),type='jpeg',quality=91)
    return ed.status()['camera']


def import_fixture(ed, name, polish):
    path = EXAMPLES / (name+'.hmap.json')
    original = json.loads(path.read_text())
    loaded = original
    if polish:
        loaded = {**original,'hydrology':{**original['hydrology'],'flowVersion':2}}
        path = ed.directory / (name+'-v2.hmap.json')
        path.write_text(json.dumps(loaded,ensure_ascii=False))
    ed.import_map(path)
    assert ed.snap() == loaded and not ed.status()['issues'], ed.status()
    ed.click('#quick-tools [data-action=resetCamera]')
    if ed.page.locator('#quick-tools [data-action=grid]').get_attribute('aria-pressed') == 'true':
        ed.click('#quick-tools [data-action=grid]')
    if ed.page.locator('[data-eye=locations]').get_attribute('data-visible') == 'true':
        ed.click('[data-eye=locations]')
    ed.page.mouse.move(3,3)
    return loaded


def visual_camera(ed, name):
    frames = {'game':still(ed,name+'-game')}
    ed.capture(name+'-wide')
    frames['wide'] = ed.status()['camera']
    if name == 'stream-edited':
        ed.key('c')
        ed.camera_drag(-28,-9)
        # Centering the zoom on the camera ray avoids a bias from changes
        # to the edge of the water used by viewport picking.
        rect = ed.world.bounding_box()
        ed.page.mouse.move(rect['x']+rect['width']/2,rect['y']+rect['height']/2)
        ed.page.mouse.wheel(0,-265)
        ed.key('Escape')
        ed.settle()
    frames['detail'] = still(ed,name+'-detail')
    return frames


def visual(ed, label, seconds, rate, selected):
    results = {}
    for name in selected or ['stream-edited','terrace-edited']:
        source = import_fixture(ed,name,label=='after')
        packet = ed.analyze('packet-'+name)
        frames = visual_camera(ed,name)
        motion = capture_clip(ed,name,round(seconds*1000),rate)
        original_hash = sha256((EXAMPLES/(name+'.hmap.json')).read_bytes()).hexdigest()
        results[name] = {'sourceMap':source['mapId'],'originalFileSHA256':original_hash,
                         'camera':frames,'clip':motion,'outlets':packet['outlets'],
                         'flowKinds':packet['reaches'],'waterFaces':packet['waterFaces']}
    return results


def attach_fixed_clock(page):
    """Expose a test-only clock on the editor's real scene, without a new renderer."""
    def viewport(route):
        response=route.fetch()
        body=response.text()
        time_call='terrain.update(reducedMotion.matches?0:now/1000,true);'
        draw_call='renderer.render(scene,camera);'
        header='return {setMap,setOptions,'
        assert time_call in body and draw_call in body and header in body
        body=body.replace(time_call,'terrain.update(window.cte19FixedTime??(reducedMotion.matches?0:now/1000),true);',1)
        body=body.replace(draw_call,draw_call+' window.cte19DrawnTime=window.cte19FixedTime;',1)
        body=body.replace(header,'window.cte19Seek=seconds=>{window.cte19FixedTime=seconds;schedule();}; '+header,1)
        route.fulfill(response=response,body=body)
    page.route('**/editor/viewport.mjs',viewport)


def stepped(ed,label,count):
    import_fixture(ed,'stream-edited',label=='after')
    camera=visual_camera(ed,'stream-edited')['detail']
    frames=ed.directory/'water-step-frames'
    frames.mkdir(exist_ok=True)
    for index in range(count):
        seconds=index/30
        ed.page.evaluate('t=>window.cte19Seek(t)',seconds)
        ed.page.wait_for_function('t=>window.cte19DrawnTime===t',arg=seconds)
        ed.world.screenshot(path=frames/(f'{index:03}.jpg'),type='jpeg',quality=90)
    unique=len({sha256((frames/f'{i:03}.jpg').read_bytes()).hexdigest() for i in range(count)})
    assert unique>count*.9,unique
    dest=ed.directory/'stream-clock-steps.mp4'
    subprocess.run(['ffmpeg','-v','error','-y','-framerate','30','-i',str(frames/'%03d.jpg'),
                    '-frames:v',str(count),'-vf','scale=trunc(iw/2)*2:trunc(ih/2)*2,format=yuv420p',
                    '-filter_threads','1','-c:v','libx264','-threads','2','-crf','18','-movflags','+faststart',str(dest)],
                   check=True)
    return {'camera':camera,'simulatedTimes':[i/30 for i in range(count)],'distinctSamples':unique,
            'clockSamplesPerSecond':30,'recording':'deterministic shader time samples, not wall-clock performance'}


def native(ed, label):
    source = import_fixture(ed,'stream-edited',label=='after')
    exported = ed.directory/'stream-roundtrip.hmap.json'
    ed.export_map(exported)
    assert json.loads(exported.read_text())==source
    ed.import_map(exported)
    assert ed.snap()==source
    cli=('node','topview/tools/cte-map-cli.mjs','validate',str(exported))
    revision=subprocess.check_output(cli,cwd=ROOT,text=True).split()[-1]
    result=CTE18['playtest'](ed,source)
    assert result['revision']==revision,(result,revision)
    return result


def upgrade(ed):
    original=import_fixture(ed,'stream-edited',False)
    old_outlets=ed.status()['hydrology']['outlets']

    def preview():
        ed.menu(3,'[data-action=hydrologySettings]')
        ed.field('flowVersion',2)
        ed.click('[data-dialog-preview=hydrology]')
        assert ed.page.locator('#dialog-confirm').is_enabled()
        assert ed.snap()==original

    preview()
    ed.key('Escape')
    assert ed.snap()==original
    preview()
    ed.click('#dialog-confirm')
    applied=ed.snap()
    expected={**original,'hydrology':{**original['hydrology'],'flowVersion':2}}
    assert applied==expected
    ed.page.keyboard.press('Control+z')
    ed.settle()
    assert ed.snap()==original
    ed.page.keyboard.press('Control+y')
    ed.settle()
    assert ed.snap()==applied
    assert ed.status()['hydrology']['outlets']==old_outlets
    return {'previewCancelReadOnly':True,'applyOnlyVersion':True,'undoRedo':True,'outletsPreserved':True}


TIMED_EXPORTS = {
    'hydrology.mjs': {'resolveHydrology':'resolve'},
    'map.mjs': {'buildCtePacket':'build','applyCteHydrology':'apply'},
    'world3d-collision.mjs': {'buildWorldCollision':'collision'}
}


def attach_timers(page):
    """Measure the actual browser's calls without changing production code."""
    page.add_init_script('window.cte19Timing = {};')
    for file, functions in TIMED_EXPORTS.items():
        def dispatch(route, _request, functions=functions):
            response = route.fetch()
            body = response.text()
            for export, label in functions.items():
                head = 'export function '+export+'('
                assert head in body, export
                implementation = 'cte19Instrumented_'+export
                body = body.replace(head,'function '+implementation+'(',1)
                body += f"""\nexport function {export}(...args){{
                  const start=performance.now();
                  try{{return {implementation}(...args);}}
                  finally{{(window.cte19Timing.{label}??=[]).push(performance.now()-start);}}
                }}\n"""
            route.fulfill(response=response,body=body)
        location = 'cte/' if file in ['hydrology.mjs','map.mjs'] else ''
        page.route('**/topview/src/'+location+file,dispatch)
    def viewport(route):
        response = route.fetch()
        body = response.text()
        header = 'return {setMap,setOptions,'
        assert header in body
        body = body.replace(header, """return {setMap:(...args)=>{
          const start=performance.now();
          try{return setMap(...args);}
          finally{(window.cte19Timing.viewport??=[]).push(performance.now()-start);}
        },setOptions,""",1)
        route.fulfill(response=response,body=body)
    page.route('**/editor/viewport.mjs',viewport)


def large_fixture(ed, polish):
    source = json.loads((EXAMPLES/'terrace-gates.hmap.json').read_text())
    source['mapId'] = 'large-auto-cte18'
    prior, grid = dict(source['grid']), source['grid']
    grid.update(width=128,height=96)
    for key, default in [('heights',0),('materials','grass'),('voidMask',False)]:
        extra = int(key=='heights')
        old_w, old_h = prior['width']+extra, prior['height']+extra
        new_w, new_h = grid['width']+extra, grid['height']+extra
        previous = source['terrain'][key]
        source['terrain'][key] = [default]*(new_w*new_h)
        for y in range(old_h):
            source['terrain'][key][y*new_w:y*new_w+old_w] = previous[y*old_w:(y+1)*old_w]
    for y in (11,19):
        source['terrain']['cliffEdges'].append({'axis':'x','x':32,'y':y})
    source['terrain']['cliffEdges'].sort(key=lambda edge:(edge['y'],edge['x'],edge['axis']))
    if polish:
        source['hydrology']['flowVersion']=2
    path = ed.directory/'large-auto.hmap.json'
    path.write_text(json.dumps(source,ensure_ascii=False))
    return path


def counted_ms(timing):
    return {name:{'count':len(values),'sumMs':round(sum(values),2),'samplesMs':list(map(lambda x:round(x,2),values))}
            for name,values in timing.items()}


def performance(ed, label):
    path = large_fixture(ed,label=='after')
    timer = lambda: ed.page.evaluate('structuredClone(window.cte19Timing)')
    clear = lambda: ed.page.evaluate('window.cte19Timing={}')
    clear()
    t = time.perf_counter()
    ed.import_map(path)
    import_ms = (time.perf_counter()-t)*1000
    initial = ed.status()
    initial_timings = counted_ms(timer())
    assert not initial['hydrology']['outlets'] and not initial['issues'], initial
    if ed.page.locator('#quick-tools [data-action=grid]').get_attribute('aria-pressed') == 'true':
        ed.click('#quick-tools [data-action=grid]')
    mini=ed.page.locator('#minimap')
    box=mini.bounding_box()
    k=min((472-12)/128,(270-12)/96)
    x=((472-128*k)/2+14*k)*box['width']/472
    y=((270-96*k)/2+10*k)*box['height']/270
    mini.click(position={'x':x,'y':y})
    ed.pitch(84)
    ed.page.mouse.move(660,420)
    ed.page.mouse.wheel(0,-620)
    ed.settle()
    ed.tool('lower','sculpt')
    ed.field('amount',3,'#palette')
    point=ed.coords(ed.cell(11,10))
    hit=ed.page.evaluate('([x,y])=>HonroCteEditor.pick(x,y,{surface:"ground"})',point)
    assert (hit['cellX'],hit['cellY'])==(11,10), hit

    count=len(ed.status()['buildMs'])
    clear()
    t=time.perf_counter()
    ed.page.mouse.click(*point)
    ed.page.wait_for_function('HonroCteEditor.state().hydrology?.outlets?.length===1',timeout=90000)
    edit_ms=(time.perf_counter()-t)*1000
    timing = counted_ms(timer())
    after=ed.status()
    assert not after['issues'] and math.isclose(after['hydrology']['outlets'][0]['width'],5/3,abs_tol=.000001),after
    base = {'resolution':ed.page.viewport_size,'grid':ed.snap()['grid'],'camera':after['camera'],
            'loadMs':round(import_ms,2),'loadPhases':initial_timings,'editToUpdatedPacketMs':round(edit_ms,2),
            'editorUpdateMs':after['buildMs'][count:],'editPhases':timing,
            'width':after['hydrology']['outlets'][0]['width'],'compile':after.get('compile')}
    print('height',json.dumps(base,ensure_ascii=False),flush=True)

    # Changing only one material updates substrate but does not reroute flow.
    material_cell=ed.cell(11,10)
    index=10*128+11
    old=ed.snap()['terrain']['materials'][index]
    target='dirt' if old=='rock' else 'rock'
    material=ed.page.locator(f'[data-material={target}]').first
    if not material.is_visible():
        ed.click('[data-tool-group=material]')
    material.click()
    count=len(ed.status()['buildMs'])
    clear()
    t=time.perf_counter()
    ed.page.mouse.click(*ed.coords(material_cell))
    ed.page.wait_for_function('count=>HonroCteEditor.state().buildMs.length>count',arg=count,timeout=90000)
    material_ms=(time.perf_counter()-t)*1000
    new=ed.snap()['terrain']['materials'][index]
    assert new==target,new
    end=ed.status()
    assert end['hydrology']['outlets']==after['hydrology']['outlets'],end
    base.update(materialToUpdatedPacketMs=round(material_ms,2),materialEditorUpdateMs=end['buildMs'][count:],
                materialPhases=counted_ms(timer()),materialCompile=end.get('compile'))
    return base


def run(args):
    args.out.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw:
        flags=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader',
               '--disable-background-timer-throttling']
        browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),args=flags)
        report={'version':browser.version,'viewport':{'width':args.width,'height':args.height},
                'gpu':'SwiftShader','label':args.label,'base':args.base}
        failures=[]
        try:
            for scenario in args.scenario or ('visual','perf'):
                ratio=args.pixel_ratio if scenario in ('visual','stepped') else 1
                page=browser.new_page(viewport=report['viewport'],device_scale_factor=ratio,
                                      accept_downloads=True,reduced_motion='reduce')
                page.on('console',lambda message:failures.append(message.text) if message.type=='error' else None)
                page.on('response',lambda response:failures.append([response.status,response.url]) if response.status>=400 else None)
                if scenario=='perf':
                    attach_timers(page)
                if scenario=='stepped':
                    attach_fixed_clock(page)
                ed=Editor(page,args.base,args.out)
                modes={'visual':lambda:visual(ed,args.label,args.seconds,args.rate,args.map),
                       'stepped':lambda:stepped(ed,args.label,args.steps),
                       'perf':lambda:performance(ed,args.label),'native':lambda:native(ed,args.label),
                       'upgrade':lambda:upgrade(ed)}
                result=modes[scenario]()
                report[scenario]=result
                failures.extend(ed.errors)
                print(scenario,json.dumps(result,ensure_ascii=False),flush=True)
                page.close()
        finally:
            report['errors']=failures
            (args.out/'comparison.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
            browser.close()
        assert not failures,failures


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base',default='http://127.0.0.1:3000')
    parser.add_argument('--label',choices=['before','after'],required=True)
    parser.add_argument('--scenario',choices=['visual','stepped','perf','native','upgrade'],action='append')
    parser.add_argument('--map',choices=['stream-edited','terrace-edited'],action='append')
    parser.add_argument('--out',type=Path,required=True)
    parser.add_argument('--seconds',type=float,default=9)
    parser.add_argument('--steps',type=int,default=55)
    parser.add_argument('--rate',type=int,default=30)
    parser.add_argument('--width',type=int,default=1280)
    parser.add_argument('--height',type=int,default=800)
    parser.add_argument('--pixel-ratio',type=float,default=.65,help='Real visual capture canvas pixel ratio (perf always 1)')
    run(parser.parse_args())
