import {applyShadowPolicy} from './world3d-shadow.mjs';
// A receipt animates the source instance. Only the settled silhouette is replayed.
import {THREE as T} from '../characters/world-api.mjs';
import {reflectMaterial} from './world3d-renderer.mjs';
import {uploadInstances} from './world3d-instance-upload.mjs';

const V=T.Vector3,M=T.Matrix4,up=new V(0,1,0),pi=Math.PI;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const axis=yaw=>new V(Math.sin(yaw),0,-Math.cos(yaw));
const at=(p,yaw,d,h=0)=>new V(p.x+d*Math.cos(yaw),p.y+h,p.z+d*Math.sin(yaw));
const root=r=>new V(r.x,r.z,r.y);
const tint={rock:0x706453,brush:0x97764b,wood:0x794e2e,pottery:0x995948};
function noise(id){
  let n=71;
  for(const c of id)n=Math.imul(n,31)+c.charCodeAt(0)|0;
  return ()=>((n=Math.imul(n,1664525)+1013904223|0)>>>0)/4294967296;
}
function hinge(p,yaw,a,h=0,length=1,width=1){
  return new M().makeTranslation(p.x,p.y+h,p.z).multiply(new M().makeRotationAxis(axis(yaw),a))
    .scale(new V(width,length,width)).multiply(new M().makeTranslation(-p.x,-p.y,-p.z));
}

// Geometry and materials live for one scene. Static and animated page cursors
// are independent, so clearing the latter never invalidates settled rubble.
export function sceneryPieces(){
  const shapes=new Map(),materials=new Map(),meshes=[];
  function material(soft){
    if(!materials.has(soft))materials.set(soft,soft?
      new T.MeshBasicMaterial({transparent:true,opacity:.105,depthWrite:false}):
      new T.MeshStandardMaterial({flatShading:true,roughness:1}));
    return materials.get(soft);
  }
  let prepared;
  function prepare(renderer,camera,world){
    if(prepared===renderer.info)return;
    prepared=renderer.info;
    // Match the two actual fragment programs, including instancing colour
    // and the battle's light rig. No scene insertion, draw or GPU buffers.
    const sample=new T.InstancedMesh(new T.BufferGeometry(),[material(false),material(true)],1);
    sample.setColorAt(0,new T.Color());
    renderer.compile(sample,camera,world);
    // Three defers reflection (and synchronous driver log queries) until
    // first use. Finish it before any of this frame's draws are queued.
    for(const mat of sample.material)reflectMaterial(renderer,mat);
    sample.geometry.dispose();sample.dispose();
  }
  function page(scene,kind,role){
    const shape=kind==='dust'?'chip':kind;
    if(!shapes.has(shape))shapes.set(shape,shape==='wood'?new T.CylinderGeometry(.39,.53,1,6):
      shape==='board'?new T.BoxGeometry():new T.IcosahedronGeometry(.55));
    const mesh=new T.InstancedMesh(shapes.get(shape),material(kind==='dust'),128);
    mesh.count=0;mesh.name='scenery-'+kind;applyShadowPolicy(mesh,kind==='dust'?'none':role);
    meshes.push(mesh);scene.add(mesh);
    return mesh;
  }
  function batch(scene,solid=false){
    const pages=new Map(),dirty=new Set(),pose=new M(),q=new T.Quaternion(),s=new V(),e=new T.Euler();
    function add(kind,p,x,y,z,color,roll=0,yaw=0,tilt=0){
      // Tiny, transient fragments do not need a full shadow draw. Larger
      // solid remnants use the existing instance pages (no duplicate mesh).
      const role=solid&&Math.max(x,y,z)>=.65&&x+y+z-Math.max(x,y,z)-Math.min(x,y,z)>=.15?'surface':'receiver';
      const key=kind+':'+role;
      if(!pages.has(key))pages.set(key,{list:[],cursor:0});
      const bin=pages.get(key);
      let mesh=bin.list[bin.cursor];
      if(mesh&&mesh.count===mesh.instanceMatrix.count)mesh=bin.list[++bin.cursor];
      if(!mesh)bin.list.push(mesh=page(scene,kind,role));
      q.setFromEuler(e.set(roll,-yaw,tilt,'YXZ'));
      mesh.setMatrixAt(mesh.count,pose.compose(p,q,s.set(x,y,z)));
      mesh.setColorAt(mesh.count++,color);
      mesh.visible=true;dirty.add(mesh);
    }
    function flush(){
      for(const mesh of dirty){
        uploadInstances(mesh);
        mesh.computeBoundingSphere();
      }
      dirty.clear();
    }
    function clear(){
      dirty.clear();
      for(const bin of pages.values()){
        for(let i=0;i<=bin.cursor;i++){
          bin.list[i].visible=false;
          bin.list[i].count=0;
        }
        bin.cursor=0;
      }
    }
    return {add,flush,clear};
  }
  function dispose(){
    for(const mesh of meshes){mesh.removeFromParent();mesh.dispose();}
    for(const shape of shapes.values())shape.dispose();
    for(const mat of materials.values())mat.dispose();
    meshes.length=0;shapes.clear();materials.clear();
  }
  return {batch,prepare,dispose};
}

export function sceneryMotion(scene,spatial,props,boundaries){
  const field=spatial.scenery,collision=spatial.collision;
  const active=new Map(),settled=new Set(),bits=[];
  const pieces=sceneryPieces(),rubble=pieces.batch(scene,true),moving=pieces.batch(scene,true);
  let battle,player,eye,marks,crackle=0,inside=false;
  const heat=new Map(),cinders=[];
  const stains=new Set(),flicker=noise('crackle');
  let roomEaves,rafters;
  const room=field.room;
  // The mat follows the same compacted earth that supports HPX. No second floor.
  if(room){
    roomEaves=new T.Group();scene.add(roomEaves);rafters=pieces.batch(roomEaves);
    const m=pieces.batch(scene),a=-room.rotation,s=room.scale;
    function place(x,y){
      const spot=at(at(root(room),a,s*x),a+pi/2,s*y);
      const bed=collision.support(spot.x,spot.z,room.z+.66,f=>f.kind==='ground'||f.kind==='terrainBody');
      spot.y=bed?.z??room.z;
      return spot;
    }
    const straw=new T.Color(0x967343),wood=new T.Color(0x552f1a);
    // Share edge samples. Join tiles only where the contact plane stays
    // straight; keep the stepped weave and the outer lip on uneven earth.
    for(let i=0;i<18;i++){
      const x=-1.45+i*.17,step=.36*s;
      const row=Array.from({length:13},(_,j)=>place(x,-1.16+j*.18));
      for(let j=0;j<12;){
        const rise=row[j+2].y-row[j].y;
        let end=j+2;
        while(end<12&&Math.abs(row[end+1].y-row[j+1].y-rise*(end-j)/2)<1e-6&&
          Math.abs(row[end+2].y-row[end].y-rise)<1e-6)end+=2;
        const center=row[j+1].clone().lerp(row[end-1],.5);
        const length=step+((end-j)/2-1)*Math.hypot(step,rise);
        m.add('board',center.addScaledVector(up,.007),.172*s,.026,length,i%5?straw:wood,-Math.atan2(rise,step),a);
        j=end;
      }
    }
    const corner=place(1.34,-.86);
    m.add('board',corner.addScaledVector(up,.15),.54,.29,.58,wood,.02,a);
    m.add('board',corner.addScaledVector(up,.16),.61,.05,.64,straw,.02,a);
    m.add('wood',corner.addScaledVector(up,.093),.21,.15,.21,new T.Color(0x45312b),0,a);
    m.flush();
  }
  function motion(r,moving){
    if(r.segment)boundaries?.setSegmentMoving?.(r.id,moving);
    else props.setMoving?.(r.id,moving);
  }
  function paint(r,matrix,open=false,replaced=false){
    if(matrix&&active.has(r.id))motion(r,true);
    if(r.segment){
      if(matrix&&field.broken.get(r.id)?.charred&&!stains.has(r.id))stain(r.id,4);
      boundaries?.poseSegment(r.id,matrix);
    }else props.pose(r.id,matrix,open,r.family==='house',!!(matrix&&field.broken.get(r.id)?.charred),replaced);
  }
  function prepare(hit){
    const r=field.lookup(hit.id)??{...hit.point,...hit,scale:1,height:.5,radius:.2};
    const source=props.instance(r.id),random=noise(r.id),p=root(r),family=r.family;
    // What was hung breaks where it lands.
    if(r.drop)p.y-=r.drop;
    const h=source?.size.y||r.height;
    const color=new T.Color(tint[r.material]),part=source?.tiers[0][0];
    const attr=part?.model.geometry.attributes.color;
    if(attr?.count){
      const sample=new T.Color(0,0,0);
      for(let i=0;i<12;i++)sample.add(new T.Color().fromBufferAttribute(attr,Math.floor(attr.count*random())));
      // Textured GLBs carry white AO multipliers, not white stone or wood.
      sample.multiplyScalar(1/12);
      if(Math.max(sample.r,sample.g,sample.b)<.41)color.lerp(sample,.52);
      else color.multiplyScalar(clamp((sample.r+sample.g+sample.b)/3,.78,1));
    }
    if(part?.material.color)color.multiply(part.material.color);
    color.multiplyScalar((.84+random()*.32)*(1+.12*(r.tone??0)));
    const damage=field.broken.get(hit.id);
    const charred=damage?.charred;
    if(charred)color.multiply(new T.Color(.14,.099,.083));
    const fall=damage?.fall;
    const split=fall&&Math.hypot(fall.length,fall.rise)<h*.65;
    const duration=r.drop?Math.sqrt(r.drop/4.9)*.82:fall?1.06+random()*.26+Math.min(.25,h*.026):hit.destroy?
      (r.material==='rock'?.38:.49)+random()*.13:.77+random()*.48;
    return {...hit,r,p,color,h,fall,split,charred,duration,age:0,seed:random(),yaw:fall?.yaw??hit.yaw};
  }
  function bed(a,index,p,origin){
    const spots=a.spots??=[];
    if(spots[index])return spots[index].clone();
    const hit=collision.support(p.x,p.z,origin.y+.54,t=>t.kind!=='prop'&&t.kind!=='water');
    if(hit&&Math.abs(hit.z-origin.y)<.86)p.y=hit.z;
    else p.copy(origin);
    spots[index]=p.clone();
    return p;
  }
  function remains(a,t=1){
    if(['logpile','gallows','shade'].includes(a.r.family))return;
    const pool=t===1?rubble:moving;
    const {p,r,color:c,yaw,fall}=a,{family:f,scale:s}=r,random=noise(r.id);
    const pale=new T.Color(a.charred?0x4a3427:0xa48155).lerp(c,.35);
    const shade=()=>c.clone().multiplyScalar(.67+random()*.58);
    if(fall&&f==='pillar'){
      // What breaks off at the foot stays by it.
      for(let i=0;i<7;i++){
        const k=(.24+random()*.26)*s,b=bed(a,i,at(p,i*.9+random(),(.35+random()*.55)*s),p);
        pool.add('chip',b.addScaledVector(up,k*.2),k,k*.55,k*.8,shade(),random()*.5,random()*6,.2);
      }
      return;
    }
    if(fall){
      const w=.34*s;
      pool.add('wood',at(p,0,0,.11*s),w,.33*s,w,c,0,yaw,.08);
      for(let i=0;i<7;i++){
        const angle=i*.9,d=.105*s;
        pool.add('wood',at(p,angle,d,(.27+random()*.055)*s),.07*s,(.1+.32*random())*s,.095*s,
          i%2?shade():pale,0,angle,-.05-random()*.48);
      }
      pool.add('wood',at(p,0,0,.272*s),w*.81,.045,w*.78,pale,.06,yaw,.08);
      for(let i=0;i<4;i++){
        const b=bed(a,i,at(p,yaw+random()*1.5-.75,random()*fall.length*.75),p);
        pool.add('wood',b.addScaledVector(up,.045),.058,.38+random()*.44,.062,shade(),0,yaw+random(),1.49);
      }
      if(a.split){
        // A sheared top lands separately. Never squash the entire canopy into the stump.
        const reach=Math.hypot(fall.length,fall.rise),drop=clamp((t-.55)/.45);
        const slope=Math.atan2(fall.rise,fall.length),arc=(1-drop*drop)*Math.min(a.h*.43,1.85);
        const center=at(p,yaw,fall.length*.49,fall.rise*.49+.14+arc);
        pool.add('wood',center,w*.82,reach,w*.88,shade(),0,yaw,1.57-slope-(1-drop)*.71);
        const tip=at(p,yaw,fall.length*.79,fall.rise*.79+.15+arc);
        for(let i=0;i<6;i++){
          const branch=yaw+(i%2?1:-1)*(.58+random()*.92);
          const b=bed(a,5+i,at(tip,branch,.12+.24*random(),-arc),p);
          b.y+=.17+arc+.09*random();
          pool.add('wood',b,.06,.52,.058,c,.11,branch,1.42);
          if(!a.charred)pool.add('chip',b,.81,.23,.55,new T.Color(0x35472b).multiplyScalar(.64+random()*.48),.31,branch,.14);
        }
      }
      return;
    }
    if(f==='house'){
      const shed=r.asset==='shed',front=pi/2-r.rotation;
      const roof=r.id===room?.id?rafters:pool;
      if(roof===rafters)rafters.clear();
      const timber=new T.Color(a.charred?0x271e19:shed?0x644736:0x80593b);
      for(let i=-2;i<=2;i++){
        const start=at(at(p,front,1.64*s,(shed?2.44:2.29)*s),front-pi/2,(i*.26-.61)*s);
        const shift=(i+2)*.033*t;
        roof.add('wood',start,.105*s,(.7+random()*.42)*s,.109*s,timber,0,front,1.85+shift);
        const straw=at(start,front,.38*s,-(.07+shift)*s);
        roof.add('board',straw,.085*s,.66*s,.23*s,shade(),.04,front,2.05+.58*t+random()*.25);
      }
      if(roof===rafters)rafters.flush();
    }
    const rock=r.material==='rock',stone=f==='fieldstone'||f==='drystone',stake=f==='stockade',brush=f==='brush';
    const n=stone||f==='hung'?9:rock?6:f==='pottery'?7:f==='oil'?12:brush?10:5;
    const path=r.segment,along=path?Math.atan2(path.b[1]-path.a[1],path.b[0]-path.a[0]):yaw;
    const size=path?.48:clamp(r.radius,.32,.97);
    for(let i=0;i<n;i++){
      const base=f==='house'?at(p,yaw+pi,r.radius):p;
      const b=bed(a,i,at(base,random()*2*pi,size*(.2+random()*.69)),base);
      const k=(.55+random()*.55)*size;
      // The same pieces follow a short ballistic arc, then become static.
      const spread=clamp((t-.17-i/n*.13)/(.83-i/n*.13));
      const carry=1-spread,roll=carry*(1+i%3);
      if(carry){
        b.lerp(base,carry**2);
        b.y+=carry*(Math.min(a.h,2)*(.22+i/n*.64)+spread*(rock?.3:.61));
      }
      if(rock){
        const cap=f==='lamp'&&i===0;
        const height=stone&&i<3?.25:cap?.21:k*.46;
        pool.add(cap?'board':'chip',b.addScaledVector(up,height*.35),cap?.51:k,height,cap?.48:k*.79,
          shade(),random()*.57+roll,random()*6,.12+random()*.31);
      }else if(f==='pottery'||f==='oil'){
        pool.add('chip',b.addScaledVector(up,.035),k*.67,.047,k*.39,shade(),.33+roll,random()*6,.3);
      }else if(f==='logs'||stake||brush){
        const post=i===0&&(stake||brush);
        const w=brush?.037:stake?.129:.126,h=post?.31:brush?.68:.86;
        pool.add('wood',b.addScaledVector(up,post?.12:w*.46),w,h*(.51+random()*.59),w,shade(),roll,along+random(),post?.4:1.54+roll*.25);
      }else if(f!=='sack'){
        pool.add('board',b.addScaledVector(up,.033+i*.009),k*1.12,.044,.14,shade(),.14+roll,along+random(),random()*.27);
      }
    }
  }
  function animate(a,t,rebound){
    const {r,yaw,p,h,fall,j,destroy}=a,f=r.family;
    // Logs that roll and loads that drop are drawn from the battle: rebirth/m1, gimmicks.
    if(destroy&&(f==='logpile'||f==='gallows'))return paint(r,hinge(p,yaw,0,0,1e-4,1e-4),true,true);
    if(!destroy){
      const amplitude=f==='foliage'?.89:f==='tree'?.128:f==='brush'?.33:f==='stockade'?.07:0;
      if(amplitude)paint(r,t>=1?null:hinge(p,yaw,amplitude*clamp(j/(f==='tree'?139:47),.14,1)*
        Math.sin(t*(11+a.seed*4))*Math.pow(1-t,2.3)));
    }else if(fall){
      const k=t*t*(.81+t*.19),crush=clamp((k-.54)/.46),reach=Math.hypot(fall.length,fall.rise);
      const pivot=p.clone().addScaledVector(up,.23*r.scale);
      if(a.split){
        paint(r,t<.57?hinge(pivot,yaw,k*1.72):null,true,t>=.57);
        return;
      }
      paint(r,hinge(pivot,yaw,(pi/2-Math.atan2(fall.rise,fall.length))*k-rebound,-.09*k,
        1+(clamp(reach/h,.65,1)-1)*crush,1-crush*(.32+.32*(1-reach/h))),true);
    }else if(f==='house'){
      paint(r,hinge(p.clone().addScaledVector(up,h*.72),yaw,t*.115,-t*.085));
    }else if(f==='shade'){
      paint(r,hinge(p,yaw,0,.5*t,1+.25*t,1-t*.999),true,t===1);
    }else if(f==='hung'){
      const down=Math.min(1,t/.86);
      paint(r,hinge(p,yaw,.05*down,-r.drop*down*down),true,t===1);
    }else if(f==='sack'){
      paint(r,hinge(p,yaw,t*1.19,.113*t,1-.38*t,1-.42*t),true);
    }else{
      const rock=r.material==='rock',k=t*t,fade=1-clamp((t-.26)/.62)*.9999;
      paint(r,hinge(p,yaw,k*(rock?.24:1.38),rock?-.065*k:0,fade,rock?Math.sqrt(fade):fade),true,t===1);
    }
  }
  function scatterCinders(a,land,origin){
    if(!a.hot||!a.destroy||a.family==='house')return;
    if(cinders.length>=12)cinders.shift();
    cinders.push({at:origin.clone().addScaledVector(up,land?.26:.28*a.r.scale),
      age:0,phase:a.seed*6.28,land});
  }
  function spray(a,land){
    const {family:f,material,point,color,p,yaw,h,fall}=a;
    if(f==='shade')return a.destroy&&!land&&wash(a.r);
    const foliage=f==='foliage',tree=f==='tree',rock=material==='rock',heavy=rock||material==='pottery';
    const origin=land?(fall?at(p,yaw,fall.length*.74,fall.rise*.74):p):root(point);
    const random=noise(a.id+(land?'/bed':'/hit')+yaw);
    const distance=origin.distanceTo(eye);
    if(distance>58)return;
    if(land)scatterCinders(a,true,origin);
    const power=clamp(a.j/126,.21,1)*(['ornament','ceramic'].includes(f)?.35:1);
    const cue=land?fall?'ground':rock?'roll':'leaves':
      fall?'trunk':f==='fieldstone'||f==='drystone'?'fieldstone':tree||foliage?'leaves':material;
    const volume=(a.destroy?.46:foliage?.095:.22)*power*clamp(25/Math.max(1,distance),.2,1);
    player?.scenery?.(cue,volume,random());
    const n=Math.round((a.destroy?14:foliage?2:7)*power);
    for(let i=0;i<n&&bits.length<120;i++){
      const leaf=foliage||tree&&i%3!==0,dust=!leaf&&i%3===0;
      const y=yaw+random()*4-2,d=(.42+1.93*random())*(heavy?.66:1);
      const pos=leaf&&!land?at(p,y,random()*h*.18,h*(.37+.55*random())):origin.clone();
      if(dust)pos.y=Math.min(pos.y,p.y+.5);
      const k=(.077+.108*random())*(a.destroy?1.18:.82);
      const c=leaf?new T.Color(a.charred?0x554739:tree?0x83934e:0x989456):dust?new T.Color(0xa99a83).lerp(color,.29):color.clone();
      bits.push({pos,c:c.multiplyScalar(.69+.63*random()),y,d,k,leaf,dust,heavy,
        kind:dust?'dust':leaf||!heavy?'board':'chip',age:0,
        vz:land?.7+random():1+2*random(),life:leaf?1.05+random()*.7:dust?.66+random()*.36:.49+random()*.29,
        floor:land?origin.y:p.y});
    }
  }
  function fragments(dt){
    for(let i=bits.length-1;i>=0;i--){
      const b=bits[i],{pos,y,d,k,leaf,dust,life}=b,t=b.age+=dt,u=t/life;
      if(u>=1){bits.splice(i,1);continue;}
      const h=dust?t*.52:leaf?.19*Math.sin(t*9+y)-1.7*t*t:b.vz*t-(b.heavy?6:5)*t*t;
      const p=at(pos,y+(leaf?.7*Math.sin(t*7):0),d*(dust?.45:1)*t/(1+t),h);
      if(p.y<b.floor)p.y=b.floor+.02+Math.abs(Math.sin(t*16))*.056*(1-u);
      const size=(dust?(.18+u*.83):k)*clamp((1-u)*3);
      moving.add(b.kind,p,size,dust?size*.62:leaf?size*.086:b.heavy?size*.64:size*.23,
        dust?size:leaf?size*.51:b.heavy?size*.75:size*.29,b.c,t*8+y,y,t*11);
    }
    moving.flush();
  }
  function stain(id,stage){
    const r=field.lookup(id);
    if(r?.segment)boundaries?.scorchSegment(id,stage);
    else if(r)props.scorch(id,stage?r.family:null);
    if(stage)stains.add(id);
    else stains.delete(id);
  }
  // Render-time easing only. Round state owns the fire and the lasting mark.
  function cool(b,dt){
    if(marks!==b.sceneryScorches){
      marks=b.sceneryScorches;
      for(const id of marks??[])if(!stains.has(id))stain(id,4);
    }
    for(let i=cinders.length-1;i>=0;i--)if((cinders[i].age+=dt)>=1.18)cinders.splice(i,1);
    for(const v of heat.values())v.live=false;
    for(const f of b.fires??[]){
      let v=heat.get(f.id);
      if(!v||!v.level){
        v={...f,shown:f.level,cool:1};
        heat.set(f.id,v);
      }
      v.live=true;
      if(f.scorched&&!stains.has(f.id))stain(f.id,4);
      if(!stains.has(f.id))boundaries?.scorchSegment(f.id,f.level);
      if(f.level!==v.level){
        v.cool=f.level<v.level?0:1;
        v.level=f.level;
      }
    }
    let gain=0,seed=0;
    for(const [id,v] of heat){
      if(!v.live&&v.level){
        if(!stains.has(id))boundaries?.scorchSegment(id,0);
        if(field.broken.has(id)){heat.delete(id);continue;}
        v.level=v.cool=0;
        const g=.29*clamp((46-root(v).distanceTo(eye))/29);
        if(g>gain){gain=g;seed=v.seed;}
      }
      v.shown+=clamp(v.level-v.shown,-dt*5.3,dt*4);
      v.cool=Math.min(1,v.cool+dt*.92);
      if(!v.live&&v.cool>=1)heat.delete(id);
    }
    if(gain>.04&&dt)player?.scenery?.('quench',gain,seed);
  }
  // A likeness goes the way ink goes in water.
  function wash(r){
    const random=noise(r.id+'/wash');
    for(let i=0;i<16&&bits.length<120;i++){
      const y=random()*2*pi,out=(r.radius??.6)*(.3+random());
      bits.push({pos:new T.Vector3(r.x+Math.cos(y)*out,r.z+random()*2.4,r.y+Math.sin(y)*out),
        c:new T.Color(0xdfe5e3).multiplyScalar(.82+.2*random()),y,d:.5+random(),k:.4,leaf:false,dust:true,heavy:false,
        kind:'dust',age:0,vz:.6,life:.9+random()*.9,floor:r.z-1});
    }
  }
  // What the chapter has put up or taken away is simply there, or not.
  const shown=new Map();
  function dress(){
    let changed=false;
    const live=shown.size>0;
    for(const row of field.staged){
      const {id}=row,off=field.absent.has(id);
      if((shown.get(id)??false)===off&&live)continue;
      if(live&&off&&id.startsWith('shade-')&&!active.has(id))wash(row);
      shown.set(id,off);props.pose(id,null,false,false,false,off);changed=true;
    }
    if(changed)props.flushMotion();
  }
  function clear(){
    shown.clear();
    for(const {id} of field.staged)props.pose(id,null);
    for(const a of active.values()){paint(a.r,null);motion(a.r,false);}
    for(const id of settled)paint(field.lookup(id),null);
    for(const id of stains)stain(id,0);
    for(const id of heat.keys())boundaries?.scorchSegment(id,0);
    heat.clear();cinders.length=0;marks=undefined;inside=false;crackle=0;
    active.clear();settled.clear();bits.length=0;
    moving.clear();rubble.clear();rafters?.clear();props.flushMotion();
  }
  function bind(b){
    if(battle===b)return;
    clear();battle=b;
    for(const {id,yaw} of b.sceneryDamage??[]){
      const row=field.lookup(id);
      if(!row||!field.broken.has(id))continue;
      const a=prepare({...row,yaw,destroy:true});
      animate(a,1,0);remains(a);settled.add(id);
    }
    props.flushMotion();rubble.flush();
  }
  function react(b,hits){
    if(!b)return;
    if(battle!==b)bind(b);
    for(const hit of hits){
      if((settled.has(hit.id)&&hit.family!=='house')||active.get(hit.id)?.destroy)continue;
      if(eye&&root(hit.point).distanceTo(eye)>58){
        if(hit.destroy){
          active.delete(hit.id);
          const a=prepare(hit);
          scatterCinders(a,false,a.p);
          animate(a,1,0);motion(a.r,false);remains(a);settled.add(hit.id);
          props.flushMotion();rubble.flush();
        }
        continue;
      }
      const a=prepare(hit);
      scatterCinders(a,false,a.p);
      active.set(hit.id,a);
    }
  }
  function update(b,dt,camera,audio){
    bind(b);dress();eye=camera.position;player=audio;
    if(room){
      const c=Math.cos(room.rotation),s=Math.sin(room.rotation);
      // Separate entry and exit thresholds keep a footstep on the sill stable.
      const extent=inside?1.76:1.54;
      inside=b.units.some(u=>{
        const p=u.hpx?.position;
        if(!p||u.dead||u.eaterCapturedBy||u.hpx.removed||p.z<room.z-.7||p.z>=room.z+2.2*room.scale)return false;
        const x=p.x-room.x,y=p.y-room.y;
        return Math.abs(c*x-s*y)<1.81*room.scale&&Math.abs(s*x+c*y)<extent*room.scale;
      });
      roomEaves.visible=!inside;
      props.revealRoom(room.id,inside);
    }
    if(b.fires?.length||heat.size||cinders.length||marks!==b.sceneryScorches)cool(b,dt);
    if(dt&&b.fires?.length&&(crackle-=dt)<=0){
      let gain=0,phase=0;
      for(const f of b.fires){
        const d=root(f).distanceTo(eye),g=.047*f.level*clamp(22/d)*clamp((48-d)/15);
        if(g>gain){gain=g;phase=f.seed;}
      }
      const beat=flicker();
      if(gain>.04)player?.scenery?.('crackle',gain*(.89+.2*beat),(phase+beat)%1);
      crackle=.38+beat*.51;
    }
    if(!dt||!active.size&&!bits.length)return;
    moving.clear();
    for(const [id,a] of active){
      if(!a.age)spray(a,false);
      a.age+=dt;
      const t=clamp(a.age/a.duration),past=Math.max(0,a.age-a.duration);
      const bounce=a.fall?.19:0;
      animate(a,t,bounce&&past<bounce?.049*Math.sin(pi*past/bounce):0);
      if(a.destroy&&t<1&&t>(a.fall?.41:.24))remains(a,t);
      if(t===1&&a.destroy&&!settled.has(id)){
        remains(a);settled.add(id);
        if(a.fall||a.material==='rock')spray(a,true);
      }
      if(t===1&&past>=bounce){motion(a.r,false);active.delete(id);}
    }
    props.flushMotion();rubble.flush();fragments(dt);
  }
  return {field,prepareFragments:pieces.prepare,react,update,heat,cinders,get inside(){return inside},stats:()=>({heat:heat.size,cinders:cinders.length,inside:!!room&&!!props.instance(room.id)?.inside,moving:active.size,fragments:bits.length,settled:settled.size}),
    dispose(){if(room)props.revealRoom(room.id,false);clear();roomEaves?.removeFromParent();pieces.dispose();}};
}
