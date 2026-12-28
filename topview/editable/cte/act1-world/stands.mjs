// Every place of the story, moved to the nearest ground a body can stand on.
// node --max-old-space-size=9000 editable/cte/act1-world/stands.mjs   (from topview)
import fs from 'node:fs';
import zlib from 'node:zlib';
import {decodeWorld} from '../../../src/openworld/codec.mjs';
import {buildWorldCollision} from '../../../src/world3d-collision.mjs';
import {createCteMovement} from '../../../src/cte/movement.mjs';
import {anchors} from '../../../src/openworld/story.mjs';

const home=new URL('../../../data/openworld/',import.meta.url),list=JSON.parse(fs.readFileSync(new URL('act1-world.json',home)));
const p=decodeWorld(new Uint8Array(zlib.gunzipSync(Buffer.concat(Array.from({length:list.parts},(_,i)=>fs.readFileSync(new URL(`act1-world.${i}.bin`,home)))))));
const c=buildWorldCollision(p,0,{prepareSweeps:false}),m=createCteMovement(p,c);
const fixed=/^(cleat|knotwest|knoteast)$/;
const ok=(x,y,r)=>{const f=c.support(x,y,Infinity,q=>q.landable);return f&&!m.standIssue(f,r)&&m.waterDepth(f)<.35?f:null;};
const out={},taken=[],bad=[];
for(const [id,[x,y]] of Object.entries(anchors)){
  // People keep out of one another; marks may share the ground with whoever stands there.
  const person=id.startsWith('at/'),far=(a,b)=>!person||!taken.some(([k,u,v])=>k!==id.split('/')[1]&&Math.hypot(u-a,v-b)<1);
  const height=c.support(x,y,Infinity,q=>q.landable)?.z;
  let best=null;
  if(ok(x,y,.42)&&far(x,y))best=[x,y];
  else for(let r=.4;r<9&&!best;r+=.4)for(let k=0;k<24&&!best;k++){
    const a=x+Math.cos(k/12*Math.PI)*r,b=y+Math.sin(k/12*Math.PI)*r,f=ok(a,b,.42);
    if(f&&far(a,b)&&(f.surfaceId==='ground'||r>3)&&(height===undefined||Math.abs(f.z-height)<2.4||r>4))best=[a,b];
  }
  if(!best){bad.push(id);continue;}
  if(person)taken.push([id.split('/')[1],...best]);
  const moved=Math.hypot(best[0]-x,best[1]-y);
  if(moved>3)console.log(id,'moved',moved.toFixed(1),[x,y].map(v=>v.toFixed(1)).join(),'→',best.map(v=>v.toFixed(1)).join());
  if(moved>.01&&!fixed.test(id))out[id]=best.map(v=>+v.toFixed(2));
}
fs.writeFileSync(new URL('stands.json',home),JSON.stringify(out));
console.log({points:Object.keys(anchors).length,moved:Object.keys(out).length,bad});
