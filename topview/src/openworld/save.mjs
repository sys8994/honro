// The one road is kept as it was left: who walks it, how far the story has come and
// where they last stood. The land itself is made anew each time.
const G=globalThis,VERSION=1;
const key=()=>G.HonroTopview.storageKey('road');
const copy=v=>v===undefined?undefined:JSON.parse(JSON.stringify(v));

export function readSave(){
  try{const row=JSON.parse(localStorage.getItem(key()));return row?.version===VERSION&&row.profile&&row.hero?row:null;}
  catch{return null;}
}
export const clearSave=()=>{try{localStorage.removeItem(key());}catch{/* Private windows have nothing to clear. */}};

export function writeSave(app,field){
  const {engine:e}=app,b=e.b,u=field.active;
  if(b.phase!=='aim'||app.done||!(u.hp>0))return false;
  const s=b.honroState??{},at=field.home??e.actorWorld(u);
  const people={};
  for(const v of b.units)if(v.honroCivilian||v.honroAlly){const p=e.actorWorld(v);people[v.id]={at:[p.x,p.y,p.z],...(v.honroResolved?{free:true}:{}),...(v.dead?{dead:true}:{})};}
  const profile=copy({...app.profile,heroes:b.heroes,honroBattle:null,honroGrowth:undefined});
  const row={version:VERSION,when:Date.now(),hero:u.cls,profile,at:[at.x,at.y,at.z],angle:u.angle,hp:u.hp/u.maxHp,focus:u.focus/u.maxFocus,
    selected:app.selected,journey:copy(b.honroJourney),act2:copy(s.act2),marks:(b.honroMarkers??[]).filter(m=>m.collected).map(m=>m.id),people,
    wild:field.wild?.keep(),known:field.places?.keep(),counters:copy(b.honroCounters)};
  try{localStorage.setItem(key(),JSON.stringify(row));return true;}
  catch(error){console.warn('저장하지 못했습니다',error);return false;}
}

/** The state of the story goes back before the first tick, so nothing happens twice. */
export function restore(app,field,row){
  const {engine:e}=app,b=e.b;
  const hidden=b.honroJourney?.hidden??{};
  if(row.journey){
    const was=row.journey.hidden??{};
    // Who has come in and who has left the road since the start.
    for(const id of Object.keys(hidden))if(!was[id]){b.units.push(hidden[id]);delete hidden[id];}
    for(const id of Object.keys(was)){const u=b.units.find(v=>v.id===id);if(u){hidden[id]=u;b.units=b.units.filter(v=>v!==u);}}
    b.honroJourney={...b.honroJourney,...row.journey,hidden,spawned:{}};
  }
  if(row.act2)(b.honroState??={}).act2={...b.honroState.act2,...row.act2};
  const taken=new Set(row.marks);
  for(const m of b.honroMarkers??[])if(taken.has(m.id))m.collected=true;
  for(const [id,p] of Object.entries(row.people??{})){
    const u=b.units.find(v=>v.id===id);if(!u)continue;
    if(p.free)u.honroResolved=true;
    e.placeWorldActor(u,{xyz:{x:p.at[0],y:p.at[1],z:p.at[2]}},true);
  }
  field.keptWild=row.wild;field.wild?.restore(row.wild);field.places?.restore(row.known);
  const u=field.active;
  field.putDown({x:row.at[0],y:row.at[1],z:row.at[2]});
  if(Number.isFinite(row.angle))u.angle=row.angle;
  u.hp=Math.max(1,Math.round(u.maxHp*(row.hp??1)));u.focus=Math.round(u.maxFocus*(row.focus??1));
  if(row.selected&&u.loadout.includes(row.selected))app.selected=app.selectedByUnit[u.id]=row.selected;
  b.sceneVersion=(b.sceneVersion||0)+1;
}
