// The mountain people's path lamp and the woodcutters' roped stack, built once
// at stage open from the REBIRTH wood, bark and stone already in memory.
import {THREE} from '../../../characters/world-api.mjs';
import {BEARER,pileLayout,pileSeed} from './log-sim.mjs';
import {pileCount} from './pass-rules.mjs';

const V=THREE.Vector3,M=THREE.Matrix4;
export const grain=n=>{const v=Math.sin(n*127.1+31.7)*43758.5453;return v-Math.floor(v);};
// Parts of the shared atlases, [u0,u1] with the grain along v.
export const GREY=[.012,.362],BROWN=[.378,.735];
export const FLAME=1.45;           // flame height above the lamp's foot

export function shell(){
  const position=[],normal=[],uv=[],color=[],index=[];
  const p=new V(),n=new V(),spin=new THREE.Matrix3();
  return {
    vertex(x,y,z,nx,ny,nz,u,v,tone=1){
      position.push(x,y,z);normal.push(nx,ny,nz);uv.push(u,v);
      const c=Math.round(255*Math.min(1,Math.max(0,tone)));color.push(c,c,c,255);
      return position.length/3-1;
    },
    face(...i){index.push(...i);},
    // A board with its length along local y. Corners wander a little.
    board(at,[w,h,d],{strip=GREY,seed=0,tone=1,rough=.012,taper=0,under=.62}={}){
      const c=[],along=.5*h,off=grain(seed+3.3),span=strip[1]-strip[0];
      for(let i=0;i<8;i++){
        const sx=i&1?1:-1,sy=i&2?1:-1,sz=i&4?1:-1,k=1-(sy>0?taper:0);
        c.push([sx*w/2*k+(grain(seed+i*1.7)-.5)*rough,sy*h/2+(grain(seed+i*2.9)-.5)*rough*1.6,sz*d/2*k+(grain(seed+i*4.3)-.5)*rough]);
      }
      spin.getNormalMatrix(at);
      for(const [a,b,cc,dd,nx,ny,nz,across] of [[4,5,7,6,0,0,1,w],[1,0,2,3,0,0,-1,w],[5,1,3,7,1,0,0,d],[0,4,6,2,-1,0,0,d],[6,7,3,2,0,1,0,w],[0,1,5,4,0,-1,0,w]]){
        const wide=Math.min(span*.9,.42*across+.02),u0=strip[0]+(span-wide)*grain(seed+nx*5+nz*7+ny*3+9.1),end=ny!==0;
        n.set(nx,ny,nz).applyMatrix3(spin).normalize();
        const shade=tone*(.86+.14*n.y)*(n.y<-.4?under:1);
        const ids=[a,b,cc,dd].map((k,i)=>{
          p.set(...c[k]).applyMatrix4(at);
          return this.vertex(p.x,p.y,p.z,n.x,n.y,n.z,u0+wide*(i===1||i===2?1:0),off+(end?(i>1?.42*d+.02:0):along*(i>1?1:0)),shade);
        });
        index.push(ids[0],ids[1],ids[2],ids[0],ids[2],ids[3]);
      }
    },
    // A round stem through a list of [x,y,z,r]; bark or split wood by strip.
    stem(line,sides,{strip,seed=0,tone=1,turns=1,length=1,caps=null,lump=.05,foot=1}){
      const rows=[];let run=0;
      for(let i=0;i<line.length;i++){
        const [x,y,z,r]=line[i],a=line[Math.max(0,i-1)],b=line[Math.min(line.length-1,i+1)];
        if(i)run+=Math.hypot(x-line[i-1][0],y-line[i-1][1],z-line[i-1][2]);
        const dir=new V(b[0]-a[0],b[1]-a[1],b[2]-a[2]).normalize();
        const side=new V().crossVectors(Math.abs(dir.y)>.8?new V(1,0,0):new V(0,1,0),dir).normalize(),up=new V().crossVectors(dir,side);
        const row=[];
        for(let k=0;k<=sides;k++){
          const angle=k/sides*2*Math.PI,j=k%sides,rr=r*(1+lump*(grain(seed+j*3.7+i*11.3)-.5)*2);
          n.copy(side).multiplyScalar(Math.cos(angle)).addScaledVector(up,Math.sin(angle));
          row.push(this.vertex(x+n.x*rr,y+n.y*rr,z+n.z*rr,n.x,n.y,n.z,
            strip[0]+(strip[1]-strip[0])*((k/sides*turns)%1.0001),run*length+grain(seed),tone*(i===0?foot:1)));
        }
        rows.push({row,dir,x,y,z,r});
      }
      for(let i=1;i<rows.length;i++)for(let k=0;k<sides;k++){
        const a=rows[i-1].row[k],b=rows[i-1].row[k+1],c=rows[i].row[k+1],d=rows[i].row[k];
        index.push(a,b,c,a,c,d);
      }
      if(caps)for(const end of [0,1]){
        const {dir,row}=rows[end?rows.length-1:0],s=end?1:-1,[cu,cv,ru,rv]=caps[end];
        const at=rows[end?rows.length-1:0],lift=at.r*.10;
        // A saw-cut face with a chamfer where the bark ends.
        const rim=[],mid=this.vertex(at.x+dir.x*s*lift,at.y+dir.y*s*lift,at.z+dir.z*s*lift,dir.x*s,dir.y*s,dir.z*s,cu,cv,tone);
        for(let k=0;k<=sides;k++){
          const i=row[k]*3,angle=k/sides*2*Math.PI,q=.90;
          rim.push(this.vertex(at.x+(position[i]-at.x)*q+dir.x*s*lift,at.y+(position[i+1]-at.y)*q+dir.y*s*lift,at.z+(position[i+2]-at.z)*q+dir.z*s*lift,
            dir.x*s,dir.y*s,dir.z*s,cu+Math.cos(angle)*ru,cv+Math.sin(angle)*rv,tone));
        }
        for(let k=0;k<sides;k++){
          if(end)index.push(mid,rim[k],rim[k+1],row[k],row[k+1],rim[k+1],row[k],rim[k+1],rim[k]);
          else index.push(mid,rim[k+1],rim[k],row[k+1],row[k],rim[k],row[k+1],rim[k],rim[k+1]);
        }
      }
    },
    // A copy of a sculpted stone.
    copy(geometry,at,tone=1){
      const P=geometry.getAttribute('position'),N=geometry.getAttribute('normal'),T=geometry.getAttribute('uv'),C=geometry.getAttribute('color');
      spin.getNormalMatrix(at);
      const base=position.length/3,flip=at.determinant()<0;
      for(let i=0;i<P.count;i++){
        p.fromBufferAttribute(P,i).applyMatrix4(at);n.fromBufferAttribute(N,i).applyMatrix3(spin).normalize();
        position.push(p.x,p.y,p.z);normal.push(n.x,n.y,n.z);uv.push(T.getX(i),T.getY(i));
        for(const v of [C?.getX(i)??1,C?.getY(i)??1,C?.getZ(i)??1])color.push(Math.round(255*Math.min(1,v*tone)));color.push(255);
      }
      const I=geometry.index,count=I?.count??P.count;
      for(let i=0;i<count;i+=3){
        const a=base+(I?I.getX(i):i),b=base+(I?I.getX(i+1):i+1),c=base+(I?I.getX(i+2):i+2);
        if(flip)index.push(a,c,b);else index.push(a,b,c);
      }
    },
    build(){
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.Float32BufferAttribute(position,3));
      g.setAttribute('normal',new THREE.Float32BufferAttribute(normal,3));
      g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      g.setAttribute('color',new THREE.BufferAttribute(new Uint8Array(color),4,true));
      g.setIndex(index);
      return g;
    },
  };
}
export const place=(x,y,z,rx=0,ry=0,rz=0,s=1)=>new M().compose(new V(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz,'YXZ')),typeof s==='number'?new V(s,s,s):new V(...s));

export function passMaterials(models){
  const found={};
  for(const levels of models.values())for(const parts of levels)for(const {material} of parts??[])found[material.name]??=material;
  return {bark:found.RB_bark_pine,wood:found.RB_wood_old,stone:found.RB_rock_field,rope:found.RB_thatch_rope};
}

// Stones laid by many hands, a crooked pine post, and a little shingled house
// for the flame, its roof held down with stones as on the mountain cabins.
function lampTier(level,models,mats){
  const stone=shell(),wood=shell(),rope=shell(),extra=[];
  const rock=i=>{const l=models.get('stepstone_v'+(1+i%3));return (l?.[Math.min(level?2:1,l.length-1)]??l?.at(-1))?.[0]?.geometry;};
  const rounds=level<2?[[7,.300,.075,1.0],[6,.262,.185,.95],[6,.215,.295,.86],[5,.165,.395,.76],[4,.105,.490,.66]]:[[5,.27,.10,1.35],[4,.19,.29,1.2],[3,.10,.46,1.0]];
  let k=0;
  if(rock(0))for(const [n,radius,y,size] of rounds)for(let i=0;i<n;i++,k++){
    const a=(i+.5*(k%2)+.35*(grain(k*3.1)-.5))/n*2*Math.PI,s=size*(.62+.22*grain(k*1.9));
    stone.copy(rock(k),place(Math.cos(a)*radius,y,Math.sin(a)*radius,(grain(k*2.3)-.5)*.22,-a+Math.PI/2+(grain(k*5.1)-.5)*.5,(grain(k*7.7)-.5)*.2-.0,[s*.78,s*1.12,s*.70]),.80+.2*grain(k*4.7));
  }
  const lean=t=>[.030*Math.sin(t*2.6)-.012,.026*Math.sin(t*3.9+1)];
  const post=[];
  for(let i=0;i<=(level?3:6);i++){
    const t=i/(level?3:6),[x,z]=lean(t);
    post.push([x,.30+t*.90,z,.079-.016*t+(i===2&&!level?.010:0)]);
  }
  wood.stem(post,level?6:10,{strip:BROWN,seed:4,tone:.92,length:.5,lump:.09});
  const [hx,hz]=lean(1),top=1.20,B=level;
  const board=(...a)=>wood.board(...a);
  // Two crossed bearers under the sill, then the frame.
  board(place(hx,top-.012,hz,0,0,Math.PI/2),[.055,.50,.075],{seed:11,strip:BROWN,tone:.82});
  if(B<2)board(place(hx,top-.045,hz,Math.PI/2,0,0),[.075,.46,.055],{seed:12,strip:BROWN,tone:.78});
  board(place(hx,top+.030,hz),[.41,.034,.41],{seed:13,strip:BROWN,tone:.90});
  const half=.168,low=top+.047,tall=.375;
  for(const [i,[sx,sz]] of [[-1,-1],[1,-1],[1,1],[-1,1]].entries())
    board(place(hx+sx*half,low+tall/2,hz+sz*half),[.040,tall,.040],{seed:20+i,strip:BROWN,tone:.80,rough:.006});
  if(B<2)for(const [i,[dx,dz,yaw]] of [[0,1,0],[1,0,Math.PI/2],[0,-1,0],[-1,0,Math.PI/2]].entries()){
    const x=hx+dx*half,z=hz+dz*half;
    for(const y of [low+.016,low+tall-.016])board(place(x,y,z,0,yaw,Math.PI/2),[.030,half*2,.030],{seed:30+i,strip:BROWN,tone:.76,rough:.004});
    if(!B){
      // Slim lattice, closer at the middle, over the paper.
      for(const o of [-.052,.052])board(place(x+(yaw?0:o),low+tall/2,z+(yaw?-o:0)),[.013,tall-.04,.013],{seed:40+i,strip:BROWN,tone:.62,rough:.003});
      for(const y of [.115,.255])board(place(x,low+y,z,0,yaw,Math.PI/2),[.013,half*2-.03,.013],{seed:44+i,strip:BROWN,tone:.62,rough:.003});
    }
  }
  // Roof: split pine shingles, three courses a side, ragged at the eaves.
  const ridge=low+tall+.235,eave=low+tall-.012,reach=.40,deep=.86;
  const slope=Math.atan2(ridge-eave,reach),length=Math.hypot(reach,ridge-eave);
  if(B<2)for(const s of [-1,1])board(place(hx+s*reach*.49,(ridge+eave)/2-.028,hz,0,0,s*(Math.PI/2-slope)),[.024,length*1.0,deep*.90],{seed:50+s,strip:BROWN,tone:.52});
  const courses=B===0?3:B===1?2:1,across=B===0?7:B===1?5:1;
  for(const s of [-1,1])for(let c=0;c<courses;c++)for(let i=0;i<across;i++){
    const id=60+c*17+i*3.3+(s>0?200:0),step=length/courses,wide=deep/across;
    const mid=(c+.5)*step,over=B===2?.03:.075;
    const x=hx+s*(reach-mid*Math.cos(slope)+.018),y=eave+mid*Math.sin(slope)+(B===2?0:.012)+.012*c;
    const z=hz-deep/2+(i+.5)*wide+(grain(id)-.5)*.020;
    const slip=(c===0?.045:.02)*(grain(id+1.3)-.35);
    wood.board(place(x+s*slip*Math.cos(slope),y-slip*Math.sin(slope)+(grain(id+5)-.5)*.010,z,(grain(id+2.7)-.5)*.05,(grain(id+6.1)-.5)*.09,s*(Math.PI/2-slope+.050+(grain(id+3.1)-.5)*.05)),
      [B===2?.05:.020+.010*grain(id+7),step+over,wide*(.90+.12*grain(id+4.4))],{seed:id,strip:GREY,tone:.72+.28*grain(id+8.8),rough:.014,under:.42});
  }
  // Gable boards and a ridge pole keep the profile readable from far away.
  if(B<2)for(const s of [-1,1])for(const e of [-1,1])board(place(hx+s*reach*.50,(ridge+eave)/2+.012,hz+e*(deep/2-.03),0,0,s*(Math.PI/2-slope)),[.052,length*1.10,.026],{seed:90+s*2+e,strip:BROWN,tone:.70});
  wood.stem([[hx,ridge+.030,hz-deep/2-.05,.030],[hx+.006,ridge+.038,hz,.034],[hx,ridge+.030,hz+deep/2+.05,.028]],B?5:8,{strip:BROWN,seed:7,tone:.84,length:.5});
  for(const e of [-1,1])wood.stem([[hx,ridge+.030,hz+e*(deep/2+.05),.028],[hx,ridge+.030,hz+e*(deep/2+.056),.004]],B?5:8,{strip:[.76,.95],seed:8,tone:.8,length:.5,lump:0});
  if(rock(0))for(const [i,[x,z,s]] of (B<2?[[-.19,-.20,.34],[.20,.17,.38],[-.17,.24,.30],[.21,-.23,.28]]:[[-.19,0,.42],[.20,.1,.42]]).entries()){
    const y=ridge-(Math.abs(x)/reach)*(ridge-eave)+.052;
    stone.copy(rock(i+1),place(hx+x,y,hz+z,.1,i*1.7,-Math.sign(x)*slope*.8,[s,s*1.15,s]),.92);
  }
  if(B<2){
    // Straw rope where the post leaves the stones.
    for(const [i,y] of [.62,.655,.69].entries()){
      const ring=[];for(let a=0;a<=(B?6:12);a++){const w=a/(B?6:12)*2*Math.PI,[x,z]=lean((y-.3)/.9);ring.push([x+Math.cos(w)*.089,y+.008*Math.sin(w*2+i),z+Math.sin(w)*.089,.017]);}
      rope.stem(ring,B?4:6,{strip:[.0,.9],seed:i,tone:.95,length:1.2,lump:.1});
    }
    const knot=models.get('soul_knot_rust');
    const tag=place(hx+.30,eave-.005,hz+deep/2-.055,.05,.25,-.04,.92);
    for(const {geometry,material} of knot?.[B?1:0]??knot?.[0]??[]){
      if(/wood/.test(material.name)){wood.copy(geometry,tag);continue;}
      const cloth=shell();cloth.copy(geometry,tag);extra.push({geometry:cloth.build(),material});
    }
  }
  const parts=[{geometry:stone.build(),material:mats.stone},{geometry:wood.build(),material:mats.wood},...extra];
  if(B<2)parts.push({geometry:ropeUv(rope.build()),material:mats.rope});
  return parts.filter(p=>p.geometry.index.count);
}
// The twisted-straw strip lies across the top of the fibre atlas.
export function ropeUv(geometry){
  const uv=geometry.getAttribute('uv');
  for(let i=0;i<uv.count;i++){const u=uv.getX(i),v=uv.getY(i);uv.setXY(i,v*.9,.012+u*.135);}
  return geometry;
}
export const tagPoint=[.29,1.42,.37];
// Four sheets of oiled paper just inside the frame.
export function lampPanes(){
  const g=new THREE.BufferGeometry(),position=[],normal=[],uv=[],index=[],half=.157,low=1.262,high=1.606,hx=.0035,hz=-.0255;
  for(let k=0;k<4;k++){
    const a=k*Math.PI/2,nx=Math.sin(a),nz=Math.cos(a),base=position.length/3;
    for(const [s,y] of [[-1,low],[1,low],[1,high],[-1,high]]){
      position.push(hx+nx*half+nz*s*half,y,hz+nz*half-nx*s*half);normal.push(nx,0,nz);uv.push((s+1)/2,(y-low)/(high-low));
    }
    index.push(base,base+1,base+2,base,base+2,base+3);
  }
  g.setAttribute('position',new THREE.Float32BufferAttribute(position,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(normal,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(index);
  return g;
}

// One log, unit length along x and unit radius; both stack and roll use it.
const END=[[.655,.262,.118,.205],[.655,.262,.118,.205]];
export const BARK=[.012,.492],CUT=[[.865,.36,.09,.09],[.865,.36,.05,.05]];
export function logGeometry(tier=0){
  const s=shell(),sides=tier?8:14,steps=tier?2:7,line=[];
  for(let i=0;i<=steps;i++){
    const t=i/steps*2-1;
    line.push([t,.035*Math.sin(t*2.2)*(tier?.4:1),.03*Math.sin(t*3.1+.8)*(tier?.4:1),1.02-.05*t]);
  }
  s.stem(line,sides,{strip:[.012,.492],seed:3,tone:.97,length:1.05,caps:END,lump:tier?0:.035});
  if(!tier)for(const [x,a,l] of [[-.38,.7,.34],[.17,2.9,.28],[.58,4.6,.36]]){
    // Lopped branch stubs.
    const c=Math.cos(a),d=Math.sin(a);
    s.stem([[x,c*.9,d*.9,.30],[x+.016,c*(1+l),d*(1+l),.22]],6,{strip:[.012,.492],seed:x,tone:.9,length:.1,caps:[END[0],END[1]],lump:0});
  }
  const g=s.build(),n=g.getAttribute('normal');
  return {geometry:g,normals:n};
}
const STAKES=[-1.02,1.02];
export const stakeSpots=depth=>STAKES.map(x=>[x,0,depth+.085]);

/** A hitch pulled tight at (x,y,z): turns across the line that carries it, and two short tails. */
export function hitch(rope,[x,y,z],r,level,{yaw=0,seed=0}={}){
  const c=Math.cos(yaw),s=Math.sin(yaw),at=(a,b,d,w)=>[x+c*a+s*d,y+b,z-s*a+c*d,w],sides=level?4:6,n=level?6:10,opts={strip:[0,.9],length:1.1,lump:.12,tone:1};
  for(let i=0;i<3;i++){
    const ring=[];
    for(let k=0;k<=n;k++){const a=k/n*2*Math.PI;ring.push(at((i-1)*r*1.5+.3*r*Math.sin(a),Math.cos(a)*r*1.9,Math.sin(a)*r*1.9,r*.8));}
    rope.stem(ring,sides,{...opts,seed:seed+i});
  }
  for(const [lean,long] of [[-1,5.2],[1,3.8]])
    rope.stem([at(lean*r,-r,r*1.6,r*.7),at(lean*r*2.2,-r*long*.55,r*2.3,r*.62),at(lean*r*2.6,-r*long,r*1.7,r*.75)],sides,{...opts,seed:seed+4+lean});
}
/** A rope worn through between two points: whole to either side, a few strands at the middle, ends sprung loose. */
export function worn(rope,a,b,r,level,seed=0){
  const sides=level?4:6,opts={strip:[0,.9],length:1.1,lump:.12,tone:1},on=(t,w,dx=0,dy=0,dz=0)=>[a[0]+(b[0]-a[0])*t+dx,a[1]+(b[1]-a[1])*t+dy,a[2]+(b[2]-a[2])*t+dz,w];
  rope.stem([on(0,r),on(.34,r*1.02),on(.43,r*.62)],sides,{...opts,seed});rope.stem([on(.57,r*.62),on(.66,r*1.02),on(1,r)],sides,{...opts,seed:seed+1});
  for(const w of [-.24,.24])rope.stem([on(.40,r*.36,0,w*r),on(.5,r*.30,0,w*r*2),on(.60,r*.36,0,w*r)],4,{...opts,seed:seed+2+w});
  if(!level)for(let i=0;i<7;i++){
    const t=i%2?.57:.43,side=i%2?-1:1,turn=i*2.4,out=r*(2.2+1.3*grain(i+seed));
    rope.stem([on(t,r*.20),on(t+side*.05,r*.17,0,Math.cos(turn)*out*.6,Math.sin(turn)*out*.6),on(t+side*.07,r*.06,0,Math.cos(turn)*out-r*.6,Math.sin(turn)*out)],3,{...opts,seed:seed+i});
  }
}
function stackTier(level,mats,id){
  const {logs,depth,height}=pileLayout(pileCount(id),pileSeed(id)),bark=shell(),wood=shell(),rope=shell();
  const {geometry}=logGeometry(level?1:0);
  for(const log of logs)bark.copy(geometry,place(log.x,log.y,log.z).multiply(new M().makeRotationX(log.spin)).multiply(new M().makeScale(log.l,log.r,log.r)),.86+.14*grain(log.spin));
  pileBase({bark,wood,rope},depth,height,level,true);
  return [{geometry:bark.build(),material:mats.bark},{geometry:wood.build(),material:mats.wood},{geometry:ropeUv(rope.build()),material:mats.rope}];
}
// What the logs lay on, and what held them: two bearers, two stakes, a rope.
function pileBase({bark,wood,rope},depth,height,level,standing){
  const sides=level?6:9;
  for(const x of [-.86,.88])bark.stem([[x,BEARER-.055,-depth-.16,.058],[x+.02,BEARER-.05,0,.062],[x-.01,BEARER-.075,depth+.42,.055]],sides,
    {strip:[.012,.492],seed:x+5,tone:.78,length:.6,caps:END,lump:.06});
  if(!standing)return;
  for(const [x,,z] of stakeSpots(depth))stake(wood,x,z,height,sides);
  // One rope carries the whole face: dead straight from stake to stake, chafed
  // to a few strands where the logs lean on it.
  const y=height*.80,front=depth+.17;
  rope.stem([[-1.10,y,front+.03,.040],[-.42,y-.012,front,.040]],level?5:8,{strip:[0,.9],seed:1,length:1.1,lump:.08});
  worn(rope,[-.42,y-.012,front],[.42,y-.012,front],.040,level,3);
  rope.stem([[.42,y-.012,front,.040],[1.10,y,front+.03,.040]],level?5:8,{strip:[0,.9],seed:2,length:1.1,lump:.08});
  for(const x of STAKES)hitch(rope,[x,y,depth+.20],.036,level,{seed:x});
  // Cut wedges under the lowest logs.
  for(const x of [-.62,.0,.60])wood.stem([[x,.02,depth+.40,.085],[x+.01,.085,depth+.10,.052]],level?4:5,{strip:BROWN,seed:x+8,tone:1.05,length:.4,lump:.05,caps:CUT});
  for(const x of STAKES){
    const over=[[x,y,depth+.15,.026],[x+.03,height+.035,depth*.45,.026],[x+.02,height+.03,-depth*.35,.026],[x,height*.52,-depth-.05,.026],[x,.07,-depth-.12,.024]];
    rope.stem(over,level?4:6,{strip:[0,.9],seed:x,length:1.1,lump:.08});
    for(let i=0;i<3;i++){
      const ring=[],n=level?5:10;
      for(let k=0;k<=n;k++){const a=k/n*2*Math.PI;ring.push([x+Math.cos(a)*.082,y+(i-1)*.046+.012*Math.sin(a),depth+.085+.012*(y/1.1)+Math.sin(a)*.082,.025]);}
      rope.stem(ring,level?4:6,{strip:[0,.9],seed:i+x,length:1.1,lump:.1});
    }
  }
}
function stake(wood,x,z,height,sides,from=-.12){
  const top=height+.36,skew=x<0?-.02:.015;
  wood.stem([[x,from,z,.062],[x+skew*.5,height*.5,z+.012,.060],[x+skew,top-.05,z+.03,.055],[x+skew,top,z+.032,.034]],sides,
    {strip:BROWN,seed:x+2,tone:.90,length:.5,caps:[[.865,.36,.09,.09],[.865,.36,.05,.05]],lump:.07});
}
// After the release: bearers stay, stakes are drawn on their own as they go over.
export function looseParts(mats,id){
  const {depth,height}=pileLayout(pileCount(id),pileSeed(id)),bark=shell(),wood=shell();
  pileBase({bark},depth,height,0,false);
  stake(wood,0,0,height,8);
  const rope=shell(),line=[];
  for(let i=0;i<=16;i++){const t=i/16;line.push([-1.25+2.3*t,.022,.20*Math.sin(t*9.1)+.24*t*t,.026]);}
  rope.stem(line,6,{strip:[0,.9],seed:1,length:1.1,lump:.08});
  return {depth,height,bearers:bark.build(),stake:wood.build(),rope:ropeUv(rope.build())};
}

// Adds both models to the art set. Collision, ids and saves stay with the placements.
export function sculptPass(models,piles){
  const mats=passMaterials(models);
  mats.bark??=mats.wood;       // under the ground no pine is loaded
  if(!mats.wood||!mats.bark||!mats.stone||!mats.rope)return null;
  models.set('pass_lamp',[0,1,2].map(level=>lampTier(level,models,mats)));
  for(const id of piles)models.set('log_pile@'+id,[0,1].map(level=>stackTier(level,mats,id)));
  if(piles.length)models.set('log_pile',models.get('log_pile@'+piles[0]));
  return mats;
}
