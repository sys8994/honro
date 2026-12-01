"""Exercise the isolated Yeonmok entry and optionally capture the actual 3D battlefield."""
import argparse
import base64
import json
import os
import sys
import time
from pathlib import Path
from urllib.parse import urlparse

from playwright.sync_api import sync_playwright

from native_entry import enter_capture, enter_chapter


def ready(page):
    deadline=time.monotonic()+60
    while time.monotonic()<deadline:
        if page.evaluate('HonroApp.canInput() && !HonroStory.turnPaused(HonroApp)'):return
        button=page.locator('[data-action=dialogue-next]:visible:enabled').first
        if button.count():button.click()
        else:page.wait_for_timeout(150)
    raise AssertionError(page.evaluate("""()=>({phase:HonroApp.engine.b.phase,
      active:HonroApp.engine.b.active,dialogue:document.querySelector('#story-line')?.textContent,
      screen:HonroApp.screen,modal:HonroApp.modalKind})"""))


def frame(page, x, y, far=False):
    return page.evaluate("""([x,y,far])=>{
      const s=HonroApp.scene;
      s.centerAt(x,y,true);s.manual=true;
      s.placeCamera(s.cx,s.cy,far ? .01 : 1.70);
      const point=s.screenPoint(x,y),back=s.world(point.x,point.y);
      return {zoom:s.zoomLevel,point,legacyError:Math.hypot(back.x-x,back.y-y),frame:s.worldStats.frame};
    }""", [x, y, far])

def upper_bridge(page):
    return page.evaluate("""()=>{
      const [d]=HonroTopview.space.map.decks;
      return HonroTopview.projection.inverse((d.start[0]+d.end[0])/2,(d.start[1]+d.end[1])/2);
    }""")

def check_routes(page, reports, save, family):
    links=page.evaluate("""family=>{
      const {map}=HonroTopview.space;
      const decks=map.decks.map(d=>({id:d.id,axis:[d.start,d.end]}));
      // Follow the north-west stair first. The gate ramp arrives at the exit and closes the battle.
      const grades=map.relief.connectors.slice().sort((a,b)=>a.axis[0][0]-b.axis[0][0]);
      return family==='grades'?grades:family==='bridges'?decks:[...decks,...grades];
    }""",family)
    for link in links:
        ready(page)
        # Position at the test entrance, then exercise the actual click/path and movement.
        # Chapter completion is covered separately with no repositioning or movement grants.
        setup=page.evaluate("""axis=>{
          const a=HonroApp,e=a.engine,u=e.active,s=a.scene,t=HonroTopview.space,p=HonroTopview.projection;
          const [start,finish]=axis,point=f=>p.inverse(start[0]+(finish[0]-start[0])*f,start[1]+(finish[1]-start[1])*f);
          const from=point(.04),target=point(.96);
          const plan=t.route(from,target,u.r);
          if(!plan.length)throw Error('No authored connection for the active actor');
          Object.assign(u,{x:from.x,y:from.y+u.h/2,tvPath:[],moveLeft:u.maxMove});
          const focus=point(.5);s.centerAt(focus.x,focus.y,true);s.manual=true;
          const at=s.screenPoint(target.x,target.y),actual=s.world(at.x,at.y);
          return {id:u.id,from,target,at,actual,move:u.moveLeft};
        }""",link['axis'])
        assert abs(setup['target']['x']-setup['actual']['x'])<1,setup
        assert abs(setup['target']['y']-setup['actual']['y'])<1,setup
        def issue_move():
            at=page.evaluate('p=>HonroApp.scene.screenPoint(p.x,p.y)',setup['target'])
            r=page.locator('#battlecanvas').bounding_box()
            page.mouse.click(r['x']+at['x'],r['y']+at['y'],button='right')

        issue_move()
        dialogues=[]
        deadline=time.monotonic()+100
        while time.monotonic()<deadline:
            state=page.evaluate("""id=>{
              const a=HonroApp,u=a.engine.unit(id);
              return {x:u.x,y:u.y-u.h/2,move:u.moveLeft,queued:u.tvPath?.length??0,
                phase:a.engine.b.phase,active:a.engine.b.active,
                atExit:HonroTopview.atExit(a.engine.b,u,HonroTopview.space.point('marker-7'))};
            }""",setup['id'])
            error=abs(state['x']-setup['target']['x'])+abs(state['y']-setup['target']['y'])
            won_on_ramp=link.get('kind')=='ramp' and state['phase']=='won' and state['atExit']
            if won_on_ramp or error<8 and not state['queued']:break
            button=page.locator('[data-action=dialogue-next]:visible')
            if button.count():
                dialogues.append(page.locator('.dialogue-name:visible').all_text_contents())
                ready(page)
                if not page.evaluate('HonroApp.engine.active.tvPath?.length'):
                    issue_move()
            elif not state['queued'] and state['move']<setup['move']:
                break
            else:page.wait_for_timeout(135)
        assert (error<8 or won_on_ramp) and state['move']<setup['move'],(link,setup,state,dialogues)
        reports.append({'link':link['id'], 'distanceError':error,'moveUsed':setup['move']-state['move'],
                        'storyInterruptions':len(dialogues),'wonAtExit':won_on_ramp})
        print(reports[-1],flush=True)
        save()


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base',required=True,help='Absolute URL of topview/world3d.html')
    parser.add_argument('--out',required=True,type=Path)
    parser.add_argument('--evidence',action='store_true')
    parser.add_argument('--views',nargs='+',help='Named evidence views, for a focused art comparison')
    parser.add_argument('--video',action='store_true')
    parser.add_argument('--routes',action='store_true')
    parser.add_argument('--route-family',choices=['all','bridges','grades'],default='all')
    parser.add_argument('--timing',action='store_true')
    parser.add_argument('--hardware',action='store_true',help='Use and require a hardware WebGL renderer')
    parser.add_argument('--portrait',action='store_true')
    parser.add_argument('--packet-503',action='store_true',help='Inject a single HTTP 503 for the terrain packet before the real request.')
    parser.add_argument('--smoke',action='store_true',help='Check the live 3D frame and save JSON without a screenshot')
    args=parser.parse_args()
    if args.views and not args.evidence:parser.error('--views requires --evidence')
    args.out.mkdir(parents=True,exist_ok=True)
    review_key='honro-yeonmok-world3d-review-v1'
    normal_key='honro-topview-1-profile-v1'
    with sync_playwright() as pw:
        flags=['--no-sandbox','--disable-dev-shm-usage']
        if not args.hardware:flags.extend(['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),args=flags)
        width,height=(390,844) if args.portrait else (1180,760)
        page=browser.new_page(viewport={'width':width,'height':height},device_scale_factor=1,
                              is_mobile=args.portrait,has_touch=args.portrait)
        errors=[]
        fetched=[]
        browser_errors=[]
        failed_requests=[]
        page.on('pageerror',lambda error:errors.append(str(error)))
        def console_error(message):
            if message.type!='error':return
            browser_errors.append(message.text)
            if 'Shader Error' in message.text or 'VALIDATE_STATUS' in message.text:
                errors.append(message.text)
        page.on('console',console_error)
        page.on('response',lambda response:fetched.append((urlparse(response.url).path,response.status)))
        page.on('requestfailed',lambda request:failed_requests.append((urlparse(request.url).path,request.failure)))
        if args.packet_503:
            packet_attempts=[]
            def fail_once(route):
                packet_attempts.append(route.request.url)
                if len(packet_attempts)==1:
                    route.fulfill(status=503,body='Injected temporary gateway failure')
                else:
                    route.continue_()
            page.route('**/topview/data/yeonmok-world3d-hybrid.json',fail_once)

        page.add_init_script(f'localStorage.setItem({json.dumps(normal_key)}, "world3d-isolation-fixture")')
        if args.evidence:
            # Diagnostic captures retain the actual WebGL color buffer. Use a
            # separate normal browser for frame timing and public smoke tests.
            page.add_init_script("""{
              const original=HTMLCanvasElement.prototype.getContext;
              HTMLCanvasElement.prototype.getContext=function(type,options){
                return original.call(this,type,type==='webgl2'?{...options,preserveDrawingBuffer:true}:options);
              };
            }""")
        phase='load page'
        try:
            page.goto(args.base,wait_until='domcontentloaded')
            phase='open native chapter'
            if args.smoke or args.timing or args.video or args.routes:
                page.wait_for_function("""()=>document.querySelector('[data-startup-retry]') ||
                  document.querySelector('.honro-title .title-actions button[data-action]')""",timeout=90000)
                assert not page.locator('[data-startup-retry]').count(), 'The game startup offered Retry'
                enter_chapter(page,args.portrait)
            else:
                enter_capture(page)
            phase='draw the battlefield and finish turn presentation'
            ready(page)
            page.wait_for_function("""()=>HonroApp.scene?.world3d &&
              HonroApp.scene.visibleActors?.some(a=>a.u.id===HonroApp.engine.b.active)""",timeout=45000)
        except Exception as failure:
            issues={'phase':phase,'failure':str(failure), 'console':browser_errors[-10:],
                    'failedRequests':failed_requests[-12:], 'responseErrors':[(p,s) for p,s in fetched if s>=400][-12:]}
            (args.out/'startup-failure.json').write_text(json.dumps(issues,ensure_ascii=False,indent=2)+'\n')
            if os.environ.get('GITHUB_ACTIONS'):
                description=json.dumps(issues,ensure_ascii=False).replace('%','%25')
                print(f'::error title=Yeonmok browser startup::{description}',flush=True)
            raise
        data=page.evaluate("""()=>{
          const s=HonroApp.scene;
          return {...s.worldStats,reviewKey:HonroTopview.profileKey,chapter:HonroApp.stage.id,
            world3d:s.world3d,actorIds:s.visibleActors.map(a=>a.u.id),
            hasAtlasTile:!!document.querySelector('.tv-ground-map,.tv-ground-ink'),
            profileIsolated:localStorage.getItem('honro-topview-1-profile-v1')==='world3d-isolation-fixture'};
        }""")
        assert data['chapter']==1 and data['world3d'] and 'p-archer' in data['actorIds'],data
        if args.hardware:
            assert not any(word in data['device'].lower() for word in ('swiftshader','llvmpipe','softpipe','software')),data['device']
        assert not data['hasAtlasTile'] and data['reviewKey']==review_key and data['profileIsolated'],data
        assert data['props']>=56 and data['frame']>0 and data['triangles']>0,data
        assert not any(path.endswith('/characters/worker.mjs') for path,_ in fetched),fetched
        assert not errors,errors
        if args.packet_503:
            assert len(packet_attempts)==2 and packet_attempts[0]==packet_attempts[1],packet_attempts
            data['packetResponses']=[status for path,status in fetched if path.endswith('/data/yeonmok-world3d-hybrid.json')]
            assert data['packetResponses']==[503,200],data
        data['errors']=errors
        def save():
            (args.out/'world3d-review.json').write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n')
        def capture_field(name):
            jpeg=page.evaluate("""async()=>{
              const scene=HonroApp.scene,render=scene.render;
              // Drain the GPU queue before reading the retained color buffer.
              scene.render=()=>{};
              try {
                await new Promise(resolve=>setTimeout(resolve,350));
                const webgl=document.querySelector('.tv-world3d'),hud=document.querySelector('#battlecanvas');
                const frame=document.createElement('canvas');
                frame.width=webgl.width;frame.height=webgl.height;
                const g=frame.getContext('2d');
                g.fillStyle='#303a35';g.fillRect(0,0,frame.width,frame.height);
                g.drawImage(webgl,0,0);g.drawImage(hud,0,0,frame.width,frame.height);
                return frame.toDataURL('image/jpeg',.91).split(',')[1];
              } finally {scene.render=render;}
            }""")
            (args.out/f'{name}.jpg').write_bytes(base64.b64decode(jpeg))
        if args.evidence:capture_field('entry')
        elif not (args.smoke or args.timing or args.video or args.routes):page.screenshot(path=args.out/'entry.jpg',quality=87)
        if args.video:
            path=Path(__file__).resolve().parents[2]/'experiments/act1-monsters/scripts'
            sys.path.insert(0,str(path))
            from verify_combat import start_recording
            finish=start_recording(page)
            before=page.evaluate('HonroApp.engine.active.x')
            page.keyboard.down('d')
            page.wait_for_function('x=>HonroApp.engine.active.x>x+125',arg=before)
            page.keyboard.up('d')
            page.wait_for_timeout(350)
            page.mouse.move(465,272);page.mouse.down();page.mouse.move(725,335,steps=9);page.mouse.up()
            page.mouse.wheel(0,350)
            page.wait_for_timeout(700)
            bridge=upper_bridge(page)
            state=frame(page,bridge['x'],bridge['y'],True)
            page.wait_for_function('n=>HonroApp.scene.worldStats.frame>=n+6',arg=state['frame'])
            finish(args.out/'movement.mp4')
        if args.evidence:
            points=page.evaluate("""()=>{
              const {map,cell,point}=HonroTopview.space;
              const p=HonroTopview.projection;
              const mid=([a,b])=>p.inverse((a[0]+b[0])/2,(a[1]+b[1])/2);
              return [['upper-bridge',mid([map.decks[0].start,map.decks[0].end])],
                ['stone-bridge',mid([map.decks[1].start,map.decks[1].end])],
                ...map.relief.connectors.map(m=>[m.kind,mid(m.axis)]),
                ['cart',point('cart')],['shrine',point('marker-4')],['exit',point('marker-7')],
                ...[[.23,.26],[.72,.26],[.23,.74],[.72,.74]].map(([x,y],i)=>['sector-'+(i+1),{x:x*map.width*cell,y:y*map.height*cell}])];
            }""")
            cameras={name:(p,name.startswith('sector-')) for name,p in points}
            cameras['upper-bridge-far']=(points[0][1],True)
            unknown=set(args.views or ())-cameras.keys()
            if unknown:parser.error('Unknown evidence views: '+', '.join(sorted(unknown)))
            data['views']={}
            for name in args.views or cameras:
                p,far=cameras[name]
                state=frame(page,p['x'],p['y'],far)
                page.wait_for_function('n=>HonroApp.scene.worldStats.frame>=n+2',arg=state['frame'],timeout=90000)
                capture_field(name)
                state['scene']=page.evaluate("""()=>{
                  const {calls,triangles,actors}=HonroApp.scene.worldStats;return {calls,triangles,actors};
                }""")
                data['views'][name]=state
                save()
        if args.timing:
            bridge=upper_bridge(page)
            state=frame(page,bridge['x'],bridge['y'],True)
            page.wait_for_function('n=>HonroApp.scene.worldStats.frame>=n+3',arg=state['frame'])
            data['frameTiming']=page.evaluate("""()=>new Promise(resolve=>{
              const frames=[],work=[],stats=[];let last;
              function step(t){
                const s=HonroApp.scene.worldStats;
                if(last!==undefined){frames.push(t-last);work.push(s.frameWorkMs);stats.push(s);}
                last=t;
                if(frames.length<48){requestAnimationFrame(step);return;}
                const pct=(a,q)=>a.slice().sort((x,y)=>x-y)[Math.ceil(a.length*q)-1];
                const range=k=>[Math.min(...stats.map(s=>s[k])),Math.max(...stats.map(s=>s[k]))];
                resolve({frames:frames.length,p50Ms:pct(frames,.5),p95Ms:pct(frames,.95),
                  p50CpuWorkMs:pct(work,.5),p95CpuWorkMs:pct(work,.95),
                  calls:range('calls'),triangles:range('triangles'),actors:range('actors'),device:stats[0].device,
                  width:stats[0].width,height:stats[0].height});
              }
              requestAnimationFrame(step);
            })""")
        page.wait_for_function(f'!!localStorage.getItem({json.dumps(review_key)})')
        save()
        if args.routes:
            data['routeFixtures']=[]
            check_routes(page,data['routeFixtures'],save,args.route_family)
        assert not errors,errors
        save()
        browser.close()


if __name__=='__main__':
    main()
