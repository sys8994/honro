import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {minimapFrame} from '../src/minimap-frame.mjs';
import {arrivalRadius} from '../src/arrival-radius.mjs';
import {rearArtilleryEye,rearArtilleryFov} from '../src/world3d-view.mjs';
import {artilleryCameraPitch} from '../src/tactical-camera.mjs';
import {attackImpulse} from '../src/hpx-attacks.mjs';
import {cteCampaignMap} from '../src/cte/campaign-placement.mjs';
import {createWorldCombat} from '../src/world3d-combat.mjs';
import {terrainSpace,center} from '../src/terrain.mjs';

test('a minimap uses exactly the real playable bounds and preserves its pan coordinates',async()=>{
  const packet=JSON.parse(gunzipSync(await readFile(new URL('../data/cte-act1-01-world3d.json.gz',import.meta.url))));
  const map=cteCampaignMap(packet,packet.campaign.manifest),spatial=createWorldCombat(map,packet);
  const frame=minimapFrame({map,packet,spatial});
  const [x,y,right,bottom]=packet.cte.playBounds;
  assert.deepEqual(spatial.toWorld(frame.left,frame.top),spatial.toWorld(spatial.toLegacy({x,y}).x,spatial.toLegacy({x,y}).y));
  assert(Math.abs(frame.width-(right-x)*spatial.scale)<1e-6);
  assert(Math.abs(frame.height-(bottom-y)*spatial.scale)<1e-6);
  assert(frame.width<map.width*map.tileWidth);
  for(const [px,py] of [[0,0],[.5,.5],[1,1]]){
    const local={x:frame.left+px*frame.width,y:frame.top+py*frame.height};
    assert(Math.abs((local.x-frame.left)/frame.width-px)<1e-9);
    assert(Math.abs((local.y-frame.top)/frame.height-py)<1e-9);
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
  for(const axis of ['x','y','z'])assert(Math.abs(current[axis]-old[axis]*1.3)<1e-9);
});
