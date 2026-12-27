import assert from 'node:assert/strict';
import {test} from 'node:test';
import {STEP,walk} from '../src/roam/contact.mjs';
import {support} from '../src/roam/land.mjs';

function traverse(x,z,toX,toZ,speed,zigzag=false){
  const p={x,z,y:support(x,z),grounded:true,vy:0};
  const length=Math.hypot(toX-x,toZ-z);
  const steps=Math.ceil(length/(STEP*speed)*(zigzag?4:1));
  for(let i=0;i<steps;i++){
    const sideways=zigzag?(i%2?-1:1)*STEP*speed*.96:0;
    walk(p,(toX-x)/steps+sideways,(toZ-z)/steps,STEP);
  }
  return p;
}

test('creeping, aiming and strafing cannot scale the cliff behind the falls',()=>{
  for(const speed of [.15,1.3,4.7,8,9.44]){
    for(const zigzag of [true,false]){
      const p=traverse(138,-74,138,-85,speed,zigzag);
      assert.ok(p.z<-77&&p.z>-79&&p.y<3,'unexpected stop at '+[p.x,p.y,p.z]);
    }
  }
});

test('a sheer wall cannot serve as a staircase by jumping on every landing',()=>{
  for(const [speed,launch] of [[1.3,7.5],[9.44,9.2]]){
    const p={x:138,z:-74,y:support(138,-74),grounded:true,vy:0};
    for(let frame=0;frame<1800;frame++){
      if(p.grounded){p.vy=launch;p.grounded=false;}
      walk(p,0,-speed*STEP,STEP);
    }
    assert.ok(p.z<-77&&p.z>-79);
  }
});

test('the steep gorge exit, bridge approach and ferry pier stay open at every walking speed',()=>{
  for(const speed of [.15,1.3,4.7,8,9.44]){
    for(const [x,z,u,v] of [[72,-141,84,-143],[47,-124,47,-132],[19,102,19,113]]){
      const p=traverse(x,z,u,v,speed);
      assert.ok(p.grounded&&Math.hypot(p.x-u,p.z-v,p.y-support(u,v))<.01);
    }
  }
});
