// The packs of the valley as living things: only those near enough to matter have
// bodies. The rest are remembered, with their dead.
import {packs as laid} from './packs.mjs';
import {regionAt} from './lands.mjs';

const G=globalThis;
const COME=80,GO=104,BACK=900;   // m, m, seconds of play until a cleared place fills again
const TETHER=[72,20];           // m from its home, m from the hero: a hunt this long and this far behind is given up
const STRAY=34;                  // m from home at which somebody who has lost the trail goes back

export class Wild {
  constructor(app,field){
    Object.assign(this,{app,field,time:0,next:0,queue:[]});
    this.packs=laid.map(row=>({...row,dead:0,cleared:0,out:null}));
    this.byId=new Map(this.packs.map(p=>[p.id,p]));
    this.cell=G.HonroTopview.space.cell??G.HonroTopview.space.map.cell;
  }
  get b(){return this.app.engine.b;}
  flag(id){return this.b.honroJourney?.flags?.[id];}
  /** Extra packs the story brings: {id,at,who,call,...}, never more than once. */
  add(rows){for(const row of rows)if(!this.byId.has(row.id)){const p={...row,dead:0,cleared:0,out:null,told:true};this.packs.push(p);this.byId.set(p.id,p);}}
  wanted(p){
    if(p.cleared)return !p.call&&!p.once&&this.time-p.cleared>BACK;
    if(p.call)return !!this.flag('call:'+p.call)&&!this.flag('over:'+p.call);
    if(p.need&&!this.flag(p.need))return false;
    return !(p.gone&&this.flag(p.gone));
  }
  tick(dt){
    this.time+=dt;
    if(this.queue.length)this.bringOne();
    if(this.time<this.next)return;
    this.next=this.time+.4;
    const at=this.field.at,{b}=this;
    for(const p of this.packs){
      const d=Math.hypot(p.at[0]-at.x,p.at[1]-at.y);
      if(p.out){this.follow(p,d,at);continue;}
      if(d<(p.call?COME*1.5:COME)&&this.wanted(p)){
        if(p.cleared){if(d<COME*.8)continue;p.cleared=0;p.dead=0;}
        p.out=new Map();
        this.queue.push(...p.who.map((_,i)=>({p,i})).filter(({i})=>!(p.dead>>>i&1)));
        // The nearest come first; nobody walks in on an empty field.
        this.queue.sort((a,z)=>this.near(a,at)-this.near(z,at));
      }
    }
    for(const u of b.units)if(u.dead&&u.side===1&&!u.wild&&u.honroSpawnSource==='wild')this.dismiss(u);
  }
  near({p,i},at){const w=p.who[i];return Math.hypot(w.x-at.x,w.y-at.y);}
  bringOne(){
    const {p,i}=this.queue.shift(),who=p.who[i];
    if(!p.out)return;
    const {app,b}=this,m=G.HonroTopview.space.map.campaignPlacement.unitsPerMeter,before=b.units.length;
    const foot=app.engine.combat3d.support(who.x,who.y,who.z+.6,f=>f.landable);
    const spot=app.engine.combat3d.toLegacy?.({x:who.x,y:who.y})??{x:who.x*m,y:who.y*m};
    const made=G.HonroAllies.execute(app,{type:'spawn',n:1,kind:who.kind,level:who.level,...(who.elite&&{elite:true}),
      ...((who.name||who.scale||who.body||who.actor)&&{actor:{...(who.name&&{name:who.name}),...(who.scale&&{tvCteActorScale:who.scale}),...(who.body&&{folk:who.body}),...who.actor}}),
      x:spot.x,y:spot.y,maxDistance:this.cell*3,clearance:4,tvAuthored:true,tvSurface:{z:foot?.z??who.z,surfaceId:foot?.surfaceId??'ground'},
      tvHeading:this.heading(p,who),contributionSource:p.id+'/'+i,source:'wild'});
    const u=made&&b.units.length>before?b.units.at(-1):null;
    if(!u){p.dead|=1<<i;return;}
    const C=G.HONRO_CORE;
    if(who.as){C.applyMonsterStats(u,who.as,who.level);u.honroMonsterPattern=who.as;}
    if(who.hp){u.maxHp=Math.round(u.maxHp*who.hp);u.hp=u.maxHp;}
    else if(who.scale>1.1&&who.elite){u.maxHp=Math.round(u.maxHp*(1+(who.scale-1)*3));u.hp=u.maxHp;}
    if(who.might)u.attack*=who.might;
    u.group=1000+this.packs.indexOf(p);
    u.wild=p.id;u.wildIndex=i;
    u.tvBehavior={...u.tvBehavior,mission:p.mission??'hunt',alarm:p.id,...(p.radius&&{radius:p.radius})};
    u.xpBudget=Math.max(4,Math.round(C.xpToNext(Math.min(24,who.level))/46*(C.MONSTER_KINDS[who.as??who.kind]?.xp??1)*(who.elite?2.2:1)*(who.worth??1)));u.xpGranted=0;
    if(p.call&&!p.calm){u.awake=true;u.aggroUntil=b.round+6;}else{u.awake=false;delete u.aggroUntil;}
    p.out.set(i,u.id);
  }
  heading(p,who){
    const a=((who.x*7.3+who.y*3.1)%6.283)*.6+Math.atan2(who.y-p.at[1],who.x-p.at[0]);
    return {x:Math.cos(a),y:Math.sin(a)};
  }
  follow(p,d,at){
    const {b}=this,e=this.app.engine;let alive=0,busy=false;
    for(const [i,id] of p.out){
      const u=b.units.find(v=>v.id===id);
      if(!u){p.out.delete(i);p.dead|=1<<i;continue;}
      if(u.dead||u.hp<=0){
        p.dead|=1<<i;
        const q=e.actorWorld(u);u.fellAt??=this.time;
        if(this.time-u.fellAt>75||this.time-u.fellAt>14&&Math.hypot(q.x-at.x,q.y-at.y)>46){this.dismiss(u);p.out.delete(i);}
        continue;
      }
      alive++;
      const q=e.actorWorld(u),near=Math.hypot(q.x-at.x,q.y-at.y);
      if(!p.call&&d>TETHER[0]&&near>TETHER[1]&&u.awake){u.awake=false;delete u.aggroUntil;}
      if(u.awake&&near<62||u.aggroUntil>=b.round)busy=true;
    }
    const waiting=this.queue.some(q=>q.p===p);
    if(!alive&&!waiting&&!p.cleared&&p.who.every((_,i)=>p.dead>>>i&1)){p.cleared=Math.max(1,this.time);this.field.onCleared?.(p);}
    if(!p.out.size&&!waiting){p.out=null;return;}
    // Out of sight and out of mind, unless somebody is still running after the hero.
    const strayed=!busy&&d>STRAY+COME*.6;
    if(d>(p.call?GO*1.7:GO)&&!busy||strayed&&d>GO)this.release(p);
  }
  release(p){
    for(const [,id] of p.out){const u=this.b.units.find(v=>v.id===id);if(u)this.dismiss(u);}
    p.out=null;this.queue=this.queue.filter(q=>q.p!==p);
  }
  dismiss(u){
    const {b}=this,{field}=this;
    b.units=b.units.filter(v=>v!==u);b.queue=(b.queue??[]).filter(id=>id!==u.id);
    field.forget(u);
  }
  /** Everyone of a call, or within a ring, is down. */
  quiet({call,x,y,r}){
    return this.packs.every(p=>call?p.call!==call||p.cleared:p.call&&!this.flag('call:'+p.call)||p.cleared||p.need&&!this.flag(p.need)||Math.hypot(p.at[0]-x,p.at[1]-y)>r);
  }
  left({call,x,y,r}){
    let n=0;for(const p of this.packs)if(!p.cleared&&(call?p.call===call:(!p.call||this.flag('call:'+p.call))&&(!p.need||this.flag(p.need))&&Math.hypot(p.at[0]-x,p.at[1]-y)<=r))for(let i=0;i<p.who.length;i++)if(!(p.dead>>>i&1))n++;
    return n;
  }
  /** A place the story has made safe stays so. */
  settle(x,y,r){for(const p of this.packs)if(!p.call&&Math.hypot(p.at[0]-x,p.at[1]-y)<=r){p.once=true;if(!p.cleared){if(p.out)this.release(p);p.cleared=1;}}}
  keep(){return {time:Math.round(this.time),rows:Object.fromEntries(this.packs.filter(p=>p.dead||p.cleared||p.once).map(p=>[p.id,[p.dead,Math.round(p.cleared),p.once?1:0]]))};}
  restore(row){
    if(!row)return;
    this.time=row.time??0;this.next=0;
    for(const [id,[dead,cleared,once]] of Object.entries(row.rows??{})){const p=this.byId.get(id);if(p)Object.assign(p,{dead,cleared,once:!!once});}
  }
  get level(){return regionAt(this.field.at.x,this.field.at.y).level;}
}
