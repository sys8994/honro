import test from 'node:test';
import assert from 'node:assert/strict';
import {guideFromTool} from '../src/world3d-projectiles.mjs';

// First person: the guide leaves the presented tool and joins the true path
// without a kink (Sodan's talisman sits ~.5 m above the cast release point).
test('first-person guide fades from the held tool onto the true flight path',()=>{
  const path=Array.from({length:9},(_,i)=>({xyz:{x:i*1.5,y:0,z:.85+.12*i-.01*i*i}}));
  const tool={x:-.1,y:.1,z:1.38};
  const out=guideFromTool(path,tool);
  assert.deepEqual(out[0].xyz,tool);
  assert.equal(out.index.length,path.length);
  // Every original point beyond the blend is unchanged and indexed.
  for(let i=3;i<path.length;i++)assert.equal(out[out.index[i]],path[i]);
  // No step turns sharply: the old guide dropped .44 m in one segment.
  let steepest=0;
  for(let i=1;i<out.length;i++){
    const a=out[i-1].xyz,b=out[i].xyz;
    steepest=Math.max(steepest,Math.abs(Math.atan2(b.z-a.z,Math.hypot(b.x-a.x,b.y-a.y)))*180/Math.PI);
  }
  assert.ok(steepest<20,`steepest step ${steepest.toFixed(1)}°`);
  assert.equal(guideFromTool(path,path[0].xyz),path);
});
