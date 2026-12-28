import {applyShadowPolicy} from './world3d-shadow.mjs';
// Shape at load time. No per-board nodes, textures, timers or collision triangles.
import {THREE} from '../characters/world-api.mjs';
import {bridgeRing} from './cte/boundaries.mjs';

const bark=0x584033,heart=0x84654e,straw=0xba945c,soil=0x856f54,granite=0x898a82,moss=0x747964;
const blend=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
const shifted=([x,y,z],h)=>[x,y,z+h];
const cross=([x,y,z],[u,v,w])=>[y*w-z*v,z*u-x*w,x*v-y*u];
const unit=a=>{const d=Math.hypot(...a);return a.map(n=>n/d);};
function random(id){
  let seed=19;
  for(const c of id)seed=Math.imul(seed,31)+c.charCodeAt(0)|0;
  return ()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
}

export function boundaryMesh(cte,parts,onShadowChange,dynamicGroup,staticGroup,fibred=false){
  if(!cte?.fences?.length&&!cte?.links.some(l=>l.members))return;
  const vertices=[],colors=[],uv=[],color=new THREE.Color();
  // Direction of the wood fibre per member, for materials that follow it.
  const fibres=[];
  const none=[0,0,0];
  let grain,fibre=[0,0,1];
  function face(points,tint,k=1){
    color.setHex(tint).multiplyScalar(k);
    for(let i=1;i<points.length-1;i++)for(const [x,y,z] of [points[0],points[i+1],points[i]]){
      vertices.push(x,z,y);
      // Use one shared weathering map. Long grain across timber decking, isotropic on stone and earth.
      if(grain)uv.push((x*grain[0]+y*grain[1])*.84+z*.22,(y*grain[0]-x*grain[1])*.19+z*.13);
      else uv.push((x+z*.53)*.39,(y+z*.81)*.39);
      colors.push(color.r,color.g,color.b);
      if(fibred)fibres.push(fibre[0],fibre[2],fibre[1]);
    }
  }
  function band(a,b,tint,k){
    a.forEach((v,i)=>{
      const j=(i+1)%a.length;
      face([v,a[j],b[j],b[i]],tint,k);
    });
  }
  function solid(low,high,tint,k=1){
    band(low,high,tint,k);face(high,tint,k*1.1);face(low.toReversed(),tint,k*.76);
  }
  // Split poles and tapered stakes, with exposed end grain.
  function pole(a,b,r,s,tint,k=1,n=5,tip){
    const axis=unit(b.map((v,i)=>v-a[i]));
    fibre=axis;
    const side=unit(cross(axis,Math.abs(axis[2])>.9?[0,1,0]:[0,0,1])),other=cross(axis,side);
    const ring=(p,size)=>Array.from({length:n},(_,i)=>{
      const angle=2*Math.PI*i/n;
      return p.map((v,j)=>v+size*(side[j]*Math.cos(angle)+other[j]*Math.sin(angle)));
    });
    const low=ring(a,r),high=ring(b,s);
    band(low,high,tint,k);face(low.toReversed(),tint,k);
    if(tip)high.forEach((p,i)=>face([p,high[(i+1)%n],tip],heart,1.25));
    else face(high,tint,k*1.35);
  }
  // Rock courses have unequal corner cuts, battered sides and a broken shoulder.
  function stone(ring,h,rng,k=1){
    const held=fibre;fibre=none; // rock has no grain to follow
    const mid=blend(ring[0],ring[2],.5);
    const rim=ring.flatMap((p,i)=>[blend(p,ring[(i+3)%4],.08+rng()*.21),blend(p,ring[(i+1)%4],.09+rng()*.17)]);
    const inset=(t,z)=>rim.map(p=>shifted(blend(p,mid,t),z));
    const low=inset(.05,0),shoulder=inset(0,h*.68),cap=inset(.16,h);
    band(low,shoulder,granite,k*.72);band(shoulder,cap,granite,k);
    face(cap,rng()<.14?moss:granite,k*1.1);
    face(low.toReversed(),granite,k*.6);
    fibre=held;
  }

  const spans=new Map(),runs=[];
  function finish(margin){
    const start=runs.at(-1)?.end??0,end=vertices.length/3;
    if(parts&&end>start)runs.push({start,end,margin});
  }
  for(const path of cte.fences??[]){
    let run=0;
    for(const {a,b,style,height,first,last,id} of path.segments){
      const start=vertices.length;
      const rng=random(id),dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy);
      const at=(t,u,h)=>[a[0]+dx*t-dy*u/d,a[1]+dy*t+dx*u/d,a[2]+(b[2]-a[2])*t+h];
      const bed=t=>(1-t)*(a[3]-a[2])+t*(b[3]-b[2]);
      const rect=(t,l,w,h)=>[at(t,-w,h),at(t+l,-w,h),at(t+l,w,h),at(t,w,h)];
      if(first)run=0;
      if(style==='fieldstone'){
        const base=Math.min(bed(0),bed(1));
        for(let i=0;i<3;i++){
          const w=.29-.036*i,z=i*.26+(i?0:base),h=.274+(i?0:-base)+(i===2?(rng()-.5)*.11:0);
          const seam=i===1||rng()<.28?.36+rng()*.3:1;
          stone(rect(-.018,seam+.024,w,z),h,rng,.65+rng()*.54);
          if(seam<1)stone(rect(seam,1.02-seam,w,z),h*.98,rng,.63+rng()*.58);
        }
      }else if(style==='drystone'){
        // Field stones, no mortar: five unequal courses, joints broken, the top ragged and leaning on itself.
        const base=Math.min(bed(0),bed(1));let z=base;const slip=[0,.42,-.16,.30,-.34];
        for(let i=0;i<5;i++){
          const h=(i===4?.13+rng()*.17:.235+rng()*.05)+(i?0:-base),w=.295-.024*i-rng()*.02,shift=(rng()-.5)*.05,cut=(i%2?.30:.62)+(rng()-.5)*.24,tilt=(rng()-.5)*.10;
          const rows=i===4&&rng()<.3?[[.1,.62]]:rng()<.22?[[-.02,1.04]]:[[-.02,cut+.03],[cut,1.02-cut]];
          // Joints are broken from span to span as well; the two ends stay plumb.
          for(const q of rows){const a=q[0]+slip[i],b=q[0]+q[1]+slip[i];q[0]=first?Math.max(slip[i]>0&&q===rows[0]?-.02:a,-.02):a;q[1]=(last?Math.min(slip[i]<0&&q===rows.at(-1)?1.02:b,1.02):b)-q[0];if(q[1]<.1)q[1]=.1;}
          for(const [t,l] of rows){const low=t+tilt*.2,k=.52+rng()*.62;stone([at(low,shift-w*(.88+rng()*.16),z),at(low+l,shift-w*(.88+rng()*.16),z+tilt*.3),at(low+l,shift+w*(.88+rng()*.16),z+tilt*.3),at(low,shift+w*(.88+rng()*.16),z)],h*(.9+rng()*.16),rng,k);}
          z+=h*.94;
        }
      }else if(style==='stockade'){
        const count=Math.max(1,Math.round(d/.214));
        for(let i=0;i<count;i++){
          const t=(i+.5)/count,r=d/count*.50,u=(rng()-.5)*.04,h=height+rng()*.18-.08;
          pole(at(t,u,bed(t)),at(t,u,h-.22),r*1.1,r*.94,bark,.63+rng()*.84,7,at(t+.025,u+.018,h));
        }
        for(const z of [.46,1.27]){
          pole(at(-.035,-.12,z),at(1.035,-.12,z),.055,.058,heart,.84);
          if(run%2===0)pole(at(.5,-.12,z-.057),at(.5,-.12,z+.057),.063,.064,straw,.82);
        }
      }else{
        // Brush bundles tied between stakes, alternating the binding across the face.
        const n=Math.ceil(d/.085);
        for(let j=0;j<n;j++){
          const t=(j+.5)/n;
          pole(at(t,0,bed(t)),at(t+(rng()-.5)*.18,(rng()-.5)*.085,height-.1+rng()*.17),
            .048,.023,run%3===0?heart:0x866143,.65+rng()*.62,4);
        }
        for(const z of [.28,.68]){
          const side=(run%2?1:-1)*.058;
          pole(at(0,side,z),at(1,-side,z+.012),.035,.031,straw,.75);
        }
        for(const t of [0,...(last?[1]:[])]){
          if(!t&&run%2&&!first)continue;
          pole(at(t,0,bed(t)),at(t,.018,height+.08),.072,.056,bark,1,6);
          pole(at(t,.01,.645),at(t,.01,.722),.077,.075,straw);
        }
      }
      spans.set(id,{start,style,length:vertices.length-start});
      run++;
    }
    finish(2);
  }

  for(const link of cte.links){
    if(!link.members)continue;
    const {style,length:L,width,dir,across,start,endZ,strength=.5}=link;
    const rng=random(link.id),half=width/2,rock=style==='granite',seop=style==='seop';
    const at=(t,u,z)=>[start[0]+dir[0]*t+across[0]*u,start[1]+dir[1]*t+across[1]*u,
      endZ[0]+(endZ[1]-endZ[0])*t/L+z];
    const box=(a,b,u,v,z)=>[at(a,u,z),at(b,u,z),at(b,v,z),at(a,v,z)];
    for(const m of link.members){
      const {kind,t,u,z,l,w,h}=m;
      fibre=rock?none:[dir[0],dir[1],0];
      const bottom=bridgeRing(link,m,false),top=bridgeRing(link,m,true);
      if(rock){
        if(kind==='pier'||kind==='post'){
          const courses=Math.ceil(h/.6);
          for(let j=0;j<courses;j++){
            const extra=kind==='pier'?.12*(1-j/courses):.01;
            stone(box(t-extra,t+l+extra,u-w/2-extra,u+w/2+extra,z+j*h/courses),h/courses+.008,rng,.8+rng()*.35);
          }
          if(kind==='post')stone(box(t-.04,t+l+.04,u-.15,u+.15,h),.095,rng,1.14);
        }else solid(bottom,top,granite,kind==='rail'?1.15:.72);
      }else if(kind==='post'||kind==='pier'){
        const p=t+l/2;
        pole(at(p,u,z),at(p,u,z+h),w*.57,w*.51,bark,.74+rng()*.35,7);
        if(kind==='post')pole(at(p,u,.63),at(p,u,.755),w*.62,w*.62,straw,.71);
        if(kind==='pier'&&seop)for(const k of [-1,1])
          pole(at(p,u,z+h*.54),at(p+k*.24,u+k*.095,z+h+.06),.06,.044,bark,1);
      }else if(kind==='rail')pole(at(t,u,z+.05),at(t+l,u,z+.05),.065,.055,heart);
      else solid(bottom,top,bark,.8);
    }
    if(seop){
      const n=Math.ceil(L/.46);
      for(let i=0;i<n;i++){
        const a=L*i/n,b=L*(i+1)/n,edge=half-.035+rng()*.068;
        // Packed-earth crown over bundled brush and projecting transverse branches.
        face(box(a,b,-edge,edge,.008),soil,.99);
        for(const sign of [-1,1]){
          const x=sign*(edge-.14-rng()*.21);
          face([at(a,x,.012),at(a,sign*edge,.012),at(b,sign*edge,.012),at(b,x+sign*.08,.012)],soil,.63+rng()*.21);
        }
        for(const side of [-1,1]){
          const u=side*half,reach=side*(.09+rng()*.17);
          pole(at(a,u*.65,-.098),at(b,u+reach,-.065),.081,.051,bark,.75+rng()*.54);
          for(let j=0;j<2+rng()*3;j++){
            const t=a+(b-a)*rng(),end=u+reach*rng(),h=-.17+rng()*.2;
            pole(at(t,u*.86,-.058),at(t-.12+rng()*.34,end,h),.033,.014,bark,1,4);
            face([at(t,u*.92,.012),at(t+.08,u*.92,.012),at(t+.12,end,h)],
              rng()<.65?moss:straw,.54+rng()*.4);
          }
        }
      }
    }else{
      grain=rock?null:dir;
      const n=Math.ceil(L/(rock?1.14:.22+.135*strength));
      let seam=0;
      for(let i=0;i<n;i++){
        const a=seam+.006;
        seam=L*(i+1)/n+(i===n-1?0:(rng()-.5)*L/n*(rock?.43:.35));
        const b=seam-.006;
        if(rock){
          const cols=Math.max(1,Math.round(width/1.4));
          for(let j=0;j<cols;j++){
            const u=-half+width*j/cols;
            stone(box(a,b,u+.01,u+width/cols-.01,-.056),.07,rng,.82+rng()*.28);
          }
        }else{
          fibre=[across[0],across[1],0];
          const irregular=.025+(1-strength)*.17,edge=half+rng()*irregular;
          const top=box(a,b,-edge,half+rng()*irregular,.008+rng()*.005);
          top[0][0]+=dir[0]*rng()*.02;top[0][1]+=dir[1]*rng()*.02;
          solid(top.map(p=>shifted(p,-.118)),top,heart,.64+rng()*.53);
          if(i%3===0)for(const s of [-1,1]){
            const t=(a+b)/2;
            face(box(t-.023,t+.023,s*width*.34-.028,s*width*.34+.028,.016),bark,.54);
          }
        }
      }
      grain=null;
    }
    finish(0);
  }
  if(!vertices.length)return;
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  if(fibred)geometry.setAttribute('fibre',new THREE.Float32BufferAttribute(fibres,3));
  geometry.computeVertexNormals();
  const mesh=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.95,side:THREE.DoubleSide}));
  mesh.name=mesh.userData.terrain='cteBoundaries';
  applyShadowPolicy(mesh);
  mesh.matrixAutoUpdate=false;
  const point=new THREE.Vector3();
  // A whole path or crossing shares a single draw range. Its sibling
  // ranges share the same attributes (including local damage patches).
  // Leave room for a falling post. The editor can still use one mesh.
  for(const {start,end,margin} of runs){
    const part=start?new THREE.Mesh(new THREE.BufferGeometry(),mesh.material):mesh;
    const g=part.geometry;
    if(start)for(const [key,attr] of Object.entries(geometry.attributes))g.setAttribute(key,attr);
    g.setDrawRange(start,end-start);
    const box=new THREE.Box3();
    for(let i=start;i<end;i++)box.expandByPoint(point.fromBufferAttribute(g.attributes.position,i));
    g.boundingBox=box.expandByScalar(margin);
    g.boundingSphere=box.getBoundingSphere(new THREE.Sphere());
    part.name=part.userData.terrain=mesh.name;
    applyShadowPolicy(part);
    part.matrixAutoUpdate=false;
    parts.push(part);
  }
  // Preserve the original grain. Only the struck span owns a colour backup.
  mesh.scorchSegment=(id,stage)=>{
    const span=spans.get(id);
    if(!span||span.style==='fieldstone'||(span.stage??0)===stage)return;
    const attr=geometry.attributes.color,{start,length}=span;
    span.stage=stage;
    if(stage){
      span.clean??=attr.array.slice(start,start+length);
      const shade=[1,.82,.56,.34,.19][stage];
      const pos=span.base??geometry.attributes.position.array;
      for(let i=0;i<length;i+=3){
        const k=span.base?i:start+i;
        const ash=shade*(1+.076*stage*Math.sin(11*pos[k]+4*pos[k+1]-7*pos[k+2]));
        for(let j=0;j<3;j++)attr.array[start+i+j]=span.clean[i+j]*ash;
      }
    }else{
      attr.array.set(span.clean,start);
      delete span.clean;
    }
    attr.addUpdateRange(start,length);
    attr.needsUpdate=true;
  };
  // A moving draw range is already a culling unit. Transfer it to the
  // existing dynamic pass until the last moving span in that range settles.
  mesh.setSegmentMoving=(id,moving)=>{
    const span=spans.get(id);
    if(!dynamicGroup||!parts||!span||!!span.moving===moving)return;
    const start=span.start/3;
    const part=span.part??=parts.find(p=>start>=p.geometry.drawRange.start&&start<p.geometry.drawRange.start+p.geometry.drawRange.count);
    if(!part)return;
    span.moving=moving;
    const before=part.userData.movingSpans??0;
    const after=part.userData.movingSpans=before+(moving?1:-1);
    if(!before&&after){dynamicGroup.add(part);onShadowChange?.();}
    else if(before&&!after){staticGroup.add(part);onShadowChange?.();}
  };
  mesh.poseSegment=(id,delta)=>{
    const span=spans.get(id);
    if(!span||!delta&&!span.base)return;
    if(delta&&span.pose?.equals(delta))return;
    const attr=geometry.attributes.position,{start,length}=span;
    span.base??=attr.array.slice(start,start+length);
    if(delta)for(let i=0;i<length;i+=3)point.fromArray(span.base,i).applyMatrix4(delta).toArray(attr.array,start+i);
    else {attr.array.set(span.base,start);delete span.base;}
    if(delta)(span.pose??=new THREE.Matrix4()).copy(delta);
    else delete span.pose;
    attr.addUpdateRange(start,length);
    attr.needsUpdate=true;
    if(span.part?.parent!==dynamicGroup||!dynamicGroup)onShadowChange?.();
  };
  return mesh;
}
