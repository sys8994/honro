import {THREE} from '../../../characters/world-api.mjs';
import {cropMaterial} from '../act1/crops.mjs';
import {fbm,seeded} from '../ground.mjs';

// 칠면초 that seeded itself. Salt decides where it stands: a mat along what stays wet, single plants further out,
// and bare white between. Sown rows (sown.mjs) give a field; this gives a marsh.
const CELL=14,{smoothstep,clamp}=THREE.MathUtils;
// One plant: jointed branches from one root, leaning out, the outer ones lower.
function plant(v){
  let n=0;const r=()=>seeded(v*7+3,n++,911),p=[],nor=[],c=[],index=[],many=[13,9,6][v],wide=[.17,.11,.05][v];
  for(let i=0;i<many;i++){
    const a=i*2.4+r()*1.1,d=wide*Math.sqrt((i+.3)/many),h=(.24-.10*(i/many))*(.75+.5*r()),out=.10+.34*(i/many)+.12*r(),dx=Math.cos(a),dz=Math.sin(a),x=dx*d,z=dz*d,o=p.length/3,w=.017+.008*r(),hue=.15+.75*r(),turn=r()*3.14,sx=Math.cos(turn)*w,sz=Math.sin(turn)*w;
    for(const [t,k] of [[0,.7],[.55,1],[1,0]]){
      const X=x+dx*h*out*t*(.6+.6*t),Z=z+dz*h*out*t*(.6+.6*t),Y=-.012+h*t;
      for(const s of k?[1,-1]:[0]){p.push(X+sx*k*s,Y,Z+sz*k*s);nor.push(dx*.35+sx*s*9,.85,dz*.35+sz*s*9);c.push(clamp(.20+.85*t,0,1),t*t*.3,hue);}
    }
    index.push(o,o+1,o+2,o+1,o+3,o+2,o+2,o+3,o+4);
  }
  const g=new THREE.BufferGeometry();
  for(const [k,row] of [['position',p],['normal',nor],['color',c]])g.setAttribute(k,new THREE.Float32BufferAttribute(row,3));
  g.setIndex(index);return g;
}
/** beds: [{at:[x,y],r:[a,b],yaw,thick}] ovals of growth (their rims are torn); between:[low,high] of the ground it takes; step: metres between tries. */
export function createGlasswort(ctx,{beds,between:[low,high],step=.27,seed=1}){
  const {ground}=ctx,material=ctx.own(cropMaterial('samphire',95)),plants=[0,1,2].map(v=>ctx.own(plant(v))),cells=new Map(),up=new THREE.Vector3(0,1,0);
  const M=new THREE.Matrix4(),Q=new THREE.Quaternion(),P=new THREE.Vector3(),S=new THREE.Vector3(),seen=new Set();let count=0;
  for(const [b,{at:[X,Y],r:[A,B],yaw=0,thick=1}] of beds.entries()){
    const co=Math.cos(yaw*Math.PI/180),si=Math.sin(yaw*Math.PI/180),R=Math.max(A,B)*1.25;
    for(let j=Math.floor((Y-R)/step);j<(Y+R)/step;j++)for(let i=Math.floor((X-R)/step);i<(X+R)/step;i++){
      const key=i*8192+j;if(seen.has(key))continue;
      const x=(i+seeded(i,j,seed+1))*step,y=(j+seeded(i,j,seed+2))*step,dx=x-X,dy=y-Y,u=(dx*co+dy*si)/A,v=(dy*co-dx*si)/B;
      // 1 in the heart, 0 at the rim; the rim is torn, the heart has holes.
      const heart=1-Math.hypot(u,v)+(fbm(x*.42,y*.42,3,seed+31)-.5)*1.5,mat=smoothstep(heart,.18,.62)*thick,lone=.045*smoothstep(heart,-.35,.1);
      if(seeded(i,j,seed+3)>Math.max(mat*.95,lone))continue;
      const h=ground.height(x,y);if(h<low||h>high||ground.road(x,y)<.45+.5*seeded(i,j,seed+4))continue;
      if(Math.hypot(ground.height(x+.4,y)-ground.height(x-.4,y),ground.height(x,y+.4)-ground.height(x,y-.4))>.5)continue;
      seen.add(key);
      const s=seeded(i,j,seed+5),big=(.55+.75*s)*(.72+.45*mat),kind=mat>.55?(s<.6?0:1):s<.35?1:2,k=`${kind},${Math.floor(x/CELL)},${Math.floor(y/CELL)}`;
      M.compose(P.set(x,h,y),Q.setFromAxisAngle(up,seeded(i,j,seed+6)*6.283),S.set(big,big*(.75+.55*seeded(i,j,seed+7)),big));
      (cells.get(k)??cells.set(k,[]).get(k)).push(...M.elements);count++;
    }
  }
  const group=new THREE.Group();group.name='REBIRTH glasswort';
  for(const [k,rows] of cells){
    const mesh=new THREE.InstancedMesh(plants[+k[0]],material,rows.length/16);mesh.instanceMatrix.array.set(rows);mesh.computeBoundingSphere();
    mesh.receiveShadow=true;mesh.castShadow=false;mesh.raycast=()=>{};mesh.matrixAutoUpdate=false;mesh.name='REBIRTH glasswort '+k;group.add(mesh);
  }
  ctx.group.add(group);
  return {group,count,dispose(){for(const m of group.children)m.dispose();}};
}
