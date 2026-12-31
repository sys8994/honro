import {applyShadowPolicy} from './world3d-shadow.mjs';
import {THREE} from '../characters/world-api.mjs';
import {bladeShape,shapedBladePoint} from './hwigyeom-blade.mjs';
import {staffShaftLine,staffHeadLine} from './damheo-staff.mjs';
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
  feather:c('#4a4239'),featherPale:c('#b9ad98'),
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

// A short flight feather hanging from `top`: a flat vane on a dark quill,
// barred pale toward the tip. `bend` curls it a little.
function feather(b,top,length,width,pale,dark,bend=.2){
  const [x,y,z]=top,pts=[];
  for(let i=0;i<=8;i++){
    const t=i/8,r=width*Math.pow(Math.sin(Math.PI*Math.min(1,.12+t*.95)),.55)+.0007;
    pts.push([x+bend*.02*t*t,y-length*t,z+bend*.01*Math.sin(t*3),r]);
  }
  b.tube(pts,6,t=>{const bar=Math.sin(t*22)>.55?.35:0;return dark.map((v,k)=>v+(pale[k]-v)*Math.min(1,t*.9+bar));},{oval:.18});
  b.tube([[x,y+.002,z,.0008],[x+bend*.02,y-length*.98,z,.0005]],3,()=>dark.map(v=>v*.7));
  return b;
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
// The hwando's star inlay (WORLD_3D_SIGNATURE_ARMS_R2_PLAN §4): one long
// composition down the blade, guard (y 0) to tip (y = height). Silver star
// points and fine joining lines, a cloud scroll at the guard, the seven
// stars of the Dipper, small scattered asterisms, a meridian line that
// fades toward the point. A few points are dull gold. Never script.
// Drawn with square texels: 48 across the 1.1 cm strip, 2400 down 55 cm.
const silver='#e9ece6',gold='#d2a75a',groove='rgba(14,16,18,.78)';
// Each inlaid line and point sits in a dark cut groove so it reads on bright steel.
function star(g,x,y,r,color){
  g.fillStyle=groove;g.beginPath();g.arc(x,y,r+1.6,0,Math.PI*2);g.fill();
  g.fillStyle=color;g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fill();
}
function line(g,points,width,color){
  g.lineCap='round';g.lineJoin='round';
  for(const [w,c] of [[width+2.4,groove],[width,color]]){
    g.strokeStyle=c;g.lineWidth=w;g.beginPath();points.forEach(([x,y],i)=>i?g.lineTo(x,y):g.moveTo(x,y));g.stroke();
  }
}
function inlayBase(g,w,h){
  // The meridian, broken where the asterisms sit, thinning toward the point.
  const breaks=[[270,990],[1080,1270],[1430,1620],[1780,1970],[2110,2200]];
  let run=[];
  const flush=y=>{if(run.length>1)line(g,run,Math.max(1.1,2-1.1*y/h),silver);run=[];};
  for(let y=70;y<=2320;y+=10){
    if(breaks.some(([a,b])=>y>a&&y<b)){flush(y);continue;}
    run.push([24+4*Math.sin(y*.006)+1.4*Math.sin(y*.031),y]);
  }
  flush(h);
  // A cloud scroll at the guard: two curling strokes that turn evil back.
  const curl=(cx,cy,dir)=>{
    const pts=[];for(let i=0;i<=30;i++){const t=i/30,a=dir*(t*4.6+.4),r=12*(1-t*.8);pts.push([cx+Math.cos(a)*r,cy+Math.sin(a)*r*1.6]);}
    line(g,pts,2.2,silver);
  };
  curl(17,100,1);curl(31,165,-1);
  line(g,[[9,62],[18,46],[31,44],[40,58]],2,silver);
  // The pole star, dull gold, alone above the Dipper.
  star(g,22,232,4.6,gold);
  // The Dipper: four in the bowl, three in the handle down the blade.
  const dipper=[[12,318],[35,298],[38,440],[13,462],[22,620],[31,780],[18,950]];
  line(g,[dipper[0],dipper[1],dipper[2],dipper[3],dipper[0]],1.7,silver);
  line(g,[dipper[3],dipper[4],dipper[5],dipper[6]],1.7,silver);
  dipper.forEach(([x,y],i)=>star(g,x,y,i===0?4.4:3.8,i===0?gold:silver));
  // Small asterisms, each different, farther apart toward the point.
  const groups=[
    [[11,1110],[34,1165],[21,1245]],
    [[28,1460],[16,1595]],
    [[10,1800],[22,1852],[34,1882],[38,1952]],
  ];
  for(const pts of groups){line(g,pts,1.5,silver);pts.forEach(([x,y])=>star(g,x,y,3.2,silver));}
  star(g,24,2152,3.6,gold);
  g.strokeStyle=groove;g.lineWidth=3.6;g.beginPath();g.arc(24,2152,9,0,Math.PI*2);g.stroke();
  g.strokeStyle=gold;g.lineWidth=1.4;g.beginPath();g.arc(24,2152,9,0,Math.PI*2);g.stroke();
  for(const [x,y,r] of [[37,560,1.9],[9,705,1.8],[39,1020,1.9],[9,1350,1.8],[37,1700,1.8],[13,2050,1.6],[31,2262,1.5]])star(g,x,y,r,silver);
}
// Look layers drawn over the base (signature-arms looks, below).
const inlayLayers={
  // 보조 상감: a second fine gold line beside the Dipper's handle, and four
  // more faint points between the asterisms.
  polestar(g){
    const pts=[];for(let y=250;y<=980;y+=12)pts.push([8+2*Math.sin(y*.011),y]);
    line(g,pts,1.3,gold);
    for(const [x,y] of [[41,520],[7,860],[41,1330],[7,1660]])star(g,x,y,2.6,gold);
  },
};
function inlayTexture(layers=[]){
  return brushTexture('inlay:'+layers.join('+'),48,2400,(g,w,h)=>{
    g.clearRect(0,0,w,h);
    inlayBase(g,w,h);
    for(const layer of layers)inlayLayers[layer]?.(g,w,h);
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

function talismanTexture(){
  return brushTexture('talisman',32,128,(g,w,h)=>{
    g.clearRect(0,0,w,h);
    g.fillStyle='#b3a074';g.fillRect(2,0,28,126);
    g.fillStyle='rgba(90,60,30,.2)';g.fillRect(2,0,28,9);
    const ink='rgba(150,40,26,.95)';
    stroke(g,[[8,14],[16,10],[25,14]],3.4,ink);
    stroke(g,[[16,16],[18,40],[14,62],[18,86],[15,108],[21,118]],3.6,ink);
    stroke(g,[[9,32],[24,30]],2.6,ink);stroke(g,[[10,56],[23,57]],2.6,ink);stroke(g,[[9,80],[24,78]],2.4,ink);
    stroke(g,[[7,96],[11,104]],2.4,ink);stroke(g,[[25,96],[21,104]],2.4,ink);
  });
}

function mountMesh(bone,builder,material,name,focus=true,slot=null){
  if(!builder.count)return null;
  const mesh=new THREE.Mesh(builder.geometry(),material);
  if(slot)mesh.userData.signatureSlot=slot;
  mesh.name=name;applyShadowPolicy(mesh);
  // Kept in the first-person lens (world3d-actors focusView) when the bone is.
  mesh.userData.signatureArms=focus?'lens':'body';
  bone.add(mesh);
  return mesh;
}
// A pivot that swings (per actor, SignatureArms below); its pieces hang along
// `rest` (pivot-parent space) at rest.
function mountPivot(bone,name,at,rest,length,slot=null){
  const pivot=new THREE.Group();
  pivot.name=name;pivot.position.set(...at);
  if(slot)pivot.userData.signatureSlot=slot;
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
    // The rebuilt bow carries its own bindings; the bands then only lend
    // their shape to the glow of a heavy draw.
    const bare=!scene.userData.rebirth;
    m.bands=mountMesh(bow,metal,bare?materials.metal:new THREE.MeshBasicMaterial({visible:false}),'SignatureSeoloBands');
    if(bare)mountMesh(bow,matte,materials.matte,'SignatureSeoloInlay');
    // A short red knot with one jade bead under the grip, away from the shelf.
    const r=at(-.075),pivot=mountPivot(bow,'SignatureSeoloKnotSwing',[r.minX+.002,-.076,(r.minZ+r.maxZ)/2-.006],[0,-1,0],.07,'bow.grip');
    const knot=new Builder(),bead=new Builder();
    knot.tube([[0,0,0,.0011],[0,-.012,0,.0011],[0,-.022,0,.0011]],4,()=>tone.red);
    knot.knot([0,-.029,0],.012,tone.red);
    knot.tube([[0,-.034,0,.0010],[0,-.042,0,.0010]],4,()=>tone.redDark);
    bead.disc([0,-.049,0],[0,0,1],.0068,.0045,tone.jade);
    // Two short feathers that turn in the slightest wind (바람을 읽는 깃).
    feather(knot,[-.002,-.055,0],.040,.0050,tone.featherPale,tone.feather,.3);
    feather(knot,[.002,-.054,.001],.033,.0044,tone.featherPale,tone.feather,-.25);
    if(bare){
      mountMesh(pivot,knot,materials.matte,'SignatureSeoloKnotCord');
      mountMesh(pivot,bead,materials.metal,'SignatureSeoloKnotJade');
    }
    // The upper limb's back, where a look may tie a second piece.
    const up=slices(bow,bowMesh,.12,.24,.04).sort((a,b)=>Math.abs(a.y-.18)-Math.abs(b.y-.18))[0];
    if(up)(scene.userData.signatureAnchors??={})['bow.upper']=[up.minX+.001,up.y,(up.minZ+up.maxZ)/2];
    // The upper limb's string-side line, for the drop arts' breeze.
    const limb=slices(bow,bowMesh,.04,.40,.04).map(r=>[(r.minX+r.maxX)/2,r.y,r.minZ-.002]);
    if(limb.length>3)(scene.userData.signatureAnchors??={})['bow.limb']=limb;
  }
  // The bow arm's bracer: oiled leather laced over the forearm, with two
  // faded red turns at the wrist.
  const forearm=scene.getObjectByName('lowerarm_l'),modelled=scene.userData.rebirth;
  if(forearm&&!modelled){
    const leather=new Builder();
    leather.band(-.002,.001,.135,.222,.0375,.0325,tone.leather,18);
    for(const y of [.150,.178,.206])leather.band(-.002,.001,y-.0016,y+.0016,.0392,.0342,tone.leatherDark,14);
    leather.band(-.002,.001,.226,.236,.0345,.0300,tone.red,14);
    mountMesh(forearm,leather,materials.matte,'SignatureSeoloBracer');
  }
  // A horn thumb ring (깍지) on the drawing thumb.
  const thumb=scene.getObjectByName('thumb_02_r');
  if(thumb&&!modelled){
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
  const pivot=mountPivot(sword,'SignatureHwigyeomKnotSwing',[0,-.108,0],[0,-1,0],.07,'hilt.pommel');
  const knot=new Builder();
  knot.tube([[0,0,0,.0013],[0,-.010,.002,.0013],[0,-.018,0,.0013]],4,()=>tone.redDark);
  knot.knot([0,-.025,0],.011,tone.red.map(v=>v*.8));
  knot.tassel([0,-.032,0],.034,.007,tone.redDark);
  mountMesh(pivot,knot,materials.matte,'SignatureHwigyeomKnotCord');
  // The star inlay down both flats.
  m.inlay=inlayStrip(scene,sword);
}
// The inlay strip: from just above the guard over about two thirds of the
// blade, on both flats, laid onto the steel's real surface.
export const inlay={from:.112,to:.662,half:.0078,tipHalf:.0058};
function inlayStrip(scene,sword){
  const surface=boneSurface(scene,'Sword');
  if(!surface)return null;
  const b=new Builder(),{from,to,half,tipHalf}=inlay,heel=bladeShape.heel;
  const ray=new THREE.Raycaster(),origin=new THREE.Vector3(),dir=new THREE.Vector3(),hit=[];
  const cols=4,rows=72;
  for(const face of [1,-1]){
    const base=b.count;
    for(let j=0;j<=rows;j++){
      const y=from+(to-from)*j/rows,raw=heel+(y-heel)/bladeShape.length;
      // The strip rides the blade's own middle (edge +X, spine -X), a
      // little toward the spine where the steel is thickest.
      const across=[];
      for(const side of [1,-1]){
        origin.set(side*.2,y,0);dir.set(-side,0,0);ray.set(origin,dir);
        hit.length=0;ray.intersectObject(surface,false,hit);
        across.push(hit.length?hit[0].point.x:shapedBladePoint(side*.02,raw)[0]);
      }
      const centre=(across[0]+across[1])/2-.0012,w=half+(tipHalf-half)*j/rows;
      for(let i=0;i<=cols;i++){
        const x=centre+(i/cols*2-1)*w*face;
        origin.set(x,y,face*.05);dir.set(0,0,-face);ray.set(origin,dir);
        hit.length=0;ray.intersectObject(surface,false,hit);
        const z=hit.length?hit[0].point.z+face*.00035:face*.004;
        const n=hit.length&&hit[0].face?hit[0].face.normal.clone():new THREE.Vector3(0,0,face);
        if(n.z*face<0)n.negate();
        // Mirrored on the far flat so the composition reads the same way.
        b.vertex(new THREE.Vector3(x,y,z),n,[1,1,1],face>0?i/cols:1-i/cols,j/rows);
      }
    }
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const a=base+j*(cols+1)+i,c2=a+cols+1;
      // x already runs the other way on the far flat: one winding faces out on both.
      b.index.push(a,a+1,c2,a+1,c2+1,c2);
    }
  }
  surface.geometry.dispose();
  // At rest a quiet silver and dull-gold inlay in the dark steel.
  const material=new THREE.MeshStandardMaterial({name:'Signature arms · star inlay',map:inlayTexture(),
    transparent:true,depthWrite:false,roughness:.34,metalness:.85,
    polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3});
  const mesh=mountMesh(sword,b,material,'SignatureHwigyeomInlay');
  applyShadowPolicy(mesh,'none');
  return mesh;
}

// A bone's rigid skin (vertices bound >=99% to it) in that bone's frame, as a
// throwaway mesh to lay pieces onto the real surface.
function boneSurface(scene,boneName){
  const position=[];const v=new THREE.Vector3();
  scene.traverse(part=>{
    if(!part.isSkinnedMesh)return;
    const index=part.skeleton.bones.findIndex(bone=>bone.name===boneName);
    if(index<0)return;
    const g=part.geometry,p=g.attributes.position,si=g.attributes.skinIndex,sw=g.attributes.skinWeight;
    const into=part.skeleton.boneInverses[index].clone().multiply(part.bindMatrix);
    const own=i=>{let w=0;for(let k=0;k<4;k++)if(si.getComponent(i,k)===index)w+=sw.getComponent(i,k);return w>=.99;};
    const ids=g.index?g.index.array:Array.from({length:p.count},(_,i)=>i);
    for(let t=0;t<ids.length;t+=3){
      if(!own(ids[t])||!own(ids[t+1])||!own(ids[t+2]))continue;
      for(let k=0;k<3;k++){v.fromBufferAttribute(p,ids[t+k]).applyMatrix4(into);position.push(v.x,v.y,v.z);}
    }
  });
  if(!position.length)return null;
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(position,3));
  g.computeVertexNormals();
  return new THREE.Mesh(g,new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));
}

// The wrist's section at the bracelet, in hand bone space: a centre and a
// radius per direction round the bone's Y, from the skin weighted to the
// hand, plus clearance.
function wristFit(scene,hand,from=.002,to=.024,clear=.0042){
  const bins=new Array(24).fill(0),pts=[],v=new THREE.Vector3();
  scene.traverse(part=>{
    if(!part.isSkinnedMesh)return;
    const index=part.skeleton.bones.indexOf(hand);
    if(index<0)return;
    const g=part.geometry,p=g.attributes.position,si=g.attributes.skinIndex,sw=g.attributes.skinWeight;
    const into=part.skeleton.boneInverses[index].clone().multiply(part.bindMatrix);
    for(let i=0;i<p.count;i++){
      let w=0;for(let k=0;k<4;k++)if(si.getComponent(i,k)===index)w+=sw.getComponent(i,k);
      if(w<.2)continue;
      v.fromBufferAttribute(p,i).applyMatrix4(into);
      if(v.y>=from&&v.y<=to)pts.push([v.x,v.z]);
    }
  });
  if(pts.length<8)return {cx:-.003,cz:.001,radius:()=>.027};
  const cx=pts.reduce((s,p)=>s+p[0],0)/pts.length,cz=pts.reduce((s,p)=>s+p[1],0)/pts.length;
  for(const [x,z] of pts){
    const a=Math.atan2(z-cz,x-cx),k=((Math.round(a/(Math.PI*2)*24)%24)+24)%24;
    bins[k]=Math.max(bins[k],Math.hypot(x-cx,z-cz));
  }
  // Empty directions borrow from their neighbours; then a gentle smoothing.
  for(let pass=0;pass<24;pass++)for(let k=0;k<24;k++)if(!bins[k])bins[k]=Math.max(bins[(k+1)%24],bins[(k+23)%24]);
  const smooth=bins.map((r,k)=>Math.max(r,(bins[(k+1)%24]+bins[(k+23)%24])/2));
  const radius=t=>{
    const f=((t/(Math.PI*2)*24)%24+24)%24,k=Math.floor(f),u=f-k;
    return smooth[k]+(smooth[(k+1)%24]-smooth[k])*u+clear;
  };
  return {cx,cz,radius};
}

// Paper in PaperCast space, from the CurseDraw/Curse hand: centred between
// index and middle (2 mm toward the index), 2.6 cm of the card between the
// fingers (tools: /tmp check recorded in the R2 report).
export const paperHold={position:[.0219,-.088,-.0084],quaternion:[.2934,-.072,.9393,-.1629]};

// Bell shell: the Held-bound skin pushed out 0.6 mm, cylindrical UV (u round
// the bone's Y, v from the lip up).
const bellSpan={lip:-.104,top:-.020,neck:-.021};
function bellShell(scene,held){
  const surface=boneSurface(scene,'Held');
  if(!surface)return null;
  const g=surface.geometry,p=g.attributes.position,n=g.attributes.normal;
  const b=new Builder(),v=new THREE.Vector3(),nn=new THREE.Vector3();
  // Smooth normals shared by coincident corners, so the pushed-out shell
  // stays closed over the flat-shaded bell (no seams showing through).
  const key=i=>[p.getX(i),p.getY(i),p.getZ(i)].map(x=>Math.round(x*1e4)).join(',');
  const smooth=new Map();
  for(let i=0;i<p.count;i++){
    const k=key(i),acc=smooth.get(k)??new THREE.Vector3();
    smooth.set(k,acc.add(nn.fromBufferAttribute(n,i)));
  }
  for(const value of smooth.values())value.normalize();
  for(let t=0;t<p.count;t+=3){
    if([0,1,2].some(k=>p.getY(t+k)>bellSpan.neck))continue;
    const us=[0,1,2].map(k=>{v.fromBufferAttribute(p,t+k);return Math.atan2(v.z,v.x)/(Math.PI*2)+.5;});
    const span=Math.max(...us)-Math.min(...us);
    for(let k=0;k<3;k++){
      v.fromBufferAttribute(p,t+k);nn.copy(smooth.get(key(t+k)));
      // Only the bell itself (the grip above stays the GLB's own).
      const u=span>.5&&us[k]<.5?us[k]+1:us[k];
      b.vertex(v.clone().addScaledVector(nn,.0006),nn,[1,1,1],u,(v.y-bellSpan.lip)/(bellSpan.top-bellSpan.lip));
    }
    b.index.push(b.count-3,b.count-2,b.count-1);
  }
  g.dispose();
  const material=new THREE.MeshStandardMaterial({name:'Signature arms · old bell brass',map:bellTexture(),
    roughness:.62,metalness:.72,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
  material.map.wrapS=THREE.RepeatWrapping;
  return mountMesh(held,b,material,'SignatureSodanBellBand');
}
// The bell's band: rings, some closed and some broken, linked by short
// strokes, between two cut lines just above the lip. Shared by the skin
// (as darker cuts) and the mask its light uses.
function bellBand(g,w,h,ink){
  const y0=h*(1-.15),y1=h*(1-.075);
  g.strokeStyle=ink;g.lineWidth=1.6;
  for(const y of [y0-3,y1+3]){g.beginPath();g.moveTo(0,y);g.lineTo(w,y);g.stroke();}
  const count=11,ym=(y0+y1)/2,r=(y1-y0)*.38;
  for(let i=0;i<count;i++){
    const x=(i+.5)/count*w,open=i%3===1;
    g.beginPath();g.arc(x,ym,r,open?.6:0,open?Math.PI*2-.6:Math.PI*2);g.stroke();
    // A link to the next ring, broken once on each turn of the bell.
    if(i%4!==3){g.beginPath();g.moveTo(x+r+1.5,ym);g.lineTo(x+w/count-r-1.5,ym);g.stroke();}
  }
}
function bellTexture(){
  return brushTexture('bellSkin',256,128,(g,w,h)=>{
    // Old matte brass, darker toward the shoulder where hands and smoke reached.
    const grad=g.createLinearGradient(0,0,0,h);
    grad.addColorStop(0,'#3e3221');grad.addColorStop(.55,'#6b5432');grad.addColorStop(.86,'#866a3e');grad.addColorStop(1,'#a3854f');
    g.fillStyle=grad;g.fillRect(0,0,w,h);
    // Mottled patina, a few green-brown blooms.
    let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
    for(let i=0;i<70;i++){
      const x=rnd()*w,y=rnd()*h*.8,r=3+rnd()*14;
      g.fillStyle=rnd()<.3?'rgba(70,82,58,.22)':'rgba(30,22,14,.20)';
      g.beginPath();g.ellipse(x,y,r*1.6,r,0,0,Math.PI*2);g.fill();
    }
    bellBand(g,w,h,'rgba(28,20,12,.85)');
  });
}
function bellMask(){
  const t=brushTexture('bellMask',256,128,(g,w,h)=>{g.fillStyle='#000';g.fillRect(0,0,w,h);bellBand(g,w,h,'#fff');});
  t.wrapS=THREE.RepeatWrapping;
  return t;
}

function dressSodan(scene,m){
  const hand=scene.getObjectByName('hand_r');
  if(hand){
    // Dark red thread wound three times round the casting wrist, just past
    // the sleeve's edge, and a small brass disc on a short tie. The loops
    // follow the wrist's own section (read from the skin bound to the hand)
    // with a little play, so they ride on the skin and never sink into it
    // as the wrist bends.
    const thread=new Builder(),fit=wristFit(scene,hand);
    for(const [y,tilt,grow] of [[.009,.10,0],[.0135,-.06,.0006],[.018,.08,.0002]]){
      const pts=[];
      for(let k=0;k<24;k++){
        const t=k/24*Math.PI*2,r=fit.radius(t)+grow;
        pts.push([fit.cx+Math.cos(t)*r,y+Math.sin(t)*tilt*.02,fit.cz+Math.sin(t)*r,.0013]);
      }
      thread.tube(pts,4,()=>tone.thread,{closed:true});
    }
    // The knot and the disc's tie sit on the outer (little-finger) side.
    const side=Math.PI,knotR=fit.radius(side)+.0016;
    thread.knot([fit.cx+Math.cos(side)*knotR,.0135,fit.cz],.0065,tone.thread);
    m.wrist=fit;
    mountMesh(hand,thread,materials.matte,'SignatureSodanBracelet');
    const pivot=mountPivot(hand,'SignatureSodanDiscSwing',[fit.cx+Math.cos(side)*(knotR+.0015),.0125,fit.cz],[0,-1,0],.02);
    const tie=new Builder(),disc=new Builder();
    tie.tube([[0,0,0,.0009],[0,-.008,0,.0009]],4,()=>tone.thread);
    disc.disc([0,-.0145,0],[1,0,0],.0062,.0014,tone.brass);
    mountMesh(pivot,tie,materials.matte,'SignatureSodanDiscTie');
    m.disc=mountMesh(pivot,disc,materials.metal,'SignatureSodanDisc');
  }
  // The talisman is held between the index and middle fingers, out past
  // their tips, instead of through the palm (R1 finding: the source card is
  // centred on PaperCast, inside the hand). Paper is a fixed child of the
  // cast socket (only its scale is animated), so the card moves alone; the
  // cast socket and every launch contract stay where they were.
  const paper=scene.getObjectByName('Paper');
  if(paper&&paper.parent?.name==='PaperCast'){
    paper.position.set(...paperHold.position);paper.quaternion.set(...paperHold.quaternion);
  }
  const held=scene.getObjectByName('Held'),tassel=scene.getObjectByName('BellTassel');
  if(held){
    // The bell's own skin, re-dressed: old matte brass darkened by handling
    // and age, and at its mouth a carved band of broken and linked rings
    // (the boundary the bell calls across). A thin shell over the GLB bell.
    m.bellBand=bellShell(scene,held);
  }
  if(tassel){
    const pivot=mountPivot(tassel,'SignatureSodanTasselSwing',[0,0,0],[0,-1,0],.05,'bell.tassel');
    const red=new Builder();
    red.tube([[0,.002,0,.0011],[0,-.010,0,.0011]],4,()=>tone.red);
    red.tassel([0,-.012,0],.040,.008,tone.red);
    mountMesh(pivot,red,materials.matte,'SignatureSodanTasselCord');
  }
}

// ---------------------------------------------------------------------------
// LOOKS — the visual extension system (WORLD_3D_SIGNATURE_ARMS_R2_PLAN §6).
//
// A look is presentation data only: which small pieces hang at which of a
// companion's attach slots (adding to, or standing in for, the default
// piece there), which inlay layers are drawn, and how the art's light is
// tinted and timed (vfx). Keys are visual ids ('seolo.homeward'), never
// game item or effect ids: the equipment rework will map items onto them in
// one place (lookFor) without touching this file. No look changes a socket,
// HPX, launch, cost, damage or any rule, and none is chosen by the shipped
// game yet: every actor wears 'base' unless a caller asks otherwise.
//
// Slots are the dressed model's own mount points (bone + local offset); at
// most one piece per slot, and only that companion's slots.

export const lookSlots={
  seolo:{'bow.grip':'Bow','bow.upper':'Bow'},
  damheo:{'staff.crown':'Held','gourd.neck':'Gourd'},
  hwigyeom:{'hilt.pommel':'Sword','blade.inlay':'Sword'},
  sodan:{'bell.tassel':'BellTassel','wrist.charm':'hand_r'},
};
// Piece builders: each returns {at,rest,length,parts:[[name,builder,material]]}
// in its slot bone's space. Geometry is built once per piece and shared.
const pieceBuilders={
  // A second tie on the upper limb: a bone tag and one long pale feather,
  // the mark of a road walked home before (설오).
  'homeward-tie':anchors=>{
    const cord=new Builder(),tag=new Builder();
    cord.tube([[0,0,0,.0010],[0,-.010,0,.0010],[0,-.016,0,.0010]],4,()=>tone.red);
    cord.knot([0,-.020,0],.008,tone.redDark);
    feather(cord,[0,-.026,.001],.058,.0062,tone.featherPale,tone.feather,.25);
    tag.band(0,0,-.040,-.024,.0042,.0016,tone.horn,8);
    return {at:anchors['bow.upper'],rest:[0,-1,0],length:.06,parts:[['SignatureLookHomewardCord',cord,'matte'],['SignatureLookHomewardTag',tag,'matte']]};
  },
  // A cinnabar talisman strip tied under the crown with hemp: the staff's
  // dao carried in a seal (담허).
  'storm-talisman':()=>{
    const cord=new Builder(),strip=new Builder();
    cord.tube([[0,0,0,.0011],[.001,-.012,0,.0011],[0,-.020,0,.0011]],4,()=>tone.hempDark);
    cord.knot([0,-.023,0],.007,tone.hemp);
    // A narrow folded paper strip, a little curled.
    for(let j=0;j<=10;j++){
      const t=j/10,y=-.027-.062*t,curl=.004*Math.sin(t*2.2);
      for(const i of [0,1])strip.vertex(new THREE.Vector3((i-.5)*.016,y,curl),new THREE.Vector3(0,0,1),[1,1,1],i,1-t);
    }
    for(let j=0;j<10;j++){const a=j*2;strip.index.push(a,a+2,a+1,a+1,a+2,a+3);}
    return {at:[.062,.468,.010],rest:[0,-1,0],length:.07,parts:[['SignatureLookStormCord',cord,'matte'],['SignatureLookStormStrip',strip,'talisman']]};
  },
  // A longer pommel cord with a small dark-bronze plaque (패찰) and a long
  // tassel, in place of the plain knot (휘겸).
  'polestar-plaque':()=>{
    const cord=new Builder(),plaque=new Builder();
    cord.tube([[0,0,0,.0013],[0,-.012,.002,.0013],[0,-.020,0,.0013]],4,()=>tone.redDark);
    cord.knot([0,-.026,0],.011,tone.red.map(v=>v*.8));
    plaque.band(0,0,-.052,-.034,.0085,.0022,tone.bronze,10);
    plaque.band(0,0,-.0445,-.0415,.0089,.0026,tone.brassWorn,10);
    cord.tassel([0,-.056,0],.050,.008,tone.redDark);
    return {at:[0,-.108,0],rest:[0,-1,0],length:.10,parts:[['SignatureLookPolestarCord',cord,'matte'],['SignatureLookPolestarPlaque',plaque,'metal']]};
  },
  // The bell's tassel with a small bronze spirit plaque (영패) under it (소단).
  'soul-plaque':()=>{
    const red=new Builder(),plaque=new Builder();
    // Hangs out of the bell's mouth: cord, the plaque just under the lip, the tassel below.
    red.tube([[0,.002,0,.0011],[0,-.020,0,.0011],[0,-.036,0,.0011]],4,()=>tone.red);
    plaque.disc([0,-.046,0],[0,0,1],.0100,.0022,tone.bronze,14);
    plaque.disc([0,-.046,0],[0,0,1],.0042,.0026,tone.brassWorn,10);
    red.tassel([0,-.058,0],.040,.008,tone.red);
    return {at:[0,0,0],rest:[0,-1,0],length:.09,parts:[['SignatureLookSoulCord',red,'matte'],['SignatureLookSoulPlaque',plaque,'metal']]};
  },
};

export const signatureLooks={
  'seolo.base':{kind:'seolo',pieces:{},vfx:{}},
  // 귀로의 깃: a second tie with a feather; the drop arts' breeze runs greener
  // and the feathers keep lifting a moment after the arrow leaves.
  'seolo.homeward':{kind:'seolo',pieces:{'bow.upper':'homeward-tie'},
    vfx:{breeze:'#b9d3bf',breezeWidth:1.25,windLinger:1.8,kick:1.25}},
  'damheo.base':{kind:'damheo',pieces:{},vfx:{}},
  // 낙뢰 부적끈: a talisman strip under the crown; the staff's grain runs a
  // colder storm-white that ticks like distant lightning.
  'damheo.storm':{kind:'damheo',pieces:{'staff.crown':'storm-talisman'},
    vfx:{grain:'#c9d3e4',grainTick:1,talisman:'#d4532e'}},
  'hwigyeom.base':{kind:'hwigyeom',pieces:{},layers:[],vfx:{}},
  // 북극성 패찰: extra gold points by the Dipper, a pommel plaque; the stars
  // wake silver-gold and keep a longer afterglow.
  'hwigyeom.polestar':{kind:'hwigyeom',pieces:{'hilt.pommel':'polestar-plaque'},layers:['polestar'],
    vfx:{inlayGlow:'#f1e4bf',afterglow:.75}},
  'sodan.base':{kind:'sodan',pieces:{},vfx:{}},
  // 영패: a bronze spirit plaque under the bell's tassel; the bell rites'
  // light runs paler and the summoning thread warmer.
  'sodan.soulplaque':{kind:'sodan',pieces:{'bell.tassel':'soul-plaque'},
    vfx:{bell:'#cdbde9',bellGain:1.25,palm:'#b9a6d4'}},
};
/** The look an actor wears: a known look of its own kind, else its base. */
export function resolveLook(kind,key){
  const look=key&&signatureLooks[key];
  return look&&look.kind===kind?key:`${kind}.base`;
}

const pieceCache=new Map();
function pieceFor(id,anchors){
  const key=id+(anchors?JSON.stringify(anchors[Object.keys(anchors)[0]]??''):'');
  if(pieceCache.has(key))return pieceCache.get(key);
  const built=pieceBuilders[id]?.(anchors??{});
  if(!built||!built.at)return null;
  built.parts=built.parts.map(([name,builder,material])=>[name,builder.geometry(),material]);
  pieceCache.set(key,built);
  return built;
}
let talismanMaterial;
function lookMaterial(kind){
  if(kind==='talisman')return talismanMaterial??=new THREE.MeshStandardMaterial({name:'Signature arms · talisman strip',
    map:talismanTexture(),transparent:true,alphaTest:.3,side:THREE.DoubleSide,roughness:.95,metalness:0});
  return sharedMaterials()[kind];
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
  gl_FragColor=sRGBTransferEOTF(gl_FragColor);
  #include <colorspace_fragment>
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
  gl_FragColor=sRGBTransferEOTF(gl_FragColor);
  #include <colorspace_fragment>
}`;

// Cinnabar strokes on paper (seal slip, talisman strip) take the art's light.
function inkGlowMaterial(map){
  return new THREE.ShaderMaterial({uniforms:{uMask:{value:map},uAlpha:{value:0},uTime:{value:0},
    uFlow:{value:1},uColor:{value:new THREE.Color('#d9773e')}},vertexShader:glowVertex.replace('uniform float uLift;','const float uLift=0.;'),
    fragmentShader:carveGlowFragment.replace('float m=texture2D(uMask,vUv).g;','vec4 t=texture2D(uMask,vUv);float m=clamp((t.r-t.g)*4.5,0.,1.)*t.a;'),
    transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,
    polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6});
}

// The star inlay wakes point by point from the guard toward the tip (uFlow
// along uv.y); stars brighter than the lines. In the blood stance a slow
// dark-red pulse runs down it instead of a steady light.
const inlayGlowFragment=`
precision highp float;
uniform sampler2D uMask;
uniform float uAlpha,uTime,uFlow,uPulse;
uniform vec3 uColor;
varying vec2 vUv;
float lit(vec2 uv){vec4 t=texture2D(uMask,uv);return t.a*smoothstep(.3,.75,max(t.r,max(t.g,t.b)));}
void main(){
  // The inlay itself, and a soft halo a few texels round it (the lines
  // are fine: the light has to breathe off them to be read at arm's length).
  float m=lit(vUv),halo=0.;
  for(int i=0;i<8;i++){
    float a=float(i)*.785;
    halo+=lit(vUv+vec2(cos(a)*5./48.,sin(a)*7./2400.))+lit(vUv+vec2(cos(a)*10./48.,sin(a)*14./2400.))*.6;
  }
  m=max(m,halo/12.8*1.6);
  float reach=1.-smoothstep(uFlow-.06,uFlow+.01,vUv.y);
  float pulse=mix(1.,.35+.65*pow(.5+.5*sin(uTime*3.2-vUv.y*14.),3.),uPulse);
  float a=uAlpha*m*reach*pulse;
  if(a<.004)discard;
  gl_FragColor=vec4(uColor*a,1.);
  gl_FragColor=sRGBTransferEOTF(gl_FragColor);
  #include <colorspace_fragment>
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
  gl_FragColor=sRGBTransferEOTF(gl_FragColor);
  #include <colorspace_fragment>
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
  gl_FragColor=sRGBTransferEOTF(gl_FragColor);
  #include <colorspace_fragment>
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
const gourdArts={M06:'fire',M13:'wind',M02:'ice',M04:'thunder',M05:'sky'};
const gourdTint={fire:'#d9773e',wind:'#c9d6cf',ice:'#bcd9e3',thunder:'#c6bdf0',sky:'#dcd6ff'};
const staffArts=new Set(['M01','M03','M11','M12','M14','M15']);
const stakeArts=new Set(['M07','M08','M09','M10','M99']);
const sodanBranch={palm:'#a99bc2',paper:'#c4472f',bell:'#b9addb'};

const smooth=(v,goal,dt,rise,fall)=>v+(goal-v)*Math.min(1,dt/(goal>v?rise:fall));

export class SignatureArms{
  constructor(entry,look=null){
    this.entry=entry;this.kind=entry.kind;
    this.look={key:null,vfx:{}};this.worn=[];
    const rig=entry.rig;
    this.swings=[];
    rig.traverse(node=>{
      const swing=node.userData.signatureSwing;
      if(!swing)return;
      this.swings.push({pivot:node,rest:new THREE.Vector3().fromArray(swing.rest),length:swing.length,
        bob:null,velocity:new THREE.Vector3(),anchor:new THREE.Vector3()});
    });
    this.parts=[];this.light=0;this.flash=0;this.wind=0;this.release=0;this.charging=false;this.pending=0;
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
      // 곡사 in first person: the arrow runs along the line of sight, so the
      // wind is read on the bow itself, along the upper limb's inlay, and in
      // the feathers that lift and stream.
      const limb=rig.userData.signatureAnchors?.['bow.limb'],bow=piece('Bow');
      if(limb&&bow){
        this.bowWind=new Thread(bow,'#c6d4d2',.007);
        this.bowWindLine=limb.map(p=>new THREE.Vector3(...p));
      }
    }else if(this.kind==='damheo'){
      const held=piece('Held');
      if(held){
        // The grain that carries a staff art up the shaft into the coil's eye.
        const line=[...staffShaftLine.filter(p=>p[1]>.12),...staffHeadLine()];
        const grain=new Builder().tube(line.map(p=>[p[0],p[1],p[2],.0016]),3,()=>[1,1,1],{caps:false});
        this.grain=new THREE.Mesh(grain.geometry(),glowMaterial('#d8d2c0',{lift:.017,grain:20}));
        this.grain.name='SignatureDamheoGrain';this.grain.visible=false;this.grain.renderOrder=4;this.grain.frustumCulled=false;
        held.add(this.grain);
      }
      const seal=piece('SignatureDamheoGourdSeal');
      // The seal's own cinnabar strokes take the gourd's heat, cold or spark.
      this.sealGlow=seal&&overlay(seal,inkGlowMaterial(seal.material.map),'SignatureDamheoSealGlow');
      this.collarGlow=overlay(piece('SignatureDamheoGourdCollar'),glowMaterial('#d9773e',{grain:4}),'SignatureDamheoCollarGlow');
      this.ringGlow=overlay(piece('SignatureDamheoStakeRing'),glowMaterial('#a7773c',{grain:4}),'SignatureDamheoStakeGlow');
    }else if(this.kind==='hwigyeom'){
      const inlaid=piece('SignatureHwigyeomInlay');
      if(inlaid){
        const material=new THREE.ShaderMaterial({uniforms:{uMask:{value:inlaid.material.map},uAlpha:{value:0},uTime:{value:0},
          uFlow:{value:0},uPulse:{value:0},uColor:{value:new THREE.Color('#e8eeee')}},
          vertexShader:glowVertex.replace('uniform float uLift;','const float uLift=0.;'),fragmentShader:inlayGlowFragment,
          transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,
          polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4});
        this.inlayGlow=overlay(inlaid,material,'SignatureHwigyeomInlayGlow');
      }
    }else if(this.kind==='sodan'){
      this.thread=new Thread(entry.root.parent??entry.root,'#a99bc2',.0055);
      this.discGlow=overlay(piece('SignatureSodanDisc'),glowMaterial('#a9e2da',{grain:3}),'SignatureSodanDiscGlow');
      const bell=piece('SignatureSodanBellBand');
      this.bellGlow=bell&&overlay(bell,new THREE.ShaderMaterial({uniforms:{uMask:{value:bellMask()},uAlpha:{value:0},uTime:{value:0},
        uFlow:{value:1},uColor:{value:new THREE.Color('#b9addb')}},vertexShader:glowVertex.replace('uniform float uLift;','const float uLift=0.;'),
        fragmentShader:carveGlowFragment,transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,
        polygonOffset:true,polygonOffsetFactor:-3,polygonOffsetUnits:-3}),'SignatureSodanBellGlow');
      this.wrist=piece('hand_r');this.disc=piece('SignatureSodanDisc');
      this.fingers={palm:piece('middle_01_r'),paper:piece('index_02_r')};
      this.targets={palm:piece('SpiritPalm'),paper:piece('Paper'),bell:piece('BellLip'),ward:piece('BellLip')};
    }
    this.v1=new THREE.Vector3();this.v2=new THREE.Vector3();this.v3=new THREE.Vector3();this.q=new THREE.Quaternion();
    this.points=[new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3(),new THREE.Vector3()];
    this.setLook(look);
  }

  /** Wear a look (signatureLooks key). Unknown, foreign or empty → base. */
  setLook(key){
    const resolved=resolveLook(this.kind,key);
    if(resolved===this.look.key)return resolved;
    this.clearLook();
    const look=signatureLooks[resolved],rig=this.entry.rig,slots=lookSlots[this.kind]??{};
    const anchors=rig.userData.signatureAnchors??{};
    for(const [slot,id] of Object.entries(look.pieces??{})){
      const bone=slots[slot]&&rig.getObjectByName(slots[slot]);
      const piece=bone&&pieceFor(id,anchors);
      if(!piece)continue;
      // The default piece at this slot steps aside for this actor only.
      rig.traverse(node=>{
        if(node.userData.signatureSlot===slot&&node.visible){node.visible=false;this.worn.push({restore:node});}
      });
      const pivot=new THREE.Group();
      pivot.name='SignatureLook:'+slot;pivot.position.set(...piece.at);
      pivot.userData.signatureSlot=slot;pivot.userData.signatureLook=resolved;
      for(const [name,geometry,material] of piece.parts){
        const mesh=new THREE.Mesh(geometry,lookMaterial(material));
        mesh.name=name;applyShadowPolicy(mesh);mesh.userData.signatureArms='lens';
        pivot.add(mesh);
      }
      bone.add(pivot);
      const swing={pivot,rest:new THREE.Vector3(...piece.rest).normalize(),length:piece.length,bob:null,velocity:new THREE.Vector3(),anchor:new THREE.Vector3()};
      this.swings.push(swing);
      this.worn.push({pivot,swing});
      if(id==='storm-talisman'){
        const strip=pivot.getObjectByName('SignatureLookStormStrip');
        this.talismanGlow=overlay(strip,inkGlowMaterial(lookMaterial('talisman').map),'SignatureLookStormGlow');
      }
    }
    if(look.layers?.length){
      const inlaid=rig.getObjectByName('SignatureHwigyeomInlay');
      if(inlaid){
        const original=inlaid.material,material=original.clone();
        material.map=inlayTexture(look.layers);
        inlaid.material=material;
        this.worn.push({inlay:inlaid,original,material});
        if(this.inlayGlow)this.inlayGlow.material.uniforms.uMask.value=material.map;
      }
    }
    this.look={key:resolved,vfx:look.vfx??{}};
    this.entry.shadowPartsChanged=true;
    return resolved;
  }

  clearLook(){
    for(const worn of this.worn.reverse()){
      if(worn.restore)worn.restore.visible=true;
      if(worn.pivot){
        worn.pivot.removeFromParent();
        this.swings.splice(this.swings.indexOf(worn.swing),1);
      }
      if(worn.inlay){
        worn.inlay.material=worn.original;worn.material.dispose();
        if(this.inlayGlow)this.inlayGlow.material.uniforms.uMask.value=worn.original.map;
      }
    }
    this.worn=[];
    if(this.talismanGlow){this.talismanGlow.removeFromParent();this.talismanGlow.material.dispose();this.talismanGlow=null;}
    this.look={key:null,vfx:{}};
  }

  // state: {skill, branch, stance, aiming, power (null when not charging),
  //         cast (a real cast/stroke is playing), firstPerson, arrow (Seolo's
  //         arrow is nocked)}
  update(state,dt,seconds,reduced,shadowOnly=false){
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
    this.step=step;
    this.swing(step,reduced,seconds);
    if(this.kind==='seolo'){
      // Wind lingers after release even when only the shadow is visible.
      const drop=state.branch===2&&(this.light>.01||this.release>0);
      this.wind=smooth(this.wind,drop?.35+.9*this.light:0,this.step,.4,.5*(this.look.vfx.windLinger??1));
    }
    // Pendulums and release state above affect the actual held geometry.
    // Keep the external Sodan thread updating (it is not root-layer culled).
    if(shadowOnly&&this.kind!=='sodan')return;
    const time=reduced?0:seconds*(heavy?.55:1);
    if(this.kind==='seolo')this.seolo(state,time);
    else if(this.kind==='damheo')this.damheo(state,time);
    else if(this.kind==='hwigyeom')this.hwigyeom(state,time);
    else if(this.kind==='sodan')this.sodan(state,time);
  }

  kick(state){
    // The release jolts the hanging pieces once (the bow's recoil, the
    // stroke's sweep); they settle on their own.
    const strength=(this.kind==='seolo'?(state.branch===3?1.4:.9):this.kind==='hwigyeom'?.6:.5)*(this.look.vfx.kick??1);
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
      const rest=this.v2.copy(s.rest).applyQuaternion(this.q).multiplyScalar(.35).addScaledVector(gravity,.65);
      // A breath of wind lifts the hanging pieces (설오's drop arts).
      if(this.wind>0){
        const t=seconds??0,gust=this.wind*(.75+.25*Math.sin(t*2.3+s.length*40));
        rest.x+=Math.cos(t*.35)*gust;rest.z+=Math.sin(t*.35)*gust;rest.y+=.25*gust;
      }
      rest.normalize();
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
    const vfx=this.look.vfx,breezeColor=vfx.breeze??seoloTint[2];
    const drop=branch===2&&(charge>.01||release>0);
    if(this.breeze){
      const on=branch===2&&state.arrow&&charge>.01;
      this.breeze.mesh.visible=on;
      if(on){
        const m=this.breeze.material.uniforms;
        m.uAlpha.value=.55*charge;m.uFlow.value=.25+.85*charge;m.uTime.value=time;m.uCurl.value=.6;
        m.uColor.value.set(breezeColor);
        this.breeze.set(this.breezeLine,0,.006,time);
      }
    }
    if(this.bowWind){
      const on=drop;
      this.bowWind.mesh.visible=on;
      if(on){
        const m=this.bowWind.material.uniforms;
        m.uAlpha.value=Math.min(1,.2+.6*charge)*(1-release)+release*.45;
        m.uFlow.value=release>0?1.1:.2+.9*charge;m.uTime.value=time;m.uCurl.value=.8;
        m.uWidth.value=.007*(vfx.breezeWidth??1);
        m.uColor.value.set(breezeColor);
        this.bowWind.set(this.bowWindLine,0,.004,time);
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
    const heavy=state.stance==='weight',vfx=this.look.vfx;
    if(this.grain){
      const on=staff&&(charge>.01||release>0);
      this.grain.visible=on;
      const u=this.grain.material.uniforms;
      // The breath climbs the grain with the charge and is let go up the coil.
      u.uAlpha.value=(.18+.42*charge)*(heavy?.75:1)*(1-release)+release*.4;
      u.uFlow.value=release>0?1.1:.15+.95*charge;u.uTime.value=time;
      u.uColor.value.set(heavy?'#b7c2c6':vfx.grain??'#d8d2c0');
      // A storm look ticks like far lightning in the grain.
      if(vfx.grainTick)u.uAlpha.value*=Math.sin(time*29)*Math.sin(time*17.3)>.35?1.5:.85;
    }
    if(this.talismanGlow){
      const on=staff&&(charge>.01||release>0);
      this.talismanGlow.visible=on;
      const u=this.talismanGlow.material.uniforms;
      u.uAlpha.value=Math.min(1,charge*.9+release*.6);u.uTime.value=time;u.uFlow.value=1;
      u.uColor.value.set(vfx.talisman??'#d4532e');
    }
    for(const [glow,scale] of [[this.sealGlow,1],[this.collarGlow,.8]]){
      if(!glow)continue;
      const on=!!gourd&&(charge>.01||release>0);
      glow.visible=on;
      if(!on)continue;
      const u=glow.material.uniforms;
      // Fire breathes like an ember, the wind gourd swells and slackens, ice is a slow
      // cold rise, thunder ticks in short broken bursts.
      const flicker=gourd==='fire'?.75+.25*Math.sin(time*3.1)*Math.sin(time*1.7+1)
        :gourd==='wind'?.62+.30*Math.sin(time*2.3)*Math.sin(time*1.1+.7)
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
    if(!this.inlayGlow)return;
    // Only sword qi wakes the stars: from the guard up the blade, ahead of
    // the existing white that climbs the steel (hwigyeom-blade.mjs). The
    // release leaves a short silver afterglow along the whole line.
    const wave=state.wave,charge=this.light,release=this.release,look=this.look.vfx;
    const lit=wave?Math.min(1,.25+charge*1.1)*(1-release)+release*(look.afterglow??.4):0;
    this.inlayGlow.visible=lit>.005;
    const u=this.inlayGlow.material.uniforms;
    const blood=state.stance==='blood';
    u.uAlpha.value=lit*(blood?.9:.8);u.uTime.value=time;
    u.uFlow.value=release>0?1.05:Math.min(1.05,.08+charge*1.05);
    u.uPulse.value=blood?1:0;
    u.uColor.value.set(blood?'#b9473c':look.inlayGlow??'#e8eeee');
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
      // Bracelet disc → between the fingers → the flame or the talisman
      // (R1 passed [start, end, mid], so the thread doubled back).
      const [a,m,b]=this.points,route=this.route??=[a,m,b];
      (this.disc??this.wrist).getWorldPosition(a);
      const finger=tool==='paper'?this.fingers.paper:this.fingers.palm;
      if(finger)finger.getWorldPosition(m);else m.copy(a);
      target.getWorldPosition(b);
      if(!finger)m.lerp(b,.5);
      parent.worldToLocal(a);parent.worldToLocal(m);parent.worldToLocal(b);
      const summon=state.branch===3,vfx=this.look.vfx;
      const u=thread.material.uniforms;
      u.uAlpha.value=Math.min(1,.25+.75*charge)*(1-release)+release*.6;
      u.uFlow.value=release>0?1.1:.2+.9*charge;u.uTime.value=time;u.uCurl.value=summon?1:0;
      u.uColor.value.set(tool==='paper'?sodanBranch.paper:summon?'#aaa5b6':vfx.palm??sodanBranch.palm);
      thread.set(route,.004*(this.entry.root.scale.y||1),summon?.0045:0,time);
    }
    if(this.bellGlow){
      const bell=tool==='bell'||tool==='ward';
      const lit=bell?(charge*.7+release*.6)*(this.look.vfx.bellGain??1):0;
      this.bellGlow.visible=lit>.005;
      const u=this.bellGlow.material.uniforms;
      u.uAlpha.value=lit;u.uTime.value=time;u.uFlow.value=1;
      u.uColor.value.set(tool==='ward'?sodanBranch.ward:this.look.vfx.bell??sodanBranch.bell);
    }
  }

  dispose(){
    this.clearLook();
    this.thread?.dispose();this.breeze?.dispose();this.bowWind?.dispose();
    for(const glow of [this.bandGlow,this.grain,this.sealGlow,this.collarGlow,this.ringGlow,this.inlayGlow,this.discGlow,this.bellGlow,this.tip]){
      if(!glow)continue;
      glow.removeFromParent();glow.material.dispose();
      if(glow===this.grain||glow===this.tip)glow.geometry.dispose();
    }
    for(const s of this.swings)s.pivot.quaternion.identity();
  }
}
