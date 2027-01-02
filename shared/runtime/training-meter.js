(function(G){'use strict';
// 허공터 최근 발사 결과. 한 발의 시전 번호를 따라 실제로 깎인 체력과 HPX가 몸에 전달한 충격량을 모은다.
// 켜져 있을 때만 엔진에 얹히고, 끄면 원래 함수로 돌아간다.
const flat=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y,a.z-b.z);
const still=.05;
function create(e){
 const b=e.b,held={};let shot=null,frame=null,on=false;
 const ours=o=>!!shot&&!!o&&o.shot===shot.id&&(o.owner===shot.owner||o.skill===shot.skill&&e.unit(o.owner)?.summonOwner===shot.owner);
 const foot=u=>u.hpx?.position;
 // 구역의 적은 섭혼부로 편이 바뀌어도 이 발사의 대상이다.
 const foe=u=>u.side===1||!!u.enthrall;
 /** 이 발사가 몸을 움직이기 시작한 자리. 멈춘 뒤 스스로 걸어갔다면 그 자리에서 다시 잰다. */
 function open(u){
  const at=foot(u);if(!at)return;
  const t=shot.moved.get(u.id);
  if(!t)shot.moved.set(u.id,{from:{...at},last:at,live:true});
  else if(!t.live){if(flat(at,t.last)>.05)t.from={...at};t.live=true;}
 }
 const carried=u=>ours(u.hpx?.pull?.attack)||ours(u.hoist&&{...u.hoist,skill:'O03'});
 function before(){for(const u of b.units)if(foe(u)&&(u.hpx?.pull||u.hoist)&&carried(u))open(u);}
 function after(){
  for(const [id,t] of shot.moved){
   if(!t.live)continue;
   const u=e.unit(id),body=u?.hpx,at=body?.position;
   if(!at||body.removed){t.live=false;continue;}
   // 밀린 속도가 다하고 제 걸음을 되찾으면 HPX가 원인을 지운다. 그 뒤는 스스로 간 거리다.
   if(!body.cause&&body.locomoting&&!carried(u)){t.last=at;t.live=false;continue;}
   t.last=at;shot.reach=Math.max(shot.reach,flat(at,t.from));
   if(carried(u)||ours(body.cause))continue;
   const v=body.velocity;
   if(body.cause||Math.hypot(v.x,v.y,v.z)<still)t.live=false;
  }
 }
 const hooks={
  fire:next=>(...args)=>{
   const u=e.active;if(!on||e.previewing||u?.side!==0||u.summoned||u.enthrall)return next(...args);
   // 발동과 함께 맞는 기예도 있어 쏘기 전에 연다. 시전 번호는 엔진의 다음 번호다.
   const last=shot;shot={id:b.shot+1,owner:u.id,skill:args[0],damage:0,hits:0,impulse:0,reach:0,moved:new Map()};
   let done=false;try{return done=next(...args);}finally{if(!done)shot=last;}
  },
  hurt:next=>(u,amount,owner,direct,p,source,kind='normal',skill,provenance)=>{
   if(e.previewing||!shot)return next(u,amount,owner,direct,p,source,kind,skill,provenance);
   const from=p||provenance,outer=frame;
   frame={own:ours({owner,skill:from?.skill||skill,shot:from?.shot}),kind};
   try{return next(u,amount,owner,direct,p,source,kind,skill,provenance);}finally{frame=outer;}
  },
  // 연쇄 피해는 저마다 제 hurt를 지나므로 깎인 만큼이 한 번씩만 들어온다.
  presentHpHit:next=>(u,actual,...rest)=>{
   if(!e.previewing&&frame?.own&&actual>0&&foe(u)){shot.damage+=actual;if(frame.kind!=='environment')shot.hits++;}
   return next(u,actual,...rest);
  },
  onTransferredImpulse:next=>(u,row,j)=>{if(foe(u)&&ours(row)){open(u);shot.impulse+=j;}return next(u,row,j);},
  stepWorldBodies:next=>dt=>{if(!shot||e.previewing)return next(dt);before();const out=next(dt);after();return out;}
 };
 return {
  get on(){return on;},
  get shot(){return shot;},
  set(value){
   if(!!value===on)return;on=!!value;
   for(const key of Object.keys(hooks)){
    const was=held[key];
    if(on){if(was)continue;const own=Object.hasOwn(e,key),prior=e[key];e[key]=hooks[key](prior.bind(e));held[key]={own,prior,mine:e[key]};}
    // 그사이 다른 쪽이 덧씌웠다면 남겨 두되 세지 않는다.
    else if(e[key]===was.mine){if(was.own)e[key]=was.prior;else delete e[key];delete held[key];}
   }
   shot=frame=null;
  }
 };
}
G.HonroShotMeter={create};
})(globalThis);
