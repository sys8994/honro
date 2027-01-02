// 페이지 안의 손. 실제 입력 사건만 보내고, 찍는 사람이 쓰는 자유 시점과 화면 정리를 맡는다.
(()=>{
const G=globalThis,A=()=>G.HonroApp,E=()=>A().engine,S=()=>A().scene,C=()=>G.HONRO_CORE;
const cv=()=>document.getElementById('battlecanvas')??document.querySelector('canvas');
const ptr=(type,o={})=>cv().dispatchEvent(new PointerEvent(type,{pointerId:1,pointerType:'mouse',isPrimary:true,bubbles:true,cancelable:true,button:0,...o}));
const Date0=()=>G.__cap.real();
const H={
  key:(code,down)=>window.dispatchEvent(new KeyboardEvent(down?'keydown':'keyup',{code,key:code.replace('Key','').toLowerCase(),bubbles:true,cancelable:true})),
  look:(dx,dy)=>ptr('pointermove',{movementX:dx,movementY:dy}),
  lock:()=>{if(S().fpsAimLocked&&document.pointerLockElement)return;ptr('pointerdown');ptr('pointerup');},
  down:()=>ptr('pointerdown'),up:()=>ptr('pointerup'),stance:()=>H.key('KeyQ',true),
  me:()=>E().active,pos:id=>{const p=E().actorWorld(id?E().unit(id):E().active);return {x:p.x,y:p.y,z:p.z};},
  elev:()=>E().aimElevation?.(E().active,C().SKILLS[A().selected])?.angle??0,
  aim:()=>({angle:E().active.angle,elev:H.elev()}),
  pick:id=>A().selectHero(id),skill:id=>{const u=E().active;if(A().selected!==id){A().selectedByUnit[u.id]=id;A().selected=id;A().dirty=true;}},
  ready:()=>!!A().canInput?.()&&E().canAct()&&!S().artilleryAttack,
  foes:()=>E().b.units.filter(u=>u.side===1&&!u.dead&&u.hp>0).map(u=>{const p=E().actorWorld(u);return {id:u.id,name:u.name,type:u.honroType||u.honroVariant,hp:u.hp,x:+p.x.toFixed(1),y:+p.y.toFixed(1),z:+p.z.toFixed(1)};}),
  team:()=>E().b.units.filter(u=>u.side!==1&&!u.dead).map(u=>{const p=E().actorWorld(u);return {id:u.id,side:u.side,x:+p.x.toFixed(1),y:+p.y.toFixed(1),z:+p.z.toFixed(1),hp:u.hp,mp:u.focus};}),
  // 어느 각도와 힘이면 누가 맞는지 게임의 예측으로 찾는다.
  solve(target,{skill=A().selected,da=[0],elev,powers=[.3,1,.02],want,first=1e9}={}){
    const e=E(),u=e.active,s=C().SKILLS[skill],t=e.unit(target),a=e.actorWorld(u),b=e.actorWorld(t);
    const base=Math.atan2(-(b.y-a.y),b.x-a.x)*180/Math.PI,lim=e.aimElevation(u,s),out=[];
    const es=elev??(lim?Array.from({length:Math.floor((lim.max-lim.min)/4)+1},(_,i)=>lim.min+i*4):[undefined]);
    for(const el of es)for(const d of da)for(let p=powers[0];p<=powers[1]+1e-6;p+=powers[2]){
      let q;try{q=e.predict(u,s,base+d,p,undefined,true,false,el);}catch{continue;}
      const hit=q.unit===target||q.unit?.id===target||(q.affected||[]).some?.(v=>(v.id??v)===target);
      if(hit||want==='all'){const pts=q.points??[];let top=-99;for(const r of pts)if(r.xyz)top=Math.max(top,r.xyz.z);out.push({angle:+(base+d).toFixed(2),elev:el,power:+p.toFixed(2),n:(q.affected||[]).length,top:+top.toFixed(1),x:q.xyz&&+q.xyz.x.toFixed(1),y:q.xyz&&+q.xyz.y.toFixed(1),z:q.xyz&&+q.xyz.z.toFixed(1),hit});if(out.length>=first)return out;}
    }
    return out;
  },
  // 한 지점에 떨어뜨릴 각도와 힘.
  at(x,y,z,{skill=A().selected,elev=[10,20,30,40],lo=.25,hi=1,step=.05}={}){const e=E(),u=e.active,s=C().SKILLS[skill],a=e.actorWorld(u),an=Math.atan2(-(y-a.y),x-a.x)*180/Math.PI,out=[];
    for(const el of elev){let best;for(let p=lo;p<=hi+1e-6;p+=step){let q;try{q=e.predict(u,s,an,p,undefined,true,false,el);}catch{continue;}if(!q.xyz)continue;const d=Math.hypot(q.xyz.x-x,q.xyz.y-y,(q.xyz.z-z)*.6);if(!best||d<best.d)best={angle:+an.toFixed(2),elev:el,power:+p.toFixed(3),d:+d.toFixed(2),n:(q.affected||[]).length,hit:[q.xyz.x,q.xyz.y,q.xyz.z].map(v=>+v.toFixed(1))};}if(best)out.push(best);}
    return out.sort((a,b)=>a.d-b.d);},
  // 사람이나 적을 실제로 설 수 있는 바닥에만 옮긴다.
  put(id,x,y,z=Infinity,face){const e=E(),u=e.unit(id),sp=e.combat3d??G.HonroTopview.spatial,foot=sp.support?.(x,y,z,t=>t.landable);
    if(!foot)return null;const l=sp.toLegacy({x,y,z:foot.z},foot);u.x=l.x;u.y=l.y+u.h/2;u.tvCteSupport=l;delete u.tvPath;
    const body=e.worldBodies?.get?.(u);if(body){const p=body.position??body.p;if(p){p.x=x;p.y=y;p.z=foot.z;}for(const v of ['velocity','v'])if(body[v]){body[v].x=body[v].y=body[v].z=0;}body.ground=foot;}
    if(u.hpx?.position)Object.assign(u.hpx.position,{x,y,z:foot.z});
    if(face!=null){const a=face*Math.PI/180;e.face(u,Math.cos(a),-Math.sin(a));}u.spawnX=u.x;u.spawnY=u.y;A().dirty=true;return {x,y,z:foot.z};},
  ground(x,y,z=Infinity){const f=G.HonroTopview.spatial.support(x,y,z,t=>t.landable);return f&&{z:f.z,kind:f.kind};},
  // 벼랑 쪽으로 밀 수 있는 자리 찾기: 적에서 낭떠러지 방향을 등진 곳들을 더듬는다.
  spots(hero,foe,skill,{dirs,radii=[9,13,17],elev=[4,14,26],powers=[.4,1,.12],budget=12000,t0=Date0()}={}){const e=E(),t=H.pos(foe),out=[];H.pick(hero);H.skill(skill);
    if(!dirs){dirs=[];for(let a=0;a<360;a+=30){const g=H.ground(t.x+Math.cos(a/57.3)*4,t.y+Math.sin(a/57.3)*4,t.z+1);if(!g||t.z-g.z>3.5)dirs.push(a);}}
    const seen=new Set();for(const w of [0,-15,15])for(const d of dirs)for(const r of radii){if(Date0()-t0>budget)return out;const a=(d+180+w)%360,k=a+':'+r;if(seen.has(k))continue;seen.add(k);const x=t.x+Math.cos(a/57.3)*r,y=t.y+Math.sin(a/57.3)*r,g=H.ground(x,y);if(!g||g.kind==='water')continue;
      H.put(hero,x,y);const q=H.solve(foe,{skill,elev,powers,first:2});if(q.length){const m=q[q.length>>1];out.push({hx:+x.toFixed(1),hy:+y.toFixed(1),hz:+g.z.toFixed(1),push:d,off:w,r,...m,ways:q.length});}}
    return out;},
  free:null,
  cam(pos,look,fov=45){const s=S(),v=(p)=>({x:p[0],y:p[2],z:p[1],isVector3:true});H.free=pos?{position:v(pos),look:v(look),fov,kind:'demo',elevation:look[2]}:null;
    if(!s.__free){s.__free=true;let own=s.artilleryPose,tr=s.artilleryTransition;Object.defineProperty(s,'artilleryPose',{configurable:true,get:()=>H.free??own,set:x=>{own=x;}});Object.defineProperty(s,'artilleryTransition',{configurable:true,get:()=>H.free?null:tr,set:x=>{tr=x;}});const cl=s.currentLens;s.currentLens=function(...a){if(H.free)this.lens=null;return cl.apply(this,a);};}
    s.lens=null;},
  css(text){let n=document.getElementById('demo-css');if(!n){n=document.createElement('style');n.id='demo-css';document.head.append(n);}n.textContent=text;},
  hudStyle(bare,view){H.css('.debug-badge,#bgm-now-playing,.battle [class*=bgm]{display:none!important}#banter,#notice{opacity:0!important}'+(bare?'.battle-screen>*:not(.battle-view),#app>*:not(.battle-screen),#modal{opacity:0!important}':'')+(view?'#battlecanvas{opacity:0!important}':''));},
  hud(on){H.css('.debug-badge,#bgm-now-playing,.battle [class*=bgm]{display:none!important}'+(on?'':'.battle-screen>*:not(.battle-view),#app>*:not(.battle-screen),#notice,#modal{opacity:0!important}'));},
};
G.__h=H;
})();
