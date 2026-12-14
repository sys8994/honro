import {createCteX3CaveLab} from '../editor/terrain-x3-labs.mjs';
import {buildCtePacket} from '../src/cte/map.mjs';
import {terrainCandidate} from '../src/cte/adaptive-candidate.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {adaptiveMesh,adaptivePolicy as P} from '../src/cte/adaptive-mesh.mjs';
import {featureChains,featureStrips,reconstructChain,sampleFeature} from '../src/cte/adaptive-features.mjs';
import {meshTerrainBody,makeTerrainBody} from '../src/cte/terrain-sculpt.mjs';
import {buildWorldCollision} from '../src/world3d-collision.mjs';
import {auditMesh,hash,timed} from './fixtures/cte-a-metrics.mjs';

const report=(name,row)=>{if(process.env.CTE_A_METRICS)console.log(JSON.stringify({name,...row}));};
function check(name,rows,body=false){
  const {result,ms,heapDeltaMB}=timed(()=>adaptiveMesh(rows,{body}));
  const evidence=auditMesh(rows,result,body);
  assert.equal(hash(adaptiveMesh(rows,{body}).faces),hash(result.faces));
  report(name,{...result.stats,ms,heapDeltaMB,...evidence});
  return result;
}

function field(step,z,options=()=>({})){
  const p=(x,y)=>[-7.25+x*step,9.125+y*step,z(x,y)];
  const rows=[];
  for(let y=0;y<32;y++)for(let x=0;x<32;x++){
    const a=p(x,y),b=p(x+1,y),c=p(x+1,y+1),d=p(x,y+1);
    const region=options(x,y);
    if(region)for(const points of [[a,b,c],[a,c,d]])rows.push({points,...region});
  }
  return rows;
}

for(const m of [1,.8])test('CTE-A planes, hill and protected material, void and footing '+m,()=>{
  const flat=check('flat '+m,field(m,()=>3));
  assert.ok(flat.stats.after<=flat.stats.before*.3);
  assert.equal(flat.stats.distanceBound,0);
  const slope=check('slope '+m,field(m,(x,y)=>m*(1.1*x-.27*y)));
  assert.ok(slope.stats.distanceBound<1e-10);
  const hill=check('hill '+m,field(m,(x,y)=>3*Math.exp(-((x-14)**2+(y-12)**2)/60)
    +(x===10&&y===23?.21:0)));
  assert.ok(hill.stats.after>flat.stats.after&&hill.stats.after<hill.stats.before);
  assert.ok(hill.faces.some(f=>f.points.some(p=>p[0]===-7.25+10*m&&p[1]===9.125+23*m)));
  const seam=check('seam '+m,field(m,()=>2,(x,y)=>x>5&&x<12&&y>6&&y<14?null:
    {tag:x<16?'soil':'rock',fixed:x===24&&y===14}));
  assert.ok(seam.faces.every(({points,tag})=>points.every(p=>tag==='soil'?
    p[0]<=-7.25+16*m:p[0]>=-7.25+16*m)));
});

test('CTE-A analytic cliff and two water drops share exact rails',()=>{
  for(const m of [1,.8])for(const amplitude of [0,1.7]){
    // Parallel falls at different elevations separated by a receiving shelf.
    function evaluate(t){
      const x=-4+20*m*t,y=8+6*t+amplitude*Math.sin(t*2*Math.PI);
      return [[x,y-2,8],[x,y,8],[x,y,5],[x,y+3,5],[x,y+3,1],[x,y+5,1],
        [x,y-2,8.4],[x,y,8.4],[x,y,5.4],[x,y+3,5.4],[x,y+3,1.4],[x,y+5,1.4]];
    }
    const samples=sampleFeature(evaluate,[0,.4,1]);
    const tags=['ground','cliff','ground','cliff','ground','water','fall','water','fall','water'];
    const rows=featureStrips(samples,tags.map((tag,i)=>[tag,i+(i>=5?1:0),i+(i>=5?2:1)]));
    let max=0;
    for(let i=1;i<samples.length;i++){
      const a=samples[i-1],b=samples[i],start=(i-1)*20;
      for(const j of [0,2,5,7]){
        assert.equal(rows[start+j*2].points[2],rows[start+j*2+2].points[1]);
        assert.equal(rows[start+j*2+1].points[2],rows[start+j*2+2].points[0]);
      }
      for(let j=0;j<=64;j++){
        const t=j/64;
        const exact=evaluate(a.t+(b.t-a.t)*t);
        for(const [k,p] of exact.entries())max=Math.max(max,Math.hypot(...p.map((v,l)=>
          v-a.rails[k][l]*(1-t)-b.rails[k][l]*t)));
      }
    }
    report('analytic',{m,amplitude,max,spans:samples.length-1});
    assert.ok(max<=P.curve);
    const result=check('analytic strips',rows,true);
    assert.equal(result.faces.length,rows.length+result.stats.splits*2);
    const surfaces=[...new Set(tags)].map(kind=>({
      kind,id:kind,surfaceId:kind,landable:kind==='ground',
      points:result.faces.filter(f=>f.tag===kind).flatMap(f=>f.points.flat())
    }));
    const c=buildWorldCollision({cte:{},collision:{version:1,surfaces}});
    const [[x,y]]=evaluate(.4);
    for(const [dy,level] of [[1,8],[3.5,5],[6,1]]){
      const bed=c.support(x,y+dy,Infinity,f=>f.kind==='ground');
      assert.equal(bed.z,level);
      assert.ok(c.sweep({x,y:y+dy,z:level+1},{x,y:y+dy,z:level},0,
        f=>f.kind==='water'));
    }
    for(const [dy,z] of [[2,7],[5,3]]){
      const a={x,y:y+dy-1,z},b={x,y:y+dy+1,z};
      const hits=['cliff','fall'].map(kind=>c.sweep(a,b,0,f=>f.kind===kind));
      assert.ok(hits.every(Boolean));
      assert.ok(Math.abs(hits[0].point.y-hits[1].point.y)<1e-7);
    }
    assert.deepEqual(samples,sampleFeature(evaluate,[0,.4,1]));
  }
});

test('CTE-A unordered digital chain, hard corner, junction and uncertain input',()=>{
  for(const m of [1,.8]){
    const chain=Array.from({length:13},(_,i)=>[-9+m*Math.floor(i/2),3+m*Math.ceil(i/2)]);
    const segments=chain.slice(1).map((end,i)=>({start:chain[i],end}));
    const {chains}=featureChains(segments);
    assert.deepEqual(chains,featureChains(segments.toReversed()).chains);
    const {fit}=reconstructChain(chain,m,(_,i)=>i===6);
    assert.deepEqual(fit[6],chain[6]);
    const moves=fit.map((p,i)=>Math.hypot(...p.map((x,k)=>x-chain[i][k])));
    assert.ok(Math.max(...moves)<=P.legacyCells*m&&moves.filter(Boolean).length>=4);
    const corner=[[1,2],[2,2],[3,2],[3,3],[3,4]];
    assert.deepEqual(reconstructChain(corner,m).fit,corner);
    const fork=[...segments,{start:chain[5],end:[-22,4]}];
    assert.equal(featureChains(fork).chains.length,3);
    assert.deepEqual(featureChains(fork),featureChains(fork.toReversed()));
    assert.equal(featureChains([...segments,{start:chain[0],end:chain.at(-1)}]).chains.length,0);
  }
});

test('CTE-A shared long edge refinement and small crease retention',()=>{
  const a=[0,0,1],b=[5,0,1],c=[5,5,1],d=[0,5,1];
  const result=check('refine',[{points:[a,b,c]},{points:[a,c,d]}],true);
  assert.equal(result.stats.splits,1);
  assert.equal(result.faces.filter(f=>f.points.some(([x,y])=>x===2.5&&y===2.5)).length,4);
  const ridge=check('crease',field(.1,x=>x===16?.04:0),true);
  assert.ok(ridge.faces.some(f=>f.points.some(p=>p[2]===.04)));
});

test('CTE-A closed slab with rotation, scale, thin wall and solid/free sides',()=>{
  const body=makeTerrainBody('slab',[0,0,0],[3.5,2,.25],{step:.25});
  body.transform={offset:[11,-9,4],yawDeg:31,scale:1.25};
  const rows=meshTerrainBody(body).map(points=>({points,tag:'slab'}));
  const result=check('slab',rows,true);
  assert.ok(result.faces.length<rows.length*.8);
  const c=collision(result.faces);
  assert.ok(c.solidAt({x:11,y:-9,z:4}));
  for(const z of [3.6,4.4])assert.ok(!c.solidAt({x:11,y:-9,z}));
});

function collision(rows){
  return buildWorldCollision({cte:{terrainBodyIds:['stone']},collision:{version:1,surfaces:[
    {kind:'terrainBody',id:'stone',landable:true,surfaceId:'stone',points:rows.flatMap(r=>r.points.flat())}
  ]}});
}

test('CTE-A actual X3 Boolean chamber, entrance, overhang, hanging rock and roof',()=>{
  const source=createCteX3CaveLab(),packet=buildCtePacket(source,{}, {referenceGridForTests:true});
  const {result,ms,heapDeltaMB}=timed(()=>terrainCandidate(source,packet,{},source.terrain.volumeSculpt.id));
  const evidence=auditMesh(result.input,result,true);
  report('cave',{...result.stats,...evidence,ms,heapDeltaMB});
  assert.ok(result.faces.length<result.input.length);
  const query=collision=>{
    const c=buildWorldCollision({...packet,collision}),spans=c.supportSpans(10,7.5,f=>f.landable);
    assert.ok(spans.length>=2&&spans[0].clearance>1.75&&spans.at(-1).z>6);
    assert.ok(c.supportSpans(10,9)[0].clearance<spans[0].clearance);
    assert.ok(!c.solidAt({x:10,y:7.5,z:1.8}));
    assert.ok(c.sweep({x:10,y:7.5,z:1.8},{x:10,y:7.5,z:5}));
    assert.ok(!c.sweep({x:3,y:8,z:1.5},{x:10,y:8,z:1.5},.1));
    return spans;
  };
  const a=query(packet.collision),b=query(result.collision);
  assert.equal(a.length,b.length);
  assert.ok(Math.abs(a[0].clearance-b[0].clearance)<.05);
});

test('CTE-A seeded CSG batches are order independent and preserve different sources',()=>{
  function compile(seed){
    const body=makeTerrainBody('thin',[0,0,0],[1,.25,1],{step:.2});
    body.ops=[{tool:'push',shape:'circle',center:[0,-.25,0],normal:[0,-1,0],
      direction:[0,1,0],radius:.4,depth:.9,softness:.1,variationMeters:.3,randomness:1,seed,allowThrough:true}];
    const input=meshTerrainBody(body).map(points=>({points,tag:body.id}));
    const result=adaptiveMesh(input,{body:true});
    const evidence=auditMesh(input,result,true);
    assert.equal(evidence.topology.open,0);
    const c=collision(result.faces);
    assert.ok(c.solidAt({x:.8,y:0,z:0}));
    assert.ok(!c.sweep({x:0,y:-1,z:0},{x:0,y:1,z:0},.1));
    return evidence.hash;
  }
  const seeds=[17,829];
  const hashes=seeds.map(compile);
  assert.notEqual(...hashes);
  assert.deepEqual(seeds.toReversed().map(compile),hashes.toReversed());
});

test('A4 accumulated removals keep the original relief and surface error',()=>{
  const rows=field(.5,(x,y)=>.054*Math.sin(x*.67)*Math.cos(.46*y)+.009*x);
  const result=check('low rolling relief',rows);
  assert.ok(result.stats.removed>250);
  assert.ok(result.stats.distanceBound<=.035&&result.stats.normalBound<=12);
  assert.ok(result.faces.some(f=>f.sources.length>=5));
});
