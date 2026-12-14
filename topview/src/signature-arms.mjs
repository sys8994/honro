import {THREE} from '../characters/world-api.mjs';
import {bladeShape,shapedBladePoint} from './hwigyeom-blade.mjs';
import {staffShaftLine,staffCoilLine} from './damheo-staff.mjs';
import {sodanToolArt} from './sodan-tool-vfx.mjs';
import {stakeColors} from './world3d-stake-marks.mjs';

// SIGNATURE ARMS (game/docs/topview/WORLD_3D_SIGNATURE_ARMS_PLAN.ko.md).
//
// A few meaningful worn things on each companion's own weapon and hands, and
// the art's breath running through them while it is readied:
//   Seolo     brass bands and ivory inlay on the bow, a red knot with one jade
//             bead under the grip, a leather bracer, a horn thumb ring.
//   Damheo    a dull bronze band and hemp grip on the staff, the grain that
//             carries a staff art up into the coil's eye; a stopper and a
//             cinnabar seal slip on the gourd; a bronze ring on the stake.
//   Hwigyeom  a brass rim on the guard, a leather grip wrap, a dark red knot
//             at the pommel, one carved line 守心 above the guard.
//   Sodan     a red thread bracelet with a brass disc on the casting wrist, a
//             carved band and tassel on the bell, a thread of the art drawn
//             from the bracelet to the palm or the talisman.
//
// Everything is mounted on the real bones and sockets of the shipped rig, so
// it follows every clip, hold and IK and needs no pose of its own. The
// static pieces are dressed once per loaded model (game and face editor
// alike); the light, the thread and the swinging knots are per actor.
// Presentation only: no socket, HPX, launch, cost or rule reads any of it.
// Palette and restraint: worn brass, horn, hemp, faded red; light as breath,
// smoke and brush (WORLD_3D_SKILL_REDESIGN §7). No bloom, no hard sigils.

const c=hex=>new THREE.Color(hex).toArray();
const tone={
  brass:c('#7d6436'),brassWorn:c('#94784a'),bronze:c('#5d5641'),ivory:c('#d9ceb2'),horn:c('#c8b99a'),
  leather:c('#3b2b20'),leatherDark:c('#241b16'),red:c('#7a2620'),redDark:c('#4f1916'),jade:c('#71917d'),
  hemp:c('#8d8068'),hempDark:c('#6b604d'),cork:c('#6a4f35'),thread:c('#6e1c1a'),paper:c('#bfae86'),
};

// ---------------------------------------------------------------------------
// Geometry: small swept tubes, bands and discs with vertex colour, merged per
// mount so each bone adds one draw call per material.

class Builder{
  constructor(){this.position=[];this.normal=[];this.color=[];this.uv=[];this.index=[];}
  get count(){return this.position.length/3;}
  vertex(p,n,color,u=0,v=0){
    this.position.push(p.x,p.y,p.z);this.normal.push(n.x,n.y,n.z);this.color.push(...color);this.uv.push(u,v);
  }
  // A tube along points [[x,y,z,r]...]; `rz` (optional, per point) makes it oval.
  tube(points,ring,colorAt,{closed=false,caps=true,oval=1}={}){
    const pts=points.map(p=>new THREE.Vector3(p[0],p[1],p[2]));
    const base=this.count,last=pts.length-1;
    const tangent=new THREE.Vector3(),side=new THREE.Vector3(),normal=new THREE.Vector3(0,0,1),n=new THREE.Vector3(),at=new THREE.Vector3();
    // A stable frame: start from the axis least aligned with the first tangent.
    tangent.subVectors(pts[1],pts[0]).normalize();
    normal.set(Math.abs(tangent.y)<.9?0:1,Math.abs(tangent.y)<.9?1:0,0);
    for(let i=0;i<pts.length;i++){
      const a=closed?pts[(i-1+pts.length)%pts.length]:pts[Math.max(i-1,0)],b=closed?pts[(i+1)%pts.length]:pts[Math.min(i+1,last)];
      tangent.subVectors(b,a).normalize();
      side.crossVectors(tangent,normal).normalize();
      if(side.lengthSq()<1e-8)side.set(1,0,0);
      normal.crossVectors(side,tangent).normalize();
      const r=points[i][3],color=colorAt(i/last);
      for(let k=0;k<ring;k++){
        const t=k/ring*Math.PI*2;
        n.copy(side).multiplyScalar(Math.cos(t)).addScaledVector(normal,Math.sin(t)*oval).normalize();
        at.copy(pts[i]).addScaledVector(side,Math.cos(t)*r).addScaledVector(normal,Math.sin(t)*r*oval);
        this.vertex(at,n,color,k/ring,i/last);
      }
    }
    const rows=closed?pts.length:last;
    for(let i=0;i<rows;i++)for(let k=0;k<ring;k++){
      const a=base+i*ring+k,b=base+i*ring+(k+1)%ring,c2=base+((i+1)%pts.length)*ring+k,d=base+((i+1)%pts.length)*ring+(k+1)%ring;
      this.index.push(a,c2,b,b,c2,d);
    }
    if(caps&&!closed)for(const [i,dir] of [[0,-1],[last,1]]){
      const a=pts[Math.max(i-1,0)],b=pts[Math.min(i+1,last)];
      tangent.subVectors(b,a).normalize().multiplyScalar(dir);
      const cap=this.count;
      this.vertex(pts[i],tangent,colorAt(i?1:0),.5,i?1:0);
      for(let k=0;k<ring;k++){
        const p=base+i*ring+k,q=base+i*ring+(k+1)%ring;
        this.index.push(...(dir<0?[cap,p,q]:[cap,q,p]));
      }
    }
    return this;
  }
  // An oval band round the Y axis: a short open cylinder with rounded lips.
  band(cx,cz,y0,y1,rx,rz,color,ring=16){
    const base=this.count,rows=[[y0,-.6],[y0+(y1-y0)*.18,0],[y0+(y1-y0)*.82,0],[y1,.6]];
    const n=new THREE.Vector3(),p=new THREE.Vector3();
    rows.forEach(([y,lip],j)=>{
      const shrink=Math.abs(lip)>0?.55:1;
      for(let k=0;k<ring;k++){
        const t=k/ring*Math.PI*2,ca=Math.cos(t),sa=Math.sin(t);
        n.set(ca/rx,lip*3/Math.max(rx,rz),sa/rz).normalize();
        const grow=Math.abs(lip)>0?.0006*shrink:.0011;
        p.set(cx+ca*(rx+grow),y,cz+sa*(rz+grow));
        this.vertex(p,n,color,k/ring,j/3);
      }
    });
    for(let j=0;j<3;j++)for(let k=0;k<ring;k++){
      const a=base+j*ring+k,b=base+j*ring+(k+1)%ring,c2=a+ring,d=b+ring;
      this.index.push(a,c2,b,b,c2,d);
    }
    return this;
  }
  // A flat disc facing `normal`, with a little thickness.
  disc(center,normal,radius,thick,color,ring=12){
    const n=new THREE.Vector3(...normal).normalize(),u=new THREE.Vector3(),v=new THREE.Vector3();
    u.set(Math.abs(n.y)<.9?0:1,Math.abs(n.y)<.9?1:0,0).cross(n).normalize();v.crossVectors(n,u);
    const o=new THREE.Vector3(...center),p=new THREE.Vector3(),m=new THREE.Vector3();
    for(const face of [1,-1]){
      const base=this.count;
      p.copy(o).addScaledVector(n,face*thick/2);m.copy(n).multiplyScalar(face);
      this.vertex(p,m,color,.5,.5);
      for(let k=0;k<ring;k++){
        const t=k/ring*Math.PI*2,r=radius*(1+.06*Math.sin(t*3+1));
        p.copy(o).addScaledVector(n,face*thick/2).addScaledVector(u,Math.cos(t)*r).addScaledVector(v,Math.sin(t)*r);
        this.vertex(p,m,color,.5+.5*Math.cos(t),.5+.5*Math.sin(t));
      }
      for(let k=0;k<ring;k++)this.index.push(...(face>0?[base,base+1+k,base+1+(k+1)%ring]:[base,base+1+(k+1)%ring,base+1+k]));
    }
    // The rim.
    this.tube(Array.from({length:ring},(_,k)=>{
      const t=k/ring*Math.PI*2,r=radius*(1+.06*Math.sin(t*3+1));
      const p2=o.clone().addScaledVector(u,Math.cos(t)*r).addScaledVector(v,Math.sin(t)*r);
      return [p2.x,p2.y,p2.z,thick/2];
    }),4,()=>color,{closed:true});
    return this;
  }
  // A small tassel: strands fanning down from a bound head.
  tassel(top,length,spread,color,strands=7){
    for(let s=0;s<strands;s++){
      const a=s/strands*Math.PI*2+.4,r=spread*(.6+.4*((s*7)%3)/2);
      const len=length*(.85+.15*((s*5)%4)/3);
      this.tube([[top[0],top[1],top[2],.0016],[top[0]+Math.cos(a)*r*.5,top[1]-len*.5,top[2]+Math.sin(a)*r*.5,.0013],
        [top[0]+Math.cos(a)*r,top[1]-len,top[2]+Math.sin(a)*r,.0007]],4,t=>color.map(v=>v*(1-.25*t)),{caps:false});
    }
    // The bound head.
    this.band(top[0],top[2],top[1]-.007,top[1]+.002,.0032,.0032,color.map(v=>v*.8),8);
    return this;
  }
  // A small decorative knot: two loops either side of a bound core.
  knot(at,size,color){
    const [x,y,z]=at;
    for(const side of [-1,1]){
      const pts=[];
      for(let i=0;i<=10;i++){
        const t=i/10*Math.PI*2;
        pts.push([x+side*(size*.55+Math.cos(t)*size*.45),y+Math.sin(t)*size*.42,z+.0012*Math.sin(t*2),size*.16]);
      }
      this.tube(pts,5,()=>color,{caps:false});
    }
    this.tube([[x,y+size*.25,z,size*.30],[x,y-size*.25,z,size*.30]],6,()=>color.map(v=>v*.82));
    return this;
  }
  geometry(){
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(this.position,3));
    g.setAttribute('normal',new THREE.Float32BufferAttribute(this.normal,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(this.color,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(this.uv,2));
    g.setIndex(this.index);
    g.computeBoundingSphere();
    return g;
  }
}

// Shared static materials (vertex colour): cloth/leather/wood and worn metal.
let materials;
function sharedMaterials(){
  materials??={
    matte:new THREE.MeshStandardMaterial({name:'Signature arms · cloth, horn, wood',vertexColors:true,roughness:.86,metalness:0}),
    metal:new THREE.MeshStandardMaterial({name:'Signature arms · worn brass',vertexColors:true,roughness:.52,metalness:.55}),
  };
  return materials;
}

// Brush-cut marks drawn once into small canvases: the sword's carved line and
// the gourd's cinnabar seal slip. Headless tools have no document: no picture.
const brushTextures={};
function brushTexture(name,width,height,draw){
  if(brushTextures[name])return brushTextures[name];
  if(typeof document==='undefined')return brushTextures[name]=new THREE.Texture();
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  draw(canvas.getContext('2d'),width,height);
  const texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=4;
  return brushTextures[name]=texture;
}
// One tapered brush stroke through points (canvas units), heavy at the press.
function stroke(g,points,width,color){
  g.fillStyle=color;
  const n=points.length*10;
  for(let i=0;i<=n;i++){
    const t=i/n,f=t*(points.length-1),k=Math.min(points.length-2,Math.floor(f)),u=f-k;
    const [ax,ay]=points[k],[bx,by]=points[k+1];
    const press=width*(.75+.45*Math.sin(Math.min(1,t*3)*Math.PI*.5))*(1-.45*Math.max(0,t-.7)/.3);
    g.beginPath();g.arc(ax+(bx-ax)*u,ay+(by-ay)*u,press/2,0,Math.PI*2);g.fill();
  }
}
// 守心 ("keep the heart"), top to bottom, two 64-unit squares in a 64x128 column.
const inscription=[
  [[[31,5],[35,12]],5.5],[[[13,15],[12,25]],4.5],[[[13,16],[50,15],[47,24]],4.5],
  [[[8,36],[56,34]],5],[[[40,25],[40,57],[33,53]],5.5],[[[21,41],[27,48]],5.5],
  [[[13,95],[9,108]],5],[[[23,87],[25,114],[31,120],[48,119],[53,109]],5.5],[[[30,80],[35,89]],5],[[[46,88],[54,100]],5],
];
function inscriptionTexture(){
  return brushTexture('inscription',64,128,(g)=>{
    g.fillStyle='#000';g.fillRect(0,0,64,128);
    for(const [points,width] of inscription)stroke(g,points,width,'#fff');
  });
}
function sealTexture(){
  return brushTexture('seal',64,96,(g,w,h)=>{
    g.clearRect(0,0,w,h);
    // Aged paper with a torn edge.
    g.fillStyle='#a8956c';
    g.beginPath();g.moveTo(6,3);
    for(let y=3;y<=93;y+=6)g.lineTo(4+3*Math.sin(y*.7),y);
    for(let x=4;x<=60;x+=7)g.lineTo(x,93+2*Math.sin(x));
    for(let y=93;y>=3;y-=6)g.lineTo(60-3*Math.cos(y*.9),y);
    g.closePath();g.fill();
    g.fillStyle='rgba(90,60,30,.18)';g.fillRect(4,3,56,10);g.fillRect(4,82,56,12);
    // Cinnabar talisman marks: a roof stroke, a long wavering spine crossed
    // by three short bars, a hooked tail. Script-like, never a written word.
    const ink='rgba(142,42,28,.92)';
    stroke(g,[[16,14],[34,11],[48,15]],4.6,ink);
    stroke(g,[[31,16],[34,30],[29,44],[34,58],[30,72],[36,82],[44,80]],4.8,ink);
    stroke(g,[[20,30],[44,28]],3.6,ink);
    stroke(g,[[22,46],[42,45]],3.4,ink);
    stroke(g,[[20,60],[41,62]],3.2,ink);
    stroke(g,[[13,22],[16,30]],3.4,ink);
    stroke(g,[[49,22],[46,30]],3.4,ink);
  });
}

function mountMesh(bone,builder,material,name,focus=true){
  if(!builder.count)return null;
  const mesh=new THREE.Mesh(builder.geometry(),material);
  mesh.name=name;mesh.castShadow=true;mesh.receiveShadow=true;
  // Kept in the first-person lens (world3d-actors focusView) when the bone is.
  mesh.userData.signatureArms=focus?'lens':'body';
  bone.add(mesh);
  return mesh;
}
// A pivot that swings (per actor, SignatureArms below); its pieces hang along
// `rest` (pivot-parent space) at rest.
function mountPivot(bone,name,at,rest,length){
  const pivot=new THREE.Group();
  pivot.name=name;pivot.position.set(...at);
  pivot.userData.signatureSwing={rest:new THREE.Vector3(...rest).normalize().toArray(),length};
  bone.add(pivot);
  return pivot;
}

// Slice a rigid mesh along its bone's Y: per-height extents in bone space.
function slices(bone,mesh,from,to,step=.01){
  const rows=[],v=new THREE.Vector3(),position=mesh.geometry.getAttribute('position');
  mesh.updateWorldMatrix(true,false);bone.updateWorldMatrix(true,false);
  const into=bone.matrixWorld.clone().invert().multiply(mesh.matrixWorld);
  for(let y=from;y<=to+1e-6;y+=step)rows.push({y,minX:Infinity,maxX:-Infinity,minZ:Infinity,maxZ:-Infinity});
  for(let i=0;i<position.count;i++){
    v.fromBufferAttribute(position,i).applyMatrix4(into);
    const k=Math.round((v.y-from)/step);
    if(k<0||k>=rows.length||Math.abs(v.y-rows[k].y)>step*.75)continue;
    const r=rows[k];r.minX=Math.min(r.minX,v.x);r.maxX=Math.max(r.maxX,v.x);r.minZ=Math.min(r.minZ,v.z);r.maxZ=Math.max(r.maxZ,v.z);
  }
  return rows.filter(r=>r.minX<Infinity);
}

// ---------------------------------------------------------------------------
// The four dresses. Coordinates are the mount bone's own metres.

function dressSeolo(scene,m){
  const bow=scene.getObjectByName('Bow'),bowMesh=scene.getObjectByName('SeoloBow');
  if(bow&&bowMesh){
    const metal=new Builder(),matte=new Builder();
    const grip=slices(bow,bowMesh,-.10,.10,.005);
    const at=y=>grip.reduce((best,r)=>Math.abs(r.y-y)<Math.abs(best.y-y)?r:best,grip[0]);
    // Thin brass bands where the grip meets each limb, a fine ivory line
    // after each, following the limb's own swell.
    for(const y of [.068,-.068]){
      const r=at(y),cx=(r.minX+r.maxX)/2,cz=(r.minZ+r.maxZ)/2;
      const rx=Math.max(.011,(r.maxX-r.minX)/2),rz=Math.max(.011,(r.maxZ-r.minZ)/2);
      metal.band(cx,cz,y-.005,y+.005,rx+.0009,rz+.0009,tone.brass);
      matte.band(cx,cz,y+Math.sign(y)*.0085-.0011,y+Math.sign(y)*.0085+.0011,rx+.0006,rz+.0006,tone.ivory,14);
    }
    // An ivory inlay down the string-side face of each limb, near the grip.
    for(const dir of [1,-1]){
      const rows=slices(bow,bowMesh,Math.min(dir*.09,dir*.24),Math.max(dir*.09,dir*.24),.015);
      const line=rows.map(r=>[(r.minX+r.maxX)/2,r.y,r.minZ-.0006,.0016]).sort((a,b)=>dir*(a[1]-b[1]));
      if(line.length>2)matte.tube(line,4,t=>tone.ivory.map(v=>v*(1-.2*t)),{oval:.35});
    }
    m.bands=mountMesh(bow,metal,materials.metal,'SignatureSeoloBands');
    mountMesh(bow,matte,materials.matte,'SignatureSeoloInlay');
    // A short red knot with one jade bead under the grip, away from the shelf.
    const r=at(-.075),pivot=mountPivot(bow,'SignatureSeoloKnotSwing',[r.minX+.002,-.076,(r.minZ+r.maxZ)/2-.006],[0,-1,0],.07);
    const knot=new Builder(),bead=new Builder();
    knot.tube([[0,0,0,.0011],[0,-.012,0,.0011],[0,-.022,0,.0011]],4,()=>tone.red);
    knot.knot([0,-.029,0],.012,tone.red);
    knot.tube([[0,-.034,0,.0010],[0,-.042,0,.0010]],4,()=>tone.redDark);
    bead.disc([0,-.049,0],[0,0,1],.0068,.0045,tone.jade);
    knot.tassel([0,-.057,0],.028,.006,tone.red);
    mountMesh(pivot,knot,materials.matte,'SignatureSeoloKnotCord');
    mountMesh(pivot,bead,materials.metal,'SignatureSeoloKnotJade');
  }
  // The bow arm's bracer: oiled leather laced over the forearm, with two
  // faded red turns at the wrist.
  const forearm=scene.getObjectByName('lowerarm_l');
  if(forearm){
    const leather=new Builder();
    leather.band(-.002,.001,.135,.222,.0375,.0325,tone.leather,18);
    for(const y of [.150,.178,.206])leather.band(-.002,.001,y-.0016,y+.0016,.0392,.0342,tone.leatherDark,14);
    leather.band(-.002,.001,.226,.236,.0345,.0300,tone.red,14);
    mountMesh(forearm,leather,materials.matte,'SignatureSeoloBracer');
  }
  // A horn thumb ring (깍지) on the drawing thumb.
  const thumb=scene.getObjectByName('thumb_02_r');
  if(thumb){
    const horn=new Builder();
    horn.band(0,0,.004,.017,.0118,.0108,tone.horn,14);
    mountMesh(thumb,horn,materials.matte,'SignatureSeoloThumbRing');
  }
}

function dressDamheo(scene,m){
  const held=scene.getObjectByName('Held');
  if(held){
    const metal=new Builder(),matte=new Builder();
    const line=staffShaftLine;
    const at=y=>{
      for(let i=1;i<line.length;i++)if(y<=line[i][1]){
        const a=line[i-1],b=line[i],t=(y-a[1])/(b[1]-a[1]);
        return [a[0]+(b[0]-a[0])*t,a[2]+(b[2]-a[2])*t,a[3]+(b[3]-a[3])*t];
      }
      return [line.at(-1)[0],line.at(-1)[2],line.at(-1)[3]];
    };
    // A dull bronze band under the cord binding.
    {const [x,z,r]=at(.300);metal.band(x,z,.293,.307,r*1.12+.0008,r*1.12+.0008,tone.bronze);}
    // Hemp wound over the grip, a hand's width, worn dark where it is held.
    const wrap=[];
    for(let i=0;i<=150;i++){
      const t=i/150,y=-.045+.125*t,a=t*Math.PI*2*21,[x,z,r]=at(y);
      wrap.push([x+Math.cos(a)*(r*1.04+.0018),y,z+Math.sin(a)*(r*1.04+.0018),.0024]);
    }
    // Hand-darkened in the middle, frayed paler at both ends.
    matte.tube(wrap,4,t=>tone.hempDark.map(v=>v*(.62+.5*Math.min(1,Math.abs(t-.5)*3))));
    mountMesh(held,metal,materials.metal,'SignatureDamheoStaffBand');
    mountMesh(held,matte,materials.matte,'SignatureDamheoStaffGrip');
  }
  const gourd=scene.getObjectByName('Gourd'),mouth=scene.getObjectByName('GourdMouth');
  if(gourd&&mouth){
    // The gourd body's real axis and girth, from its own skinned mesh.
    const frame=gourdFrame(scene,gourd);
    if(frame){
      m.gourd=frame;
      const {axis,top,radiusAt}=frame;
      const metal=new Builder(),matte=new Builder();
      // An old wooden stopper in the mouth, a bronze collar and a cord loop.
      const p=t=>top.clone().addScaledVector(axis,t).toArray();
      const stopper=[p(-.004),p(.010),p(.018)].map((q,i)=>[...q,[.0082,.0088,.0074][i]]);
      matte.tube(stopper,9,t=>tone.cork.map(v=>v*(1-.2*t)));
      const collar=[];const u=new THREE.Vector3(),w=new THREE.Vector3();
      u.set(1,0,0).cross(axis).normalize();w.crossVectors(axis,u);
      for(let k=0;k<12;k++){
        const t=k/12*Math.PI*2;
        const q=top.clone().addScaledVector(axis,-.004).addScaledVector(u,Math.cos(t)*.0102).addScaledVector(w,Math.sin(t)*.0102);
        collar.push([q.x,q.y,q.z,.0017]);
      }
      metal.tube(collar,5,()=>tone.bronze,{closed:true});
      const loop=[];
      for(let i=0;i<=10;i++){
        const t=i/10*Math.PI;
        const q=top.clone().addScaledVector(axis,.014+Math.sin(t)*.016).addScaledVector(u,Math.cos(t)*.009);
        loop.push([q.x,q.y,q.z,.0013]);
      }
      matte.tube(loop,4,()=>tone.hempDark);
      mountMesh(gourd,metal,materials.metal,'SignatureDamheoGourdCollar');
      mountMesh(gourd,matte,materials.matte,'SignatureDamheoGourdStopper');
      // A cinnabar seal slip pasted on the upper bulb.
      m.seal=sealSlip(gourd,frame,radiusAt);
    }
  }
  const totem=scene.getObjectByName('Totem');
  if(totem){
    // A bronze ring under the stake's head and a short hemp tie.
    const metal=new Builder(),matte=new Builder();
    metal.band(0,0,.019,.027,.0146,.0146,tone.bronze,12);
    matte.knot([.016,.023,0],.008,tone.hemp);
    matte.tube([[.017,.020,0,.0011],[.019,.008,.002,.0010],[.020,-.004,.004,.0008]],4,()=>tone.hempDark);
    m.stakeRing=mountMesh(totem,metal,materials.metal,'SignatureDamheoStakeRing');
    mountMesh(totem,matte,materials.matte,'SignatureDamheoStakeTie');
  }
}

// The gourd's axis (bottom→mouth) and a radius profile along it, in Gourd
// bone space, read from the skinned gourd vertices bound to that bone.
function gourdFrame(scene,gourd){
  let part=null;
  scene.traverse(node=>{if(node.isSkinnedMesh&&/^Gourd.*waist/i.test(node.name))part=node;});
  if(!part)return null;
  const index=part.skeleton.bones.findIndex(bone=>bone.name==='Gourd');
  if(index<0)return null;
  const toBone=part.skeleton.boneInverses[index].clone().multiply(part.bindMatrix);
  const position=part.geometry.getAttribute('position'),points=[],v=new THREE.Vector3();
  for(let i=0;i<position.count;i++)points.push(v.fromBufferAttribute(position,i).applyMatrix4(toBone).clone());
  if(points.length<20)return null;
  const top=new THREE.Vector3(0,.006,0);
  // The body is round about its axis: the axis runs from the mouth through
  // the centroid of the skin; the bottom is the lowest point along it.
  const centroid=points.reduce((sum,p)=>sum.add(p),new THREE.Vector3()).divideScalar(points.length);
  const axis=top.clone().sub(centroid).normalize();
  let low=0;for(const p of points)low=Math.min(low,p.clone().sub(top).dot(axis));
  const bottom=top.clone().addScaledVector(axis,low),length=-low;
  // Mean ring radius per height band (a low-poly skin: rings of vertices),
  // empty bands filled from their neighbours.
  const sum=new Array(24).fill(0),count=new Array(24).fill(0);
  for(const p of points){
    const t=p.clone().sub(bottom).dot(axis)/length,k=Math.min(23,Math.max(0,Math.floor(t*24)));
    sum[k]+=p.clone().sub(bottom).addScaledVector(axis,-t*length).length();count[k]++;
  }
  const known=sum.map((v,k)=>count[k]?[k,v/count[k]]:null).filter(Boolean);
  const bins=sum.map((_,k)=>{
    const after=known.find(([j])=>j>=k),before=[...known].reverse().find(([j])=>j<=k);
    if(!after)return before[1];if(!before)return after[1];
    return after[0]===before[0]?after[1]:before[1]+(after[1]-before[1])*(k-before[0])/(after[0]-before[0]);
  });
  const radiusAt=t=>{const f=Math.min(23,Math.max(0,t*24-.5)),k=Math.floor(f),u=f-k;return bins[k]+(bins[Math.min(23,k+1)]-bins[k])*u;};
  return {top,bottom,axis,length,radiusAt};
}
function sealSlip(gourd,frame,radiusAt){
  const {bottom,axis,length}=frame;
  // Facing out from his hip (bone +Z is the outer side at rest), on the
  // upper bulb: a strip ~3 cm wide following the skin.
  const out=new THREE.Vector3(0,0,1).addScaledVector(axis,-axis.z).normalize();
  const side=new THREE.Vector3().crossVectors(axis,out).normalize();
  const b=new Builder();
  const cols=8,rows=10,t0=.20,t1=.44,half=.36;
  const p=new THREE.Vector3(),n=new THREE.Vector3();
  for(let j=0;j<=rows;j++)for(let i=0;i<=cols;i++){
    // Clear of the low-poly skin's flat faces between vertex rings.
    const t=t0+(t1-t0)*j/rows,a=(i/cols*2-1)*half,r=radiusAt(t)+.0024;
    n.copy(out).multiplyScalar(Math.cos(a)).addScaledVector(side,Math.sin(a));
    p.copy(bottom).addScaledVector(axis,t*length).addScaledVector(n,r);
    b.vertex(p,n,[1,1,1],i/cols,j/rows);
  }
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const a=j*(cols+1)+i,b2=a+1,c2=a+cols+1,d=c2+1;
    b.index.push(a,b2,c2,b2,d,c2);
  }
  const material=new THREE.MeshStandardMaterial({name:'Signature arms · seal slip',map:sealTexture(),transparent:true,
    alphaTest:.3,roughness:.95,metalness:0,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2});
  return mountMesh(gourd,b,material,'SignatureDamheoGourdSeal');
}

function dressHwigyeom(scene,m){
  const sword=scene.getObjectByName('Sword');
  if(!sword)return;
  const metal=new Builder(),matte=new Builder();
  // A thin brass rim round the low oval guard.
  const rim=[];
  for(let k=0;k<28;k++){const t=k/28*Math.PI*2;rim.push([Math.cos(t)*.0398,.0805,Math.sin(t)*.0318,.0019]);}
  metal.tube(rim,5,()=>tone.brassWorn,{closed:true});
  // Dark leather cord wound crosswise over the grip, worn paler where held.
  for(const turn of [1,-1]){
    const wrap=[];
    for(let i=0;i<=80;i++){
      const t=i/80,y=-.092+.158*t,a=turn*t*Math.PI*2*5+(turn<0?Math.PI:0);
      wrap.push([Math.cos(a)*.0180,y,Math.sin(a)*.0142,.0017]);
    }
    matte.tube(wrap,4,t=>tone.leatherDark.map(v=>v*(1+.35*Math.exp(-(((t-.45)/.2)**2)))));
  }
  mountMesh(sword,metal,materials.metal,'SignatureHwigyeomGuardRim');
  mountMesh(sword,matte,materials.matte,'SignatureHwigyeomGripWrap');
  // A dark red knot hanging from the pommel.
  const pivot=mountPivot(sword,'SignatureHwigyeomKnotSwing',[0,-.108,0],[0,-1,0],.07);
  const knot=new Builder();
  knot.tube([[0,0,0,.0013],[0,-.010,.002,.0013],[0,-.018,0,.0013]],4,()=>tone.redDark);
  knot.knot([0,-.025,0],.011,tone.red.map(v=>v*.8));
  knot.tassel([0,-.032,0],.034,.007,tone.redDark);
  mountMesh(pivot,knot,materials.matte,'SignatureHwigyeomKnotCord');
  // 守心 carved into both flats just above the guard.
  m.inscription=carveInscription(sword);
}
const carved={from:.100,to:.142,half:.0050};
function carveInscription(sword){
  const quads=new Builder(),{from,to,half}=carved,heel=bladeShape.heel;
  // Shaped blade space (hwigyeom-blade.mjs): the flats sit at z ±thickness/2.
  for(const face of [1,-1]){
    const base=quads.count;
    for(let j=0;j<=4;j++){
      const y=from+(to-from)*j/4,raw=heel+(y-heel)/bladeShape.length;
      const centre=shapedBladePoint(0,raw)[0];
      for(const s of [-1,1]){
        const x=centre+s*half*face;
        quads.vertex(new THREE.Vector3(x,y,face*.0046),new THREE.Vector3(0,0,face),[1,1,1],s<0?0:1,j/4);
      }
    }
    for(let j=0;j<4;j++){const a=base+j*2;quads.index.push(a,a+1,a+2,a+1,a+3,a+2);}
  }
  // At rest the cut is only a darker, duller line in the steel.
  const material=new THREE.MeshStandardMaterial({name:'Signature arms · carved line',color:'#2c2e30',opacity:.72,
    alphaMap:inscriptionTexture(),transparent:true,depthWrite:false,roughness:.78,metalness:.55,
    polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3});
  const mesh=mountMesh(sword,quads,material,'SignatureHwigyeomInscription');
  mesh.castShadow=false;
  return mesh;
}

function dressSodan(scene,m){
  const hand=scene.getObjectByName('hand_r');
  if(hand){
    // Dark red thread wound three times round the casting wrist, just past
    // the sleeve's edge, and a small brass disc on a short tie.
    const thread=new Builder();
    for(const [y,tilt,grow] of [[.008,.10,0],[.0125,-.06,.0006],[.017,.08,.0002]]){
      const pts=[];
      for(let k=0;k<20;k++){
        const t=k/20*Math.PI*2;
        pts.push([-.003+Math.cos(t)*(.0250+grow),y+Math.sin(t)*tilt*.02,.001+Math.sin(t)*(.0215+grow),.0013]);
      }
      thread.tube(pts,4,()=>tone.thread,{closed:true});
    }
    thread.knot([-.0285,.0125,.001],.0065,tone.thread);
    mountMesh(hand,thread,materials.matte,'SignatureSodanBracelet');
    const pivot=mountPivot(hand,'SignatureSodanDiscSwing',[-.031,.0115,.001],[0,-1,0],.02);
    const tie=new Builder(),disc=new Builder();
    tie.tube([[0,0,0,.0009],[0,-.008,0,.0009]],4,()=>tone.thread);
    disc.disc([0,-.0145,0],[1,0,0],.0062,.0014,tone.brass);
    mountMesh(pivot,tie,materials.matte,'SignatureSodanDiscTie');
    m.disc=mountMesh(pivot,disc,materials.metal,'SignatureSodanDisc');
  }
  const held=scene.getObjectByName('Held'),tassel=scene.getObjectByName('BellTassel');
  if(held){
    // A carved band just above the bell's lip.
    const band=new Builder();
    band.band(0,0,-.0870,-.0815,.0432,.0432,tone.brassWorn,20);
    band.band(0,0,-.0805,-.0795,.0408,.0408,tone.leatherDark,20);
    m.bellBand=mountMesh(held,band,materials.metal,'SignatureSodanBellBand');
  }
  if(tassel){
    const pivot=mountPivot(tassel,'SignatureSodanTasselSwing',[0,0,0],[0,-1,0],.05);
    const red=new Builder();
    red.tube([[0,.002,0,.0011],[0,-.010,0,.0011]],4,()=>tone.red);
    red.tassel([0,-.012,0],.040,.008,tone.red);
    mountMesh(pivot,red,materials.matte,'SignatureSodanTasselCord');
  }
}

const dressers={seolo:dressSeolo,damheo:dressDamheo,hwigyeom:dressHwigyeom,sodan:dressSodan};

/** Dress a loaded hero model with its signature pieces. Idempotent per scene. */
export function dressSignatureArms(scene,kind){
  if(!dressers[kind]||scene.userData.signatureArms)return;
  scene.userData.signatureArms=true;
  sharedMaterials();
  scene.updateWorldMatrix(true,true);
  dressers[kind](scene,{});
}

// ---------------------------------------------------------------------------
// Per actor: the knots swing, and the art's breath runs through the pieces.

const glowVertex=`
uniform float uLift;
varying vec2 vUv;
void main(){
  vUv=uv;
  vec4 world=modelMatrix*vec4(position,1.);
  // Lifted toward the eye so a line laid on wood is not buried in it.
  world.xyz+=normalize(cameraPosition-world.xyz)*uLift;
  gl_Position=projectionMatrix*viewMatrix*world;
}`;
// A breath of light over a piece: it climbs `uv.y` up to uFlow, unevenly,
// like ink soaking into paper rather than a lit tube.
const glowFragment=`
precision highp float;
uniform float uAlpha,uFlow,uTime,uSeed,uGrain;
uniform vec3 uColor;
varying vec2 vUv;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
void main(){
  float reach=1.-smoothstep(uFlow-.12,uFlow+.02,vUv.y);
  float grain=mix(1.,.45+.75*noise(vec2(vUv.y*uGrain-uTime*1.3,uSeed+vUv.x*3.)),.8);
  float a=uAlpha*reach*grain;
  if(a<.004)discard;
  gl_FragColor=vec4(uColor*a,a);
}`;
function glowMaterial(color,{lift=0,grain=14}={}){
  return new THREE.ShaderMaterial({
    uniforms:{uAlpha:{value:0},uFlow:{value:1},uTime:{value:0},uSeed:{value:Math.random()*10},uGrain:{value:grain},
      uLift:{value:lift},uColor:{value:new THREE.Color(color)}},
    vertexShader:glowVertex,fragmentShader:glowFragment,transparent:true,depthWrite:false,
    blending:THREE.AdditiveBlending,side:THREE.DoubleSide});
}
// The carved line's own light: the cut fills from its floor.
const carveGlowFragment=`
precision highp float;
uniform sampler2D uMask;
uniform float uAlpha,uTime,uFlow;
uniform vec3 uColor;
varying vec2 vUv;
void main(){
  float m=texture2D(uMask,vUv).g;
  float breath=.86+.14*sin(uTime*2.4+vUv.y*9.);
  float a=uAlpha*smoothstep(.25,.9,m)*breath;
  if(a<.004)discard;
  gl_FragColor=vec4(uColor*a,a);
}`;

// A thin smoky thread between two points (world), bowing a little; drawn as
// a camera-facing ribbon whose light runs from the first point to the second.
const threadVertex=`
attribute float aSide;
attribute vec3 aNext;
uniform float uWidth;
varying vec2 vUv;
void main(){
  vUv=uv;
  vec4 world=modelMatrix*vec4(position,1.),next=modelMatrix*vec4(aNext,1.);
  vec3 view=normalize(cameraPosition-world.xyz),along=normalize(next.xyz-world.xyz+1e-5);
  vec3 side=normalize(cross(along,view));
  float taper=.35+.65*sin(3.14159*clamp(uv.y,0.,1.));
  world.xyz+=side*aSide*uWidth*taper+view*.006;
  gl_Position=projectionMatrix*viewMatrix*world;
}`;
const threadFragment=`
precision highp float;
uniform float uAlpha,uFlow,uTime,uSeed,uCurl;
uniform vec3 uColor;
varying vec2 vUv;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
void main(){
  float across=abs(vUv.x*2.-1.);
  float body=1.-smoothstep(.15,1.,across+.45*(noise(vec2(vUv.y*9.-uTime*1.6,uSeed))-.5)*(1.+uCurl));
  float run=.55+.45*noise(vec2(vUv.y*5.-uTime*2.2,uSeed+3.));
  float reach=1.-smoothstep(uFlow-.15,uFlow+.02,vUv.y);
  float a=uAlpha*body*run*reach;
  if(a<.004)discard;
  gl_FragColor=vec4(uColor*a,a);
}`;
const threadSteps=14;
class Thread{
  constructor(parent,color,width=.004){
    const count=(threadSteps+1)*2,g=new THREE.BufferGeometry();
    this.positions=new Float32Array(count*3);this.next=new Float32Array(count*3);
    const uv=new Float32Array(count*2),side=new Float32Array(count),index=[];
    for(let i=0;i<=threadSteps;i++){
      for(const s of [0,1]){uv[(i*2+s)*2]=s;uv[(i*2+s)*2+1]=i/threadSteps;side[i*2+s]=s?1:-1;}
      if(i<threadSteps){const a=i*2;index.push(a,a+1,a+2,a+1,a+3,a+2);}
    }
    g.setAttribute('position',new THREE.BufferAttribute(this.positions,3));
    g.setAttribute('aNext',new THREE.BufferAttribute(this.next,3));
    g.setAttribute('uv',new THREE.BufferAttribute(uv,2));
    g.setAttribute('aSide',new THREE.BufferAttribute(side,1));
    g.setIndex(index);
    this.material=new THREE.ShaderMaterial({uniforms:{uAlpha:{value:0},uFlow:{value:0},uTime:{value:0},uSeed:{value:Math.random()*9},
      uCurl:{value:0},uWidth:{value:width},uColor:{value:new THREE.Color(color)}},
      vertexShader:threadVertex,fragmentShader:threadFragment,transparent:true,depthWrite:false,
      blending:THREE.AdditiveBlending,side:THREE.DoubleSide});
    this.mesh=new THREE.Mesh(g,this.material);
    this.mesh.name='SignatureArmsThread';this.mesh.frustumCulled=false;this.mesh.renderOrder=4;this.mesh.visible=false;
    parent.add(this.mesh);
    this.a=new THREE.Vector3();this.b=new THREE.Vector3();this.p=new THREE.Vector3();
  }
  // Points in the parent's space. `curl` winds the thread (an unravelling soul).
  set(points,bow,curl,time){
    const n=points.length,p=this.p;
    for(let i=0;i<=threadSteps;i++){
      const f=i/threadSteps*(n-1),k=Math.min(n-2,Math.floor(f)),u=f-k;
      p.copy(points[k]).lerp(points[k+1],u);
      const t=i/threadSteps,wave=Math.sin(t*Math.PI);
      p.y+=bow*wave;
      if(curl){p.x+=Math.sin(t*14+time*3)*curl*wave;p.z+=Math.cos(t*14+time*3)*curl*wave;}
      for(const s of [0,1])p.toArray(this.positions,(i*2+s)*3);
    }
    for(let i=0;i<=threadSteps;i++){
      const from=Math.min(i+1,threadSteps)*2,back=i===threadSteps;
      for(const s of [0,1])for(let k=0;k<3;k++){
        const own=this.positions[(i*2+s)*3+k],other=this.positions[(from+s)*3+k];
        // The last point looks back along the previous segment.
        this.next[(i*2+s)*3+k]=back?own*2-this.positions[((i-1)*2+s)*3+k]:other;
      }
    }
    this.mesh.geometry.attributes.position.needsUpdate=true;
    this.mesh.geometry.attributes.aNext.needsUpdate=true;
  }
  dispose(){this.mesh.removeFromParent();this.mesh.geometry.dispose();this.material.dispose();}
}

// A small soft point of light (the arrow's tip, the coil's eye).
const sparkVertex=`
uniform float uSize;
varying vec2 vUv;
void main(){
  vUv=uv*2.-1.;
  vec4 view=modelViewMatrix*vec4(0.,0.,0.,1.);
  view.xy+=vUv*uSize;view.z+=uSize*.6;
  gl_Position=projectionMatrix*view;
}`;
const sparkFragment=`
precision highp float;
uniform float uAlpha,uSharp;
uniform vec3 uColor,uCore;
varying vec2 vUv;
void main(){
  float r=length(vUv);
  float soft=exp(-r*r*3.5),core=exp(-r*r*uSharp);
  float a=uAlpha*(soft*.55+core*.6);
  if(a<.004)discard;
  gl_FragColor=vec4(mix(uColor,uCore,core)*a,a);
}`;
function spark(parent,name){
  const material=new THREE.ShaderMaterial({uniforms:{uAlpha:{value:0},uSize:{value:.02},uSharp:{value:30},
    uColor:{value:new THREE.Color('#e8dcc0')},uCore:{value:new THREE.Color('#fff8ea')}},
    vertexShader:sparkVertex,fragmentShader:sparkFragment,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending});
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(1,1),material);
  mesh.name=name;mesh.frustumCulled=false;mesh.visible=false;mesh.renderOrder=5;
  parent.add(mesh);
  return mesh;
}

// An additive copy of a static piece that carries the art's light.
function overlay(mesh,material,name){
  if(!mesh)return null;
  const copy=new THREE.Mesh(mesh.geometry,material);
  copy.name=name;copy.visible=false;copy.renderOrder=4;copy.frustumCulled=false;
  mesh.parent.add(copy);copy.position.copy(mesh.position);copy.quaternion.copy(mesh.quaternion);copy.scale.copy(mesh.scale);
  return copy;
}

// Archer branches (chargeBranch): 0 basic, 1 절명 (distance), 2 곡사 (drop), 3 강궁 (impact).
const seoloTint={0:'#efe4c6',1:'#f1ead4',2:'#c6d4d2',3:'#d9b98a'};
const gourdArts={M06:'fire',M13:'burst',M02:'ice',M04:'thunder',M05:'sky'};
const gourdTint={fire:'#d9773e',burst:'#c95a30',ice:'#bcd9e3',thunder:'#c6bdf0',sky:'#dcd6ff'};
const staffArts=new Set(['M01','M03','M11','M12','M14','M15']);
const stakeArts=new Set(['M07','M08','M09','M10','M99']);
const sodanBranch={palm:'#a99bc2',paper:'#c4472f',bell:'#b9addb',ward:'#a9c6b5'};

const smooth=(v,goal,dt,rise,fall)=>v+(goal-v)*Math.min(1,dt/(goal>v?rise:fall));

export class SignatureArms{
  constructor(entry){
    this.entry=entry;this.kind=entry.kind;
    const rig=entry.rig;
    this.swings=[];
    rig.traverse(node=>{
      const swing=node.userData.signatureSwing;
      if(!swing)return;
      this.swings.push({pivot:node,rest:new THREE.Vector3().fromArray(swing.rest),length:swing.length,
        bob:null,velocity:new THREE.Vector3(),anchor:new THREE.Vector3()});
    });
    this.parts=[];this.light=0;this.flash=0;this.release=0;this.charging=false;this.pending=0;
    const piece=name=>rig.getObjectByName(name);
    if(this.kind==='seolo'){
      this.bandGlow=overlay(piece('SignatureSeoloBands'),glowMaterial('#d9b98a',{grain:6}),'SignatureSeoloBandsGlow');
      const tip=piece('SeoloArrowTip'),arrow=piece('Arrow');
      this.tip=tip&&spark(tip,'SignatureSeoloTip');
      if(arrow){
        // A breeze wound round the shaft, nock to tip (곡사).
        this.breeze=new Thread(arrow,'#c6d4d2',.010);
        const length=piece('SeoloArrowTip')?.position.z??.69;
        this.breezeLine=[new THREE.Vector3(0,0,.05*length),new THREE.Vector3(0,0,.55*length),new THREE.Vector3(0,0,.9*length)];
      }
    }else if(this.kind==='damheo'){
      const held=piece('Held');
      if(held){
        // The grain that carries a staff art up the shaft into the coil's eye.
        const line=[...staffShaftLine.filter(p=>p[1]>.12),...staffCoilLine()];
        const grain=new Builder().tube(line.map(p=>[p[0],p[1],p[2],.0022]),3,()=>[1,1,1],{caps:false});
        this.grain=new THREE.Mesh(grain.geometry(),glowMaterial('#d8d2c0',{lift:.017,grain:20}));
        this.grain.name='SignatureDamheoGrain';this.grain.visible=false;this.grain.renderOrder=4;this.grain.frustumCulled=false;
        held.add(this.grain);
      }
      const seal=piece('SignatureDamheoGourdSeal');
      // The seal's own cinnabar strokes take the gourd's heat, cold or spark.
      this.sealGlow=seal&&overlay(seal,new THREE.ShaderMaterial({uniforms:{uMask:{value:seal.material.map},uAlpha:{value:0},uTime:{value:0},
        uFlow:{value:1},uColor:{value:new THREE.Color('#d9773e')}},vertexShader:glowVertex.replace('uniform float uLift;','const float uLift=0.;'),
        fragmentShader:carveGlowFragment.replace('float m=texture2D(uMask,vUv).g;','vec4 t=texture2D(uMask,vUv);float m=clamp((t.r-t.g)*4.5,0.,1.)*t.a;'),
        transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6}),'SignatureDamheoSealGlow');
      this.collarGlow=overlay(piece('SignatureDamheoGourdCollar'),glowMaterial('#d9773e',{grain:4}),'SignatureDamheoCollarGlow');
      this.ringGlow=overlay(piece('SignatureDamheoStakeRing'),glowMaterial('#a7773c',{grain:4}),'SignatureDamheoStakeGlow');
    }else if(this.kind==='hwigyeom'){
      const carved=piece('SignatureHwigyeomInscription');
      if(carved){
        const material=new THREE.ShaderMaterial({uniforms:{uMask:{value:carved.material.alphaMap},uAlpha:{value:0},uTime:{value:0},
          uColor:{value:new THREE.Color('#e8eeee')}},vertexShader:glowVertex.replace('uniform float uLift;','const float uLift=0.;'),
          fragmentShader:carveGlowFragment,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide});
        this.carveGlow=overlay(carved,material,'SignatureHwigyeomInscriptionGlow');
      }
    }else if(this.kind==='sodan'){
      this.thread=new Thread(entry.root.parent??entry.root,'#a99bc2',.0055);
      this.discGlow=overlay(piece('SignatureSodanDisc'),glowMaterial('#a9e2da',{grain:3}),'SignatureSodanDiscGlow');
      this.bellGlow=overlay(piece('SignatureSodanBellBand'),glowMaterial('#b9addb',{grain:5}),'SignatureSodanBellGlow');
      this.wrist=piece('hand_r');
      this.targets={palm:piece('SpiritPalm'),paper:piece('Paper'),bell:piece('BellLip'),ward:piece('BellLip')};
    }
    this.v1=new THREE.Vector3();this.v2=new THREE.Vector3();this.v3=new THREE.Vector3();this.q=new THREE.Quaternion();
    this.points=[new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3()];
  }

  // state: {skill, branch, stance, aiming, power (null when not charging),
  //         cast (a real cast/stroke is playing), firstPerson, arrow (Seolo's
  //         arrow is nocked)}
  update(state,dt,seconds,reduced){
    const step=Math.max(0,Math.min(.1,dt||0));
    const charging=state.power!==null&&state.power!==undefined;
    // A charge that ends in a real cast lets its light go in one short
    // breath; a cancel only fades. The cast is read for a moment after the
    // charge ends, since the motion signal can arrive a frame later.
    if(this.charging&&!charging)this.pending=.4;
    if(this.pending>0){
      this.pending-=step;
      if(state.cast){this.release=1;this.pending=0;this.kick(state);}
    }
    this.charging=charging;
    this.release=Math.max(0,this.release-step/.45);
    const goal=charging?Math.max(.18,state.power):state.aiming?.12:0;
    const heavy=state.stance==='weight';
    this.light=reduced?goal:smooth(this.light,goal,step,heavy?.30:.14,.22);
    this.lastSkill=state.aiming||charging?state.skill:this.lastSkill;
    this.swing(step,reduced,seconds);
    const time=reduced?0:seconds*(heavy?.55:1);
    if(this.kind==='seolo')this.seolo(state,time);
    else if(this.kind==='damheo')this.damheo(state,time);
    else if(this.kind==='hwigyeom')this.hwigyeom(state,time);
    else if(this.kind==='sodan')this.sodan(state,time);
  }

  kick(state){
    // The release jolts the hanging pieces once (the bow's recoil, the
    // stroke's sweep); they settle on their own.
    const strength=this.kind==='seolo'?(state.branch===3?1.4:.9):this.kind==='hwigyeom'?.6:.5;
    for(const s of this.swings){
      s.velocity.x+=(Math.random()-.5)*strength;s.velocity.z+=(Math.random()-.5)*strength;s.velocity.y+=.3*strength;
    }
  }

  // Each hanging piece is a damped pendulum: its bob is pulled toward where
  // gravity and the mount would rest it, and the pivot turns to face it.
  swing(step,reduced,seconds){
    const gravity=this.v3.set(0,-1,0);
    for(const s of this.swings){
      const {pivot}=s,parent=pivot.parent;
      parent.updateWorldMatrix(true,false);
      const anchor=pivot.getWorldPosition(this.v1);
      parent.getWorldQuaternion(this.q);
      const scale=this.entry.root.scale.y||1,length=s.length*scale;
      const rest=this.v2.copy(s.rest).applyQuaternion(this.q).multiplyScalar(.35).addScaledVector(gravity,.65).normalize();
      const goal=rest.multiplyScalar(length).add(anchor);
      const jump=s.bob?s.anchor.distanceTo(anchor):Infinity;
      if(!s.bob||reduced||jump>.6||step===0&&!s.bob){
        s.bob=(s.bob??new THREE.Vector3()).copy(goal);s.velocity.set(0,0,0);
      }else if(step>0){
        // Stiff enough to follow the hand, soft enough to trail it.
        s.velocity.addScaledVector(goal.sub(s.bob),70*step);
        s.velocity.multiplyScalar(Math.exp(-7*step));
        s.bob.addScaledVector(s.velocity,step);
        const arm=this.v2.copy(s.bob).sub(anchor),reach=arm.length()||1;
        s.bob.copy(anchor).addScaledVector(arm,length/reach);
      }
      s.anchor.copy(anchor);
      // Turn the pivot so its rest direction points at the bob (parent space).
      const want=this.v2.copy(s.bob).sub(anchor).normalize().applyQuaternion(this.q.invert());
      pivot.quaternion.setFromUnitVectors(s.rest,want);
    }
  }

  seolo(state,time){
    const charge=this.light,release=this.release,branch=state.branch??0;
    const focus=state.stance==='focus';
    const show=(state.arrow||release>0)&&(charge>.01||release>0);
    if(this.tip){
      const u=this.tip.material.uniforms;
      this.tip.visible=show;
      // A needle of light for 절명, a broader breath otherwise.
      u.uAlpha.value=Math.min(1,charge*(branch===1?1.05:.8)+release*.9);
      u.uSize.value=(branch===1?.013:.018)*(1+.25*charge)+.012*release;
      u.uSharp.value=branch===1?60:28;
      u.uColor.value.set(focus?'#d9785c':seoloTint[branch]);
      u.uCore.value.set(focus?'#f6c9a8':'#fff8ea');
    }
    if(this.breeze){
      const on=branch===2&&state.arrow&&charge>.01;
      this.breeze.mesh.visible=on;
      if(on){
        const m=this.breeze.material.uniforms;
        m.uAlpha.value=.55*charge;m.uFlow.value=.25+.85*charge;m.uTime.value=time;m.uCurl.value=.6;
        this.breeze.set(this.breezeLine,0,.006,time);
      }
    }
    if(this.bandGlow){
      // 강궁: the pressure gathers in the brass bands before the arrow leaves.
      const strength=branch===3?charge*.75+release*.8:0;
      this.bandGlow.visible=strength>.005;
      const u=this.bandGlow.material.uniforms;
      u.uAlpha.value=strength;u.uTime.value=time;u.uFlow.value=1;
    }
  }

  damheo(state,time){
    const skill=this.lastSkill,charge=this.light,release=this.release;
    const staff=staffArts.has(skill),gourd=gourdArts[skill],stake=stakeArts.has(skill);
    const heavy=state.stance==='weight';
    if(this.grain){
      const on=staff&&(charge>.01||release>0);
      this.grain.visible=on;
      const u=this.grain.material.uniforms;
      // The breath climbs the grain with the charge and is let go up the coil.
      u.uAlpha.value=(.30+.55*charge)*(heavy?.75:1)*(1-release)+release*.5;
      u.uFlow.value=release>0?1.1:.15+.95*charge;u.uTime.value=time;
      u.uColor.value.set(heavy?'#b7c2c6':'#d8d2c0');
    }
    for(const [glow,scale] of [[this.sealGlow,1],[this.collarGlow,.8]]){
      if(!glow)continue;
      const on=!!gourd&&(charge>.01||release>0);
      glow.visible=on;
      if(!on)continue;
      const u=glow.material.uniforms;
      // Fire breathes like an ember, the burst gourd flares, ice is a slow
      // cold rise, thunder ticks in short broken bursts.
      const flicker=gourd==='fire'?.75+.25*Math.sin(time*3.1)*Math.sin(time*1.7+1)
        :gourd==='burst'?.6+.4*Math.max(0,Math.sin(time*5.3))**3
        :gourd==='ice'?.9
        :(Math.sin(time*37)*Math.sin(time*23.7)>.15?1:.25)*(gourd==='sky'?1.15:1);
      u.uAlpha.value=Math.min(1,(charge*.8*flicker+release*.6)*scale*(heavy?.8:1));
      u.uFlow.value=gourd==='ice'?.3+.8*charge:1;u.uTime.value=time;
      u.uColor.value.set(gourdTint[gourd]);
    }
    if(this.ringGlow){
      const on=stake&&(charge>.01||release>0);
      this.ringGlow.visible=on;
      if(on){
        const u=this.ringGlow.material.uniforms;
        u.uAlpha.value=Math.min(1,charge*.55+release*.5);u.uTime.value=time;u.uFlow.value=1;
        u.uColor.value.set(stakeColors[skill]??'#a7773c');
      }
    }
  }

  hwigyeom(state,time){
    if(!this.carveGlow)return;
    // The carved line wakes first, then the existing sword-qi white climbs
    // the blade from it (hwigyeom-blade.mjs); only sword qi lights it.
    const wave=state.wave,charge=this.light,release=this.release;
    const lit=wave?Math.min(1,charge*1.6)*(1-release)+release*.35:0;
    this.carveGlow.visible=lit>.005;
    const u=this.carveGlow.material.uniforms;
    u.uAlpha.value=lit*.85;u.uTime.value=time;
    // In the blood stance the cut runs dark red under the white.
    u.uColor.value.set(state.stance==='blood'?'#b9473c':'#e8eeee');
  }

  sodan(state,time){
    const art=sodanToolArt(this.lastSkill),tool=art?.tool,charge=this.light,release=this.release;
    const sight=state.stance==='sight';
    if(this.discGlow){
      // The open-eye stance shows in the bracelet's disc.
      const on=sight&&(state.aiming||charge>.01||release>0);
      this.discGlow.visible=on;
      const u=this.discGlow.material.uniforms;
      u.uAlpha.value=.35+.45*charge;u.uTime.value=time;u.uFlow.value=1;
    }
    const thread=this.thread,target=tool&&this.targets[tool];
    const palm=tool==='palm'||tool==='paper';
    const on=!!(palm&&target&&this.wrist&&(charge>.01||release>0));
    thread.mesh.visible=on;
    if(on){
      const parent=thread.mesh.parent;
      parent.updateWorldMatrix(true,false);
      const [a,b,cMid]=this.points;
      this.wrist.localToWorld(a.set(-.003,.013,.001));
      target.getWorldPosition(b);
      parent.worldToLocal(a);parent.worldToLocal(b);
      cMid.copy(a).lerp(b,.5);
      const summon=state.branch===3;
      const u=thread.material.uniforms;
      u.uAlpha.value=Math.min(1,.25+.75*charge)*(1-release)+release*.6;
      u.uFlow.value=release>0?1.1:.2+.9*charge;u.uTime.value=time;u.uCurl.value=summon?1:0;
      u.uColor.value.set(tool==='paper'?sodanBranch.paper:summon?'#aaa5b6':sodanBranch.palm);
      thread.set(this.points,.004*(this.entry.root.scale.y||1),summon?.0045:0,time);
    }
    if(this.bellGlow){
      const bell=tool==='bell'||tool==='ward';
      const lit=bell?charge*.7+release*.6:0;
      this.bellGlow.visible=lit>.005;
      const u=this.bellGlow.material.uniforms;
      u.uAlpha.value=lit;u.uTime.value=time;u.uFlow.value=1;
      u.uColor.value.set(tool==='ward'?sodanBranch.ward:sodanBranch.bell);
    }
  }

  dispose(){
    this.thread?.dispose();this.breeze?.dispose();
    for(const glow of [this.bandGlow,this.grain,this.sealGlow,this.collarGlow,this.ringGlow,this.carveGlow,this.discGlow,this.bellGlow,this.tip]){
      if(!glow)continue;
      glow.removeFromParent();glow.material.dispose();
      if(glow===this.grain||glow===this.tip)glow.geometry.dispose();
    }
    for(const s of this.swings)s.pivot.quaternion.identity();
  }
}
