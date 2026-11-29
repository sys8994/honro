"""Sample the production field renderer at real simulation steps with one isolated cast."""
import argparse
import json
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
from review_campaign_terrain import open_stage

cli = argparse.ArgumentParser()
cli.add_argument('--base', required=True)
cli.add_argument('--out', required=True, type=Path)
cli.add_argument('--skill', required=True)
args = cli.parse_args()
args.out.mkdir(parents=True, exist_ok=True)
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM', '/usr/bin/chromium'), args=['--no-sandbox'])
    page = browser.new_page(viewport={'width': 1000, 'height': 690})
    open_stage(page, args.base, 5 if args.skill[0] in 'AM' else 10)
    setup = page.evaluate("""id=>{
      const app=HonroApp,e=app.engine,b=e.b,C=HONRO_CORE,s=C.SKILLS[id],space=HonroTopview.space;
      const u=b.units.find(u=>u.side===0&&u.cls===s.cls);
      if(!u)throw Error('Missing field actor '+s.cls);
      const wantWall=id==='M02',length=840;
      let from;
      for(let y=Math.round(space.height*.36);y<space.height-450&&!from;y+=75)for(let x=Math.round(space.width*.22);x<space.width-length-60&&!from;x+=80){
        const a={x,y},z={x:x+length,y},wall=space.nearest(a,z,6,true,[],true);
        if(space.legal(a,u.r)&&(!wantWall?!wall:wall&&wall.x-x>230&&wall.x-x<460)&&!space.nearest(a,{x:x+150,y},u.r))from=a;
      }
      if(!from)throw Error('Missing representative shooting lane');
      app.selectHero(u.id);b.active=u.id;b.side=0;b.phase='aim';b.mode='practice';b.wind=0;
      const enemy=b.units.find(t=>t.side===1&&!t.fixed&&!t.honroObjectiveTarget);
      b.units=b.units.filter(t=>t.side!==1||t.honroObjectiveTarget);
      if(id==='A15'&&enemy)for(let i=0;i<3;i++){
        const foe=structuredClone(enemy);Object.assign(foe,{id:'flight-sample-'+i,x:from.x+440+i*80,y:from.y+foe.h*.5+90-i*85,awake:true});
        b.units.push(foe);
      }
      b.projectiles=[];b.physics=C.makePhysics({gravity:{x:0,y:0}});b.drafts=[];
      Object.assign(u,{x:from.x,y:from.y+u.h*.5,angle:0,loadout:[id],ranks:{[id]:8},focus:1000,maxFocus:1000,acted:false,lastPower:.47,tvHeading:{x:1,y:0}});
      if(id==='M05'&&enemy){
        const goal=C.unobstructed(e,u,s,0,.47);
        for(const [i,v] of [[0,.38],[1,.98]]){
          const t=structuredClone(enemy);Object.assign(t,{id:'gourd-target-'+i,x:from.x+(goal.x-from.x)*v,y:goal.y+enemy.h*.5,awake:true});
          t.y+=goal.y-e.damageAim(t).y;b.units.push(t);
        }
      }
      app.selected=id;app.selectedByUnit[u.id]=id;app.updateHUD(true);
      e.tick=()=>{};app.scene.centerAt(from.x+280,from.y,true);
      window.sampleFlight=()=>({actors:[u.x,u.y,u.airborne],shots:b.projectiles.map(p=>({x:p.x,y:p.y,mode:p.mode,bounces:p.bounces,seconds:p.flightAge,plan:p.planar})),phase:b.phase});
      return {from,skill:id,aim:e.predict(u,s,0,.47).goal};
    }""", args.skill)
    page.wait_for_timeout(160)
    page.screenshot(path=str(args.out/'00-aim.jpg'),quality=83)
    fired = page.evaluate("""id=>HonroApp.engine.fire(id,0,.47)""", args.skill)
    if not fired:
        raise AssertionError(page.evaluate('id=>{const e=HonroApp.engine,u=e.active,s=HONRO_CORE.SKILLS[id];return [id,u.id,u.cls,e.b.phase,e.canAct(),e.grounded(u),e.skillAllowed(s,u),e.cooldownLeft(u,id),e.canAfford(s,u,.47),u.loadout,u.dead,u.airborne]}',args.skill))
    frames = []
    for index, step in enumerate([1, 10, 23, 38, 57, 65, 74, 83, 105, 116, 135, 150, 170, 210], 1):
        previous = frames[-1]['step'] if frames else 0
        row = page.evaluate("""n=>{const e=HonroApp.engine;for(let i=0;i<n;i++)for(const p of [...e.b.projectiles])e.stepProjectile(p,HONRO_CORE.STEP);return sampleFlight()}""",step-previous)
        page.wait_for_timeout(55)
        page.screenshot(path=str(args.out/f'{index:02d}.jpg'),quality=82)
        frames.append(dict(step=step, **row))
        if not row['shots']:
            break
    (args.out/'frames.json').write_text(json.dumps(dict(**setup,frames=frames),ensure_ascii=False))
    print(args.skill,len(frames),[v['shots'][0]['mode'] if v['shots'] else 'end' for v in frames])
