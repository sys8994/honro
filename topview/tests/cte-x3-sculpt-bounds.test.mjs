import test from 'node:test';
import assert from 'node:assert/strict';
import {meshTerrainBody,makeTerrainBody,faceKey} from '../src/cte/terrain-sculpt.mjs';
const base=makeTerrainBody('bounded',[7,7,3.2],[3.6,3.2,3.2]);
const push={tool:'push',center:[3.4,7,2.8],direction:[1,0,0],normal:[-1,0,0],radius:1.8,depth:7.9,shape:'square',softness:.35,randomness:0,seed:314159,variationMeters:2,allowThrough:true};
const pull={...push,tool:'pull',center:[7,7,6.4],direction:[0,0,1],normal:[0,0,1],depth:.7,radius:.7,shape:'circle',randomness:.75};
const smooth={...pull,tool:'smooth',center:[7,7,6.4],radius:1.1,depth:.15};
const diagonal={...push,center:[7,7,6.2],direction:[1/Math.sqrt(3),1/Math.sqrt(3),-1/Math.sqrt(3)],normal:[0,0,1],shape:'circle',radius:.45,depth:1,softness:.9,randomness:.9};
const outside={...pull,center:[100,100,100],depth:.1,radius:.2};
function hash(faces){
  let h=2166136261;
  for(const key of faces.map(faceKey).sort())for(const c of key)h=Math.imul(h^c.charCodeAt(0),16777619);
  return (h>>>0).toString(16);
}
// Fingerprints measured from the unmodified 3321266 X2 evaluator before
// bounding operations. Full XYZ equality was also checked directly there.
test('X3 conservative brush bounds preserve X2 geometry including smooth and oblique noisy sculpt',()=>{
  const ops=[push,pull,smooth,diagonal,outside];
  const expected=[[16256,'df7fe06d'],[20896,'74d11dd8'],[21076,'8fae81fe'],[21076,'22a7591e'],[21432,'f6fcdff7'],[21432,'f6fcdff7']];
  for(let i=0;i<=ops.length;i++){
    const faces=meshTerrainBody({...base,ops:ops.slice(0,i)});
    assert.deepEqual([faces.length,hash(faces)],expected[i]);
  }
});
test('X3 many small local operations preserve legacy X2 geometry',()=>{
  const ops=Array.from({length:32},(_,i)=>({...pull,tool:i%2?'push':'smooth',center:[6.7+(i%4)*.1,7,6.3],radius:.3,depth:.05,shape:'circle',direction:[0,0,-1],normal:[0,0,1],randomness:.1,seed:i}));
  const start=performance.now(),faces=meshTerrainBody({...base,ops});
  assert.deepEqual([faces.length,hash(faces)],[16288,'8c9b0330']);
  console.log('X3 32-op mesh ms',performance.now()-start);
});
