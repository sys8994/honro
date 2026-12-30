// Whether anybody would set out with an empty place on the belt that could be
// filled now. The inn answers it with words and a light on the fire; nothing
// stands in the way of leaving.

/** Active skills this hero could learn now, in the order of the page. */
export function openChoices(core,hero,cls){
  return core.TALENTS.filter(t=>t.cls===cls&&!hero.ranks[t.id]&&!core.SKILLS[t.id].basic&&!core.trainReason(hero,t.id))
    .sort((a,b)=>a.row-b.row||a.branch-b.branch).map(t=>t.id);
}
/** Who would set out with an empty place that could be filled. */
export function lacking(core,profile,crew){
  const active=id=>!core.SKILLS[id].basic&&!core.SKILLS[id].passive;
  return crew.filter(cls=>{
    const hero=profile.heroes[cls],belt=profile.loadouts[cls]??[];
    if(!hero||[1,2,3].every(slot=>belt[slot]))return false;
    return core.knownSkills(hero,cls).some(id=>active(id)&&!belt.includes(id))||openChoices(core,hero,cls).some(active);
  });
}
export function emptyBelts(app){
  const crew=(globalThis.HonroRestJourney.restPeople?.(app)??[]).filter(row=>!row.guest&&!row.incapacitated).map(row=>row.cls);
  return lacking(globalThis.HONRO_CORE,app.profile,crew);
}
