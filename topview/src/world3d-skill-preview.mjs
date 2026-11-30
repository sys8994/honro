import {tetraEdges,tetraFaces,shellPoint} from './world3d-skill-geometry.mjs';

// The camp canvas replays a prediction from a private copy of the loaded world.
const demos={
  A09:[0,.38],M03:[0,.42],M05:[0,.42],M11:[60,.90],M12:[0,.35],
  M14:[0,.42],M15:[0,.40],S05:[0,.34],A15:[0,.62],S12:[0,.70],O16:[0,.51]
};
const classNames={archer:'설오',mage:'담허',knight:'휘겸',occultist:'소단'};
const point=(x,y,z)=>({x,y,z});
const outline=(at,r)=>Array.from({length:49},(_,i)=>{
  const angle=i*Math.PI/24;return point(at.x+r*Math.cos(angle),at.y+r*Math.sin(angle),at.z);
});

function pieces(shape){
  if(!shape)return {lines:[],faces:[]};
  const {at,radius,height,vertices,kind}=shape;
  if(kind==='ricochet')return {lines:[...shape.outbound,...shape.returning],faces:[]};
  if(kind==='tetra')return {lines:tetraEdges.map(row=>row.map(i=>vertices[i])),
    faces:tetraFaces.map(row=>row.map(i=>vertices[i]))};
  if(kind==='slash')return {lines:[outline(at,radius)],faces:[]};
  if(kind==='arcShell'||kind==='ringShell')return {faces:[],lines:[-shape.pitch,0,shape.pitch].map(pitch=>
    Array.from({length:37},(_,i)=>shellPoint(shape,shape.yaw*(i/18-1),pitch)))};
  const lift=q=>({...q,z:q.z+height});
  if(kind==='baguaWall')return {faces:[],lines:[outline(at,radius),outline(lift(at),radius),
    ...vertices.flatMap((q,i)=>[[q,vertices[(i+1)%8],lift(vertices[(i+1)%8]),lift(q),q],[at,q,lift(q),lift(at)]])]};
  if(kind==='skyColumn')return {faces:[],lines:[outline(at,radius),outline(lift(at),radius)]};
  return {lines:[],faces:[]};
}

function setup(app,id,hero,canvas,engine){
  const C=globalThis.HONRO_CORE,config=demos[id];
  if(!engine||!config)return {canvas,spatial:true,id,message:'연목 전장이 열리면 시연할 수 있습니다.'};
  const b=structuredClone(engine.b),skill=C.SKILLS[id],at={x:8,y:23,z:0};
  const caster=C.makeUnit(skill.cls,0,0,0,{id:'preview-caster',name:classNames[skill.cls],loadout:[id],
    ranks:{[id]:Math.max(1,hero.ranks[id]||0)},focus:10000,maxFocus:10000,cooldowns:{}});
  const put=(u,p)=>{
    const floor=engine.combat3d.support(p.x,p.y);
    const q=engine.combat3d.toLegacy({...p,z:floor?.z??0},true);
    u.x=q.x;u.y=q.y+u.h*.5;u.vx=u.vy=0;
  };
  put(caster,at);
  const targets=(id==='S05'?[point(9.2,23,0),point(7,23,0),point(8,24.2,0)]:
    id==='M11'?[point(9,21.3,0),point(11,22.5,0)]:[]).map((p,i)=>{
    const u=C.makeUnit('knight',1,0,0,{id:'preview-target-'+i,name:'표적',hp:5000,maxHp:5000,armor:0});
    put(u,p);return u;
  });
  Object.assign(b,{mode:'practice',practiceCombat:true,active:caster.id,side:0,phase:'aim',
    units:[caster,...targets],projectiles:[],zones:[],stakes:[],volley:undefined,wind:0});
  const sim=new engine.constructor(b),[angle,power]=config;
  const pred=sim.predict(caster,skill,angle,power);
  const shape=pieces(pred.spatialShape),track=pred.points.map(q=>q.xyz).filter(Boolean);
  return {spatial:true,canvas,id,at,track,shape,targets:targets.map(u=>({u,foot:sim.actorWorld(u)})),
    duration:Math.max(.35,pred.time??.35),time:0,color:skill.cls==='archer'?'#c7b891':'#dae2dc'};
}

function paint(p,dt){
  const {canvas}=p,c=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
  c.clearRect(0,0,w,h);
  c.fillStyle='#1b2528';c.fillRect(0,0,w,h);
  if(p.message){c.fillStyle='#d8d1be';c.font='24px serif';c.textAlign='center';c.fillText(p.message,w/2,h/2);return;}
  p.time=(p.time+dt)%(p.duration+1.25);
  const projection=q=>({x:q.x+.42*q.y,y:.43*q.y+.12*q.x-q.z*.8});
  const all=[p.at,...p.track,...p.shape.lines.flat(),...p.targets.map(v=>v.foot)].map(projection);
  const extents=key=>[Math.min(...all.map(q=>q[key])),Math.max(...all.map(q=>q[key]))];
  const [left,right]=extents('x'),[top,bottom]=extents('y');
  const s=Math.min((w-96)/Math.max(3.8,right-left),(h-72)/Math.max(2.2,bottom-top));
  const screen=q=>{const v=projection(q);return {x:w/2+(v.x-(left+right)/2)*s,y:h/2+(v.y-(top+bottom)/2)*s};};
  const line=(points,close=false)=>{
    c.beginPath();
    points.forEach((q,i)=>{const v=screen(q);if(i)c.lineTo(v.x,v.y);else c.moveTo(v.x,v.y);});
    if(close)c.closePath();
  };
  const path=(points,color,width)=>{line(points);c.strokeStyle=color;c.lineWidth=width;c.stroke();};
  for(const q of [p.at,...p.targets.map(t=>t.foot)]){
    const v=screen(q),top=screen({...q,z:q.z+.88});
    c.fillStyle=q===p.at?'#c9b88d':'#a78071';c.beginPath();c.ellipse(v.x,v.y,8,4,0,0,2*Math.PI);c.fill();
    path([q,{...q,z:q.z+.85}],c.fillStyle,2);
    c.beginPath();c.arc(top.x,top.y,3,0,2*Math.PI);c.fill();
  }
  path(p.track,'#75857e',1);
  if(p.time>p.duration){
    for(const face of p.shape.faces){line(face,true);c.fillStyle='#dce6dd23';c.fill();}
    for(const edge of p.shape.lines)path(edge,p.color,2);
  }else if(p.track.length){
    const index=Math.min(p.track.length-1,Math.floor(p.track.length*p.time/p.duration));
    path(p.track.slice(Math.max(0,index-5),index+1),p.color,2);
    const q=screen(p.track[index]);c.fillStyle=p.color;c.beginPath();c.arc(q.x,q.y,3,0,2*Math.PI);c.fill();
  }
}

export function installSpatialPreviews(G,product){
  const api=G.HonroSkillPreview;
  if(!api)return;
  const {setup:legacySetup,tick:legacyTick}=api;
  let lastEngine;
  api.setup=(app,id,h,canvas,options)=>{
    if(app.engine?.usesWorldCombat)lastEngine=app.engine;
    return !options?.quiet&&product.skillPresentation?.[id]&&demos[id]?
      setup(app,id,h,canvas,lastEngine):legacySetup(app,id,h,canvas,options);
  };
  api.tick=(app,preview,dt)=>preview.spatial?paint(preview,dt):legacyTick(app,preview,dt);
}
