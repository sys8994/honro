// A receipt animates the source instance. Only the settled silhouette is replayed.
import {THREE as T} from '../characters/world-api.mjs';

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

// Batches are allocated on first use. The permanent pool only grows with the
// battle diff. Moving pieces reuse the front of their own buffers every frame.
function pieces(scene){
  const pages=new Map(),dirty=new Set(),pose=new M(),q=new T.Quaternion(),s=new V(),e=new T.Euler();
  const capacity=128;
  function add(kind,p,x,y,z,color,roll=0,yaw=0,tilt=0){
    if(!pages.has(kind))pages.set(kind,[]);
    const list=pages.get(kind);
    let mesh=list.at(-1);
    if(!mesh||mesh.count===capacity){
      const shape=kind==='wood'?new T.CylinderGeometry(.39,.53,1,6):
        kind==='board'?new T.BoxGeometry():new T.IcosahedronGeometry(.55);
      const mat=kind==='dust'?new T.MeshBasicMaterial({transparent:true,opacity:.105,depthWrite:false}):
        new T.MeshStandardMaterial({flatShading:true,roughness:1});
      mesh=new T.InstancedMesh(shape,mat,capacity);
      mesh.count=0;mesh.name='scenery-'+kind;mesh.receiveShadow=true;
      list.push(mesh);scene.add(mesh);
    }
    q.setFromEuler(e.set(roll,-yaw,tilt,'YXZ'));
    mesh.setMatrixAt(mesh.count,pose.compose(p,q,s.set(x,y,z)));
    mesh.setColorAt(mesh.count++,color);
    mesh.visible=true;dirty.add(mesh);
  }
  function flush(){
    for(const mesh of dirty){
      mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;
      mesh.computeBoundingSphere();
    }
    dirty.clear();
  }
  function clear(){
    for(const list of pages.values())for(const mesh of list){mesh.visible=false;mesh.count=0;}
  }
  function dispose(){
    for(const list of pages.values())for(const mesh of list){
      mesh.removeFromParent();mesh.geometry.dispose();mesh.material.dispose();mesh.dispose();
    }
    pages.clear();dirty.clear();
  }
  return {add,flush,clear,dispose};
}

export function sceneryMotion(scene,spatial,props,boundaries){
  const field=spatial.scenery,collision=spatial.collision;
  const active=new Map(),settled=new Set(),bits=[],rubble=pieces(scene),moving=pieces(scene);
  let battle,player,eye;
  function paint(r,matrix,open=false){
    if(r.segment)boundaries?.poseSegment(r.id,matrix);
    else props.pose(r.id,matrix,open,r.family==='house');
  }
  function prepare(hit){
    const r=field.lookup(hit.id)??{...hit.point,...hit,scale:1,height:.5,radius:.2};
    const source=props.instance(r.id),random=noise(r.id),p=root(r),family=r.family;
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
    const fall=damage?.fall;
    const split=fall&&Math.hypot(fall.length,fall.rise)<h*.65;
    const duration=fall?1.06+random()*.26+Math.min(.25,h*.026):hit.destroy?
      (r.material==='rock'?.38:.49)+random()*.13:.77+random()*.48;
    return {...hit,r,p,color,h,fall,split,duration,age:0,seed:random(),yaw:fall?.yaw??hit.yaw};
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
    const pool=t===1?rubble:moving;
    const {p,r,color:c,yaw,fall}=a,{family:f,scale:s}=r,random=noise(r.id);
    const pale=new T.Color(0xa48155).lerp(c,.35);
    const shade=()=>c.clone().multiplyScalar(.67+random()*.58);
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
        const reach=Math.hypot(fall.length,fall.rise),drop=clamp((t-.42)/.58);
        const slope=Math.atan2(fall.rise,fall.length),arc=(1-drop*drop)*Math.min(h*.43,1.85);
        const center=at(p,yaw,fall.length*.49,fall.rise*.49+.14+arc);
        pool.add('wood',center,w*.82,reach,w*.88,shade(),0,yaw,1.57-slope-(1-drop)*.71);
        const tip=at(p,yaw,fall.length*.79,fall.rise*.79+.15+arc);
        for(let i=0;i<6;i++){
          const branch=yaw+(i%2?1:-1)*(.58+random()*.92);
          const b=bed(a,5+i,at(tip,branch,.12+.24*random()),p);
          b.y+=.17+arc+.09*random();
          pool.add('wood',b,.06,.52,.058,c,.11,branch,1.42);
          if(!a.charred)pool.add('chip',b,.81,.23,.55,new T.Color(0x35472b).multiplyScalar(.64+random()*.48),.31,branch,.14);
        }
      }
      return;
    }
    if(f==='house'){
      const shed=r.asset==='shed',front=pi/2-r.rotation;
      const timber=new T.Color(shed?0x644736:0x80593b);
      for(let i=-2;i<=2;i++){
        const start=at(at(p,front,1.64*s,(shed?2.44:2.29)*s),front-pi/2,(i*.26-.61)*s);
        const shift=(i+2)*.033*t;
        pool.add('wood',start,.105*s,(.7+random()*.42)*s,.109*s,timber,0,front,1.85+shift);
        const straw=at(start,front,.38*s,-(.07+shift)*s);
        pool.add('board',straw,.085*s,.66*s,.23*s,shade(),.04,front,2.05+.58*t+random()*.25);
      }
    }
    const rock=r.material==='rock',stone=f==='fieldstone',stake=f==='stockade',brush=f==='brush';
    const n=stone?9:rock?6:f==='pottery'?7:brush?10:5;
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
      }else if(f==='pottery'){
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
    if(!destroy){
      const amplitude=f==='foliage'?.89:f==='tree'?.128:f==='brush'?.33:f==='stockade'?.07:0;
      if(amplitude)paint(r,t>=1?null:hinge(p,yaw,amplitude*clamp(j/(f==='tree'?139:47),.14,1)*
        Math.sin(t*(11+a.seed*4))*Math.pow(1-t,2.3)));
    }else if(fall){
      const k=t*t*(.81+t*.19),crush=clamp((k-.54)/.46),reach=Math.hypot(fall.length,fall.rise);
      const pivot=p.clone().addScaledVector(up,.23*r.scale);
      if(a.split){
        paint(r,t<.44?hinge(pivot,yaw,k*.95):new M().makeScale(0,0,0),true);
        return;
      }
      paint(r,hinge(pivot,yaw,(pi/2-Math.atan2(fall.rise,fall.length))*k-rebound,-.09*k,
        1+(clamp(reach/h,.65,1)-1)*crush,1-crush*(.32+.32*(1-reach/h))),true);
    }else if(f==='house'){
      paint(r,hinge(p.clone().addScaledVector(up,h*.72),yaw,t*.115,-t*.085));
    }else if(f==='sack'){
      paint(r,hinge(p,yaw,t*1.19,.113*t,1-.38*t,1-.42*t),true);
    }else{
      const rock=r.material==='rock',k=t*t,fade=1-clamp((t-.26)/.62)*.9999;
      paint(r,hinge(p,yaw,k*(rock?.24:1.38),rock?-.065*k:0,fade,rock?Math.sqrt(fade):fade),true);
    }
  }
  function spray(a,land){
    const {family:f,material,point,color,p,yaw,h,fall}=a;
    const foliage=f==='foliage',tree=f==='tree',rock=material==='rock',heavy=rock||material==='pottery';
    const origin=land?(fall?at(p,yaw,fall.length*.74,fall.rise*.74):p):root(point);
    const random=noise(a.id+(land?'/bed':'/hit')+yaw);
    const distance=origin.distanceTo(eye);
    if(distance>58)return;
    const power=clamp(a.j/126,.21,1)*(['ornament','ceramic'].includes(f)?.35:1);
    const cue=land?fall?'ground':rock?'roll':'leaves':
      fall?'trunk':f==='fieldstone'?f:tree||foliage?'leaves':material;
    const volume=(a.destroy?.46:foliage?.095:.22)*power*clamp(25/Math.max(1,distance),.2,1);
    player?.scenery?.(cue,volume,random());
    const n=Math.round((a.destroy?14:foliage?2:7)*power);
    for(let i=0;i<n&&bits.length<120;i++){
      const leaf=foliage||tree&&i%3!==0,dust=!leaf&&i%3===0;
      const y=yaw+random()*4-2,d=(.42+1.93*random())*(heavy?.66:1);
      const pos=leaf&&!land?at(p,y,random()*h*.18,h*(.37+.55*random())):origin.clone();
      if(dust)pos.y=Math.min(pos.y,p.y+.5);
      const k=(.077+.108*random())*(a.destroy?1.18:.82);
      const c=leaf?new T.Color(tree?0x83934e:0x989456):dust?new T.Color(0xa99a83).lerp(color,.29):color.clone();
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
  function clear(){
    for(const a of active.values())paint(a.r,null);
    for(const id of settled)paint(field.lookup(id),null);
    active.clear();settled.clear();bits.length=0;
    moving.clear();rubble.clear();props.flushMotion();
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
          animate(a,1,0);remains(a);settled.add(hit.id);
          props.flushMotion();rubble.flush();
        }
        continue;
      }
      active.set(hit.id,prepare(hit));
    }
  }
  function update(b,dt,camera,audio){
    bind(b);eye=camera.position;player=audio;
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
      if(t===1&&past>=bounce)active.delete(id);
    }
    props.flushMotion();rubble.flush();fragments(dt);
  }
  return {react,update,stats:()=>({moving:active.size,fragments:bits.length,settled:settled.size}),
    dispose(){clear();moving.dispose();rubble.dispose();}};
}
