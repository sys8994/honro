import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {minimapFrame,minimapPoint} from '../src/minimap-frame.mjs';
import {ledgerAlly} from '../src/cte/quest-progress.mjs';
import {arrivalRadius} from '../src/arrival-radius.mjs';
import {rearArtilleryEye,rearArtilleryFov} from '../src/world3d-view.mjs';
import {artilleryCameraPitch} from '../src/tactical-camera.mjs';
import {attackImpulse,A05_IMPULSE_GROWTH} from '../src/hpx-attacks.mjs';
import {cteCampaignMap} from '../src/cte/campaign-placement.mjs';
import {createWorldCombat} from '../src/world3d-combat.mjs';
import {terrainSpace,center} from '../src/terrain.mjs';
import {minimapFootprint} from '../src/perspective.mjs';
import {groundProjection} from '../src/space.mjs';
import {worldCoordinates} from '../src/world3d-coordinates.mjs';
import {cteRuntimeMap} from '../src/cte/map.mjs';

test('CTE minimaps use one playable world rectangle through the native XY and camera boundaries',async()=>{
  const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} differs from ${b}`);
  for(let stage=1;stage<=10;stage++){
    const packet=JSON.parse(gunzipSync(await readFile(new URL(
      `../data/cte-act1-${String(stage).padStart(2,'0')}-world3d.json.gz`,import.meta.url))));
    const map=cteRuntimeMap(packet),spatial=worldCoordinates(map,packet);
    const projection=groundProjection(map.cell,map.tileWidth,map.tileHeight);
    const frame=minimapFrame({map,packet}),[x,y,right,bottom]=packet.cte.playBounds;
    assert.deepEqual(frame,{left:x,top:y,width:right-x,height:bottom-y,world:true});
    for(const [u,v] of [[0,0],[.25,.9],[.5,.5],[1,1],[-2,3]]){
      const point=minimapPoint(frame,u,v),legacy=spatial.toLegacy(point);
      const camera=projection.forward(legacy.x,legacy.y);
      const ground=projection.inverse(camera.x,camera.y);
      const actual=spatial.toWorldXY(ground.x,ground.y);
      near(actual.x,point.x);near(actual.y,point.y);
      assert(point.x>=x&&point.x<=right&&point.y>=y&&point.y<=bottom);
    }
    for(const point of packet.placements){
      const legacy=spatial.toLegacy(point),world=spatial.toWorldXY(legacy.x,legacy.y);
      near(world.x,point.x);near(world.y,point.y);
    }
    const shape=minimapFootprint([
      {x:x-2,y:y-3},{x:right+4,y:y-3},{x:right+4,y:bottom+5},{x:x-2,y:bottom+5},
    ],frame.width,frame.height,x,y);
    const corners=list=>list.map(p=>p.map(v=>Math.round(v*1e8)/1e8)).sort();
    assert.deepEqual(corners(shape.map(p=>[p.x,p.y])),corners([[x,y],[x,bottom],[right,y],[right,bottom]]));
  }
});

test('artillery elevation keeps one orbit distance and one field of view without a lens jump',()=>{
  for(const arm of [3,4.25,6,8])for(const shoulder of ['left','right']){
    let previous;
    for(let elevation=-60;elevation<=80;elevation++){
      const pitch=artilleryCameraPitch(elevation,arm),{position}=rearArtilleryEye({sweepTerrain:()=>null},{x:0,y:0,z:1.35},.9,arm,shoulder,pitch);
      assert(Math.abs(Math.hypot(position.x,position.y-1.35,position.z)-arm)<1e-9);
      assert(position.y>=.35,'the high-angle eye went below the local floor at the farthest zoom');
      assert.equal(rearArtilleryFov(pitch),50);
      if(previous)assert(position.distanceTo(previous)<arm*.012,'camera jumps at an angle boundary');
      previous=position;
    }
  }
});

test('reach goals expand while retaining actual floor and airborne rejection',async()=>{
  assert.equal(arrivalRadius(120),240);assert.equal(arrivalRadius(180),270);assert.equal(arrivalRadius(440),660);
  const packet=JSON.parse(gunzipSync(await readFile(new URL('../data/cte-act1-01-world3d.json.gz',import.meta.url))));
  const map=cteCampaignMap(packet,packet.campaign.manifest),world=createWorldCombat(map,packet);
  const goal=terrainSpace(map,world).point('exit'),at=world.toWorld(goal.x,goal.y,0,goal.surfaceId,goal.z+.035);
  const source=await readFile(new URL('../src/install.mjs',import.meta.url),'utf8');
  const b={tvCteCampaign:'cte-act1'},u={hp:100,h:72},product={spatial:world};let foot;
  vm.runInNewContext(source.slice(source.indexOf('product.atGroundSite='),source.indexOf('product.map3SpawnActions=')),
    {product,center,arrivalRadius,G:{HonroApp:{engine:{b,actorWorld:()=>foot}}}});
  let accepted;
  for(let angle=0;angle<Math.PI*2;angle+=Math.PI/8){
    const x=at.x+1.7*Math.cos(angle),y=at.y+1.7*Math.sin(angle);
    const support=world.support(x,y,at.z+.3,surface=>surface.landable);
    if(!support)continue;
    foot={x,y,z:support.z};const p=world.toLegacy(foot);Object.assign(u,{x:p.x,y:p.y+u.h*.5});
    if(product.atExit(b,u,goal)){accepted={...foot};break;}
  }
  assert(accepted,'the real exit did not accept an expanded supported approach');
  assert(Math.hypot(center(u).x-goal.x,center(u).y-goal.y)>120,'fixture stayed inside the old radius');
  foot={...accepted,z:accepted.z+.5};
  assert.equal(product.atExit(b,u,goal),false,'an airborne actor must not finish a ground objective');
  foot=accepted;u.x=goal.x+241;u.y=goal.y+u.h*.5;
  assert.equal(product.atExit(b,u,goal),false,'the expanded radius is still bounded');
});

test('the title river alone has a lower authored mix',async()=>{
  const source=JSON.parse(await readFile(new URL('../editable/cte/dss/title-naru/final.hmap.json',import.meta.url)));
  assert.equal(source.environment.dss.ambience.river,.04);assert.equal(source.environment.dss.ambience.canopy,.045);
});

test('A05 transfers thirty percent more real vector impulse while the historical enemy skill stays unchanged',()=>{
  const input={attack:{mode:'arrow',xyz:{vx:12,vy:3,vz:4}},unitAt:{x:2,y:0,z:0},ownerAt:{x:0,y:0,z:0},rank:4};
  const old=attackImpulse({...input,skill:'LA05'}),current=attackImpulse({...input,skill:'A05'});
  // 2026-12-13: A05 also grows 6%/경지 instead of the shared 2.5%.
  const growth=(1+A05_IMPULSE_GROWTH*3)/(1+.025*3);
  for(const axis of ['x','y','z'])assert(Math.abs(current[axis]-old[axis]*1.3*growth)<1e-9);
});

test('the ledger rally follows the living ally, including its ground and pressure',async()=>{
  const source=await readFile(new URL('../src/install.mjs',import.meta.url),'utf8');
  const actor=(id,side,x)=>({id,side,x,y:1,h:2,z:0,hp:10,awake:true});
  const ally=actor(ledgerAlly,2,20),hero=actor('archer',0,0),mage=actor('mage',0,20),enemy=actor('enemy',1,32);
  const b={tvCteCampaign:'cte-act1',units:[ally,hero,mage,enemy],honroMapAnchors:{cargo:{x:0,y:0}}};
  const product={space:{map:{campaignPlacement:{unitsPerMeter:1}}},spatial:{
    support:()=>({z:0}),collision:{sweep:()=>false},toWorld:(x,y)=>({x,y,z:0})}};
  const engine={b,actorWorld:u=>({...center(u),z:u.z})};
  vm.runInNewContext(source.slice(source.indexOf('product.atGroundSite='),source.indexOf('product.map3SpawnActions=')),
    {product,center,arrivalRadius,ledgerAlly,G:{HonroApp:{engine}}});
  const read=()=>product.ledgerWithdrawal(b);
  assert.equal(read().inside,1);assert.equal(read().threats[0],enemy);
  hero.x=15;enemy.x+=.01;
  assert.equal(read().inside,2);assert.equal(read().threats.length,0);
  hero.x-=.01;assert.equal(read().inside,1);
  mage.z=2;assert.equal(read().inside,0);
  mage.z=0;product.spatial.collision.sweep=()=>true;assert.equal(read().inside,0);
  product.spatial.collision.sweep=()=>false;
  assert.equal(product.rallyState(b,b.honroMapAnchors.cargo,[mage],5).inside,0);
  ally.hp=0;assert.equal(read().inside,0);assert.equal(read().actor,undefined);
});
