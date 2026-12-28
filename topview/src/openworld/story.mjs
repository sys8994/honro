// The first act as one walk. The order of what is found out is the campaign's; where it
// happens is where those places lie in the valley, and nothing on the way is a gate:
// whoever goes the long way round finds the same people still waiting.
import {fromStage as f} from './atlas.mjs';
import {rests,sights} from './lands.mjs';
import {finds,deeds} from './finds.mjs';
import {camps,scenes} from './tale.mjs';
import {cast,others,smalltalk} from './cast.mjs';
import {hero} from './hero.mjs';

const G=globalThis,LETTER={archer:'a',mage:'m',knight:'k',occultist:'o'};
const J=()=>G.HonroAct2Journey;
const say=(id,...more)=>[{say:id},...more];
const call=(...ids)=>({set:ids.map(id=>'call:'+id)});
const over=(...ids)=>({flag:ids.map(id=>'over:'+id)});

// ── The main road ────────────────────────────────────────────────────
const touch=(id,title,label,verb,more={})=>({id,kind:'interact',title,label,verb:{any:verb},free:true,...more});
const come=(id,title,label,radius,more={})=>({id,kind:'reach',title,label,radius,...more});
const win=(id,title,label,flags,at,more={})=>({id,kind:'when',title,label,when:over(...flags),at,...more});
const steps=[
  ...[1,2,3].map(n=>touch('lamp'+n,'길목의 등을 켠다','길가의 등','불 붙이기',{parallelGroup:'lamps',effects:[{sound:'lamp'}]})),
  touch('wood','묶인 나무꾼을 풀어 준다','나무꾼','매듭 끊기',{guarded:7,effects:say('wood',call('s01'))}),
  win('wooded','산군 사슴을 물리친다','산군 사슴',['s01'],'herd',{effects:say('wooded')}),
  come('bier','큰내의 장례 행렬을 찾는다','장례 행렬',8.5,{effects:say('bier',call('s02'))}),
  {id:'shoulder',kind:'when',title:'상여 곁을 지키며 내려간다',label:'어깨 바꾸는 자리',when:{flag:'arrived:bier'},at:'bier-end',effects:say('shoulder')},
  come('ferry','서낭나루로 내려간다','서낭나루',7.5,{effects:say('ferry',call('ferry'))}),
  win('ferryfell','걸어 다니는 나루장승을 부순다','나루장승',['ferry'],'ferry-boss',{effects:say('ferryfell',{set:'ledger-near'})}),
  touch('ledger','홍만의 장부를 살핀다','홍만의 장부','펼쳐 보기',{effects:say('ledger')}),
  come('gate','산마을 북문으로 간다','산마을 북문',6.5,{effects:say('gate')}),
  ...[1,2,3].map(n=>touch('door'+n,'이웃들의 문을 두드린다',['분이네','할머니 댁','짐꾼네'][n-1],'문 두드리기',{parallelGroup:'doors',effects:say('door'+n,call('door'+n))})),
  win('gatesaved','몰려온 것들에게서 마을을 지킨다','산마을 북문',['door1','door2','door3'],'gate',{effects:say('gatesaved')}),
  come('falls','봉명폭포로 올라간다','봉명폭포',8,{effects:say('falls')}),
  touch('water','담허와 함께 물길을 연다','물길진','진 열기',{effects:say('water',{enter:{units:['cleat-post']}},call('s05'))}),
  {id:'cleat',kind:'defeat',target:'cleat-post',title:'갈라진 물 뒤의 주박목을 부순다',label:'주박목',effects:say('cleat')},
  come('bridge','벼랑 나무다리로 간다','끊어진 나무다리',7,{effects:say('bridge',call('s06','pier'))}),
  {id:'stretcher',kind:'when',title:'들것 곁을 지키며 오른다',label:'다리 위 언덕',when:{all:[{flag:'arrived:litter'},over('pier')]},at:'litter-end',effects:say('stretcher')},
  come('doldang','돌당골로 간다','돌당골',9,{effects:say('doldang')}),
  ...[1,2,3].map(n=>touch('free'+n,'세 사람에게서 혼을 떼어 낸다',['덕수','월이','칠복'][n-1],'혼 떼어 내기',{parallelGroup:'bound',guarded:6,effects:say('free'+n,call('free'+n))})),
  win('doldangsaved','떨어져 나온 혼을 물리친다','돌당골',['free1','free2','free3'],'doldang-yard',{effects:say('doldangsaved')}),
  come('bierhouse','상엿집 등성이로 돌아간다','상엿집 등성이',9,{effects:say('bierhouse',{enter:{units:['knot-west','knot-east']}},call('bier','s08'))}),
  {id:'knotwest',kind:'defeat',target:'knot-west',title:'상여를 맨 말뚝을 부순다',label:'서쪽 말뚝',parallelGroup:'knots'},
  {id:'knoteast',kind:'defeat',target:'knot-east',title:'상여를 맨 말뚝을 부순다',label:'동쪽 말뚝',parallelGroup:'knots'},
  win('biersaved','떠도는 꼭두상여를 멈춘다','꼭두상여',['bier'],'bier-boss',{effects:say('biersaved',{set:'biersaved-near'})}),
  come('yard','바람 없는 윗마당으로 간다','윗마당',8,{effects:say('yard')}),
  touch('receiver1','나무 양쪽에 받이진을 편다','서쪽 받이터','받이진 펴기',{parallelGroup:'receivers',guarded:5,effects:[call('recv1')]}),
  touch('receiver2','나무 양쪽에 받이진을 편다','동쪽 받이터','받이진 펴기',{parallelGroup:'receivers',guarded:5,effects:[call('recv2')]}),
  win('receivers','받이진으로 몰려온 것들을 막는다','윗마당',['recv1','recv2'],'sodan-tree'),
  touch('sodan','줄을 쥔 이에게 다가간다','소단','다가가기',{effects:say('sodan')}),
  come('siege','신수 아래로 간다','신수',7,{effects:say('siege',call('siege1'))}),
  win('siege2','실이 풀릴 때까지 마당을 지킨다','신수',['siege1'],'altar',{effects:say('siege2',call('siege2'))}),
  win('siege3','실이 풀릴 때까지 마당을 지킨다','신수',['siege2'],'altar',{effects:say('siege3',call('siege3'))}),
  win('held','실 끝을 문 넋을 떼어 낸다','신수',['siege3'],'altar'),
  touch('release','마지막 한 가닥을 놓는다','마지막 실','놓아주기',{effects:say('release')}),
  come('ending','동쪽 고개로 올라간다','동쪽 고개',7,{effects:say('ending')}),
  // The valley stays open. This is not something to be finished.
  {id:'wander',kind:'when',title:'못 가 본 길을 걷는다',label:'골짜기',when:{flag:'never'},nowhere:true},
];

// ── Where ─────────────────────────────────────────────────────────────
const spot=(id,p)=>[id,p.slice(0,2)];
export const anchors={
  start:[87,389],exit:[619,233],
  lamp1:f(1,28.5,35.6),lamp2:f(1,1.6,8.6),lamp3:f(1,25,-21.5),wood:f(1,28.8,-18.2),herd:[73,312],
  bier:f(2,66.2,93),'bier-end':f(2,47,12),
  ferry:f(3,18.4,39.2),'ferry-boss':f(3,47.2,64.6),ledger:f(3,60.2,42.2),
  gate:f(4,54,34),door1:f(4,63.4,43.6),door2:f(4,41.4,46),door3:f(4,45,58.6),
  falls:f(5,54,56.4),water:f(5,54,55.4),cleat:f(5,57.45,36.1),
  bridge:f(6,49.4,48.6),'pier-boss':f(6,61.4,51.2),'litter-end':f(6,75,44.6),
  doldang:f(7,56,54),free1:f(7,34,86.4),free2:f(7,79.6,62.8),free3:f(7,46.2,30.6),'doldang-yard':[452,245],
  bierhouse:f(8,57.4,12),'bier-boss':f(8,74,27.4),knotwest:f(8,21.4,31),knoteast:f(8,91.4,32.6),
  yard:f(9,45,65),receiver1:f(9,27,33.8),receiver2:f(9,79.8,33),'sodan-tree':f(9,41,24),sodan:f(9,37.4,19.8),
  siege:f(10,78,48),altar:f(10,78,47),release:f(10,80.2,46.8),ending:[619,233],
};
const BIER=[[66.2,93],[63.4,87.6],[58.8,76],[55.4,63],[53.2,56.4],[50.2,49.6],[48.4,43.4],[46.6,37],[44.5,30.5],[43.4,24],[45,18]].map(p=>f(2,...p));
const LITTER=[[51.4,52.5],[60,54],[61.8,56.4],[63.8,62.6],[66.8,69.4],[69.4,75.6],[71.6,80.2],[74.6,81.4],[76.8,78.4],[76.6,73.4],[75.6,66.8],[74.2,60],[72.8,54],[74.8,48.6]].map(p=>f(6,...p));
BIER.forEach((p,i)=>{anchors['bier/'+i]=p;});LITTER.forEach((p,i)=>{anchors['litter/'+i]=p;});
for(const r of rests)anchors['rest-'+r.id]=[r.x,r.y];
for(const [id,,x,y] of finds)anchors['find-'+id]=[x,y];
for(const [id,,,x,y] of deeds)anchors[id]=[x,y];
for(const [id,,,rows] of cast)rows.forEach(([,x,y],i)=>{if(x!==null)anchors[`at/${id}/${i}`]=[x,y];});
/** Points as the ground of the finished map lets one stand there (tools: stands.mjs). */
export function settle(points){for(const [id,p] of Object.entries(points))if(anchors[id])anchors[id]=p;for(const [id] of cast)people[id].site=first(id);}

for(const s of steps)anchors[s.id]??=anchors[s.at]??anchors.ending;

const first=id=>anchors[Object.keys(anchors).find(k=>k.startsWith(`at/${id}/`))];
export const people=Object.fromEntries(cast.map(([id,name,body])=>[id,{kind:'npc',role:'folk',site:first(id),name,body}]));
people['cleat-post']={kind:'target',role:'post',site:'cleat',name:'주박목',body:'binding_wood'};
people['knot-west']={kind:'target',role:'post',site:'knotwest',name:'서쪽 말뚝',body:'binding_post'};
people['knot-east']={kind:'target',role:'post',site:'knoteast',name:'동쪽 말뚝',body:'binding_post'};

// ── What may be touched on the way ────────────────────────────────────
// A row counts from the moment its flag is up until the next one's is.
const rowsOf=(prefix,rows)=>rows.map(([since],i)=>{
  const later=rows.slice(i+1).map(([id])=>({not:{flag:id}}));
  return {if:{all:[...(since?[{flag:since}]:[]),...later]},say:`${prefix}:${i}`};
});
const uses=[
  ...rests.map(r=>({id:'rest-'+r.id,label:r.name,verb:'불가에서 쉬기',free:true,again:true,...(r.until&&{when:{flag:r.until}}),do:[{set:'resting:'+r.id}]})),
  ...finds.map(([id,label])=>({id:'find-'+id,label,verb:'살펴보기',free:true,again:true,do:[{set:'seen:'+id},{say:'find-'+id}]})),
  ...deeds.map(([id,label,verb])=>({id,label,verb,free:true,do:[{set:id},{say:id}]})),
  ...Object.entries(smalltalk).map(([id,rows])=>({id:'talk-'+id,label:cast.find(([c])=>c===id)[1],verb:'말 걸기',target:id,range:2.4,free:true,again:true,
    ...(rows[0][0]&&{when:{flag:rows[0][0]}}),do:rowsOf('talk-'+id,rows)})),
];
for(const id of Object.keys(smalltalk))anchors['talk-'+id]=first(id);

// The field clears itself of foes it did not lay out, so a post takes its side when it comes in.
const post={honroPost:true,honroObjectiveTarget:false,honroCivilian:false,loadout:[],honroNonlethal:false,awake:false};
export const plan={
  stage:11,name:'연목 골짜기',steps,uses,traces:{},
  units:[
    ...cast.map(([id,name,body])=>({id,name,h:/boy|child/.test(body)?66:body==='funeral_bier'?120:92,r:body==='funeral_bier'?60:20,offstage:true,traits:{folk:body}})),
    ...[['cleat-post','주박목',900,'binding_wood'],['knot-west','서쪽 말뚝',1300,'binding_post'],['knot-east','동쪽 말뚝',1300,'binding_post']]
      .map(([id,name,hp,body])=>({id,name,hp,h:150,r:26,offstage:true,traits:{...post,folk:body}})),
  ],
  rules:[
    {id:'lit',now:true,when:{all:[{done:['lamp1','lamp2','lamp3']},{not:{done:'wood'}}]},do:[{say:'lamps'}]},
    {id:'cut',now:true,when:{done:['knotwest','knoteast']},do:[{say:'knots'},{set:'knots-cut'}]},
    {id:'one-receiver',now:true,when:{any:[{done:'receiver1'},{done:'receiver2'}]},do:[{say:'receiver1'}]},
    {id:'to-bier',now:true,when:{done:'wood'},do:[{set:'wooded-near'}]},
  ],
};

// ── Words for the one who walks ───────────────────────────────────────
const camp=(id,since)=>`camp-${id}-${since}`;
export function wordsFor(cls){
  const me=LETTER[cls],mine=rows=>rows.filter(([,,who])=>!who||who.includes(me)).map(([a,b])=>[a,b]),events={};
  for(const [id,rows] of Object.entries(scenes))events[id]=mine(rows);
  for(const [id,list] of Object.entries(camps))for(const [since,rows] of list){const said=mine(rows);if(said.length)events[camp(id,since)]=said;}
  const name=G.HONRO_CONTENT.hero[cls].name;
  for(const [id,,,,seen,by] of finds)events['find-'+id]=[['서술',seen],...(by[me]?[[name,by[me]]]:[])];
  for(const [id,,,,,done] of deeds)events[id]=[['서술',done]];
  for(const [id,rows] of Object.entries(smalltalk))rows.forEach(([,lines],i)=>{events[`talk-${id}:${i}`]=lines;});
  return {rest:{},goal:'사라진 이들이 지나간 길을 따라간다',guide:'',storySummary:'',narration:[],failure:[],story:[],outro:[],events,beats:{}};
}

// ── The day ───────────────────────────────────────────────────────────
// Minutes since the first midnight, by what has been done.
const HOURS=[['',352],['wood',378],['wooded',400],['bier',430],['shoulder',500],['ferry',560],['ledger',640],['gate',720],['gatesaved',790],['falls',860],['cleat',930],['bridge',990],['stretcher',1040],['doldang',1078],
  ['doldangsaved',1120],['bierhouse',1165],['biersaved',1214],['yard',1270],['receivers',1300],['sodan',1330],['siege',1390],['siege3',1500],['release',1700],['ending',1790]];
export const chaptersOf=[['open','1 고갯주막'],['bier','2 강 건너 상여길'],['ferry','3 서낭나루'],['gate','4 산마을 북문'],['falls','5 봉명폭포'],['bridge','6 끊어진 나무다리'],['doldang','7 돌당골'],['bierhouse','8 상엿집'],['yard','9 바람 없는 마당'],['siege','10 신수 아래'],['ending','동쪽 고개']];

// Packs that only the story brings. z is read from the ground when they are laid.
const row=(kind,level,[x,y],more={})=>({kind,level,x,y,...more});
const about=([x,y],r,n,turn=0)=>Array.from({length:n},(_,i)=>[x+Math.cos(turn+i/n*Math.PI*2)*r,y+Math.sin(turn+i/n*Math.PI*2)*r]);
const bring=(id,name,at,who)=>({id:'story-'+id,at,call:name,who});
function brought(){
  const boss=anchors['ferry-boss'],pier=anchors['pier-boss'],bier=anchors['bier-boss'],last=[anchors.altar[0]+9,anchors.altar[1]+2];
  const freed=(n,kind,level,name,extra)=>bring('free'+n,'free'+n,anchors['free'+n],[row(kind,level,about(anchors['free'+n],3.2,1,n*2)[0],{name,elite:true,hp:1.5}),...about(anchors['free'+n],9,extra.length,n).map((p,i)=>row(extra[i],level-1,p))]);
  return [
    bring('ferry','ferry',boss,[row('warden',7,boss,{name:'나루장승',as:'naruWarden',body:'ferry_warden',elite:true,hp:2.4,worth:3}),...about(boss,8,3,1).map(p=>row('drowned',5,p)),...about(boss,11,2,2.4).map(p=>row('hound',5,p))]),
    bring('pier','pier',pier,[row('warden',10,pier,{name:'교각귀',as:'bridgeWarden',body:'pier_warden',elite:true,hp:2.4,worth:3})]),
    freed(1,'ghost',10,'덕수에게 얹혔던 것',['shade','hound','hound']),
    freed(2,'shade',10,'월이에게 얹혔던 것',['ghost','ghost','crow']),
    freed(3,'ghost',11,'칠복에게 얹혔던 것',['mourner','hound','hound','hound']),
    bring('bier','bier',bier,[row('mourner',12,bier,{name:'꼭두상여',as:'bier',body:'funeral_bier',elite:true,hp:2.8,worth:3})]),
    bring('end','siege3',last,[row('shade',15,last,{name:'실 끝을 문 넋',scale:1.6,elite:true,hp:3.2,worth:4}),...about(last,6,4).map(p=>row('ghost',13,p))]),
  ];
}
// The waves the chapters kept for their events, told apart for the places that wake them.
const SPLIT={'s04-5':'door1','s04-6':'door2','s04-7':'door3','s09-7':'recv1','s09-8':'recv2',
  's10-0':'siege1','s10-7':'siege1','s10-9':'siege1','s10-5':'siege1','s10-1':'siege2','s10-6':'siege2','s10-4':'siege2','s10-8':'siege2','s10-10':'siege2','s10-2':'siege3','s10-3':'siege3','s10-11':'siege3'};
const CONVOYS=[
  {id:'bier',lead:'bier-car',train:['bearer-1','yeonsil','bearer-2','p-damheo','p-seolo'],path:BIER.length,from:'bier',until:'shoulder',speed:1.75},
  {id:'litter',lead:'litter',train:['nowi','p-hwigyeom','p-damheo','p-seolo'],path:LITTER.length,from:'bridge',until:'stretcher',speed:1.75},
];
const GEAR={archer:{'':'eq_se_start',ledger:'eq_se_ledger'},mage:{'':'eq_da_join',gatesaved:'eq_da_gate'},knight:{'':'eq_hw_join',biersaved:'eq_hw_bier'},occultist:{'':'eq_so_join',doldangsaved:'eq_so_resident'}},SHARED={shoulder:'eq_co_01',cleat:'eq_co_02',stretcher:'eq_co_t1_choice'};
const NEAR=88,FAR=104,PACE=2.4,WAIT=24;

export class Story {
  constructor(app,field){
    Object.assign(this,{app,field});
    this.mine=others[hero()];
    field.wild.packs.forEach(p=>{if(SPLIT[p.id])p.call=SPLIT[p.id];});
    this.leg={};
  }
  get b(){return this.app.engine.b;}
  get state(){return this.b.honroJourney;}
  flag(id){return !!this.state.flags[id];}
  set(...ids){for(const id of ids)J().flag(this.b,id);}
  done(id){return !!this.state.flags[id];}
  begin(resumed){
    const {app,field}=this,e=app.engine,z=(x,y)=>e.combat3d.support(x,y,Infinity,q=>q.landable)?.z??0;
    field.wild.add(brought().map(p=>({...p,who:p.who.map(w=>({...w,z:z(w.x,w.y)}))})));
    if(resumed)field.wild.restore(field.keptWild);
    for(const flag of Object.keys(this.state.flags))if(flag.startsWith('call:'))this.settleCall(flag.slice(5));
    this.presence(true);
    this.gear();
    if(!resumed)J().run(app,[{say:'open'}]);
  }
  hour(){let at=HOURS[0][1];for(const [id,h] of HOURS)if(!id||this.done(id))at=h;return at;}
  song(){
    if(this.done('siege')&&!this.done('release'))return {state:'battle',stage:10,event:this.flag('call:siege3'),near:true};
    const boss=['ferry','pier','bier'].find(id=>this.flag('call:'+id)&&!this.flag('over:'+id)&&this.field.hunted);
    return boss?{state:'battle',stage:{ferry:3,pier:6,bier:8}[boss],near:true}:null;
  }

  tick(){
    if(this.app.dialogue)return;
    const {state,app,field}=this;
    for(const id of Object.keys(state.flags))if(id.startsWith('resting:')){J().flag(this.b,id,false);this.rest(id.slice(8));}
    for(const u of this.b.units)if(u.honroPost&&u.side!==1)u.side=1;
    this.presence();
    for(const row of CONVOYS)this.convoy(row);
    if(this.flag('call:bier')){
      (this.b.honroState??={}).stage8Bier??={completedOnce:true,status:'settled'};
      // While a post still holds its rope the bier mends itself.
      if(!this.flag('knots-cut'))for(const u of this.b.units)if(u.wild==='story-bier'&&!u.dead){u.shield=Math.max(u.shield||0,Math.round(u.maxHp*.35));u.hp=Math.max(u.hp,Math.round(u.maxHp*.8));}
    }
    if(this.told!==this.count()){this.told=this.count();this.gear();if(this.ready)field.save();this.ready=true;}
    app.dirty=true;
  }
  count(){return Object.keys(this.b.honroState?.act2?.done??{}).length;}
  rest(id){
    const said=(camps[id]??[]).map(([since])=>since).find(since=>this.done(since)&&!this.flag('told:'+camp(id,since))&&wordsHere(camp(id,since)));
    this.field.rest(id);
    if(said){this.set('told:'+camp(id,said));this.field.afterRest=()=>J().run(this.app,[{say:camp(id,said)}]);}
  }

  // ── People ──
  where(rows){let k=-1;rows.forEach(([since],i)=>{if(!since||this.flag(since))k=i;});return k;}
  presence(now=false){
    const {b,state,field}=this,e=this.app.engine,{at}=field,product=G.HonroTopview;
    const moving=new Set(CONVOYS.filter(c=>this.done(c.from)&&!this.done(c.until)).flatMap(c=>[c.lead,...c.train]));
    let budget=now?99:2;
    for(const [id,,body,rows] of cast){
      const u=b.units.find(v=>v.id===id),hidden=state.hidden[id];
      if(body===this.mine){if(u)J().run(this.app,[{leave:id}]);continue;}
      const k=this.where(rows),key=`at/${id}/${k}`,spot=k<0||rows[k][1]===null?null:anchors[key];
      if(moving.has(id)&&spot&&(this.onway??={})[id]){if(u)continue;}
      const there=u?e.actorWorld(u):null;
      const goal=spot&&Math.hypot(spot[0]-at.x,spot[1]-at.y),seen=there&&Math.hypot(there.x-at.x,there.y-at.y);
      if(u&&!spot){if(seen>16||now)J().run(this.app,[{leave:id}]);continue;}
      if(!spot)continue;
      if(!u){
        if(hidden&&goal<NEAR&&budget-->0){J().run(this.app,[{enter:{units:[id],at:key}}]);const v=b.units.find(q=>q.id===id);if(v){v.standing=key;v.tvStance??=undefined;this.face(v);}}
        continue;
      }
      if(u.standing!==key&&!state.walks[id]){
        const gap=Math.hypot(there.x-spot[0],there.y-spot[1]);
        if(gap<1.6)u.standing=key;
        else if(gap<48&&seen<60)J().run(this.app,[{walk:{units:[id],to:key,speed:2.6}}]);
        else if(seen>20||gap>120||now){product.journeyPlace(e,u,key);u.standing=key;}
      }
      if(goal>FAR&&seen>FAR)J().run(this.app,[{leave:id}]);
      else if(seen<7&&!state.walks[id])this.face(u);
    }
  }
  /** Whoever stands about looks at the one who comes up to them. */
  face(u){const e=this.app.engine,a=e.actorWorld(u),h=this.field.at;if(!u.folk||!/bier|stretcher/.test(u.folk))e.face(u,h.x-a.x,h.y-a.y);}

  // ── A slow walk beside something that is carried ──
  convoy({id,lead,train,path,from,until,speed}){
    if(!this.done(from)||this.done(until)||this.flag('arrived:'+id))return;
    const {b,state}=this,e=this.app.engine,u=b.units.find(v=>v.id===lead);
    if(!u){this.presence(true);return;}
    (this.onway??={})[lead]=true;
    const here=e.actorWorld(u),counts=state.counts,key='leg:'+id;
    const pressed=b.units.some(v=>{if(v.side!==1||v.dead||v.hp<=0||!v.awake||v.honroPost)return false;const p=e.actorWorld(v);return Math.hypot(p.x-here.x,p.y-here.y)<9;});
    const far=Math.hypot(this.field.at.x-here.x,this.field.at.y-here.y)>WAIT;
    const next=anchors[`${id}/${counts[key]??0}`];
    if(next&&Math.hypot(next[0]-here.x,next[1]-here.y)<2.6)counts[key]=(counts[key]??0)+1;
    if((counts[key]??0)>=path){this.set('arrived:'+id);for(const v of [lead,...train]){delete state.walks[v];this.onway[v]=false;}return;}
    if(pressed||far){
      if(state.walks[lead])for(const v of [lead,...train])delete state.walks[v];
      const why=pressed?'짐승이 물러나야 걸음을 뗄 수 있습니다.':'뒤처졌습니다. 곁으로 돌아가세요.';
      if(this.why!==why&&(far||pressed)){this.why=why;this.app.notify(why);}
      return;
    }
    this.why=null;
    const to=`${id}/${counts[key]??0}`;
    if(state.walks[lead]?.to!==to)J().run(this.app,[{walk:{units:[lead],to,speed:speed}}]);
    let ahead=lead;
    for(const v of train){
      if(!b.units.some(q=>q.id===v))continue;
      this.onway[v]=true;
      if(state.walks[v]?.follow!==ahead)J().run(this.app,[{follow:{units:[v],to:ahead,speed:PACE}}]);
      ahead=v;
    }
  }

  // ── Packs ──
  settleCall(id){if(!this.flag('over:'+id)&&this.field.wild.quiet({call:id}))this.set('over:'+id);}
  onCleared(p){
    for(const w of p.who)if(w.name)this.set('felled:'+w.name);
    if(p.call)this.settleCall(p.call);
  }

  // ── What the road leaves in the hero's hands ──
  gear(){
    const {app}=this,E=G.HonroEquipment;if(!E?.grant)return;
    const list=[...Object.entries(GEAR[hero()]),...Object.entries(SHARED)].filter(([since])=>!since||this.done(since)).map(([,id])=>id);
    for(const id of list)if(!this.flag('gear:'+id)){try{if(E.grant(app.profile,id)!==false)this.set('gear:'+id);}catch(error){console.warn('장비',id,error);this.set('gear:'+id);}}
  }

  // ── The director's hand ──
  chapters(){return chaptersOf;}
  jump(id){
    const {b,app,field}=this,all=b.honroAct2Steps,k=id==='open'?0:all.findIndex(s=>s.id===id),memory=G.HonroAct2.memory(b);
    for(const s of all.slice(0,k)){
      if(memory.done[s.id])continue;
      memory.done[s.id]=true;this.set(s.id);const m=b.honroMarkers.find(q=>q.id===s.id);if(m)m.collected=true;
      for(const eff of s.effects??[])for(const flag of [].concat(eff.set??[])){this.set(flag);if(flag.startsWith('call:')){this.set('over:'+flag.slice(5));for(const p of field.wild.packs)if(p.call===flag.slice(5)){if(p.out)field.wild.release(p);p.cleared=1;}}}
    }
    for(const r of plan.rules)if(J().test(b,r.when))this.state.fired[r.id]=1;
    for(const flag of ['arrived:bier','arrived:litter','knots-cut'])if(k>all.findIndex(s=>s.id===(flag==='arrived:bier'?'shoulder':flag==='arrived:litter'?'stretcher':'knoteast')))this.set(flag);
    for(const v of ['cleat-post','knot-west','knot-east'])if(k>all.findIndex(s=>s.target===v)&&this.state.hidden[v])this.state.hidden[v].hp=0;
    const at=anchors[id==='open'?'start':id],ahead=anchors[all[Math.max(0,k-1)]?.at??all[Math.max(0,k-1)]?.id]??at,d=Math.hypot(ahead[0]-at[0],ahead[1]-at[1])||1,turn=Math.atan2(ahead[1]-at[1],ahead[0]-at[0]);
    // A dozen steps short of it, on the side one comes from, with dry feet.
    const e=app.engine,dry=[0,.5,-.5,1,-1,1.6,-1.6,2.4,-2.4,3.1].flatMap(a=>[14,10,6].map(r=>[at[0]+Math.cos(turn+a)*Math.min(r,d),at[1]+Math.sin(turn+a)*Math.min(r,d)]))
      .find(([x,y])=>{const g=e.combat3d.support(x,y,Infinity,q=>q.landable);return g&&!e.combat3d.movement.standIssue(g,.42)&&e.combat3d.movement.waterDepth(g)<.2;})??at;
    field.putDown({x:dry[0],y:dry[1]});e.face(field.active,at[0]-dry[0],at[1]-dry[1]);app.scene.lookAhead();
    this.presence(true);app.dirty=true;
  }
}
const wordsHere=id=>!!G.HonroNarrativeCatalogue.rows(`11.events.${id}`)?.length;
