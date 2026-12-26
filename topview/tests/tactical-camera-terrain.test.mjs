import assert from 'node:assert/strict';
import {test} from 'node:test';
import {compileFile,practiceSource} from '../tools/cte-map-cli.mjs';
import {buildWorldCollision} from '../src/world3d-collision.mjs';
import {earthen} from '../src/world3d-camera-cutaway.mjs';
import {createLand} from '../src/world3d-land.mjs';

// The tactical view asks the height picture, not the collision, whether open
// space lies behind a slope: on real ground both must tell the same story.
test('the height picture of the earth follows the compiled ground',async()=>{
  const packet=await compileFile(practiceSource),collision=buildWorldCollision(packet),land=createLand(packet,earthen);
  const [x0,y0]=packet.cte.playBounds??packet.bounds;
  let n=0,off=0;
  for(let i=0;i<30;i++)for(let j=0;j<30;j++){
    const x=x0+2+i*2.03,y=y0+2+j*2.03,hit=collision.support(x,y,Infinity,earthen);
    if(!hit)continue;
    n++;if(Math.abs(land.height(x,y)-hit.z)>.35)off++;
  }
  assert.ok(n>400,String(n));assert.ok(off/n<.04,off+' of '+n);
});
