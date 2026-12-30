// Things on the field that one shot lets go. The same few laws hold in every
// chapter, so what is learnt on the first pass can be trusted on the last:
//   roll    logs behind a rope, a boulder on its wedge — they go downhill
//   drop    a load on a gallows — it comes straight down
//   topple  a cracked pillar, and any tree that is felled — it lies down along the push
//   burst   oil jars — fire and a shove outwards
//   ring    a hung bell — it falls, and whoever stands near loses the next step
// A strip of red cloth marks each of them; nothing else on the field wears one.
//
// Sizes are metres in the model's own frame (x across, y up, z forward), as sold
// in doodads.json. Damage is for a level-1 field and grows with the field's own
// monsters by the common curve (MONSTER_GROWTH.hp): no chapter, id or difficulty
// has a number of its own.
export const GIMMICKS=Object.freeze({
  'log-pile':   {law:'roll',family:'logpile',name:'묶어 둔 통나무'},
  'trap-boulder':{law:'roll',family:'logpile',name:'괴어 둔 바위',r:.66,l:.44},
  'trap-load':  {law:'drop',family:'gallows',name:'매달아 둔 돌짐',hang:2.75,radius:1.85,damage:150,push:430},
  'trap-bell':  {law:'ring',family:'gallows',name:'매달린 종',hang:2.55,radius:1.35,damage:105,push:300,reach:7.5},
  'trap-pillar':{law:'topple',family:'pillar',name:'금 간 돌기둥',tall:5.6,radius:.78,damage:130,push:460},
  'trap-oil':   {law:'burst',family:'oil',name:'기름독',radius:3.1,damage:88,push:520},
});
export const TREE=Object.freeze({law:'topple',radius:.62,damage:78,push:330});
/** Strength of the rope, wedge, crack or lid (N·s): any arrow is enough. */
export const TRIP=24;
export const HANG=Object.freeze({x:0,z:1.05});   // the load hangs clear of the legs, forward of them
export const growth=level=>1+.2*Math.max(0,level-1);
/** The level this field is fought at: the middle of whoever is posted there. */
export function fieldLevel(packet){
  const rows=Object.values(packet?.campaign?.manifest?.actorSites??{})
    .filter(r=>r&&Number.isFinite(r.level)&&!r.elite&&r.kind!=='npc'&&r.kind!=='ally').map(r=>r.level).sort((a,b)=>a-b);
  return rows.length?rows[rows.length>>1]:1;
}
export const dropTime=h=>Math.sqrt(2*Math.max(.05,h)/9.81);
export const TOPPLE_TIME=1.12;
const turn=(yaw,x,z)=>{const c=Math.cos(yaw),s=Math.sin(yaw);return [c*x+s*z,c*z-s*x];};
/** Where the hung thing hangs, on the map (x east, y south). */
export function hangPoint(p){
  const s=p.scale??1,[x,y]=turn(p.rotation??0,HANG.x*s,HANG.z*s);
  return {x:p.x+x,y:p.y+y};
}
