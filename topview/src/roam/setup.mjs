import {C} from './field.mjs';
import {heroes,level} from './atlas.mjs';
import {resetKit} from './game.mjs';
import {passives,spells} from './combat.mjs';
import {icon,portrait,button} from './hud.mjs';
import {skillCopy} from '../armory-copy.mjs';

// Editing is transactional. Even switching between travellers edits the same
// draft, leaving health, the current shot and the real save untouched.
export function workshop(game,starting=false){
  const draft=game.draft();
  const select=()=>draft.team[draft.active];
  let practice=false;
  let picked=select().loadout[select().slot];
  function render(){
    const i=draft.active,h=select(),sk=C.SKILLS[picked],n=h.ranks[picked],slot=h.loadout.indexOf(picked);
    const fixed=sk.basic||sk.ultimate,lv=h.levelOverride||level(game.s.xp);
    const stats=C.heroStats({...C.freshHero(sk.cls),xp:C.xpAtLevel(lv),ranks:h.ranks},sk.cls,h.loadout);
    const rank=Math.max(1,n);
    const rows=globalThis.HonroTopview.skillPresentation?.[picked]?.rows(rank)??C.skillGrowthRows(picked,rank).map(k=>[k.label,k.value]);
    const tile=k=>{
      const j=h.loadout.indexOf(k.id);
      const worn=k.passive?h.ranks[k.id]>0:j>=0;
      return `<button type="button" data-kit="pick-${k.id}" aria-pressed="${picked===k.id}" class="${worn?'worn':''}">
        ${icon(k.id)}<span>${k.name}</span><small>${j>=0?j+1+'번':k.passive&&!worn?'해제':h.ranks[k.id]+'성'}</small></button>`;
    };
    const preset=(id,label)=>`<button type="button" data-kit="${id}">${label}</button>`;
    const copy=skillCopy[picked];
    const rankers=fixed?'기본기 · 고정 1성':Array.from({length:sk.passive?9:8},(_,v)=>{
      const r=sk.passive?v:v+1;
      return `<button data-kit="rank-${r}" aria-pressed="${r===n}">${r||'해제'}</button>`;
    }).join('');
    const panel=sk.passive?`<p>${n?'상시 적용 중':'적용 안 함'}</p>`:slot===0?'<p>1번 · 기본 기예</p>':
      `<div class="kit-slots">${[1,2,3].map(j=>`<button data-kit="slot-${j}" aria-pressed="${slot===j}">${j+1}　${C.SKILLS[h.loadout[j]].name}</button>`).join('')}</div>`;
    return `<div class="workshop">
      <nav class="kit-team">${heroes.map((k,j)=>`<button data-kit="hero-${j}" aria-pressed="${i===j}"><img alt="" src="${portrait(j)}"><span>${k.name}<small>경지 ${draft.team[j].levelOverride||level(game.s.xp)}</small></span></button>`).join('')}</nav>
      <div class="kit-level"><label>경지 <select id="kit-level" aria-label="동행 경지">
      ${Array.from({length:C.MAX_LEVEL+1},(_,l)=>`<option value="${l}" ${h.levelOverride===l?'selected':''}>${l||'여정에 맞춤'}</option>`).join('')}</select></label>
      <span>기본 체력 ${stats.hp} · 기력 ${stats.mp}</span>
      <div>${preset('full','기예 최고 경지')}&nbsp;${preset('reset','초기화')}</div></div>
      <div class="kit-body"><div><div class="kit-grid">${[...spells[i]].sort((a,b)=>Number(!!b.basic)-Number(!!a.basic)).map(tile).join('')}</div>
      <h3>상시 기예</h3><div class="kit-grid traits">${passives[i].map(tile).join('')}</div></div>
      <article class="kit-note">
      <h3>${icon(picked)} ${sk.name} <small>${n?n+'성':'해제'}</small></h3>
      <div class="kit-ranks">${rankers}</div>
      <p>${copy?.[1]??sk.desc}</p>
      <dl>${rows.slice(0,5).map(([a,b])=>`<div><dt>${a}</dt><dd>${b}</dd></div>`).join('')}</dl>
      ${panel}</article></div>
      <footer>${starting?`<button data-kit="range" aria-pressed="${practice}">출발지　${practice?'버들 활터':'고갯주막'} ⇄</button>`:''}<span>앞장설 동행　<strong>${heroes[i].name}</strong></span>${button('apply','설정 적용','primary')}</footer>
    </div>`;
  }
  function edit(key){
    const [op,val]=key.split('-'),h=select(),i=draft.active;
    if(op==='range')practice=!practice;
    if(op==='hero'){draft.active=+val;picked=select().loadout[select().slot];}
    if(op==='level')h.levelOverride=+val;
    if(op==='pick')picked=val;
    if(op==='rank')h.ranks[picked]=+val;
    if(op==='full')for(const sk of [...spells[i],...passives[i]])h.ranks[sk.id]=sk.basic||sk.ultimate?1:8;
    if(op==='reset'){resetKit(h,i);picked=h.loadout[0];}
    if(op==='slot'){
      const at=h.loadout.indexOf(picked);
      if(at>0)h.loadout[at]=h.loadout[+val];
      h.loadout[+val]=picked;h.slot=+val;
    }
    if(op==='pick'&&h.loadout.includes(val))h.slot=h.loadout.indexOf(val);
  }
  return {render,edit,draft,get practice(){return practice;}};
}
