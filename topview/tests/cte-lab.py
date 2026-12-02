"""Exercise the CTE battlefield through native Chromium inputs and scoped fixtures."""
import argparse
import json
import math
import os
from pathlib import Path

from playwright.sync_api import sync_playwright

from native_entry import enter_capture
from world3d_review import ready


def frames(page, count=4):
    return page.evaluate("""count=>new Promise(resolve=>{
      const samples=[];
      function next(){
        const {frameWorkMs,calls,triangles,guideMs}=HonroApp.scene.worldStats;
        samples.push({frameWorkMs,calls,triangles,guideMs});
        if(samples.length<count)requestAnimationFrame(next);else resolve(samples);
      }
      requestAnimationFrame(next);
    })""", count)


def camera(page, x, y, zoom):
    return page.evaluate("""([x,y,zoom])=>{
      const s=HonroApp.scene,e=HonroApp.engine,p=e.combat3d.toLegacy({x,y});
      const xy=HonroTopview.projection.forward(p.x,p.y);
      s.manual=true;
      s.placeCamera(xy.x,xy.y,zoom);
      return {zoom:s.zoomLevel,yaw:s.viewYaw,pitch:s.viewPitch};
    }""", [x, y, zoom])


def enter_training(page):
    page.get_by_role('button', name='허공터', exact=True).click(timeout=60000)
    page.wait_for_function('HonroApp.scene?.worldStats?.frame>2', timeout=60000)
    page.locator('[data-training-action=apply]').click()
    page.wait_for_function('HonroApp.canInput()')
    frames(page)


def lab(page, url, out):
    page.goto(url+'?field=cte-lab', wait_until='domcontentloaded')
    enter_training(page)
    setup = page.evaluate("""()=>{
      const a=HonroApp,e=a.engine,u=e.active,w=e.combat3d;
      a.profile.settings.aim3dPcAim='drag';
      a.profile.settings.aim3dAutoView=false;
      const before=e.actorWorld(u),target=w.movement.surfaceAt(22.4,25.7);
      const expected=e.planWalk(u,w.toLegacy(target,target));
      window.cteTest={predictions:0,shots:[]};
      const predict=e.predict,fire=e.fire;
      e.predict=function(...args){cteTest.predictions++;return predict.apply(this,args);};
      e.fire=function(...args){
        const guide=a.scene.xyzPreview,player=this.active.side===0;
        const actor=this.active.id,accepted=fire.apply(this,args);
        if(accepted&&player)cteTest.shots.push({id:this.b.projectiles.find(p=>p.owner===actor)?.id,
          args:args.slice(0,5),preview:guide?.prediction?.firstContact?.xyz,guide:{angle:guide?.angle,power:guide?.power,elevation:guide?.elevation}});
        return accepted;
      };
      e.onWorldContact=(p,h)=>{
        const shot=cteTest.shots.find(shot=>shot.id===p.id);
        if(shot&&!shot.hit)shot.hit={xyz:h.xyz,kind:h.worldSurface?.kind,id:h.worldSurface?.id??h.unit?.id};
      };
      return {before,target,expected,move:u.moveLeft,radius:u.r/w.scale,revision:e.b.tvElevationRevision,
        step:e.simulationStep,device:a.scene.worldStats.device,profile:HonroTopview.profileKey,initialUnits:e.b.units.length};
    }""")
    assert setup['step'] == 1 / 30 and setup['target']['z'] > 6 and setup['expected']['points'], setup
    camera(page, 14, 24, 1.22)
    frames(page)
    click = page.evaluate("""p=>{
      const s=HonroApp.scene,screen=s.screenXYZ(p);
      return {x:screen.x,y:screen.y,hit:s.moveTarget(screen.x,screen.y)};
    }""", setup['target'])
    assert click['hit'] and click['hit']['surfaceId'] == 'lab-ground', click
    box = page.locator('#battlecanvas').bounding_box()
    page.mouse.click(box['x']+click['x'], box['y']+click['y'], button='right')
    page.wait_for_function("""()=>{
      const e=HonroApp.engine,u=e.active,p=e.actorWorld(u);
      return p.z>6 && p.x>22.33 && !u.tvPath?.length;
    }""", timeout=45000)
    walked = page.evaluate("""()=>{
      const e=HonroApp.engine,u=e.active;
      return {foot:e.actorWorld(u),move:u.moveLeft,display:document.querySelector('.cte-height').textContent,
        predictions:cteTest.predictions};
    }""")
    assert walked['predictions'] == 0 and walked['move'] < setup['move'], walked
    # The stock route follower accepts a waypoint within three legacy units.
    assert abs((setup['move']-walked['move'])-setup['expected']['cost']) < 8, (setup, walked)
    camera(page, 25.5, 21, 1.19)
    frames(page)
    page.screenshot(path=out/'ascent.jpg', type='jpeg', quality=88)
    sample=frames(page, 8)

    camera(page, 37.8, 18.5, 1.19)
    frames(page)
    page.screenshot(path=out/'cliff-water.jpg', type='jpeg', quality=88)

    page.locator('[data-training-action=open]').click()
    page.locator('[data-training-action=branch][data-value="1"]').click()
    page.locator('[data-training-action=skill][data-value=A11]').click()
    page.locator('[data-training-action=apply]').click()
    frames(page)
    page.wait_for_function('HonroApp.canInput()')
    page.evaluate("""()=>{
      const a=HonroApp,e=a.engine,u=e.active;
      e.face(u,1,0);e.setAimElevation(u,HONRO_CORE.SKILLS.A11,45);
      u.lastPower=a.power=.36;a.dirty=true;
    }""")
    camera(page, 26.3, 24.6, 1.44)
    page.keyboard.press('z')
    page.wait_for_function('HonroApp.scene.aimMode() && !!HonroApp.scene.xyzPreview?.prediction?.points?.length', timeout=15000)
    page.keyboard.press('v')
    page.wait_for_function('HonroApp.scene.artilleryView', timeout=12000)
    page.keyboard.press('v')
    page.wait_for_function('!HonroApp.scene.artilleryView', timeout=12000)
    frames(page)
    page.locator('#fire').hover()
    page.mouse.down()
    page.wait_for_function('HonroApp.spatialCharge?.rendered && HonroApp.spatialCharge.power>=.20', timeout=15000)
    page.screenshot(path=out/'aim.jpg', type='jpeg', quality=88)
    page.mouse.up()
    page.wait_for_function('cteTest.shots[0]?.hit', timeout=30000)
    shot=page.evaluate('cteTest.shots[0]')
    assert shot['args'][0]=='A11' and shot['preview'], shot
    assert math.dist([shot['hit']['xyz'][k] for k in 'xyz'],[shot['preview'][k] for k in 'xyz'])<1e-7, shot

    return {**setup,'click':click,'walked':walked,'shot':shot,'frameSamples':sample}


def legacy(page,url):
    page.goto(url, wait_until='domcontentloaded')
    enter_capture(page)
    ready(page)
    page.wait_for_function('HonroApp.scene?.worldStats?.frame>2')
    before=page.evaluate("""()=>{
      const a=HonroApp,e=a.engine,b=e.b,u=e.active;
      const snapshot=JSON.parse(JSON.stringify(b));
      a.profile.honroBattle=snapshot;
      a.persist();
      return {revision:b.tvElevationRevision,map3:b.tvMap3,actor:u.id,foot:e.actorWorld(u),step:e.simulationStep};
    }""")
    page.reload(wait_until='domcontentloaded')
    page.wait_for_function('globalThis.HonroApp?.profile?.honroBattle')
    page.evaluate('HonroApp.continue()')
    page.wait_for_function('HonroApp.scene?.worldStats?.frame>2',timeout=45000)
    after=page.evaluate("""()=>{
      const e=HonroApp.engine,b=e.b,u=e.active;
      return {revision:b.tvElevationRevision,map3:b.tvMap3,actor:u.id,foot:e.actorWorld(u),step:e.simulationStep};
    }""")
    assert before==after and after['map3']==1 and not after['revision'].startswith('cte1-'), (before,after)
    page.goto(url, wait_until='domcontentloaded')
    enter_training(page)
    practice=page.evaluate('({revision:HonroApp.engine.b.tvElevationRevision,mode:HonroApp.engine.b.mode,profile:HonroTopview.profileKey})')
    assert practice['mode']=='practice' and practice['revision']==after['revision'], practice
    return {'before':before,'after':after,'practice':practice}


def crossings(page,url,out):
    page.goto(url+'?field=cte-lab',wait_until='domcontentloaded')
    enter_training(page)
    rows={}
    for name,start,end,focus in (
        ('east-bridge',[35.7,30.4],[46,30.4],[40.7,29.5]),
        ('west-stairs',[7.2,18],[7.2,10],[7.2,13.2]),
    ):
        plan=page.evaluate('''([start,end])=>{
          const a=HonroApp,e=a.engine,u=e.active,w=e.combat3d;
          const p=w.movement.surfaceAt(...start),from=w.toLegacy(p,p),target=w.movement.surfaceAt(...end);
          Object.assign(u,{x:from.x,y:from.y+u.h/2,tvCteSupport:from,moveLeft:u.maxMove,tvPath:[]});
          e.b.sceneVersion++;a.dirty=true;
          return {target,plan:e.planWalk(u,w.toLegacy(target,target)),start:e.actorWorld(u)};
        }''',[start,end])
        assert plan['plan']['points'],plan
        camera(page,*focus,1.35)
        frames(page)
        hit=page.evaluate('p=>HonroApp.scene.screenXYZ(p)', plan['target'])
        box=page.locator('#battlecanvas').bounding_box()
        page.mouse.click(box['x']+hit['x'],box['y']+hit['y'],button='right')
        page.wait_for_function('id=>HonroApp.engine.active.tvCteSupport?.surfaceId===id',arg=name,timeout=25000)
        middle=page.evaluate('''()=>{
          const e=HonroApp.engine,u=e.active;return {surfaceId:u.tvCteSupport.surfaceId,foot:e.actorWorld(u)};
        }''')
        if name=='east-bridge':
            page.screenshot(path=out/'bridge.jpg',type='jpeg',quality=88)
        page.wait_for_function('''goal=>{
          const e=HonroApp.engine,u=e.active,p=e.actorWorld(u);
          return Math.hypot(p.x-goal.x,p.y-goal.y)<.04&&!u.tvPath?.length;
        }''',arg=plan['target'],timeout=30000)
        final=page.evaluate('''()=>{
          const e=HonroApp.engine,u=e.active;return {surfaceId:u.tvCteSupport.surfaceId,foot:e.actorWorld(u),move:u.moveLeft};
        }''')
        assert final['surfaceId']=='lab-ground',final
        rows[name]={'start':plan['start'],'middle':middle,'end':final}
    return rows


def hybrid_and_dense(page,url):
    page.goto(url+'topview/world3d.html',wait_until='domcontentloaded')
    enter_capture(page)
    ready(page)
    old=page.evaluate('''()=>{
      const e=HonroApp.engine;
      return {snapshot:JSON.parse(JSON.stringify(e.b)),foot:e.actorWorld(e.active)};
    }''')
    assert not old['snapshot'].get('tvMap3') and old['snapshot']['tvElevationRevision']
    page.goto(url,wait_until='domcontentloaded')
    page.wait_for_function('globalThis.HonroApp?.screen==="title"')
    page.evaluate('battle=>{HonroApp.profile.honroBattle=battle;HonroApp.persist();}',old['snapshot'])
    page.reload(wait_until='domcontentloaded')
    page.wait_for_function('globalThis.HonroApp?.profile?.honroBattle')
    page.evaluate('HonroApp.continue()')
    page.wait_for_function('HonroApp.scene?.worldStats?.frame>2',timeout=45000)
    hybrid=page.evaluate('''()=>{
      const e=HonroApp.engine;
      return {revision:e.b.tvElevationRevision,foot:e.actorWorld(e.active),step:e.simulationStep};
    }''')
    assert hybrid['revision']==old['snapshot']['tvElevationRevision'] and hybrid['foot']==old['foot'], hybrid

    page.goto(url,wait_until='domcontentloaded')
    page.wait_for_function('globalThis.HonroApp?.screen==="title"')
    page.evaluate('''async ()=>{
      const app=HonroApp;
      await HonroCampaignLoader.ensureStage(8);
      for(let id=1;id<8;id++)app.profile.cleared[id]={visits:1};
      app.launch(8);
    }''')
    page.wait_for_function('HonroApp.engine?.b.honroStage===8 && HonroApp.scene?.worldStats?.frame>2',timeout=65000)
    page.evaluate('()=>{for(let i=0;i<20&&HonroApp.dialogue;i++)HonroStory.finish(HonroApp);}')
    ready(page)
    dense=page.evaluate('''()=>{
      const a=HonroApp,e=a.engine,s=a.scene;
      return {device:s.worldStats.device,revision:e.b.tvElevationRevision,units:e.b.units.length,
        collisionTriangles:e.combat3d.collision.stats.triangles,step:e.simulationStep};
    }''')
    assert dense['units']>19 and dense['step']==1/30, dense
    return {'hybrid':hybrid,'dense':{**dense,'frames':frames(page,8)}}


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base',default='http://127.0.0.1:3000/')
    parser.add_argument('--out',type=Path,required=True)
    parser.add_argument('--headed',action='store_true')
    parser.add_argument('--legacy-only',action='store_true')
    parser.add_argument('--crossings-only',action='store_true')
    args=parser.parse_args()
    args.out.mkdir(parents=True,exist_ok=True)
    errors=[]
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),
          headless=not args.headed,args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        viewport={'width':1320,'height':820}
        if args.crossings_only:
            page=browser.new_page(viewport=viewport)
            proof=crossings(page,args.base,args.out)
            (args.out/'crossings.json').write_text(json.dumps(proof,ensure_ascii=False,indent=2)+'\n')
            return
        if not args.legacy_only:
            context=browser.new_context(viewport=viewport)
            page=context.new_page()
            page.on('pageerror',lambda err:errors.append(str(err)))
            proof=lab(page,args.base,args.out)
            (args.out/'play.json').write_text(json.dumps(proof,ensure_ascii=False,indent=2)+'\n')
            scripts=Path(__file__).resolve().parent
            page.evaluate((scripts/'world3d-vfx.js').read_text())
            cases=page.evaluate((scripts/'cte-lab-cases.js').read_text())
            (args.out/'cases.json').write_text(json.dumps(cases,ensure_ascii=False,indent=2)+'\n')
            proof=crossings(page,args.base,args.out)
            (args.out/'crossings.json').write_text(json.dumps(proof,ensure_ascii=False,indent=2)+'\n')
            context.close()
        context=browser.new_context(viewport=viewport)
        page=context.new_page()
        page.on('pageerror',lambda err:errors.append(str(err)))
        proof=legacy(page,args.base)
        proof.update(hybrid_and_dense(page,args.base))
        (args.out/'legacy.json').write_text(json.dumps(proof,ensure_ascii=False,indent=2)+'\n')
        assert not errors, errors
        browser.close()


if __name__=='__main__':
    main()
