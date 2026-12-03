"""Play the public topview chapter using only field, dialogue, guard and fire controls."""
import argparse, json, os, threading, time
from urllib.parse import unquote,urlsplit
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import sync_playwright
from native_entry import enter_chapter
from m35_practice import wait_tactical_aim


def aim_relative_pad(page, touch, angle):
    stick=page.locator('#joystick').bounding_box()
    x,y=stick['x']+stick['width']/2,stick['y']+stick['height']/2

    def send(kind, dx=0):
        points=[] if kind=='touchEnd' else [{'x':x+dx,'y':y}]
        touch.send('Input.dispatchTouchEvent',{'type':kind,'touchPoints':points})

    state="""angle=>{const {engine:e,selected}=HonroApp,u=e.active;
      return {angle:u.angle,delta:(angle-u.angle+540)%360-180,position:[u.x,u.y],move:u.moveLeft,
        elevation:e.aimElevation(u,HONRO_CORE.SKILLS[selected])?.angle};
    }"""
    before=page.evaluate(state,angle)

    def steer(delta, amount):
        reach=5+(stick['width']*.41-5)*amount
        send('touchMove',-reach if delta>0 else reach)

    send('touchStart')
    try:
        if abs(before['delta'])>.7:
            steer(before['delta'],.075)
            page.wait_for_function('a=>HonroApp.engine.active.angle!==a',arg=before['angle'])
            for _ in range(12):
                delta=page.evaluate(state,angle)['delta']
                if abs(delta)<=1.4:
                    break
                steer(delta,min(.60,max(.04,abs(delta)/90)))
                page.wait_for_function('''([a,sign,tolerance])=>{
                  const remaining=(a-HonroApp.engine.active.angle+540)%360-180;
                  return remaining*sign<=tolerance;
                }''',arg=[angle,1 if delta>0 else -1,max(1.05,abs(delta)*.28)])
                # Settle the input before measuring and correcting residual error.
                send('touchMove')
    finally:
        send('touchEnd')
    after=page.evaluate(state,angle)
    assert abs(after['delta'])<2 and all(before[k]==after[k] for k in ('position','move','elevation')), (before,after)
    page.wait_for_timeout(130)
    assert page.evaluate(state,angle)==after, 'A neutral pad continued to rotate'


parser=argparse.ArgumentParser()
parser.add_argument('--mobile',action='store_true')
parser.add_argument('--orbit',action='store_true',help='Rotate the Full 3D camera with a two-finger gesture before touch play.')
parser.add_argument('--save-checkpoint',type=Path,help='Export the isolated normal chapter-2 save produced by this run.')
parser.add_argument('--continue-act',action='store_true',help='Continue the same normal tab and profile through the Act I ending using native campaign tactics.')
parser.add_argument('--entry-only',action='store_true',help='Check the public chapter, movement, aiming and a real released shot.')
parser.add_argument('--charge-frame-ms', type=int, default=0, help='Limit scene frames while charging to exercise releases between frames.')
parser.add_argument('--viewport',help='CSS viewport, e.g. 390x844')
parser.add_argument('--out',required=True,type=Path)
parser.add_argument('--base')
args=parser.parse_args();args.out.mkdir(parents=True,exist_ok=True)
root=Path(__file__).resolve().parents[2]
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
server=None
if not args.base:
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=str(root)))
    threading.Thread(target=server.serve_forever,daemon=True).start()
url=args.base or f'http://127.0.0.1:{server.server_port}/topview/'
mode='touch' if args.mobile else 'desktop'; log={'entry':url,'mode':mode,'actions':[],'errors':[],'checks':{}}
clock=time.monotonic()
def note(label, data=None):
    log['actions'].append({'at_s':round(time.monotonic()-clock,2),'input':label,'state':data})
    (args.out/(mode+'.json')).write_text(json.dumps(log,ensure_ascii=False,indent=2))
    print(label, str(data)[:175],flush=True)
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
    width,height=map(int,args.viewport.split('x')) if args.viewport else ((844,480) if args.mobile else (1180,760))
    page=browser.new_page(viewport={'width':width,'height':height},device_scale_factor=1,is_mobile=args.mobile,has_touch=args.mobile)
    requests=set()
    def resource(response):
        u=urlsplit(response.url)
        if 200<=response.status<300 and u.scheme in ('http','https'):requests.add(unquote(u.path.lstrip('/')))
    page.on('response',resource)
    page.on('pageerror',lambda e:log['errors'].append(str(e)))
    def tap(loc):
        if args.mobile:loc.tap(timeout=18000)
        else:loc.click(timeout=18000)
    def point(x,y,button="left"):
        if args.mobile:page.touchscreen.tap(x,y)
        else:page.mouse.click(x,y,button=button)
    def state():
        return page.evaluate("""()=>{const a=HonroApp,e=a.engine,b=e?.b,u=b?.units.find(u=>u.id==='p-archer');return {screen:a.screen,phase:b?.phase,round:b?.round,active:b?.active,who:a.dialogue?.lines?.[a.dialogue.index]?.[0],line:a.dialogue?.lines?.[a.dialogue.index]?.[1],modal:a.modal.classList.contains('open')?a.modalKind:'',done:a.done,hp:u?.hp,move:u?.moveLeft,travel:u?.tvStride||0,x:u?.x,y:u?.y,groundY:u&&u.y-u.h/2,angle:u?.angle,route:u?.tvPath?.length||0,shot:b?.shot,events:b?.honroState?.eventLog?.map(e=>e.id)||[],cast:b?.units.length,foes:b?.units.filter(u=>u.side===1).length,error:a.lastError}}""")
    def readers():
        for _ in range(38):
            btn=page.locator('[data-action="dialogue-next"]:visible')
            if not btn.count():return
            note('다음',state().get('line'));tap(btn.first)
    def capture(name):page.screenshot(path=str(args.out/(mode+'-'+name+'.jpg')),quality=86)
    def armed():
        page.wait_for_function("!!globalThis.HonroApp?.canInput()&&!HonroStory.turnPaused(HonroApp)",timeout=20000)
    try:
        # Each run owns a fresh browser context. Seed the isolation control before
        # first startup and never write it again on reload or redirect.
        page.add_init_script("if(!sessionStorage.getItem('tv-test-control')){localStorage.setItem('honro-first-act-profile-1','topview-isolation-control');sessionStorage.setItem('tv-test-control','1');}")
        page.goto(url,wait_until='domcontentloaded')
        enter_chapter(page,args.mobile);readers();armed()
        note('입장',state());capture('entry')
        log['checks']['nativeAudio']=page.evaluate("()=>{const a=HonroApp.audio,m=a.music;return {unlocked:m.unlocked,track:m.track,src:m.current?.src||m.current?.audio?.src,skills:!!a.skills,context:a.context?.state}}")
        cte=page.evaluate('HonroApp.engine.b.tvCteCampaign')
        pilot=page.evaluate('!!HonroApp.engine.b.tvMap3') or bool(cte)
        hybrid=page.evaluate('!!HonroApp.engine.usesHybridAim')
        map_name='yeonmok-map3.json' if pilot else 'yeonmok.json'
        mapdata=(page.evaluate('HonroTopview.space.map') if cte else
                 json.loads((root/'topview/data'/map_name).read_text()))
        target_id='foe-0' if pilot else 'watch-1-pass-1-1'
        target_hp=page.evaluate('id=>HonroApp.engine.unit(id).hp',target_id)
        page.evaluate('id=>window.playChapterTarget=id',target_id)
        def arm_trace():
            page.evaluate("""()=>{const a=HonroApp,e=a.engine,nativeFire=e.fire,nativeImpact=e.impact;window.trajectoryEvidence={};
            e.fire=function(s,ang,p,...args){const u=this.active,elevation=args[2];if(u?.side===0){const q=this.predict(u,HONRO_CORE.SKILLS[s],ang,p,undefined,true,false,elevation),who=q.unit,drawn=a.scene.pred;trajectoryEvidence.prediction={x:q.x,y:q.y,id:typeof who==='string'?who:who?.id||null,power:p,angle:ang,elevation,skill:s};if(q.xyz)trajectoryEvidence.prediction.xyz=q.xyz;
            if(drawn)trajectoryEvidence.lastDisplayed={x:drawn.x,y:drawn.y,id:typeof drawn.unit==='string'?drawn.unit:drawn.unit?.id||null,
              ...(drawn.xyz?{xyz:drawn.xyz,power:a.scene.xyzPreview?.power,angle:a.scene.xyzPreview?.angle,affected:drawn.affected,
                elevation:a.scene.xyzPreview?.elevation,
                gauge:document.getElementById('fire').style.getPropertyValue('--charge'),feedback:a.scene.actors3d.entries.get(window.playChapterTarget)?.feedback}:null)};}return nativeFire.call(this,s,ang,p,...args);};
             e.impact=function(p,h,...args){if(p.owner==='p-archer'&&h&&!trajectoryEvidence.impact)trajectoryEvidence.impact={x:h.x,y:h.y,id:h.unit?.id||h.terrain?.id||null,...(h.xyz?{xyz:h.xyz}:null)};return nativeImpact.call(this,p,h,...args);};
            }""")
        if args.mobile:
            stick=page.locator('#joystick').bounding_box();jx,jy=stick['x']+stick['width']/2,stick['y']+stick['height']/2
            cdp=page.context.new_cdp_session(page)
            if args.orbit:
                field=page.locator('#battlecanvas').bounding_box()
                x,y=field['x']+field['width']*.36,field['y']+field['height']*.47
                for step in range(13):
                    cdp.send('Input.dispatchTouchEvent',{'type':'touchMove' if step else 'touchStart',
                        'touchPoints':[{'id':n+1,'x':x+dx+step*13,'y':y} for n,dx in enumerate([-24,24])]})
                cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
                yaw=page.evaluate('HonroApp.scene.currentLens().yaw*180/Math.PI')
                assert 270<yaw<325,yaw
                log['checks']['cameraYaw']=yaw
            def joystick(action,x=0,y=0):
                points=[] if action=='touchEnd' else [{'x':jx+x,'y':jy+y}]
                cdp.send('Input.dispatchTouchEvent',{'type':action,'touchPoints':points})
            def steer(dx,dy,magnitude=1):
                d=(dx**2+dy**2)**.5
                radius=5+(stick['width']*.41-5)*magnitude
                joystick('touchMove',radius*dx/d,radius*dy/d)
            ground=page.evaluate('''()=>{const a=HonroApp,s=a.scene,c=s.canvas.getBoundingClientRect();
                for(let y=.3;y<=.7;y+=.1)for(let x=.2;x<=.8;x+=.1){
                    const p={x:c.width*x,y:c.height*y};
                    if(!s.pickScreenUnit(p,7)&&document.elementFromPoint(c.x+p.x,c.y+p.y)===s.canvas)return [p.x+c.x,p.y+c.y];
                }throw Error('No clear ground in viewport');}''')
            before=state();point(*ground);page.wait_for_timeout(150);after=state()
            for k in ['x','y','angle','move','route']:assert before[k]==after[k],(k,before,after)
            log['checks']['emptyTouch']={'point':ground,'stationary':True}
            before=state()
            cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':jx,'y':jy}]})
            cdp.send('Input.dispatchTouchEvent',{'type':'touchMove','touchPoints':[{'x':jx+21,'y':jy-7}]})
            page.wait_for_timeout(330);cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
            after=state();log['checks']['touchStick']={'before':before,'after':after}
            if abs(before['x']-after['x'])+abs(before['y']-after['y'])<4:raise AssertionError('터치 스틱 이동')
        else:
            before=state();page.keyboard.down('w');page.keyboard.down('d')
            page.wait_for_timeout(180);page.keyboard.up('w');page.keyboard.up('d');after=state()
            log['checks']['keyboard']={'before':before,'after':after}
            if before['move']<=after['move'] or before['x']==after['x'] or before['y']==after['y']:raise AssertionError('대각선 이동과 이동도')
            target=page.evaluate("()=>{const a=HonroApp,u=a.engine.active;return a.scene.screenPoint(u.x+65,u.y-u.h/2+10)}")
            page.mouse.click(target['x'],target['y'],button='right')
            page.wait_for_function("v=>HonroApp.engine.active.moveLeft<v-12",arg=after['move'])
            page.wait_for_function("!HonroApp.engine.active.tvPath?.length")
            log['checks']['rightClick']=state()
        move=log['checks'].get('touchStick') or log['checks']['keyboard']
        a,b=move['before'],move['after'];distance=b['travel']-a['travel']
        # tvStride accumulates actual ground travel, including diagonal keyboard steering.
        assert distance>=((a['x']-b['x'])**2+(a['y']-b['y'])**2)**.5-.02
        per_raw=distance/(a['move']-b['move'])
        page.wait_for_function('''()=>{const u=HonroApp.engine.active;return document.querySelector('#move-label').textContent===Math.round(u.moveLeft/10)+' / '+Math.round(u.maxMove/10);}''')
        assert abs(per_raw-1.5)<.04,(distance,a,b)
        log['checks']['walkingEconomy']={'worldPerRawPoint':round(per_raw,3),'worldPerDisplayedPoint':round(per_raw*10,2),'display':page.locator('#move-label').inner_text()}
        if args.entry_only:
            entry=page.evaluate("""()=>{const a=HonroApp,b=a.engine.b;return {chapter:b.honroStage,topview:b.honroTopview,terrain:b.tvTerrainRevision,foes:b.units.filter(u=>u.side===1&&!u.dead).length,actor:b.active,screen:a.screen};}""")
            if entry!={'chapter':1,'topview':1,'terrain':mapdata['meta']['revision'],'foes':8 if pilot else 12,'actor':'p-archer','screen':'battle'} or log['errors']:
                raise AssertionError((entry,log['errors']))
            note('탑뷰 1장 이동 확인',entry)
        arm_trace()
        def enter_aim():
            if args.mobile:tap(page.locator('[data-lock]'))
            else:page.keyboard.press('z')
            page.wait_for_function("document.querySelector('[data-lock]').getAttribute('aria-pressed')==='true'")
        if not args.mobile or not hybrid:
            enter_aim()
        if hybrid and not args.mobile:
            wait_tactical_aim(page)
        if args.mobile:
            anchor=page.evaluate("()=>{const a=HonroApp,p=a.engine.damageAim(a.engine.unit(window.playChapterTarget)),s=HonroTopview.space;return [p.x/s.width,p.y/s.height]}")
            mini=page.locator('#minimap').bounding_box();point(mini['x']+anchor[0]*mini['width'],mini['y']+anchor[1]*mini['height'])
            page.wait_for_timeout(180)
        tgt=page.evaluate("()=>{const a=HonroApp,e=a.engine,u=e.unit(window.playChapterTarget);const p=e.damageAim(u),q=p.xyz?a.scene.screenXYZ(p.xyz):a.scene.screenPoint(p.x,p.y,26);return {x:q.x,y:q.y};}")
        if args.mobile:
            before=state()
            point(tgt['x'],tgt['y'])
            info=page.locator('#unit-info:visible')
            assert info.count() and info.first.get_attribute('data-unit-id')==target_id
            after=state()
            for k in ['x','y','angle','move','route']:assert before[k]==after[k],(k,before,after)
            log['checks']['touchInspection']={'id':info.first.get_attribute('data-unit-id'),'stationary':True}
            tap(info.first.locator('.unit-info-close'))
            if hybrid:
                enter_aim()
            aim=page.evaluate('''()=>{const {engine:e,scene}=HonroApp,a=e.damageAim(e.active),b=e.damageAim(e.unit(window.playChapterTarget));
                    const dx=(b.xyz?.x??b.x)-(a.xyz?.x??a.x),dy=(b.xyz?.y??b.y)-(a.xyz?.y??a.y);
                    const d=(e.usesWorldCombat?scene.directionProjection(e.active,26):HonroTopview.projection).forward(dx,dy);
                    return {...d,angle:Math.atan2(-dy,dx)*180/Math.PI};}''')
            page.evaluate('''()=>{
                const {engine:e}=HonroApp,face=e.face;
                window.padFirstStep=null;
                e.face=function(u,...v){
                    const bearing=()=>e.usesHybridAim?u.angle:HonroApp.displayAngle(u);
                    const before=bearing();
                    face.call(this,u,...v);
                    const step=(bearing()-before+540)%360-180;
                    if(padFirstStep===null&&Math.abs(step)>1e-5&&HonroTopview.controls.source==='stick'){
                        window.padFirstStep=step;this.face=face;
                    }
                };
            }''')
            if hybrid:
                aim_relative_pad(page,cdp,aim['angle'])
                after=state()
            else:
                joystick('touchStart');steer(aim['x'],aim['y'])
                page.wait_for_function('a=>Math.abs(HonroApp.engine.active.angle-a)<2',arg=aim['angle'])
                joystick('touchEnd');after=state()
                page.wait_for_timeout(130)
                assert state()['angle']==after['angle'], 'A neutral pad continued to rotate'
            assert before['x']==after['x'] and before['y']==after['y']
            step=page.evaluate('window.padFirstStep')
            assert step is None or abs(step)<1.0, step
            log['checks']['stationaryAim']={'requested':aim['angle'],'actual':after['angle'],
                ('firstWorldStep' if hybrid else 'firstScreenStep'):step}
        else:point(tgt['x'],tgt['y'])
        charge=1100
        if page.evaluate('HonroApp.engine.usesWorldCombat===true'):
            shot=page.evaluate("""()=>{
              const e=HonroApp.engine,u=e.active,t=e.unit(window.playChapterTarget),s=HONRO_CORE.SKILLS.A01;
              const spans=[],elevation=e.aimElevation?.(u,s)?.angle;let current=null;
              for(let n=0;n<=100;n++){
                const q=n/100,hit=e.predict(u,s,u.angle,q,t,false,false,elevation);
                if(hit.unit!==t.id){current=null;continue;}
                if(!current){current=[q,q];spans.push(current);}else current[1]=q;
              }
              spans.sort((a,b)=>(b[1]-b[0])-(a[1]-a[0]));
              if(!spans.length)return {angle:u.angle,spans};
              const midpoint=(spans[0][0]+spans[0][1])*.5;
              return {angle:u.angle,spans,midpoint};
            }""")
            note('XYZ 발사 가능 충전 구간',shot)
            if 'midpoint' not in shot:raise AssertionError(shot)
            charge=None
            if args.charge_frame_ms:
                page.evaluate('''ms=>{const a=HonroApp,frame=a.frame;let last=0;
                    a.frame=function(now){
                        if(this.charging&&now-last<ms){requestAnimationFrame(t=>this.frame(t));return;}
                        last=now;return frame.call(this,now);
                    };
                }''',args.charge_frame_ms)
        def hold():
            if charge is not None:
                page.wait_for_timeout(charge)
                return
            # Release on a visible and achievable portion of the sampled band.
            # Software rendering can jump several charge percent per frame.
            page.wait_for_function('''lo=>HonroApp.spatialCharge?.power>=lo''',arg=shot['spans'][0][0],timeout=10000)
            if args.charge_frame_ms:
                page.wait_for_timeout(args.charge_frame_ms//3)
        r=page.locator('#fire').bounding_box();x,y=r['x']+r['width']/2,r['y']+r['height']/2
        if args.mobile:
            cdp=page.context.new_cdp_session(page);cdp.send('Input.dispatchTouchEvent',{'type':'touchStart','touchPoints':[{'x':x,'y':y}]});hold();cdp.send('Input.dispatchTouchEvent',{'type':'touchEnd','touchPoints':[]})
        else:
            page.mouse.move(x,y);page.mouse.down();hold();page.mouse.up()
        page.wait_for_function("HonroApp.engine.b.shot>=1")
        # Native pierce/arrow handlers may consume a unit contact before impact().
        page.wait_for_function("hp=>HonroApp.engine.unit(window.playChapterTarget).hp<hp",arg=target_hp,timeout=30000)
        evidence=page.evaluate("()=>({...trajectoryEvidence,afterHP:HonroApp.engine.unit(window.playChapterTarget).hp})")
        log['checks']['shot']=evidence;note('평사 실제 피격',evidence);capture('hit')
        point_of_impact=evidence['impact']
        comparisons=[evidence['prediction']]
        drawn=evidence.get('lastDisplayed')
        if 'xyz' in point_of_impact:
            assert drawn and evidence['prediction']['power']==drawn['power'] and evidence['prediction']['angle']==drawn['angle'],evidence
            assert evidence['prediction'].get('elevation')==drawn.get('elevation'),evidence
            assert abs(float(drawn['gauge'])-drawn['power']*100)<1e-7,evidence
            assert drawn['id'] in drawn['affected'] and drawn['feedback']=='forecast',evidence
        if drawn:comparisons.append(drawn)
        for prediction in comparisons:
            if prediction['id']!=point_of_impact['id'] or abs(prediction['x']-point_of_impact['x'])+abs(prediction['y']-point_of_impact['y'])>.05:
                raise AssertionError(('화면 예측과 실제 첫 충돌',evidence))
            if 'xyz' in point_of_impact and any(abs(prediction['xyz'][k]-point_of_impact['xyz'][k])>1e-7 for k in ('x','y','z')):
                raise AssertionError(('XYZ 예측과 실제 첫 충돌',evidence))
        if args.entry_only:
            assert not log['errors'],log['errors']
            note('발사 버튼 해제와 명중 확인',{'target':point_of_impact['id'],'hp':evidence['afterHP']})
            raise SystemExit(0)
        def prompt_ready():
            for _ in range(220):
                s=state()
                if s.get('error'):raise RuntimeError(s['error'])
                if s['done']:return s
                if s.get('line'):readers();continue
                if page.evaluate("HonroApp.canInput()&&!HonroStory.turnPaused(HonroApp)"):return s
                page.wait_for_timeout(150)
            raise RuntimeError('다음 조작 대기 '+str(state()))
        prompt_ready()
        page.wait_for_timeout(1500);s0=state();page.reload(wait_until='domcontentloaded');enter_chapter(page,args.mobile);readers();s1=prompt_ready()
        log['checks']['reload']={'before':s0,'after':s1};note('일반 이어가기',s1)
        for key in ['round','phase','active','hp','shot','events','cast','x','y']:
            if s0[key]!=s1[key]:raise AssertionError(('이어가기',key,s0[key],s1[key]))
        lock=page.locator('[data-lock]');
        if lock.get_attribute('aria-pressed')=='true':tap(lock)
        def look_at(cx,cy):
            mini=page.locator('#minimap').bounding_box();point(mini['x']+cx/(mapdata['width']*mapdata['cell'])*mini['width'],mini['y']+cy/(mapdata['height']*mapdata['cell'])*mini['height'])
        def stick_walk(goal):
            route=page.evaluate('''goal=>{const e=HonroApp.engine,u=e.active;return HonroTopview.space.route({x:u.x,y:u.y-u.h/2},goal,u.r);}''',goal)
            assert route,('joystick empty route',goal,state())
            joystick('touchStart')
            try:
                for waypoint in route:
                    last=None;stalled=0
                    while time.monotonic()<clock+350:
                        v=page.evaluate('''({x,y})=>{const a=HonroApp,e=a.engine,u=e.unit('p-archer');
                            const dx=x-u.x,dy=y-(u.y-u.h/2);
                            return {stop:a.done||!a.canInput()||!!a.dialogue||u.moveLeft<.01,d:Math.hypot(dx,dy),...HonroTopview.projection.forward(dx,dy)};
                        }''',waypoint)
                        if v['stop']:return
                        if v['d']<6:break
                        steer(v['x'],v['y'],min(1,max(.12,v['d']/80)))
                        page.wait_for_timeout(48)
                        stalled=stalled+1 if last is not None and abs(last-v['d'])<.12 else 0
                        if stalled>8:return
                        last=v['d']
                    else:raise RuntimeError(('조이스틱 경로 제한 시간',waypoint,state()))
            finally:joystick('touchEnd')
        waypoints=['cart','witness','ridge'] if pilot else ['marker-4','marker-6','witness','ridge','marker-7']
        for target in waypoints:
            q=mapdata['anchors'][target];cx=q['x']*mapdata['cell'];cy=q['y']*mapdata['cell']
            for attempt in range(18):
                s=prompt_ready()
                if s['done']:break
                distance=((s['x']-cx)**2+(s['groundY']-cy)**2)**.5
                if distance<104:break
                if s['move']<8:
                    tap(page.locator('[data-action="defend"]:visible').first);note('방어',state());continue
                if args.mobile:
                    stick_walk({'x':cx,'y':cy});v=state()
                    note(target+' 원형 패드',{'distance':round(distance),'state':v})
                    if s['move']==v['move'] and not v['done'] and not v.get('line'):raise RuntimeError(('패드 이동 없음',v))
                    continue
                look_at(cx,cy)
                # The witness is a selectable actor. Click clear ground within the arrival range.
                loc=page.evaluate('''([x,y,mouse])=>{
                    const a=HonroApp,s=a.scene;
                    for(const offset of [[0,0],[45,24],[-45,24],[0,54],[48,0],[-48,0],[0,-54]]){
                        const p=s.screenPoint(x+offset[0],y+offset[1]);
                        if(!mouse||!s.pickScreenUnit(p,3))return p;
                    }
                    throw Error('No visible ground around the chapter marker');
                }''',[cx,cy,not args.mobile])
                point(loc['x'],loc['y'],'right');note(target+' 이동',{'screen':loc,'distance':round(distance),'state':state()})
                for step in range(85):
                    page.wait_for_timeout(170);v=state()
                    if v['done'] or v.get('line') or v.get('error') or v['move']<=1 or v['route']==0:break
                v=state()
                if v.get('error'):raise RuntimeError(v['error'])
                if v['move']<8 or v.get('line') or v['done']:continue
                if abs(s['move']-v['move'])<.05:raise RuntimeError('경로 입력 후 이동 없음 '+str(v)+' '+str(loc))
            if state()['done']:break
            if pilot and target in ('cart','witness') and target not in state()['events']:
                tap(page.locator('[data-action="defend"]:visible').first);prompt_ready()
        readers();end=state();note('도착',end)
        if end['phase']!='won':raise AssertionError(end)
        page.wait_for_function("HonroApp.done&&!!HonroApp.profile.cleared[1]");capture('result')
        log['checks']['completion']=page.evaluate("()=>({visits:HonroApp.profile.cleared[1].visits,record:HonroApp.profile.record.at(-1),flags:HonroApp.engine.b.honroState.flags,storageIsolated:localStorage.getItem('honro-first-act-profile-1')==='topview-isolation-control',titleAction:[...document.querySelectorAll('#modal button')].map(e=>[e.dataset.action,e.textContent])})")
        note('장 정산',log['checks']['completion'])
        result=log['checks']['completion']
        if not result['storageIsolated'] or not all(result['flags'].get('event:'+name) for name in ['cart','more','witness','ridge']) or (end['foes']!=12 if pilot else end['cast']!=18):
            raise AssertionError(('사건·증원·저장 격리',result,end))
        tap(page.locator('#modal [data-action="result-continue"]:visible').first)
        page.wait_for_function("HonroApp.engine?.b.honroStage===2 || HonroApp.screen==='rest'")
        if page.evaluate("HonroApp.screen==='rest'"):
            page.wait_for_function("performance.now()>=(HonroApp.journeyInputAfter||0)")
            tap(page.locator('[data-action=journey-enter]:visible').first)
        page.wait_for_function("HonroApp.engine?.b.honroTopview===1&&HonroApp.engine.b.honroStage===2")
        log['checks']['nextChapter']=page.evaluate("()=>({stage:HonroApp.stage.id,place:HonroApp.stage.name,profile:HonroApp.profile.cleared[1],world:!!HonroApp.engine.usesWorldCombat})")
        assert log['checks']['nextChapter']['world']==pilot, log['checks']['nextChapter']
        note('행렬이 있는 2장 도착',log['checks']['nextChapter']);capture('next-chapter')
        if args.save_checkpoint:
            entry=page.evaluate("()=>localStorage.getItem(HonroTopview.profileKey)")
            assert entry and json.loads(entry).get('honroBattle',{}).get('honroStage')==2
            args.save_checkpoint.write_text(entry)
        if args.continue_act:
            from simulate_campaign import run
            options=argparse.Namespace(out=args.out/'full-act',clear_courtyard=True,stop_after=None,max_rounds=70)
            if not run(options,live_page=page):
                raise AssertionError('See full-act/result.json for the first interrupted chapter')
        if log['errors']:raise AssertionError(log['errors'])
    except Exception as e:
        log['failure']=repr(e);note('검수 중단',state() if page.evaluate('!!window.HonroApp') else page.locator('body').inner_text());capture('failure');raise
    finally:
        (args.out/(mode+'.json')).write_text(json.dumps(log,ensure_ascii=False,indent=2))
        (args.out/(mode+'-resources.json')).write_text(json.dumps(sorted(requests),ensure_ascii=False,indent=2))
        browser.close()
if server:server.shutdown()
