// Independent checks on the emitted triangles, not the simplifier's estimates.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {THREE} from '../../characters/world-api.mjs';
import {adaptivePolicy as P} from '../../src/cte/adaptive-mesh.mjs';
import {MAX_WALK_SLOPE} from '../../src/cte/movement.mjs';

export const hash=value=>createHash('sha256').update(JSON.stringify(value)).digest('hex');
const vec=p=>new THREE.Vector3(...p);
const tri=points=>new THREE.Triangle(...points.map(vec));
const id=p=>p.join(',');

function topology(rows){
  const edges=new Map(),parent=new Map(),boundary=[];
  function root(a){
    if(!parent.has(a))parent.set(a,a);
    let b=a;
    while(parent.get(b)!==b)b=parent.get(b);
    parent.set(a,b);
    return b;
  }
  for(const {points} of rows){
    assert.ok(tri(points).getArea()>5e-8,'zero or engine-degenerate triangle');
    const labels=points.map(id);
    for(const [i,a] of labels.entries()){
      const b=labels[(i+1)%3],k=a<b?a+'|'+b:b+'|'+a;
      const sign=a<b?1:-1;
      if(edges.has(k)){
        assert.equal(edges.get(k),-sign,'non-manifold or winding '+k);
        edges.set(k,0);
      }else edges.set(k,sign);
      parent.set(root(a),root(b));
    }
  }
  for(const [k,s] of edges)if(s)boundary.push(k+':'+s);
  const components=new Set([...parent.keys()].map(root)).size;
  return {components,euler:parent.size-edges.size+rows.length,
    open:boundary.length,boundaryHash:hash(boundary.sort())};
}

function measure(a,b,body){
  const tmp=new THREE.Vector3(),n=new THREE.Vector3(),other=new THREE.Vector3();
  const classify=(n,t)=>n.z*t.getArea()*2<=1e-7?0:n.z>=Math.cos(MAX_WALK_SLOPE)?3:n.z>.35?2:1;
  let distance=0,angle=0,samples=0;
  for(const [i,face] of a.entries()){
    const t=face.triangle,targets=face.targets;
    if(targets.length===1&&b[targets[0]].triangle.equals(t))continue;
    const v=[t.a,t.b,t.c];
    const probes=[...v,t.getMidpoint(new THREE.Vector3()),...v.map((p,j)=>p.clone().lerp(v[(j+1)%3],.5))];
    t.getNormal(n);
    for(const [j,p] of probes.entries()){
      let best=Infinity,hit;
      for(const k of targets){
        const target=b[k].triangle;
        if(body)target.closestPointToPoint(p,tmp);
        else{
          target.getNormal(other);
          tmp.copy(p);tmp.z+=other.dot(target.a.clone().sub(p))/other.z;
          const weights=target.getBarycoord(tmp,new THREE.Vector3());
          if(!weights||Math.min(weights.x,weights.y,weights.z)<-1e-7)continue;
        }
        const d=p.distanceTo(tmp);
        if(d<best){best=d;hit=target;}
      }
      assert.ok(hit,'uncovered '+i);
      distance=Math.max(distance,best);samples++;
      if(j===3){
        hit.getNormal(other);
        angle=Math.max(angle,n.angleTo(other)*180/Math.PI);
        assert.equal(classify(n,t),classify(other,hit),'support class');
      }
    }
  }
  assert.ok(distance<=(body?P.body:P.height)+1e-7,'distance '+distance);
  assert.ok(angle<=P.normalDegrees+1e-5,'normal '+angle);
  return {distance,angle,samples};
}

export function auditMesh(input,{faces,stats},body=false){
  const before=topology(input),after=topology(faces);
  assert.deepEqual(after,before,'boundary, components, Euler characteristic');
  const ids=new Map(input.map((f,i)=>[f.id??i,i]));
  assert.equal(ids.size,input.length,'unique source IDs');
  const a=input.map(f=>({triangle:tri(f.points),targets:[]}));
  const b=faces.map(({points,sources,tag},i)=>{
    const targets=sources.map(key=>{
      const j=ids.get(key);
      assert.equal(input[j].tag,tag,'material or landability changed');
      if(input[j].fixed)assert.deepEqual(points,input[j].points,'protected triangle');
      a[j].targets.push(i);
      return j;
    });
    return {triangle:tri(points),targets};
  });
  const forward=measure(a,b,body),reverse=measure(b,a,body);
  assert.ok(Math.max(forward.distance,reverse.distance)<=stats.distanceBound+1e-7,'slab bound');
  return {topology:after,forward,reverse,hash:hash([P.version,faces])};
}

export function timed(fn){
  global.gc?.();
  const heap=process.memoryUsage().heapUsed,start=performance.now();
  const result=fn(),ms=performance.now()-start;
  return {result,ms,heapDeltaMB:(process.memoryUsage().heapUsed-heap)/1e6};
}
