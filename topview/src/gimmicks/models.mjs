// The standing things that one shot lets go, built from the pass's own timber,
// rope and stone. What will give shows it by itself: a rope worn to a few
// strands, a stone on the lip of a bank, a trunk rotted to a waist. Each belongs to
// a kind of place: woods, a yard, a ruin, a cave.
import {THREE} from '../../characters/world-api.mjs';
import {BARK,BROWN,CUT,grain,hitch,place,ropeUv,shell,worn} from '../rebirth/m1/pass-models.mjs';
import {addRockDetail,loadRockDetail} from '../rebirth/rock-detail.mjs';
import {GIMMICKS,HANG} from './kinds.mjs';

const own=(name,options)=>{const m=new THREE.MeshStandardMaterial({roughness:.9,metalness:0,...options});m.name=name;m.userData.rbDressed=true;return m;};
let skins=null;
const hewn=()=>{const m=own('GK_stone',{color:0x8a8475,roughness:.95,vertexColors:true});loadRockDetail();addRockDetail(m);return m;};
const skin=()=>skins??={
  stone:hewn(),
  glaze:own('GK_glaze',{color:0x3b2417,roughness:.42}),
  paper:own('GK_oil_paper',{color:0xa98b5c,roughness:.8}),
  oil:own('GK_oil',{color:0x120c07,roughness:.16}),
  bronze:own('GK_bronze',{color:0x4d4a34,roughness:.5,metalness:.55}),
};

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
/** The skin the field's own boulders wear. */
export const stoneSkin=(models,mats,i=0)=>models.get('boulder_v'+(1+i%7))?.find(Boolean)?.[0]?.material??mats.stone;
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
  if(tied){
    // The tail line: as tight as a string, and nearly through.
    const low=[0,.34,-2.09],mid=k=>TAIL.map((v,i)=>v+(low[i]-v)*k);
    rope.stem([[...TAIL,.036],[...mid(.36),.036]],level?4:7,{strip:[0,.9],seed:3,length:1.1,lump:.08});
    worn(rope,mid(.36),mid(.66),.036,level,5);
    rope.stem([[...mid(.66),.036],[...low,.036]],level?4:7,{strip:[0,.9],seed:4,length:1.1,lump:.08});
    hitch(rope,low,.036,level,{seed:3});hitch(rope,TAIL,.030,level,{yaw:Math.PI/2,seed:7});
  }
  wood.stem([[0,-.2,-2.1,.06],[.03,.42,-2.16,.05]],sides,{strip:BROWN,seed:5,tone:.85,length:.5,lump:.06,caps:CUT});
  return [{geometry:wood.build(),material:mats.wood},{geometry:ropeUv(rope.build()),material:mats.rope}];
}
/** What hangs, about its own middle. */
export function hanging(mats,models,asset,level){
  if(asset==='trap-snag')return bough(mats,level);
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
  return [{geometry:stone.build(),material:stoneSkin(models,mats,2)},{geometry:ropeUv(rope.build()),material:mats.rope}];
}
// --- A dead tree, and the bough the wind broke in it -----------------------
// The one hangs from a strip of its own wood; the other is hollow at the foot.
const SPLIT={strip:BROWN,tone:1.12,length:.6,lump:.12,caps:CUT};
function deadTree(line,seed,level,{limbs,torn}){
  const bark=shell(),pale=shell(),sides=level?8:15,on=k=>{const f=k*(line.length-1),i=Math.min(line.length-2,Math.floor(f)),t=f-i;return line[i].map((v,j)=>v+(line[i+1][j]-v)*t);};
  bark.stem(line,sides,{strip:BARK,seed,tone:.52,turns:1,length:.42,lump:.075,foot:.7});
  const [fx,,fz,fr]=line[1];
  for(let i=0;i<(level?4:6);i++){
    const a=i*1.13+seed,l=.42+.34*grain(seed+i),c=Math.cos(a),d=Math.sin(a);
    bark.stem([[fx+c*fr*.45,.44,fz+d*fr*.45,fr*.42],[fx+c*fr*1.05,.13,fz+d*fr*1.05,fr*.34],[fx+c*(fr+l),-.12,fz+d*(fr+l),fr*.13]],level?5:7,{strip:BARK,seed:seed+i,tone:.48,length:.5,lump:.12});
  }
  for(const [k,yaw,long,lift] of limbs){
    const [x,y,z,r]=on(k),c=Math.cos(yaw),d=Math.sin(yaw),w=r*.36,q=grain(k*31+seed)-.5;
    const arm=[[x+c*r*.5,y,z+d*r*.5,w],[x+c*long*.35-d*q*.2,y+lift*.30,z+d*long*.35+c*q*.2,w*.74],[x+c*long*.7,y+lift*.72,z+d*long*.7,w*.46],[x+c*long-d*q*.4,y+lift*.8,z+d*long+c*q*.4,w*.14]];
    bark.stem(arm,level?4:7,{strip:BARK,seed:k*9+seed,tone:.50,length:.6,lump:.10});
    if(!level)for(const [t,side] of [[1,1],[2,-1]]){const [ax,ay,az,aw]=arm[t],m=.32*long;
      bark.stem([[ax,ay,az,aw*.6],[ax+c*m*.6-d*side*m*.7,ay+.10*long,az+d*m*.6+c*side*m*.7,aw*.12]],4,{strip:BARK,seed:t+k,tone:.50,length:.6,lump:.1});}
  }
  // Snapped, not sawn: the top ends in a crown of slivers.
  const [tx,ty,tz,tr]=line.at(-1);
  for(let i=0;i<(level?4:9);i++){const a=i*2.4,h=.16+.46*grain(i+seed),c=Math.cos(a)*tr*.62,d=Math.sin(a)*tr*.62;pale.stem([[tx+c,ty-.12,tz+d,tr*.36],[tx+c*1.05,ty+h*.6,tz+d*1.05,tr*.22],[tx+c*1.15,ty+h,tz+d*1.15,.006]],4,{...SPLIT,seed:i,tone:.86});}
  torn?.(bark,pale);
  return {bark,pale};
}
const SCAR=[.02,4.18,.02];
function snagTree(mats,level,standing){
  const {bark,pale}=deadTree([[0,-.35,-.34,.50],[.02,.16,-.34,.40],[-.05,1.5,-.36,.315],[.05,2.9,-.28,.285],[.02,4.2,-.20,.25],[-.10,5.4,-.27,.17],[-.03,6.3,-.20,.11]],2,level,{
    limbs:[[.47,3.5,1.0,.30],[.62,5.3,1.35,.42],[.80,2.5,1.15,.30],[.86,.2,.8,.38],[.93,4.0,.62,.30]],
    torn(bark,pale){
      // Where the bough tore out: a long pale wound down the trunk.
      for(let i=0;i<(level?5:12);i++){const x=(grain(i)-.5)*.30,y=SCAR[1]-.62+.9*grain(i+4);pale.stem([[x,y-.34,-.05+.03*grain(i+2),.020],[x*.9,y,.02+.05*grain(i+7),.034],[x*.8,y+.30,.01,.012]],4,{...SPLIT,seed:i});}
      if(standing)for(const [x,seed] of [[-.05,1],[.045,2]]){
        // What still holds it: two strips of its own sapwood, nearly through.
        pale.stem([[x,SCAR[1]+.12,.0,.050],[x*1.2,SCAR[1]+.10,.10,.038],[x*.8,SCAR[1]+.03,.17,.019],[x,SCAR[1]-.05,.24,.034]],level?4:6,{...SPLIT,seed});
      }
    }});
  return [{geometry:bark.build(),material:mats.bark},{geometry:pale.build(),material:mats.wood}];
}
/** The broken bough about its own middle: butt up by the wound, crown hanging. */
function bough(mats,level){
  const bark=shell(),pale=shell(),sides=level?6:11;
  const line=[[0,1.42,-.86,.165],[.03,1.02,-.52,.185],[-.02,.30,.02,.165],[.07,-.36,.46,.125],[.0,-.92,.84,.075],[.08,-1.30,1.05,.022]];
  bark.stem(line,sides,{strip:BARK,seed:5,tone:.56,length:.5,lump:.09});
  for(let i=0;i<(level?4:8);i++){const a=i*2.4,c=Math.cos(a)*.09,d=Math.sin(a)*.09,h=.14+.30*grain(i+3);pale.stem([[c,1.36,-.84+d,.055],[c*1.1,1.42+h*.7,-.88+d-h*.5,.006]],4,{...SPLIT,seed:i});}
  for(const [i,side,long,up] of [[1,1,.75,.20],[2,-1,1.15,-.05],[2,1,.95,-.25],[3,-1,.85,-.10],[3,1,.80,-.32],[4,-1,.52,-.25],[4,1,.5,-.1]]){
    const [x,y,z,r]=line[i],w=r*.52,arm=[[x,y,z,w],[x+side*long*.45,y+up*.5-.05,z+.16,w*.72],[x+side*long,y+up-.16,z+.36,w*.26]];
    bark.stem(arm,level?4:7,{strip:BARK,seed:i+side,tone:.54,length:.6,lump:.10});
    if(level)continue;
    for(const [k,t] of [[1,.5],[1,-.4],[2,.35],[2,-.3]]){const [ax,ay,az,aw]=arm[k];bark.stem([[ax,ay,az,Math.max(.013,aw*.5)],[ax+side*long*.22,ay-.10+t*.24,az+t*.5,.011],[ax+side*long*.34,ay-.20+t*.3,az+t*.85,.004]],4,{strip:BARK,seed:t+k,tone:.52,length:.6,lump:.1});}
  }
  return [{geometry:bark.build(),material:mats.bark},{geometry:pale.build(),material:mats.wood}];
}
function deadwoodTier(mats,level){
  const {bark,pale}=deadTree([[.0,-.3,.0,.47],[.0,.10,.0,.40],[.02,.62,-.01,.235],[.03,.86,-.01,.225],[.05,1.5,.0,.31],[.12,3.0,.03,.27],[.16,4.6,.0,.205],[.27,5.9,.05,.13]],7,level,{
    limbs:[[.70,1.2,1.05,.36],[.78,4.1,1.3,.5],[.84,2.7,.9,.4],[.92,5.6,.8,.42],[.95,.4,.5,.3]],
    torn(bark,pale){
      // Rot has eaten the foot to a waist; what is left of it stands in slivers.
      for(let i=0;i<(level?7:17);i++){const a=i*2.4,h=.18+.34*grain(i+1),r=.30+.05*grain(i+5),c=Math.cos(a),d=Math.sin(a);
        pale.stem([[c*r,.20+.1*grain(i),d*r,.055],[c*(r-.03),.34+h*.5,d*(r-.03),.036],[c*(r-.07),.36+h,d*(r-.07),.006]],4,{...SPLIT,seed:i,tone:.72+.3*grain(i)});
        if(i%2)pale.stem([[.05+c*.29,1.42-.1*grain(i),d*.29,.05],[.04+c*.27,1.12,d*.27,.03],[.03+c*.22,.92-.12*grain(i+2),d*.22,.006]],4,{...SPLIT,seed:i+9,tone:.72+.3*grain(i)});}
    }});
  return [{geometry:bark.build(),material:mats.bark},{geometry:pale.build(),material:mats.wood}];
}
// --- A bell house: four posts on stones, a beam, and boards for a roof ------
function bellHouse(mats,models,level){
  const wood=shell(),stone=shell(),sides=level?6:10,z0=HANG.z,EAVE=3.42,RIDGE=4.62;
  for(const [i,[sx,sz]] of [[-1,-1],[1,-1],[1,1],[-1,1]].entries()){
    wood.stem([[sx*1.12,.10,z0+sz*.88,.115],[sx*1.09,1.8,z0+sz*.85,.105],[sx*1.05,EAVE+.10,z0+sz*.82,.098]],sides,{strip:BROWN,seed:i,tone:.86,length:.5,lump:.045,caps:CUT});
    stone.stem([[sx*1.12,-.2,z0+sz*.88,.25],[sx*1.12,.09,z0+sz*.88,.23],[sx*1.12,.14,z0+sz*.88,.18]],level?6:9,{strip:[.02,.98],seed:i*3,tone:.9,length:.4,lump:.12,caps:[[.5,.5,.2,.2],[.5,.5,.2,.2]]});
  }
  for(const s of [-1,1]){
    wood.stem([[-1.42,EAVE,z0+s*.83,.085],[1.42,EAVE,z0+s*.83,.085]],sides,{strip:BROWN,seed:s+5,tone:.84,length:.5,lump:.04,caps:CUT});
    wood.stem([[s*1.06,EAVE+.12,z0-1.05,.085],[s*1.06,EAVE+.12,z0+1.05,.085]],sides,{strip:BROWN,seed:s+8,tone:.84,length:.5,lump:.04,caps:CUT});
    wood.stem([[s*1.06,EAVE+.15,z0,.075],[s*1.06,RIDGE-.05,z0,.07]],sides,{strip:BROWN,seed:s,tone:.8,length:.5,lump:.05});
  }
  wood.stem([[-1.16,EAVE+.20,z0,.12],[1.16,EAVE+.20,z0,.12]],sides,{strip:BROWN,seed:3,tone:.9,length:.5,lump:.05,caps:CUT});
  wood.stem([[-1.72,RIDGE,z0,.08],[0,RIDGE-.05,z0,.08],[1.72,RIDGE,z0,.08]],sides,{strip:BROWN,seed:4,tone:.8,length:.5,lump:.05,caps:CUT});
  // Split shingles in courses, each lapping the one below.
  const slope=Math.atan2(RIDGE-EAVE+.10,1.42),rows=level?3:5,across=level?5:11,run=Math.hypot(RIDGE-EAVE+.10,1.42)/rows;
  for(const s of [-1,1])for(let r=0;r<rows;r++)for(let i=0;i<across;i++){
    const d=(r+.5)*run,w=3.36/across,seed=r*17+i*5+s;
    wood.board(place((i-(across-1)/2)*w+(grain(seed)-.5)*.03,RIDGE+.05-Math.sin(slope)*d+.035*grain(seed+2),z0+s*Math.cos(slope)*d,s*(Math.PI/2-slope)*-1+(grain(seed+4)-.5)*.05,0,(grain(seed+1)-.5)*.05),
      [w*1.06,run*1.42,.032],{seed,strip:BROWN,tone:.52+.22*grain(seed+3),rough:.02});
  }
  void models;
  return [{geometry:wood.build(),material:mats.wood},{geometry:stone.build(),material:skin().stone}];
}
/** What stays standing when the hung thing is gone (`tied`: before it is). */
export function frame(mats,models,asset,level,tied){
  return asset==='trap-snag'?snagTree(mats,level,tied):asset==='trap-bell'?bellHouse(mats,models,level):gallows(mats,level,tied);
}
function hungTier(mats,models,asset,level){
  const kind=GIMMICKS[asset],y=kind.hang,parts=frame(mats,models,asset,level,true);
  for(const p of hanging(mats,models,asset,level)){p.geometry.translate(0,y,HANG.z);parts.push(p);}
  if(asset==='trap-snag')return parts;
  const rope=shell(),tip=asset==='trap-bell'?[0,3.60,HANG.z]:TIP,thick=level?4:7;
  if(asset==='trap-bell'){
    // One old rope over the beam, worn where it bears.
    for(const s of [-1,1])rope.stem([[s*.05,y+.64,HANG.z,.034],[s*.09,3.50,HANG.z+.05,.034],[s*.05,3.76,HANG.z,.034]],thick,{strip:[0,.9],seed:s,length:1.1,lump:.09});
    if(!level)worn(rope,[.05,y+.66,HANG.z],[.09,3.46,HANG.z+.05],.034,level,3);
    hitch(rope,[0,y+.66,HANG.z],.032,level,{seed:9});
  }else{
    rope.stem([[tip[0],tip[1]+.04,tip[2],.036],[.004,(tip[1]+y+.5)/2,tip[2],.035],[0,y+.5,tip[2],.036]],thick,{strip:[0,.9],seed:6,length:1.1,lump:.08});
    hitch(rope,[0,y+.56,HANG.z],.036,level,{seed:9});hitch(rope,[tip[0],tip[1]+.05,tip[2]],.034,level,{seed:11});
  }
  parts.push({geometry:ropeUv(rope.build()),material:mats.rope});
  return parts;
}
const JARS=[[-.40,0,-.16,1],[.38,0,-.22,.92],[.02,0,.42,.82]];
function oilTier(mats,level){
  const jar=lathe([[.02,0],[.20,.0],[.30,.16],[.385,.42],[.36,.66],[.25,.80],[.245,.86],[.02,.86]],JARS,level?10:20);
  // Set down on boards and packed in straw, as carters leave them. One stands
  // open and brimming; what ran over has blackened the ground.
  const open=JARS[2],oil=lathe([[.235,.846],[.01,.852]],[open],level?10:20),spill=lathe([[.60,.0],[.44,.022],[.01,.026]],[[.10,.0,.70,.62],[.40,.0,.58,.34]],level?10:18);
  const lid=lathe([[.265,.80],[.285,.83],[.27,.885],[.02,.915]],JARS.slice(0,2),level?10:18),rope=shell();
  for(const [x,,z,s] of JARS){const line=[];for(let k=0;k<=12;k++){const t=k/12*2*Math.PI;line.push([x+Math.cos(t)*.275*s,.80*s,z+Math.sin(t)*.275*s,.018]);}rope.stem(line,level?4:6,{strip:[0,.9],seed:x,length:1.1,lump:.08});}
  const boards=shell(),straw=shell();
  for(let i=0;i<4;i++)boards.board(place(-.02,.035+.012*grain(i),-.62+i*.31,0,(grain(i+2)-.5)*.14,Math.PI/2),[.045,1.62+.2*grain(i),.26],{seed:i,strip:BROWN,tone:.72+.14*grain(i+1),rough:.03});
  for(let i=0;i<(level?16:44);i++){const [x,,z,s]=JARS[i%3],a=i*2.4,r=(.30+.10*grain(i))*s,b=a+.9+grain(i+3)*.8,l=.18+.22*grain(i+1);
    straw.stem([[x+Math.cos(a)*r,.07+.10*grain(i+5),z+Math.sin(a)*r,.024],[x+Math.cos(a)*r+Math.cos(b)*l,.07+.05*grain(i+9),z+Math.sin(a)*r+Math.sin(b)*l,.010]],3,{strip:[0,.9],seed:i,length:1.1,lump:.2});}
  return [{geometry:boards.build(),material:mats.wood},{geometry:ropeUv(straw.build()),material:mats.rope},{geometry:jar,material:skin().glaze},{geometry:lid,material:skin().paper},{geometry:ropeUv(rope.build()),material:mats.rope},
    {geometry:oil,material:skin().oil},{geometry:spill,material:skin().oil}];
}
/** The boulder's bed: a scar in the bank, and the small stones that hold it. */
export function wedge(mats,level,standing,models){
  const stone=shell(),root=shell(),r=GIMMICKS['trap-boulder'].r,raw=roundStone(models,1),m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler();
  const put=(x,y,z,sx,sy,sz,a,tone=.84)=>stone.copy(raw,m.compose(new THREE.Vector3(x,y,z),q.setFromEuler(e.set(a*.35,a*2.1,a*.25)),new THREE.Vector3(sx,sy,sz)),tone);
  // What it lies among, sunk in the slope behind and to the sides.
  put(-.62,.02,-.42,.36,.26,.30,.7);put(.58,-.02,-.50,.30,.22,.36,1.9);put(-.05,-.06,-.80,.46,.22,.30,2.6,.78);
  for(let i=0;i<(level?3:8);i++){const a=.5+grain(i)*2.1,d=1.15+grain(i+4)*1.1,k=.06+.10*grain(i+2);put(Math.cos(a)*d,.0,Math.sin(a)*d*.95,k*1.2,k,k,i+.4,.92);}
  if(standing){
    // It leans on one split stone and a bare root; the rest is air.
    put(.10,.13,r*.80,.19,.20,.15,.5,1.0);put(-.34,.06,r*.74,.13,.12,.12,1.4,.9);
    root.stem([[-1.15,-.12,.18,.075],[-.72,.16,r*.72,.066],[-.20,.24,r*1.02,.052],[.36,.15,r*.98,.040],[.82,-.08,r*.62,.024]],level?5:8,{strip:BARK,seed:3,tone:.66,length:.6,lump:.14});
    root.stem([[-.72,.16,r*.72,.040],[-.62,.02,r*1.35,.026],[-.40,-.10,r*1.75,.010]],level?4:6,{strip:BARK,seed:8,tone:.66,length:.6,lump:.14});
  }
  raw.dispose();
  return [{geometry:stone.build(),material:stoneSkin(models,mats,1)},...(standing?[{geometry:root.build(),material:mats.bark}]:[])];
}
function boulderTier(mats,models,level){
  const g=roundStone(models,4),r=GIMMICKS['trap-boulder'].r;g.scale(r,r,r).translate(0,r+.10,0);
  return [{geometry:g,material:stoneSkin(models,mats,4)},...wedge(mats,level,true,models)];
}
/** Adds what this field needs to its art set. Ids, collision and damage stay with the placement. */
export function sculptGimmicks(models,mats,assets){
  const makers={'trap-snag':l=>hungTier(mats,models,'trap-snag',l),'trap-deadwood':l=>deadwoodTier(mats,l),'trap-load':l=>hungTier(mats,models,'trap-load',l),'trap-bell':l=>hungTier(mats,models,'trap-bell',l),
    'trap-oil':l=>oilTier(mats,l),'trap-boulder':l=>boulderTier(mats,models,l)};
  for(const [asset,make] of Object.entries(makers))if(assets.has(asset))models.set(asset.replace('-','_'),[0,1].map(make));
}
