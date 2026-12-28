import assert from 'node:assert/strict';
import {test} from 'node:test';
import {Journey} from '../src/roam/game.mjs';
import {STEP} from '../src/roam/contact.mjs';
import {bearing,dist} from '../src/roam/atlas.mjs';
import {support} from '../src/roam/land.mjs';

function traverse(x,z,toX,toZ,sprint,jump=false,zigzag=false){
  const g=new Journey(),s=g.s,p=s.p,end={x:toX,z:toZ};
  s.enemies=[];Object.assign(p,{x,z,y:support(x,z)});
  g.refresh();g.fight.reset(true);
  const steps=Math.ceil((dist(p,end)/2+2)/STEP);
  for(let i=0;i<steps&&dist(p,end)>.31;i++){
    p.yaw=bearing(p,end);
    if(jump&&p.grounded)g.jump();
    g.tick({x:zigzag?(i%2?-1:1):0,z:1,sprint});
    assert.ok(!g.loss,g.loss);
  }
  return p;
}

test('the HPX cliff behind the falls resists walking, repeated jumps and strafing',()=>{
  for(const sprint of [true,false])for(const [jump,zigzag] of [[false,false],[true,false],[false,true]]){
    const p=traverse(138,-74,138,-85,sprint,jump,zigzag);
    assert.ok(p.z>-80&&p.z<-75&&p.y<5,'cliff '+[p.x,p.y,p.z]);
  }
});
test('the gorge exit, bridge and ferry can be approached on foot',()=>{
  for(const sprint of [true,false]){
    for(const [x,z,u,v] of [[72,-141,84,-143],[47,-124,47,-132],[19,102,19,113]]){
      const p=traverse(x,z,u,v,sprint);
      assert.ok(Math.hypot(p.x-u,p.z-v,p.y-support(u,v))<.6,'approach '+[x,z,u,v,p.x,p.y,p.z]);
    }
  }
});
