"""Exercise the Full 3D camera through real desktop and touchscreen input."""
import argparse
import json
import math
import os
from pathlib import Path

from playwright.sync_api import sync_playwright

from native_entry import enter_chapter
from world3d_review import ready


def view(page):
    return page.evaluate("""()=>{
      const {scene:s,engine:e}=HonroApp,l=s.currentLens(),u=e.active,w=e.combat3d;
      return {yaw:l.yaw*180/Math.PI,pitch:l.pitch*180/Math.PI,
        requested:l.requestedPitch*180/Math.PI,cx:s.cx,cy:s.cy,zoom:l.k,corners:l.corners,
        world:w&&e.actorWorld(u),angle:u.angle,power:HonroApp.power,move:u.moveLeft,shot:e.b.shot,
        path:u.tvPath?.at(-1)??null,phase:e.b.phase};
    }""")


def near(a, b, keys):
    return all(abs(a[k]-b[k]) < 1e-6 for k in keys)


def combat(page):
    return page.evaluate("""()=>{
      const {engine:e,scene:s}=HonroApp,u=e.active,skill=HONRO_CORE.SKILLS.A01;
      const source=e.actorWorld(u),target=e.aimWorld(e.unit('watch-1-pass-1-1'));
      const fireAngle=Math.atan2(source.y-target.y,target.x-source.x)*180/Math.PI;
      const p=e.predict(u,skill,fireAngle,.6);
      const sim=new e.constructor(structuredClone(e.b)),actor=sim.unit(u.id);
      if(!sim.fire(skill.id,fireAngle,.6))throw Error('Could not replay the same shot');
      const shot=sim.b.projectiles[0],hp=sim.b.units.map(unit=>unit.hp);
      let actual;
      sim.onWorldContact=(q,hit)=>{if(q===shot)actual??=hit.xyz;};
      const step=sim.simulationStep??HONRO_CORE.STEP;
      for(let i=0;i<Math.ceil(12.5/step)&&sim.b.projectiles.includes(shot);i++)sim.stepProjectile(shot,step);
      const damage=sim.b.units.map((unit,i)=>hp[i]-unit.hp);
      if(!actual||!p.firstContact?.xyz||Math.hypot(...['x','y','z'].map(k=>actual[k]-p.firstContact.xyz[k]))>1e-7)
        throw Error('Preview and physical engine disagreed '+JSON.stringify({actual,expected:p.firstContact?.xyz,damage}));
      return {world:source,angle:u.angle,fireAngle,origin:p.points[0].xyz,contact:p.firstContact?.xyz,
        end:p.xyz,actual,damage,affected:p.affected,move:u.moveLeft,display:HonroApp.displayAngle(u),
        aim:HonroApp.spatialCharge?.power??null,shot:e.b.shot,screen:s.screenXYZ(p.xyz)};
    }""")


def desktop(page, capture):
    field = page.locator('#battlecanvas').bounding_box()
    x, y = field['x']+field['width']*.46, field['y']+field['height']*.44

    def orbit(dx, dy):
        sx,sy = x-dx/2,y-dy/2
        page.mouse.move(sx,sy)
        page.keyboard.down('Control')
        page.mouse.down()
        page.mouse.move(sx+dx,sy+dy,steps=12)
        page.mouse.up()
        page.keyboard.up('Control')

    reset = page.get_by_role('button',name='기본 시점 복귀')
    # Acquire manual camera ownership while preserving this normal campaign.
    page.mouse.move(x,y)
    page.mouse.down()
    page.mouse.move(x+12,y+8,steps=3)
    page.mouse.up()
    baseline = view(page)
    before = combat(page)
    capture('default')
    orbit(250,0)
    west = view(page)
    capture('yaw270')
    turned = combat(page)
    assert abs(west['yaw']-270)<.8 and near(west,baseline,('cx','cy','zoom')), (baseline,west)
    for key in ('world','angle','fireAngle','origin','contact','end','actual','damage','affected','move','aim','shot'):
        assert before.get(key)==turned.get(key),(key,before,turned)
    assert before['display'] != turned['display'] and before['screen'] != turned['screen']
    orbit(250,0)
    south = view(page)
    assert abs(south['yaw']-180)<1 and near(west,south,('cx','cy','zoom'))
    capture('yaw180')

    orbit(0,-135)
    low = view(page)
    assert low['requested']==25 and 24.99<=low['pitch']<=80.01
    capture('low')
    orbit(0,280)
    high = view(page)
    assert high['requested']==80 and abs(high['pitch']-80)<.001
    capture('high')
    reset.click()
    neutral = view(page)
    assert near(neutral,baseline,('cx','cy','zoom','yaw','pitch')), (neutral,baseline)

    # Chording right during an established Ctrl orbit must not create a path.
    page.mouse.move(x,y)
    page.keyboard.down('Control')
    page.mouse.down()
    page.mouse.down(button='right')
    page.mouse.move(x+35,y,steps=4)
    page.mouse.up(button='right')
    page.mouse.up()
    page.keyboard.up('Control')
    chord=view(page)
    assert 345<chord['yaw']<352 and chord['path'] is None
    assert chord['world']==neutral['world'] and chord['move']==neutral['move'] and chord['shot']==neutral['shot']
    reset.click()

    orbit(250,0)
    at = view(page)
    page.keyboard.down('ArrowRight')
    page.wait_for_function('n=>HonroApp.engine.active.moveLeft<n-9',arg=at['move'])
    page.keyboard.up('ArrowRight')
    moved = view(page)
    direction = page.evaluate("""()=>{
      const {engine:e,scene:s}=HonroApp,u=e.active,q=u.tvHeading;
      return s.directionProjection(u).forward(q.x,q.y);
    }""")
    assert direction['x']>0 and abs(direction['y'])<direction['x']*.08, direction
    page.wait_for_timeout(140)
    assert view(page)['world']==moved['world']

    # Choose only destinations that the current camera actually sees as legal.
    dest=page.evaluate("""()=>{
      const {engine:e,scene:s}=HonroApp,u=e.active,c=s.canvas.getBoundingClientRect();
      const p={x:u.x,y:u.y-u.h/2};
      for(const [dx,dy] of [[70,12],[-50,73],[0,90],[65,-50]]){
        const screen=s.screenPoint(p.x+dx,p.y+dy),g=s.moveTarget(screen.x,screen.y);
        if(g&&document.elementFromPoint(c.x+screen.x,c.y+screen.y)===s.canvas&&HonroTopview.space.legal(g,u.r))
          return {x:c.x+screen.x,y:c.y+screen.y,g};
      }
    }""")
    assert dest
    page.evaluate("""()=>window.addEventListener('pointerdown',ev=>{
      const s=HonroApp.scene,c=s.canvas.getBoundingClientRect();
      window.m32Click=s.moveTarget(ev.clientX-c.x,ev.clientY-c.y);
    },{capture:true,once:true})""")
    page.mouse.move(dest['x'],dest['y'])
    page.mouse.down(button='right')
    ordered = page.wait_for_function('()=>HonroApp.engine.active.tvPath?.at(-1)').json_value()
    page.mouse.move(dest['x']+7,dest['y']+3)
    marker=page.locator('.tv-move-cursor.held').bounding_box()
    assert marker and abs(marker['x']+marker['width']/2-dest['x']-7)<1
    assert abs(marker['y']+marker['height']/2-dest['y']-3)<1
    page.mouse.move(-8,60)
    page.mouse.up(button='right')
    page.wait_for_function('!HonroApp.engine.active.tvPath?.length')
    arrived=view(page)
    clicked=page.evaluate('m32Click')
    assert near(ordered,clicked,('x','y')) and arrived['move']<moved['move'], (ordered,clicked,arrived)

    page.keyboard.press('z')
    page.keyboard.down('ArrowLeft')
    angled = view(page)
    page.wait_for_function('a=>Math.abs(HonroApp.engine.active.angle-a)>.7',arg=angled['angle'])
    page.keyboard.up('ArrowLeft')
    assert view(page)['world']==angled['world']
    page.keyboard.press('z')
    page.keyboard.down('Shift')
    assert page.locator('#move-lock').get_attribute('aria-pressed')=='true'
    page.keyboard.up('Shift')
    assert page.locator('#move-lock').get_attribute('aria-pressed')=='false'

    page.mouse.move(x,y)
    page.mouse.wheel(0,260)
    page.wait_for_function('n=>HonroApp.scene.zoomLevel<n',arg=at['zoom'])
    mini=page.locator('#minimap').bounding_box()
    page.mouse.click(mini['x']+mini['width']*.04,mini['y']+mini['height']*.12)
    edge = view(page)
    assert abs(edge['yaw']-270)<.8 and all(math.isfinite(v) for p in edge['corners'] for v in p.values())
    assert page.evaluate('HonroApp.scene.moveTarget(-4,0)===null')
    capture('edge')

    # Rehearse the real story camera with an existing line isolated from quest
    # progress. Initial entry above also ran the normal opening and narration.
    page.evaluate("""()=>{
      const a=HonroApp,[speaker,line]=a.stage.story[0];
      HonroStory.start(a,[[speaker,line]],{title:a.stage.name});
    }""")
    page.wait_for_function('HonroApp.dialogue&&HonroApp.scene.storyFrame&&HonroApp.scene.currentLens().yaw===0')
    story = view(page)
    orbit(100,20)
    assert view(page)['yaw']==0
    capture('story')
    page.locator('[data-action="dialogue-next"]:visible').first.click()
    ready(page)
    page.wait_for_function('!HonroApp.scene.authoredCamera&&!HonroApp.scene.storyTween')
    restored = view(page)
    assert near(restored,edge,('yaw','requested','cx','cy','zoom')), (restored,edge)

    # Resume the actor's actual screen, then use an unoccluded target through
    # a 90-degree camera. The selected unit and its real shot share the ray.
    page.locator('#camera-reset').click()
    hero = page.locator('[data-action="select-hero"]:visible').first
    if hero.count(): hero.click()
    page.evaluate("""()=>{
      const s=HonroApp.scene,e=HonroApp.engine,u=e.active;
      s.centerAt(u.x,u.y-u.h/2,true);HonroAttackCamera.endGesture(s);
    }""")
    orbit(250,0)
    target=page.evaluate("""()=>{
      const a=HonroApp,{engine:e,scene:s}=a,c=s.canvas.getBoundingClientRect();
      for(const u of e.b.units){
        if(u.side!==1||u.dead)continue;
        const p=s.screenXYZ(e.aimWorld(u));
        if(p.depth>.08&&s.pickScreenUnit(p)===u&&document.elementFromPoint(c.x+p.x,c.y+p.y)===s.canvas)
          return {x:c.x+p.x,y:c.y+p.y,id:u.id,hp:u.hp};
      }
    }""")
    assert target, 'No visible opponent after orbit'
    page.mouse.click(target['x'],target['y'])
    assert page.locator('#unit-info').get_attribute('data-unit-id')==target['id']
    page.locator('#unit-info .unit-info-close').click()
    page.keyboard.press('z')
    page.mouse.click(target['x'],target['y'])
    page.evaluate("""()=>{
      const a=HonroApp,e=a.engine,fire=e.fire;
      window.m32Shot={};
      e.fire=function(id,angle,power,ai,order,elevation){
        const expected=this.predict(this.active,HONRO_CORE.SKILLS[id],angle,power,undefined,true,false,elevation);
        Object.assign(m32Shot,{id,angle,power,expected:expected.firstContact?.xyz,
          displayAngle:a.scene.xyzPreview.angle,displayPower:a.scene.xyzPreview.power});
        return fire.call(this,id,angle,power,ai,order,elevation);
      };
      e.onWorldContact=(_p,h)=>{m32Shot.actual??=h.xyz;};
    }""")
    fire=page.locator('#fire')
    page.wait_for_function("!document.getElementById('fire').disabled")
    button=fire.bounding_box()
    page.mouse.move(button['x']+button['width']/2,button['y']+button['height']/2)
    page.mouse.down()
    page.wait_for_function('HonroApp.spatialCharge?.power>.27')
    page.mouse.up()
    page.wait_for_function('window.m32Shot?.actual')
    receipt=page.evaluate('window.m32Shot')
    assert receipt['angle']==receipt['displayAngle'] and receipt['power']==receipt['displayPower'],receipt
    assert near(receipt['actual'],receipt['expected'],('x','y','z')),receipt
    capture('shot')
    return dict(baseline=baseline,west=west,south=south,low=low,high=high,edge=edge,
        chord=chord,moved=moved,goal=ordered,story=story,restored=restored,before=before,after=turned,shot=receipt)


def mobile(page,capture):
    cdp=page.context.new_cdp_session(page)
    box=page.locator('#battlecanvas').bounding_box()
    x,y=box['x']+box['width']*.46,box['y']+box['height']*.46

    def touch_event(kind, coords=(), first_id=1):
        cdp.send('Input.dispatchTouchEvent',{'type':kind,
            'touchPoints':[{'id':i+first_id,'x':v[0],'y':v[1]} for i,v in enumerate(coords)]})

    before=view(page)
    touch_event('touchStart',[(x-26,y),(x+26,y)])
    for step in range(1,10):
        touch_event('touchMove',[(x-26+step*12,y+step*4),(x+26+step*12,y+step*4)])
    page.wait_for_function('()=>{const yaw=HonroApp.scene.viewYaw*180/Math.PI;return yaw>290&&yaw<333;}')
    orbit=view(page)
    assert 290<orbit['yaw']<340 and orbit['pitch']>before['pitch'] and abs(orbit['zoom']-before['zoom'])<.08, (before,orbit)
    capture('touch-orbit')
    # Lift only the second contact and keep dragging with the first.
    page.evaluate("""()=>{window.m32TouchEnds=0;
      window.addEventListener('pointerup',e=>{if(e.pointerType==='touch')window.m32TouchEnds++;},{capture:true});
    }""")
    touch_event('touchEnd',[(x+26+9*12,y+9*4)],first_id=2)
    page.wait_for_function('window.m32TouchEnds===1')
    released=view(page)
    touch_event('touchMove',[(x-26+9*12+26,y+9*4-16)])
    touch_event('touchEnd')
    single=view(page)
    assert near(single,released,('yaw','pitch','zoom')) and not near(single,released,('cx','cy')), (released,single)
    assert single['shot']==before['shot'] and single['world']==before['world'] and single['path'] is None

    # A distance-dominant movement cannot turn the view, even with drift in
    # the center; ending or cancelling the fingers never selects an actor.
    touch_event('touchStart',[(x-24,y),(x+24,y)])
    for step in range(1,7):
        touch_event('touchMove',[(x-24-step*9,y+step),(x+24+step*9,y+step)])
    page.wait_for_function('n=>HonroApp.scene.zoomLevel>n+.12',arg=single['zoom'])
    touch_event('touchCancel')
    pinch=view(page)
    assert pinch['zoom']>single['zoom']+.12 and near(pinch,single,('yaw','pitch')), (pinch,single)
    assert pinch['shot']==before['shot'] and pinch['world']==before['world'] and pinch['path'] is None
    touch_event('touchStart',[(x,y)])
    touch_event('touchMove',[(x+45,y-15)])
    touch_event('touchEnd')
    pan=view(page)
    assert near(pan,pinch,('yaw','pitch')) and not near(pan,pinch,('cx','cy'))
    page.get_by_role('button',name='기본 시점 복귀').tap()
    reset=view(page)
    assert near(reset,before,('yaw','requested'))
    return dict(before=before,orbit=orbit,released=released,single=single,pinch=pinch,pan=pan,reset=reset)


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base',required=True)
    parser.add_argument('--out',type=Path,required=True)
    parser.add_argument('--mobile',action='store_true')
    parser.add_argument('--video',action='store_true')
    args=parser.parse_args()
    args.out.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as api:
        browser=api.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),
            args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        size={'width':844,'height':480} if args.mobile else {'width':1180,'height':760}
        video={'record_video_dir':str(args.out),'record_video_size':size} if args.video else {}
        context=browser.new_context(viewport=size,is_mobile=args.mobile,has_touch=args.mobile,**video)
        page=context.new_page()
        errors=[]
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(args.base,wait_until='domcontentloaded')
        enter_chapter(page,args.mobile)
        ready(page)
        page.wait_for_function('HonroApp.scene?.world3d&&!HonroApp.scene.authoredCamera')
        page.wait_for_function('!HonroApp.scene.storyTween&&HonroApp.scene.cx<HonroApp.scene.currentLens().w')
        def capture(name):
            page.screenshot(path=str(args.out/(name+'.jpg')),quality=84)
        result=(mobile if args.mobile else desktop)(page,capture)
        assert not errors,errors
        (args.out/'camera.json').write_text(json.dumps(result,ensure_ascii=False,indent=2)+'\n')
        context.close()
        if args.video:
            page.video.save_as(args.out/'camera.webm')
            page.video.delete()
        print('M3.2 camera checks passed',flush=True)


if __name__=='__main__':
    main()
