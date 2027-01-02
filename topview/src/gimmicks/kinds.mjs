// Things on the field that one shot lets go. The same few laws hold in every
// chapter, so what is learnt on the first pass can be trusted on the last:
//   roll    logs behind a rope, a boulder on the lip of a bank — they go downhill
//   drop    a broken bough caught in its tree, a load on a hoist — straight down
//   topple  a dead trunk, a stalagmite, and any tree that is felled — it lies down along the push
//   burst   oil jars — fire and a shove outwards
//   ring    a bell in its house — it falls, and whoever stands near loses the next step
// Each shows by its own make what is about to give; nothing is hung on it as a mark.
// Each also belongs somewhere (SETTING): a thing with no reason to be there is left out.
// Nobody hangs a stone over a mountain path: what people built stays where they worked.
//
// Sizes are metres in the model's own frame (x across, y up, z forward), as sold
// in doodads.json. Damage is for a level-1 field and grows with the field's own
// monsters by the common curve (MONSTER_GROWTH.hp), and is worth two or three
// plain shots, or nobody would spend one on it: no chapter, id or difficulty
// has a number of its own.
export const GIMMICKS=Object.freeze({
  'log-pile':   {law:'roll',family:'logpile',name:'묶어 둔 통나무'},
  'trap-boulder':{law:'roll',family:'logpile',name:'비탈에 걸린 바위',r:.66,l:.44},
  'trap-snag':  {law:'drop',family:'gallows',name:'부러져 걸린 가지',hang:2.75,half:.30,lie:-1.0,radius:1.85,damage:225,push:430},
  'trap-load':  {law:'drop',family:'gallows',name:'매달아 둔 돌짐',hang:2.75,half:.42,lie:.38,radius:1.85,damage:225,push:430},
  'trap-bell':  {law:'ring',family:'gallows',name:'매달린 종',hang:2.55,half:.40,lie:1.25,radius:1.35,damage:165,push:300,reach:7.5},
  'trap-deadwood':{law:'topple',family:'deadwood',name:'밑동 썩은 고사목',tall:5.9,radius:.78,damage:200,push:460},
  'jangseung-great':{law:'topple',family:'deadwood',name:'밑동 삭은 큰 장승',tall:4.1,radius:.82,damage:215,push:480},
  'trap-column':{law:'topple',family:'pillar',name:'홀로 솟은 석순',tall:3.3,radius:.72,damage:200,push:460},
  'trap-oil':   {law:'burst',family:'oil',name:'기름독',radius:3.1,damage:145,push:520},
});
// Where each has a reason to be: what must stand within `near` metres, or what
// kind of ground. place-gimmicks.mjs proposes nothing else, and a test holds
// the authored list to it.
const TREES=/pine|willow|maple|persimmon|zelkova|guardtree|bamboo|fallen-pine|deadfall|cut-log/;
const YARD=/house|hut|shed|shop|store|forge|anvil|workshop|load-cart|quarry-cart|grain_cart|goods|cargo|jar|jige|port-|wharf|tent|lean-to|stall|boat|net-rack|net-heap|drying-rack|tools|lookout|pier/;
const HALL=/stele|tablet|stupa|court|banner|tent|gate|storehouse|watch-room|port-house|wharf|lookout|shrine/;
export const SETTING=Object.freeze({
  'log-pile':{open:true,by:TREES,near:12},'trap-boulder':{},
  'trap-snag':{open:true,by:TREES,near:12},'trap-deadwood':{open:true,by:TREES,near:12},
  'trap-column':{open:false},'jangseung-great':{open:true,by:/^jangseung/,near:9},
  'trap-load':{by:/hoist|quarry|cut-face|cut-offcuts|wedge-block|storehouse|wharf|workshop|forge/,near:9},
  'trap-bell':{by:HALL,near:9},'trap-oil':{by:YARD,near:6},
});
export const belongs=(asset,at,placements,open)=>{
  const {open:sky,by,near}=SETTING[asset];
  return (sky===undefined||sky===open)&&(!by||placements.some(p=>p.asset&&!/^trap-/.test(p.id)&&by.test(p.asset)&&Math.hypot(p.x-at.x,p.y-at.y)<near));
};
export const TREE=Object.freeze({law:'topple',radius:.62,damage:120,push:330});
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
