import assert from 'node:assert/strict';
import {test} from 'node:test';
import {compileFile,practiceSource} from '../tools/cte-map-cli.mjs';
import {buildWorldCollision} from '../src/world3d-collision.mjs';
import {openSky,structuralTerrain,tacticalArmReach,tacticalClearTilt} from '../src/world3d-camera-cutaway.mjs';

// CAM-P0 (2026-12-15): panning the tactical camera across the 허공터 gorge
// pulled the arm in to the focus and let it spring out again, frame after
// frame. These are the terrain facts the fixed view relies on.
const collision=buildWorldCollision(await compileFile(practiceSource));
const rad=Math.PI/180;
const top=(x,y)=>collision.supportSpans(x,y).filter(s=>!Number.isFinite(s.ceilingZ)).at(-1)?.z;
const arm=(x,y,z,yaw,pitch,d)=>({x:x+Math.sin(yaw)*Math.cos(pitch)*d,y:y+Math.cos(yaw)*Math.cos(pitch)*d,z:z+Math.sin(pitch)*d});

test('an arm sliding along the steep west slope is not stopped where it starts',()=>{
  // The master build stopped this arm at 0 m: the .2 m sphere grazed the face.
  const z=top(4.2,63.7),start={x:4.2,y:63.7,z:z+.35};
  assert.ok(tacticalArmReach(collision,start,arm(4.2,63.7,z,0,42*rad,15))>.9);
});

test('across the gorge under open sky the camera keeps its distance by tilting or by a free eye',()=>{
  let tilted=0;const walled=[];
  for(let y=14;y<=46;y+=.5)for(const yaw of [0,90,180,270].map(a=>a*rad))for(const d of [15,25,43]){
    const z=top(58,y);
    if(!Number.isFinite(z))continue;
    const start={x:58,y,z:z+.35};
    if(!openSky(collision,start))continue;
    const reachAt=p=>tacticalArmReach(collision,start,arm(58,y,z,yaw,p,d));
    if(reachAt(42*rad)===1)continue;
    const tilt=tacticalClearTilt(reachAt,42*rad);
    if(tilt!==null){tilted++;assert.equal(reachAt(tilt),1);continue;}
    // No tilt clears: the eye is free at full distance, or the camera faces
    // the falls cliff close behind the focus and shortens, as it must.
    if(collision.solidAt(arm(58,y,z,yaw,42*rad,d),structuralTerrain))walled.push([y,yaw/rad,d,+reachAt(42*rad).toFixed(2)]);
  }
  assert.ok(tilted>0,'the gorge does block the default arm somewhere');
  assert.ok(walled.every(([y,yaw])=>y<=20&&yaw===180),JSON.stringify(walled));
});
