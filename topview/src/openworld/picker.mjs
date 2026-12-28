// The four at the ferry: whose road is it. Shown over the title, in its own light.
import {choose,heroes} from './hero.mjs';
const G=globalThis;
const lines={
  archer:['긴 거리','가장 멀리 닿는다. 가까이 오기 전에 끝내고, 물러나며 다시 당긴다.'],
  mage:['땅과 술법','불과 얼음, 벼락으로 자리를 바꾼다. 넓게 다루되 몸은 약하다.'],
  knight:['맨 앞','붙어서 베고 밀어낸다. 상처를 힘으로 돌려 오래 버틴다.'],
  occultist:['부적과 원혼','벽을 지나는 혼을 부린다. 보이지 않는 것을 먼저 본다.']
};
export function pickHero(app){
  return new Promise(done=>{
    document.querySelector('.world-pick')?.remove();
    const box=document.createElement('section');
    box.className='world-pick';box.setAttribute('aria-label','함께 걸을 사람');
    box.innerHTML='<h2>누구의 길입니까</h2><div class="who">'+heroes.map(cls=>{
      const h=G.HONRO_CONTENT.hero[cls],[tag,text]=lines[cls];
      return `<button type="button" data-who="${cls}"><span class="face">${G.HonroPortraits.markup(cls,'bust','pick-'+cls)}</span><b>${h.name}</b><i>${tag}</i><small>${text}</small></button>`;
    }).join('')+'</div><button type="button" class="back">뒤로</button>';
    const close=value=>{box.remove();removeEventListener('keydown',key,true);done(value);};
    const key=ev=>{if(ev.code==='Escape'){ev.preventDefault();ev.stopImmediatePropagation();close(null);}};
    box.addEventListener('click',ev=>{
      ev.stopPropagation();
      const who=ev.target.closest('[data-who]');
      if(who)close(choose(who.dataset.who));else if(ev.target.closest('.back'))close(null);
    });
    addEventListener('keydown',key,true);
    (app.root.querySelector('.honro-title')??app.root).append(box);
    app.drawPortraits?.(box);
    box.querySelector('[data-who]').focus();
  });
}
