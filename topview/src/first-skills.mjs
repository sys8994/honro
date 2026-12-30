// The moment before the road. A hero with points to spend and an empty place
// on the belt is asked once what to take along. The very first time that is a
// plain choice of cards; later it opens the ordinary skill page.
import {skillCopy} from './armory-copy.mjs';
const esc=value=>String(value??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'})[c]);

/** Active skills this hero could learn now, in the order of the page. */
export function openChoices(core,hero,cls){
  return core.TALENTS.filter(t=>t.cls===cls&&!hero.ranks[t.id]&&!core.SKILLS[t.id].basic&&!core.trainReason(hero,t.id))
    .sort((a,b)=>a.row-b.row||a.branch-b.branch).map(t=>t.id);
}
const actives=(core,ids)=>ids.filter(id=>!core.SKILLS[id].passive);
/** Who would set out with an empty place that could be filled. */
export function lacking(core,profile,crew){
  return crew.filter(cls=>{
    const hero=profile.heroes[cls],belt=profile.loadouts[cls]??[];
    if(!hero||[1,2,3].every(slot=>belt[slot]))return false;
    const known=core.knownSkills(hero,cls).filter(id=>!core.SKILLS[id].basic&&!core.SKILLS[id].passive);
    return known.some(id=>!belt.includes(id))||actives(core,openChoices(core,hero,cls)).length>0;
  });
}
export const novice=(core,profile,cls)=>Object.keys(profile.heroes[cls].ranks).every(id=>core.SKILLS[id]?.basic||!profile.heroes[cls].ranks[id]);
/** Learn the picked skills and put them on the belt in the order they were picked. */
export function take(core,profile,cls,ids){
  const hero=profile.heroes[cls],belt=profile.loadouts[cls],done=[];
  for(const id of ids){
    if(!core.train(hero,id))continue;
    done.push(id);
    if(core.SKILLS[id].passive||belt.includes(id))continue;
    const slot=[1,2,3].find(i=>!belt[i]);
    if(slot)belt[slot]=id;
  }
  for(let i=1;i<4;i++)belt[i]??='';
  core.sanitizeLoadout(profile,cls);
  return done;
}

export function emptyBelts(app){
  const crew=(globalThis.HonroRestJourney.restPeople?.(app)??[]).filter(row=>!row.guest&&!row.incapacitated).map(row=>row.cls);
  return lacking(globalThis.HONRO_CORE,app.profile,crew);
}
/** True when a dialog took over; `go` sets out. */
export function beforeDeparture(app,go){
  const core=globalThis.HONRO_CORE,profile=app.profile;
  const who=emptyBelts(app),spent=who.map(cls=>cls+core.pointsLeft(profile.heroes[cls],cls)).join();
  // Whoever chose to go as they are is asked again only after growing.
  if(app.debugMode||!who.length||app.beltsLeft?.profile===profile&&app.beltsLeft.spent===spent)return false;
  const leave=()=>{app.beltsLeft={profile,spent};app.close();go();};
  const names=globalThis.HONRO_CONTENT.hero;
  if(who.length>1||!novice(core,profile,who[0])){
    app.open(`<h2>빈 기예 칸</h2><ul class="empty-belts">${who.map(cls=>`<li><strong>${esc(names[cls].name)}</strong><span>수련점 ${core.pointsLeft(profile.heroes[cls],cls)}</span></li>`).join('')}</ul>
      <div class="actions"><button type="button" data-go>그대로 출발</button><button type="button" class="primary" data-page>기예 고르기</button></div>`,'journey-confirm');
    app.modal.querySelector('[data-go]').onclick=leave;
    app.modal.querySelector('[data-page]').onclick=()=>{app.close();app.maintenanceEntryTab='skills';app.showCamp(who[0]);};
    return true;
  }
  const cls=who[0],hero=profile.heroes[cls],choices=openChoices(core,hero,cls),points=core.pointsLeft(hero,cls),picked=[];
  app.open(`<h2>${esc(names[cls].name)}의 기예</h2><div class="first-skills" role="group" aria-label="배울 기예">${choices.map(id=>{
    const [what,how]=skillCopy[id]??[core.SKILLS[id].desc,''];
    return `<button type="button" data-pick="${id}" aria-pressed="false">
      <span class="first-skill-icon" aria-hidden="true">${core.icon('skill:'+id,'',52)}</span>
      <strong>${esc(core.SKILLS[id].name)}${core.SKILLS[id].passive?'<em>상시</em>':''}</strong>
      <span class="first-skill-what">${esc(what)}</span><small>${esc(how)}</small></button>`;}).join('')}</div>
    <div class="actions"><output aria-live="polite"></output><button type="button" class="primary" data-go></button></div>`,'first-skills-dialog');
  const start=app.modal.querySelector('[data-go]'),count=app.modal.querySelector('output');
  const paint=()=>{
    const left=points-picked.length;
    count.textContent=`수련점 ${left}`;
    start.textContent=picked.length?'배우고 출발':'평사만으로 출발';
    for(const card of app.modal.querySelectorAll('[data-pick]')){
      const on=picked.includes(card.dataset.pick);
      card.setAttribute('aria-pressed',on);card.disabled=!on&&left<1;
    }
  };
  for(const card of app.modal.querySelectorAll('[data-pick]'))card.onclick=()=>{
    const at=picked.indexOf(card.dataset.pick);
    if(at<0)picked.push(card.dataset.pick);else picked.splice(at,1);
    paint();app.audio?.skills?.ui?.(at<0?'equip':'unequip');
  };
  start.onclick=()=>{
    if(take(core,profile,cls,picked).length){app.cls=cls;app.saveCampAllocation(cls);}
    leave();
  };
  paint();
  return true;
}
