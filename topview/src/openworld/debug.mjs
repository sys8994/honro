// F2: the director's own hand. 경지, 기예, place and hour, without touching the journey's rules.
import {rests,sights} from './lands.mjs';
const G=globalThis;
export function openDebug(app,field,{openArmory,arrive,whole,close}){
  const C=G.HONRO_CORE,u=field.active,b=app.engine.b,h=()=>b.heroes[u.cls],box=document.createElement('section');
  const max=C.levelOf(Number.MAX_SAFE_INTEGER);
  box.className='road-debug';box.setAttribute('aria-label','디버그');
  box.innerHTML=`<h2>디버그 <small>F2</small></h2>
<label>경지 <input type="range" min="1" max="${max}" data-k="level"><output></output></label>
<div><button data-do="all">모든 기예 익히기</button><button data-do="top">모든 기예 끝까지</button><button data-do="none">기예 비우기</button><button data-do="armory" class="primary">정비창에서 자유롭게 고르기</button></div>
<label><input type="checkbox" data-k="immortal"> 쓰러지지 않음</label><label><input type="checkbox" data-k="focus"> 기력이 줄지 않음</label><label><input type="checkbox" data-k="peace"> 몬스터가 알아채지 못함</label>
<label>이동 <select data-k="go"><option value="">고르기</option>${[...rests,...sights].map(r=>`<option value="${r.id}">${r.name}</option>`).join('')}</select></label>
<label>이야기 <select data-k="story"><option value="">고르기</option>${field.story.chapters().map(([id,name])=>`<option value="${id}">${name}</option>`).join('')}</select></label>
<div><button data-do="heal">몸과 숨 되돌리기</button><button data-do="light">모든 불 켜기</button><button data-do="close">닫기</button></div>`;
  const level=box.querySelector('[data-k=level]'),out=box.querySelector('output');
  const sync=()=>{level.value=C.levelOf(h());out.textContent=level.value;};
  const apply=()=>{const part=u.hp/u.maxHp;C.applyHero(u,h());u.hp=Math.max(1,Math.round(u.maxHp*part));field.measure();app.updateHUD(true);sync();};
  const arts=(rank)=>{const mine=h();mine.honroDebugSkills=true;for(const t of C.TALENTS.filter(t=>t.cls===u.cls))mine.ranks[t.id]=rank==='max'?t.maxRank??8:Math.max(1,mine.ranks[t.id]||0);apply();};
  for(const key of ['immortal','focus','peace']){const n=box.querySelector(`[data-k=${key}]`);n.checked=!!field.cheat?.[key];n.onchange=()=>{(field.cheat??={})[key]=n.checked;};}
  level.oninput=()=>{const mine=h();mine.xp=C.xpAtLevel(+level.value);mine.statTraining=Math.min(C.statTrainingRank(mine),3+(level.value-1)*2);delete mine.statRanks;apply();};
  box.addEventListener('change',ev=>{
    const {k}=ev.target.dataset,v=ev.target.value;
    if(k==='go'&&v){const r=[...rests,...sights].find(q=>q.id===v);close();arrive(r);}
    if(k==='story'&&v){close();field.story.jump(v);}
  });
  box.addEventListener('click',ev=>{
    const a=ev.target.closest('[data-do]')?.dataset.do;
    if(a==='all')arts(1);else if(a==='top')arts('max');
    else if(a==='none'){const mine=h();delete mine.honroDebugSkills;mine.ranks={[C.baseSkill(u.cls)]:1};app.profile.loadouts[u.cls]=[C.baseSkill(u.cls)];u.loadout=[C.baseSkill(u.cls)];app.selected=app.selectedByUnit[u.id]=u.loadout[0];apply();}
    else if(a==='armory'){app.debugMode=true;openArmory('skills');}
    else if(a==='heal'){whole();app.updateHUD(true);}
    else if(a==='light'){for(const r of rests)field.places.lit.add(r.id);field.places.walked.fill(1);}
    else if(a==='close')close();
  });
  sync();app.root.append(box);
  return ()=>box.remove();
}
