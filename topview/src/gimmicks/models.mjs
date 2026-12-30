// The standing things that one shot lets go, built from the pass's own timber,
// rope and stone. Everything wears the same strip of red cloth where it gives.
import {THREE} from '../../characters/world-api.mjs';
import {BROWN,CUT,grain,ropeUv,shell} from '../rebirth/m1/pass-models.mjs';
import {GIMMICKS,HANG} from './kinds.mjs';

const own=(name,options)=>{const m=new THREE.MeshStandardMaterial({roughness:.9,metalness:0,...options});m.name=name;m.userData.rbDressed=true;return m;};
let skins=null;
const skin=()=>skins??={
  // Deep madder, with just enough of its own light to be found at dusk.
  cloth:own('GK_red_cloth',{color:0xa3241a,emissive:0x3a0905,side:THREE.DoubleSide}),
  glaze:own('GK_glaze',{color:0x3b2417,roughness:.42}),
  paper:own('GK_oil_paper',{color:0xa98b5c,roughness:.8}),
  bronze:own('GK_bronze',{color:0x4d4a34,roughness:.5,metalness:.55}),
};

export const clothMaterial=()=>skin().cloth;

/** Two tails of cloth from a knot at (x,y,z), hanging on the side of `yaw`. */
export function cloth(spots){
  const at=[],normal=[],index=[],uv=[];
  for(const [x,y,z,yaw=0,size=1] of spots)for(const [lean,long,wide] of [[-.10,.62,.13],[.13,.46,.12]]){
    const c=Math.cos(yaw),s=Math.sin(yaw),base=at.length/3;
    for(let i=0;i<=5;i++){
      const t=i/5,sway=.06*Math.sin(t*5+lean*20),w=wide*(1-.12*t)*size/2,cx=lean*t*size+sway*size,out=(.05+.05*Math.sin(t*3.1))*size;
      for(const e of [-1,1]){at.push(x+c*(cx+e*w)+s*out,y-t*long*size,z-s*(cx+e*w)+c*out);normal.push(s,.15,c);uv.push((e+1)/2,t);}
      if(i<5){const k=base+i*2;index.push(k,k+2,k+1,k+1,k+2,k+3);}
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(at,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(normal,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(index);return g;
}
function lathe(profile,at=[[0,0,0,1]],sides=16){
  const position=[],normal=[],uv=[],index=[];
  for(const [x,y,z,s] of at){
    const g=new THREE.LatheGeometry(profile.map(([r,h])=>new THREE.Vector2(r*s,h*s)),sides),base=position.length/3,p=g.attributes.position,n=g.attributes.normal,t=g.attributes.uv;
    for(let i=0;i<p.count;i++){position.push(p.getX(i)+x,p.getY(i)+y,p.getZ(i)+z);normal.push(n.getX(i),n.getY(i),n.getZ(i));uv.push(t.getX(i),t.getY(i));}
    for(let i=0;i<g.index.count;i++)index.push(base+g.index.getX(i));
    g.dispose();
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(position,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(normal,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(index);return g;
}
const stoneOf=(models,i=0)=>{const l=models.get('boulder_v'+(1+i%7))?.filter(Boolean);return l?(l[Math.min(1,l.length-1)]?.[0]?.geometry):null;};
/** A real stone brought to radius 1 about its own middle. */
export function roundStone(models,seed=0){
  const source=stoneOf(models,seed),out=shell();
  if(!source){const g=new THREE.IcosahedronGeometry(1,2);return g;}
  source.computeBoundingBox();
  const b=source.boundingBox,mid=b.getCenter(new THREE.Vector3()),size=b.getSize(new THREE.Vector3());
  const m=new THREE.Matrix4().makeScale(2/size.x,2/size.y,2/size.z).multiply(new THREE.Matrix4().makeTranslation(-mid.x,-mid.y,-mid.z));
  out.copy(source,m);
  return out.build();
}

// --- The gallows: two posts, a beam, a boom with its tail tied to the ground --
const TOP=3.62,TIP=[0,3.92,HANG.z],TAIL=[0,3.02,-1.72];
export function gallows(mats,level,tied){
  const wood=shell(),rope=shell(),sides=level?6:9;
  for(const s of [-1,1]){
    wood.stem([[s*1.02,-.15,.02,.105],[s*.98,TOP*.5,0,.098],[s*.93,TOP+.12,0,.088]],sides,{strip:BROWN,seed:4+s,tone:.92,length:.5,lump:.06,caps:CUT});
    wood.stem([[s*1.0,.05,-1.15,.066],[s*.97,1.75,-.05,.06]],sides,{strip:BROWN,seed:9+s,tone:.8,length:.5,lump:.06,caps:CUT});
  }
  wood.stem([[-1.22,TOP-.02,0,.09],[0,TOP,0,.096],[1.22,TOP-.02,0,.088]],sides,{strip:BROWN,seed:2,tone:.9,length:.5,lump:.05,caps:CUT});
  wood.stem([[...TAIL,.075],[0,TOP+.13,0,.10],[TIP[0],TIP[1]+.08,TIP[2]+.28,.07]],sides,{strip:BROWN,seed:7,tone:.96,length:.5,lump:.05,caps:CUT});
  for(const s of [-1,1])rope.stem([[s*1.0,TOP+.10,.10,.022],[s*.9,TOP-.12,.12,.022],[s*.86,TOP+.05,-.12,.022],[s*1.0,TOP+.10,.10,.022]],level?4:6,{strip:[0,.9],seed:s,length:1.1,lump:.08});
  if(tied)rope.stem([[...TAIL,.024],[.04,1.4,-1.98,.024],[0,.06,-2.1,.026]],level?4:6,{strip:[0,.9],seed:3,length:1.1,lump:.08});
  wood.stem([[0,-.2,-2.1,.06],[.03,.42,-2.16,.05]],sides,{strip:BROWN,seed:5,tone:.85,length:.5,lump:.06,caps:CUT});
  return [{geometry:wood.build(),material:mats.wood},{geometry:ropeUv(rope.build()),material:mats.rope}];
}
/** What hangs, about its own middle. */
export function hanging(mats,models,asset,level){
  if(asset==='trap-bell'){
    const g=lathe([[.02,.50],[.20,.49],[.31,.40],[.36,.18],[.39,-.12],[.43,-.40],[.47,-.52],[.42,-.52],[.36,-.36],[.31,.10],[.02,.34]],undefined,level?12:26);
    const ring=lathe([[.375,.10],[.395,.13],[.375,.16]],undefined,level?12:26),rope=shell();
    rope.stem([[-.10,.46,0,.03],[-.05,.66,0,.03],[.05,.66,0,.03],[.10,.46,0,.03]],level?4:7,{strip:[0,.9],seed:2,length:1.1,lump:.05});
    return [{geometry:g,material:skin().bronze},{geometry:ring,material:skin().bronze},{geometry:ropeUv(rope.build()),material:mats.rope}];
  }
  const stone=shell(),rope=shell(),raw=roundStone(models,2),m=new THREE.Matrix4();
  for(const [x,y,z,s,a] of [[0,-.10,0,.50,.3],[-.25,.26,.08,.27,1.2],[.24,.24,-.08,.29,2.4],[.03,.30,.22,.23,.8]])
    stone.copy(raw,m.compose(new THREE.Vector3(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(a*.3,a*2,a*.2)),new THREE.Vector3(s,s*.86,s)),.9);
  raw.dispose();
  // A net of straw rope round the lot.
  for(let i=0;i<4;i++){
    const a=i*Math.PI/4,line=[];
    for(let k=0;k<=12;k++){const t=k/12*2*Math.PI,r=.56+.03*Math.sin(k*2);line.push([Math.sin(t)*Math.cos(a)*r,-Math.cos(t)*.53+.02,Math.sin(t)*Math.sin(a)*r,.021]);}
    rope.stem(line,level?4:6,{strip:[0,.9],seed:i,length:1.1,lump:.08});
  }
  for(const y of [-.2,.18]){const line=[];for(let k=0;k<=14;k++){const t=k/14*2*Math.PI;line.push([Math.cos(t)*.57,y+.02*Math.sin(t*3),Math.sin(t)*.57,.020]);}rope.stem(line,level?4:6,{strip:[0,.9],seed:y,length:1.1,lump:.08});}
  return [{geometry:stone.build(),material:mats.stone},{geometry:ropeUv(rope.build()),material:mats.rope}];
}
function hungTier(mats,models,asset,level){
  const kind=GIMMICKS[asset],y=kind.hang,parts=gallows(mats,level,true),rope=shell();
  for(const p of hanging(mats,models,asset,level)){p.geometry.translate(0,y,HANG.z);parts.push(p);}
  rope.stem([[TIP[0],TIP[1]+.04,TIP[2],.028],[.01,(TIP[1]+y+.5)/2,TIP[2],.026],[0,y+.5,TIP[2],.028]],level?4:7,{strip:[0,.9],seed:6,length:1.1,lump:.08});
  parts.push({geometry:ropeUv(rope.build()),material:mats.rope},{geometry:cloth([[0,y+.82,HANG.z,0,1.25],[0,y+.82,HANG.z,Math.PI/2,1.1],[0,1.5,-1.96,Math.PI,1]]),material:skin().cloth});
  return parts;
}
function pillarTier(mats,level){
  const stone=shell(),wood=shell(),sides=level?8:14,tall=GIMMICKS['trap-pillar'].tall;
  const strip=[.02,.98],cap=[[.5,.5,.2,.2],[.5,.5,.2,.2]];
  // Four drums that no longer sit square on each other.
  let y=-.1;
  for(const [i,h] of [1.35,1.5,1.42,1.33].entries()){
    const ox=[0,.035,-.02,.045][i],oz=[0,-.03,.03,.01][i],r=.40-.022*i;
    stone.stem([[ox,y,oz,r*.97],[ox,y+.05,oz,r],[ox,y+h*.5,oz,r*1.01],[ox,y+h-.06,oz,r*.985],[ox,y+h-.01,oz,r*.94]],sides,{strip,seed:i*3.1,tone:.86+.08*grain(i),turns:1,length:.4,lump:.035,caps:cap});
    y+=h;
  }
  stone.stem([[.04,y-.02,.01,.50],[.04,y+.12,.01,.53],[.04,y+.2,.01,.46]],sides,{strip,seed:2,tone:.9,length:.4,lump:.05,caps:cap});
  // The gap at the foot, and the shores that keep it from going.
  for(const [a,r] of [[.5,1.05],[2.4,1.1],[4.4,.98]])
    wood.stem([[Math.cos(a)*r,-.05,Math.sin(a)*r,.062],[Math.cos(a)*.40,1.62,Math.sin(a)*.40,.052]],level?6:8,{strip:BROWN,seed:a,tone:.9,length:.5,lump:.07,caps:CUT});
  return [{geometry:stone.build(),material:mats.stone},{geometry:wood.build(),material:mats.wood},
    {geometry:cloth([0,1,2,3].map(i=>[Math.sin(i*1.571)*.40,1.74,Math.cos(i*1.571)*.40,i*1.571,1.25])),material:skin().cloth}];
}
const JARS=[[-.40,0,-.16,1],[.38,0,-.22,.92],[.02,0,.42,.82]];
function oilTier(mats,level){
  const jar=lathe([[.02,0],[.20,.0],[.30,.16],[.385,.42],[.36,.66],[.25,.80],[.245,.86],[.02,.86]],JARS,level?10:20);
  const lid=lathe([[.265,.80],[.285,.83],[.27,.885],[.02,.915]],JARS,level?10:18),rope=shell();
  for(const [x,,z,s] of JARS){const line=[];for(let k=0;k<=12;k++){const t=k/12*2*Math.PI;line.push([x+Math.cos(t)*.275*s,.80*s,z+Math.sin(t)*.275*s,.018]);}rope.stem(line,level?4:6,{strip:[0,.9],seed:x,length:1.1,lump:.08});}
  return [{geometry:jar,material:skin().glaze},{geometry:lid,material:skin().paper},{geometry:ropeUv(rope.build()),material:mats.rope},
    {geometry:cloth([[-.40,.82,.12,0,1],[.38,.76,.04,.4,1],[.02,.68,.66,0,1],[-.66,.80,-.2,-1.5,1],[.62,.75,-.3,1.6,1],[0,.8,-.45,Math.PI,1]]),material:skin().cloth}];
}
/** The boulder's bed: two short logs it rests on, and the wedge that holds it. */
export function wedge(mats,level,standing){
  const wood=shell(),rope=shell(),r=GIMMICKS['trap-boulder'].r;
  for(const x of [-.34,.36])wood.stem([[x,.05,-.75,.075],[x+.02,.05,.55,.07]],level?6:9,{strip:BROWN,seed:x,tone:.8,length:.5,lump:.06,caps:CUT});
  if(standing){
    wood.stem([[-.08,-.12,r+.28,.07],[0,.52,r*.80,.06]],level?6:8,{strip:BROWN,seed:2,tone:.95,length:.5,lump:.06,caps:CUT});
    rope.stem([[-.72,.12,-.1,.024],[-.4,.74,r*.72,.024],[0,.62,r*.92,.024],[.4,.74,r*.72,.024],[.72,.12,-.1,.024]],level?4:7,{strip:[0,.9],seed:1,length:1.1,lump:.08});
  }
  return [{geometry:wood.build(),material:mats.wood},...(standing?[{geometry:ropeUv(rope.build()),material:mats.rope}]:[])];
}
function boulderTier(mats,models,level){
  const g=roundStone(models,4),r=GIMMICKS['trap-boulder'].r;g.scale(r,r,r).translate(0,r+.10,0);
  return [{geometry:g,material:mats.stone},...wedge(mats,level,true),{geometry:cloth([[0,.74,r*.98,0,1.2],[-.5,.62,r*.6,-.8,1],[.5,.62,r*.6,.8,1]]),material:skin().cloth}];
}
/** Adds what this field needs to its art set. Ids, collision and damage stay with the placement. */
export function sculptGimmicks(models,mats,assets){
  const makers={'trap-load':l=>hungTier(mats,models,'trap-load',l),'trap-bell':l=>hungTier(mats,models,'trap-bell',l),
    'trap-pillar':l=>pillarTier(mats,l),'trap-oil':l=>oilTier(mats,l),'trap-boulder':l=>boulderTier(mats,models,l)};
  for(const [asset,make] of Object.entries(makers))if(assets.has(asset))models.set(asset.replace('-','_'),[0,1].map(make));
}
