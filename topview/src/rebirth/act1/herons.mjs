import {THREE} from '../../../characters/world-api.mjs';
import {curve,Model,noise,round,sweep} from '../m1/hero-mesh.mjs';

// 왜가리. They stand in still water and have seen whoever comes long before
// they are seen. Someone who comes nearer than `shy` metres sees them leave.
const SHY=6.5,FAR=52,smooth=(x,a,b)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
const pale=(v,c=[.33,.36,.40])=>c.map(k=>k*v),DARK=[.055,.06,.075],BILL=[.42,.27,.10],LEG=[.20,.17,.12];
const at=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
function body(m,{flying}){
  const tone=t=>pale(.72+.3*noise(t*8,2,5));
  if(flying){
    sweep(m,'heron',curve([[0,.02,-.34],[0,.0,-.2],[0,-.02,0],[0,.02,.18],[0,.07,.27]],.05),{ring:round(10),size:t=>[.02+.075*Math.sin(Math.min(1,t*.9+.1)*3.1),.015+.07*Math.sin(Math.min(1,t*.9+.1)*3.1)],tint:tone});
    sweep(m,'heron',curve([[0,.06,.24],[0,.13,.30],[0,.12,.38],[0,.085,.43],[0,.10,.49]],.03),{ring:round(8),size:t=>.034-.010*t,tint:()=>pale(.86)});
  }else{
    sweep(m,'heron',curve([[0,.50,-.36],[0,.56,-.24],[0,.66,-.06],[0,.74,.08],[0,.80,.15]],.04),{ring:round(11),size:t=>[.012+.082*Math.pow(Math.sin(Math.min(1,t*.86+.05)*Math.PI),.8),.012+.095*Math.pow(Math.sin(Math.min(1,t*.86+.05)*Math.PI),.8)],tint:(t,j)=>pale((.60+.22*noise(t*9,j,3))*(t<.2?.55:1))});
    // Long plumes over the back.
    for(let i=0;i<5;i++)sweep(m,'heron',curve([[(i-2)*.022,.75,.02],[(i-2)*.036,.66,-.16],[(i-2)*.030,.52,-.34-.02*i]],.08),{ring:round(4),size:t=>.010*(1-.8*t),tint:()=>pale(.95)});
  }
  return m;
}
// The neck and head apart, so that it can look and strike: origin at the shoulder.
function neck(m){
  sweep(m,'heron',curve([[0,0,0],[0,.10,.055],[0,.21,.035],[0,.31,-.015],[0,.40,.005],[0,.455,.045]],.025),{ring:round(8),size:t=>.034-.014*Math.sin(Math.min(1,t*1.15)*3.1*.5),tint:t=>pale(1.15)});
  sweep(m,'heron',curve([[0,.445,.02],[0,.468,.06],[0,.462,.11],[0,.452,.14]],.02),{ring:round(8),size:t=>[.012+.017*Math.sin(t*3.1),.012+.020*Math.sin(t*3.1)],tint:()=>pale(1.45)});
  sweep(m,'heron',[[0,.455,.125],[0,.449,.19],[0,.440,.265]],{ring:round(6),size:t=>.0115*(1-.85*t),tint:()=>BILL});
  for(const s of [-1,1])sweep(m,'heron',curve([[s*.012,.482,.09],[s*.015,.482,.03],[s*.012,.455,-.05],[s*.010,.425,-.12]],.03),{ring:round(4),size:t=>.008*(1-.7*t),tint:()=>DARK});
  return m;
}
function legs(m,{flying}){
  for(const s of [-1,1])sweep(m,'heron',flying?[[s*.02,-.02,-.22],[s*.018,-.03,-.45],[s*.016,-.05,-.66]]:curve([[s*.035,.60,-.03],[s*.036,.34,.005],[s*.036,.30,-.012],[s*.038,-.05,.02]],.08),{ring:round(5),size:()=>.0085,tint:()=>LEG});
  return m;
}
// A wing in two parts, spread along +x; `inner` ends where `outer` begins.
function wing(m,outer){
  const n=9,rows=4,grid=[];
  for(let i=0;i<=n;i++){
    const u=i/n,x=u*(outer?.50:.38),front=outer?.02-.16*u*u:.02+.02*u,chord=outer?.27*(1-.55*u*u*u)+.02:.24+.04*u;
    grid.push(Array.from({length:rows+1},(_,j)=>{const v=j/rows,jag=j===rows?.018*Math.abs(Math.sin(i*2.6)):0,g=outer||v>.62?.10+.05*noise(i,j,3):.62+.16*noise(i*.8,j,6);return m.vertex('heron',[x,.022*Math.sin(v*3.1)-.012*u,front-chord*v+jag],[0,1,0],[0,0],outer||v>.62?[g*.8,g*.86,g]:pale(g));}));
  }
  for(let i=0;i<n;i++)for(let j=0;j<rows;j++)m.face('heron',grid[i][j],grid[i][j+1],grid[i+1][j+1],grid[i+1][j]);
  return m;
}
export function createHerons(rows,ground){
  const group=new THREE.Group(),made=[],material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.92,metalness:0,side:THREE.DoubleSide});
  group.name='REBIRTH herons';material.name='HR_heron';material.userData.rbDressed=true;
  const mesh=model=>{const p=model.parts.get('heron'),g=new THREE.BufferGeometry();made.push(g);for(const [slot,size] of [['position',3],['normal',3],['uv',2],['color',3]])g.setAttribute(slot,new THREE.Float32BufferAttribute(p[slot],size));g.setIndex(p.index);const o=()=>{const e=new THREE.Mesh(g,material);e.castShadow=true;e.receiveShadow=true;e.raycast=()=>{};return e;};return o;};
  const still=mesh(legs(body(new Model(),{}),{})),long=mesh(neck(new Model())),flight=mesh(legs(body(new Model(),{flying:true}),{flying:true})),inner=mesh(wing(new Model(),false)),outer=mesh(wing(new Model(),true));
  const birds=rows.map(({at:[x,y,z],face=0,away,late=0,size=1},i)=>{
    const root=new THREE.Group(),stand=new THREE.Group(),fly=new THREE.Group(),head=new THREE.Group(),wings=[];
    const foot=z??ground.height(x,y);head.position.set(0,.79,.13);head.add(long());stand.add(still(),head);fly.add(flight());
    for(const s of [-1,1]){const a=new THREE.Group(),b=new THREE.Group();a.position.set(s*.045,.045,.07);b.position.set(.38,0,.0);a.scale.x=s;a.add(inner(),b);b.add(outer());fly.add(a);wings.push([a,b]);}
    root.add(stand,fly);root.scale.setScalar(size);root.position.set(x,foot,y);root.rotation.y=face;group.add(root);
    return {root,stand,fly,head,wings,home:[x,foot,y],face,away,late,seed:i*3.7,flown:-1};
  });
  return {
    group,
    // `near`: points {x,y} of whoever walks here.
    update(dt,clock,near){
      let scared=null;
      for(const b of birds){if(b.flown>=0)scared=Math.max(scared??0,b.flown);}
      if(scared===null&&near.some(p=>birds.some(b=>Math.hypot(p.x-b.home[0],p.y-b.home[2])<SHY)))scared=0;
      for(const b of birds){
        if(b.flown<0&&scared!==null)b.flown=0;
        const t=b.flown<0?-1:(b.flown+=dt)-b.late;
        b.stand.visible=t<.42;b.fly.visible=t>=.42;b.root.visible=t<9;
        if(!b.root.visible)continue;
        if(t<.42){ // It looks one way, then the other; before it goes it draws itself up.
          const beat=clock*.11+b.seed,n=Math.floor(beat),way=k=>Math.sin(k*12.9+b.seed)*.9,watch=near.length&&near.reduce((a,p)=>Math.min(a,Math.hypot(p.x-b.home[0],p.y-b.home[2])),99)<SHY*2.1;
          b.head.rotation.set((watch||t>=0?-.10:.12+.10*Math.sin(clock*.3+b.seed)),way(n-1)+(way(n)-way(n-1))*smooth(beat-n,0,.12),0);
          b.stand.position.y=t>0?-.10*smooth(t,0,.25):0;continue;
        }
        const f=t-.42,s=2.1*f+.62*f*f*Math.min(1,f/2.4),d=Math.min(FAR,s),turn=Math.atan2(b.away[0],b.away[1]),beat=f*7.2+b.seed,flap=Math.sin(beat);
        b.root.position.set(b.home[0]+b.away[0]*d,b.home[1]+.55+1.15*f+.10*f*f+.05*Math.cos(beat),b.home[2]+b.away[1]*d);
        b.root.rotation.set(-.30*(1-smooth(f,.4,2.4)),b.face+(Math.atan2(Math.sin(turn-b.face),Math.cos(turn-b.face)))*smooth(f,0,1.1),0);
        for(const [a,c] of b.wings){const side=a.scale.x;a.rotation.z=side*(.15+.62*flap);c.rotation.z=.10+.46*Math.sin(beat-.9);}
      }
    },
    gone:()=>birds.every(b=>b.flown>0),
    // A new day on the same map: they are back.
    settle(){for(const b of birds){b.flown=-1;b.root.position.set(...b.home);b.root.rotation.set(0,b.face,0);}},
    dispose(){group.removeFromParent();for(const g of made)g.dispose();material.dispose();},
  };
}
