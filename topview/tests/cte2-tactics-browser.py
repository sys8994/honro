"""Exercise chapter 02's native A01 and escort with controlled actor positions."""
import argparse
import json
import math
import os
from pathlib import Path
import runpy

from playwright.sync_api import sync_playwright

native = runpy.run_path(str(Path(__file__).with_name('cte2-campaign-browser.py')))
Campaign, CHROME, READY = (native[key] for key in ('Campaign', 'CHROME', 'READY'))

SETUP = r'''()=>{
  const app=HonroApp,engine=app.engine,b=engine.b,space=HonroTopview.space,world=engine.combat3d;
  const seolo=engine.unit('p-archer'),skill=HONRO_CORE.SKILLS.A01;
  const pose=u=>({...engine.walkOrigin(u)});
  const worldFoot=p=>world.toWorld(p.x,p.y,0,p.surfaceId,Number.isFinite(p.z)?p.z+.003:Infinity);
  function place(u,p){
    const floor=space.surface(p);
    if(!floor||!space.legal(p,u.r))return false;
    u.x=p.x;u.y=p.y+u.h*.5;u.vx=u.vy=0;
    u.tvCteSupport={x:p.x,y:p.y,z:floor.z,surfaceId:floor.surfaceId};
    delete u.tvPath;
    return true;
  }
  function view(p){
    app.scene.centerAt(p.x,p.y,true);
    app.scene.manual=true;
    app.dirty=true;
  }
  const shot=(target,angle,power,elevation,collect=false)=>{
    const p=engine.predict(seolo,skill,angle,power,target,collect,false,elevation);
    return {unit:p.unit,first:p.firstContact,xyz:p.firstContact?.xyz??p.xyz,terrain:p.terrain};
  };
  const bearing=target=>{
    const from=engine.aimWorld(seolo),to=engine.aimWorld(target);
    return Math.atan2(from.y-to.y,to.x-from.x)*180/Math.PI;
  };
  window.cte2Tactics={app,engine,b,space,world,seolo,skill,pose,place,view,shot,bearing,worldFoot};
  return {stage:b.honroStage,mode:b.mode,mapId:b.tvCteMapId,revision:b.tvElevationRevision,
    bindingRevision:b.tvCteBindingRevision,drawnRevision:app.scene.worldStats.elevationRevision,
    physics:engine.simulationStep,round:b.round,difficulty:app.profile.settings.difficulty,seed:b.seed,rng:b.rng,
    profileKey:HonroTopview.profileKey,archer:{xp:app.profile.heroes.archer.xp,loadout:seolo.loadout,ranks:seolo.ranks},
    cast:b.units.map(u=>u.id)};
}'''

FIND_PAIR = r'''()=>{
  const {engine,space,world,seolo,skill,pose,place,shot,bearing,worldFoot}=cte2Tactics;
  const home=pose(seolo),casts=engine.actors(1).filter(u=>space.map.actorSites[u.id]?.kind==='hound'&&!u.dead);
  const limits=engine.aimElevation(seolo,skill);
  const powers=[1,.88,.76,.63,.50],headings=[0,-.65,.65],vertical=[];
  for(let e=limits.min;e<=limits.max;e++)vertical.push(e);
  const options=[];
  for(const site of ['overwatchMiddle','overwatchFerry','archerPerch','start']){
    const high=space.point(site),raised=worldFoot(high);
    for(const target of casts){
      const low=pose(target),bank=worldFoot(low),range=Math.hypot(raised.x-bank.x,raised.y-bank.y),rise=raised.z-bank.z;
      if(rise<6||range<17||range>35||!space.legal(high,target.r)||!space.legal(low,seolo.r))continue;
      options.push({site,high,low,raised,bank,range,rise,target});
    }
  }
  options.sort((a,b)=>Number(a.site==='archerPerch')-Number(b.site==='archerPerch')||a.range-b.range);
  try{
    for(const o of options){
      if(!place(seolo,o.high))continue;
      const angle=bearing(o.target);
      const centre=-Math.atan2(o.rise,o.range)*180/Math.PI+10;
      const elevations=[...vertical].sort((a,b)=>Math.abs(a-centre)-Math.abs(b-centre));
      let forward;
      for(const power of powers){
        for(const elevation of elevations){
          for(const offset of headings){
            if(shot(o.target,angle+offset,power,elevation).unit===o.target.id){
              forward={angle:angle+offset,elevation,power};break;
            }
          }
          if(forward)break;
        }
        if(forward)break;
      }
      if(!forward)continue;
      if(!place(seolo,o.low)||!place(o.target,o.high))continue;
      const reverse={angle:bearing(o.target),power:forward.power,elevation:limits.max};
      const p=shot(o.target,reverse.angle,reverse.power,reverse.elevation,true);
      place(o.target,o.low);
      if(!p.xyz||p.unit||Math.hypot(p.xyz.x-o.bank.x,p.xyz.y-o.bank.y)>o.range-.3)continue;
      const m=world.movement;
      const hi=m.surfaceAt(o.raised.x,o.raised.y),lo=m.surfaceAt(o.bank.x,o.bank.y);
      const walk=m.walk(hi,lo,seolo.r/world.scale);
      const {target,...record}=o;
      return {...record,target:target.id,forward,reverse,limits,
        directWalk:{complete:walk.complete,reason:walk.reason,point:walk.point,distance:walk.distance}};
    }
    return {examined:options.map(({site,range,rise,target})=>({site,range,rise,target:target.id})),limits};
  }finally{place(seolo,home);}
}'''

ARM = r'''({pair,reverse})=>{
  const {app,engine,b,seolo,skill,place,view,shot,bearing,worldFoot}=cte2Tactics,target=engine.unit(pair.target);
  const from=reverse?pair.low:pair.high,to=reverse?pair.high:pair.low;
  if(!place(seolo,from)||!place(target,to))throw Error('Invalid prepared shot support');
  const {power,elevation}=reverse?pair.reverse:pair.forward;
  const angle=reverse?bearing(target):pair.forward.angle;
  engine.face(seolo,Math.cos(angle*Math.PI/180),-Math.sin(angle*Math.PI/180));
  engine.setAimElevation(seolo,skill,elevation);
  const prediction=shot(target,angle,power,elevation,true);
  const expected=reverse?null:target.id;
  if(!prediction.xyz||(prediction.unit??null)!==expected)throw Error(JSON.stringify({prediction,expected}));
  view({x:(from.x+to.x)*.5,y:(from.y+to.y)*.5});
  app.scene.placeCamera(app.scene.cx,app.scene.cy,app.scene.zoomLevel*.66);
  const nativeContact=engine.onWorldContact,nativeImpact=engine.impact;
  const result={from:worldFoot(from),to:worldFoot(to),target:target.id,targetHP:target.hp,
    angle,power,elevation,prediction:{xyz:prediction.xyz,unit:prediction.unit,terrain:prediction.terrain}};
  function record(projectile,hit){
    if(projectile.owner!==seolo.id||projectile.skill!=='A01'||!hit?.xyz)return;
    result.contact??={xyz:{x:hit.xyz.x,y:hit.xyz.y,z:hit.xyz.z},
      id:hit.unit?.id??hit.worldSurface?.id??hit.terrain?.id??hit.id,
      kind:hit.unit?'actor':hit.worldSurface?.kind??hit.terrain?.mat};
  }
  engine.onWorldContact=(p,h)=>{nativeContact?.(p,h);record(p,h);};
  engine.impact=function(p,h,...args){record(p,h);return nativeImpact.call(this,p,h,...args);};
  cte2Tactics.lastShot=result;
  return result;
}'''

PREPARE_ESCORT = r'''()=>{
  const {app,engine,b,space,world,pose,place,view}=cte2Tactics;
  const car=engine.unit('objective'),porter=b.units.find(u=>u.allyRole==='porter'),threat=engine.actors(1).find(u=>u.id==='foe-5');
  const from=pose(car),old=pose(threat),to=engine.aimWorld(car),scale=world.scale;
  if((b.honroState.carriagePauseUntilRound??-1)>=b.round)throw Error('An authored timed pause would confound the threat trial');
  const groups=b.units.filter(u=>u!==threat&&!u.dead&&u.hp>0);
  let selected;
  for(const radius of [2.5,3.2,4.4,5.2]){
    for(let n=0;n<12;n++){
      const a=n*Math.PI/6,p={x:from.x+radius*scale*Math.cos(a),y:from.y+radius*scale*Math.sin(a)};
      if(!space.legal(p,threat.r)||groups.some(u=>Math.hypot(u.x-p.x,u.y-u.h*.5-p.y)<u.r+threat.r+.45*scale))continue;
      if(!place(threat,p))continue;
      const aim=engine.aimWorld(threat),through=engine.combat3d.collision.sweep(aim,to,.06);
      if(Math.abs(aim.z-to.z)>=2.2||through||space.nearest(p,from,threat.r))continue;
      selected={distance:radius,aim,carAim:to,foot:engine.actorWorld(threat)};break;
    }
    if(selected)break;
  }
  if(!selected){place(threat,old);throw Error('No walk-connected visible threat position near the native convoy');}
  view(from);
  const q={};
  const before=engine.actorWorld(car),done=HonroTopview.carriageTurn(engine,porter,q,engine.simulationStep),after=engine.actorWorld(car);
  const paused={before,after,remaining:q.tvCarBudget,done,round:b.round,waypoint:car.tvConvoyStep??0};
  cte2Tactics.escort={car,porter,threat,old,paused};
  return {threat:threat.id,initialThreat:old,position:selected,paused};
}'''

RESUME_ESCORT = r'''()=>{
  const {engine,b,place,escort}=cte2Tactics,{car,porter,threat,old}=escort;
  if(!place(threat,old))throw Error('Cannot restore the authored threat position');
  const before=engine.actorWorld(car),q={};
  let ticks=0;
  while(ticks<50){
    ticks++;
    if(HonroTopview.carriageTurn(engine,porter,q,engine.simulationStep))break;
  }
  const after=engine.actorWorld(car);
  return {before,after,ticks,round:b.round,remaining:q.tvCarBudget,nativeWaypoint:car.tvConvoyStep,
    delta:Math.hypot(after.x-before.x,after.y-before.y),surface:car.tvCteSupport?.surfaceId,
    goal:engine.combat3d.cte?.mapId,convoyHp:car.hp};
}'''


def launch(campaign, first=False):
    page=campaign.page
    if first:
        page.goto(campaign.url,wait_until='domcontentloaded')
        page.wait_for_function('!!globalThis.HonroApp?.profile',timeout=120000)
    page.evaluate('''async first=>{
      const app=HonroApp;
      await HonroCampaignLoader.ensureStage(2);
      if(first){
        app.profile.cleared[1]={visits:1};
        window.cte2TacticsProfile=structuredClone(app.profile);
      }else{
        app.profile=structuredClone(cte2TacticsProfile);
        app.normalProfile=app.profile;
      }
      app.launch(2);
    }''',first)
    page.wait_for_function('HonroApp.engine?.b?.honroStage===2&&HonroApp.scene?.worldStats?.frame>2',timeout=90000)
    if first and campaign.state()['dialogue']:
        campaign.capture('02-native-entry')
    campaign.readers(mode='skip')
    campaign.ready()
    start=page.evaluate(SETUP)
    assert start['mode']=='campaign' and start['mapId']=='act1-02-cte2' and start['revision']==start['drawnRevision'],start
    assert start['physics']==1/30 and start['profileKey'].startswith('honro-cte2-pilot:'),start
    return start


def fire(campaign,pair,reverse):
    page=campaign.page
    armed=page.evaluate(ARM,{'pair':pair,'reverse':reverse})
    page.wait_for_function(READY,timeout=12000)
    page.wait_for_timeout(100)
    # Apply the solved parameters to the existing engine's player cast. Physics and
    # timing still run through the live 30Hz campaign loop, as does collision damage.
    assert page.evaluate('''()=>{
      const {engine,lastShot:s}=cte2Tactics;
      return engine.fire('A01',s.angle,s.power,false,undefined,s.elevation);
    }'''),armed
    page.wait_for_function('cte2Tactics.lastShot.contact',timeout=65000)
    record=page.evaluate('''()=>{const {lastShot:s,engine}=cte2Tactics;
      return {...s,targetAfter:engine.unit(s.target).hp};}''')
    misses=math.dist([record['prediction']['xyz'][k] for k in 'xyz'],[record['contact']['xyz'][k] for k in 'xyz'])
    assert misses<.04,record
    record['contactErrorM']=misses
    if reverse:
        assert record['contact']['id']!=record['target'] and record['targetAfter']==record['targetHP'],record
        assert record['contact'].get('kind')!='actor',record
    else:
        assert record['contact']['id']==record['target'] and record['targetAfter']<record['targetHP'],record
    return record


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base',default='http://127.0.0.1:3802/?field=cte2-pilot')
    parser.add_argument('--out',type=Path,required=True)
    args=parser.parse_args()
    args.out.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as playwright:
        browser=playwright.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),args=CHROME)
        context=browser.new_context(viewport={'width':1080,'height':680},device_scale_factor=1)
        campaign=Campaign(context.new_page(),args.base,args.out)
        report={'scope':'Controlled actual native chapter 02. Stage 01 prerequisite clear is prepared in a fresh isolated profile. '
            'Two actors are moved onto existing supports for reciprocal A01. A single native foe is moved for the convoy threat trial. '
            'Each launch starts from the same isolated profile. Shot conditions use the real engine cast and existing '
            'physics/contacts. Convoy uses its own action controller at the engine timestep.',
            'browser':browser.version,'viewport':[1080,680],'inputs':[]}
        try:
            report['entry']=launch(campaign,first=True)
            pair=campaign.page.evaluate(FIND_PAIR)
            assert pair.get('target'),pair
            report['pair']=pair
            report['highToLow']=fire(campaign,pair,reverse=False)
            campaign.capture('02-high-to-low')
            report['inputs'].append('High to low engine cast from the authored firing point')
            reverse_entry=launch(campaign)
            assert reverse_entry['archer']==report['entry']['archer'],reverse_entry
            report['lowToHigh']=fire(campaign,pair,reverse=True)
            campaign.capture('02-low-to-high')
            report['inputs'].append('Fresh launch, reciprocal engine cast from the true lower support at the maximum legal elevation')
            launch(campaign)
            report['escort']=campaign.page.evaluate(PREPARE_ESCORT)
            hold=report['escort']['paused']
            assert hold['remaining']==0 and hold['done'] and hold['before']==hold['after'],hold
            campaign.capture('02-convoy-threat-hold')
            resumed=campaign.page.evaluate(RESUME_ESCORT)
            report['escort']['resumed']=resumed
            assert resumed['delta']>.5 and resumed['convoyHp']>0 and resumed['nativeWaypoint']>=1,resumed
            campaign.capture('02-convoy-resumed')
            report['inputs'].append('Fresh launch, native carrier action with visible foe placed near bier, then same action after restoring that foe')
            before=campaign.state()
            retried=campaign.retry()
            assert retried['revision']==before['revision'] and retried['bindingRevision']==before['bindingRevision'],retried
            assert retried['car']['foot']==report['escort']['paused']['before'],retried
            report['retry']={key:retried[key] for key in ('revision','bindingRevision','shot','round','car','cleared','heroes')}
            assert not campaign.report['pageErrors'],campaign.report['pageErrors']
            assert not campaign.report['failedResponses'],campaign.report['failedResponses']
            report['passed']=True
        except Exception as error:
            report['failure']=repr(error)
            campaign.capture('02-tactics-failure')
            raise
        finally:
            report['pageErrors']=campaign.report['pageErrors']
            report['failedResponses']=campaign.report['failedResponses']
            (args.out/'02-tactics.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
            browser.close()


if __name__=='__main__':
    main()
