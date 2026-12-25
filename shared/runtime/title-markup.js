(function(G){'use strict';
// One title template for the generated first paint and the profile-aware application.
function scene(art){return `<picture class="title-painting"><source media="(orientation: portrait)" type="image/webp" srcset="${art.portrait}"><source media="(orientation: portrait)" type="image/jpeg" srcset="${art.portraitFallback}"><source type="image/webp" srcset="${art.landscape}"><img src="${art.landscapeFallback}" alt="" decoding="async" fetchpriority="high" onerror="this.hidden=true"></picture>`;}
function actions({profile,debugMode=false,splitLocked=false,loading=false}={}){if(loading)return '<div class="title-actions"><button class="primary" type="button" data-startup-start aria-disabled="true">준비 중</button></div>';if(G.HonroRestJourney?.hubEnabled()){
 const b=profile.honroBattle;
 const direct=!!b&&!G.HonroRestJourney.canSuspend(profile,b);
 const action=direct?'continue':'rest';
 const title=direct?'전투 재개':profile.honroJourney?.story?'쉼터 대화 이어가기':b||profile.honroJourney?.stageId||Object.keys(profile.cleared).length?'여정 이어가기':'길을 열다';
 return `<div class="title-actions"><button class="primary" data-action="${action}">${title}</button>${b&&!direct?'<button class="ghost" data-action="continue">바로 전투 재개</button>':''}${debugMode&&!splitLocked?'<button class="ghost" data-action="debug-opening">1장 처음부터</button><button class="ghost" data-action="training">허공터</button>':''}</div>`;
}const resumeRest=!!profile.honroJourney?.story;return `<div class="title-actions"><button class="primary" data-action="${resumeRest?'rest':profile.honroBattle ? 'continue' : 'rest'}">${resumeRest?'쉼터 대화 이어가기':profile.honroBattle ? '이어서 걷기' : Object.keys(profile.cleared).length ? '여정 이어가기' : '길을 열다'}</button>${profile.honroBattle ? resumeRest?'<button class="ghost" data-action="continue">저장된 전투 이어서 걷기</button>':!debugMode&&splitLocked?'':'<button class="ghost" data-action="rest">길 위의 쉼터</button>' : ''}${G.HonroTopview?.world3d&&!splitLocked?'<button class="ghost" data-action="training">허공터</button>':''}</div>`;}
function progress(profile,ending){
 const journey=profile.honroJourney||{};
 const battle=profile.honroBattle;
 const recorded=!!(ending||battle||profile.honroMapStory||profile.honroCampPending||
   journey.story||journey.restStageId||journey.stageId>1||profile.lastStage>1||
   profile.seen?.['honro-opening-stills-v1']||profile.seen?.[`map-story-v${G.HonroStoryContent?.version}-0`]||
   Object.values(profile.cleared||{}).some(Boolean));
 const stage=ending?.stage||journey.story?.stageId||battle?.honroStage||
   G.HonroRestJourney?.currentId(profile)||1;
 const restAllowed=!!battle&&G.HonroRestJourney?.canSuspend(profile,battle);
 const resume=ending||battle&&!restAllowed?'continue':'rest';
 return {recorded,stage,act:G.HonroRestJourney?.actOf(stage)||1,resume,
   choose:!ending&&restAllowed};
}
function dssActions({progress,debugMode,splitLocked,loading}){

 const button=(label,action,disabled=false,primary=false)=>`<button type="button"${disabled?' disabled':''}${primary?' class="primary"':''} data-action="${action}"${action==='title-resume-choice'?' aria-haspopup="dialog"':''}>${label}</button>`;
 const newAction=debugMode?'debug-opening':progress?.recorded?'newgame':'rest';
 const resume=progress?.choose?'title-resume-choice':progress?.resume??'rest';
 // A G2 preview begins at act 2. A whole new journey stays in 설정 › 기록·관리.
 const first=G.HonroTopview?.actTwo?['2막 시작','act2-start',false]:['새 여정',newAction,debugMode&&splitLocked];
 return `<nav class="title-actions" aria-label="주 메뉴">${button(first[0],loading?'title-early-new':first[1],first[2],!progress?.recorded)}${button('이어하기',loading?'title-early-resume':resume,!progress?.recorded,!!progress?.recorded)}${button('설정',loading?'title-early-settings':'settings')}</nav>`;
}
const inkDefs=`<defs><filter id="honro-title-ink" x="-1%" y="-1%" width="111%" height="102%" primitiveUnits="objectBoundingBox" color-interpolation-filters="sRGB"><feTurbulence type="fractalNoise" baseFrequency="12 9" numOctaves="3" seed="13" result="weathered"/><feColorMatrix in="weathered" type="matrix" values=".6 0 0 0 .17 .6 0 0 0 .185 .58 0 0 0 .18 0 0 0 0 1"/><feComposite in2="SourceGraphic" operator="in"/></filter></defs>`;
function render(options){const {scene='',logo='',hanja='',debugMode=false,settingsIcon='',loading=false,dss=false}=options;
const ink=dss?inkDefs.replace('.17 .6 0 0 0 .185 .58 0 0 0 .18','.39 .6 0 0 0 .37 .58 0 0 0 .34'):inkDefs;
return `<main class="screen title honro-title${dss?' title-dss':''}"${loading?' data-startup-title aria-busy="true"':''}${dss?' data-dss-phase="waiting"':''}><div class="title-bg" aria-hidden="true">${dss?'':scene||""}</div>${dss?'<div class="title-soul" aria-hidden="true"><i></i></div><div class="title-departure-shade" aria-hidden="true"></div><p class="title-status" role="status" hidden></p><div class="title-scenery-error" hidden><button type="button" data-action="title-scenery-retry">풍경 다시 불러오기</button></div>':''}<header class="top">${debugMode?'<span class="debug-badge">디버그</span>':''}<span class="grow"></span>${dss?'':`<button class="icon ghost" data-action="settings" aria-label="설정"${loading?' disabled':''}>${settingsIcon}</button>`}</header><input type="file" id="map-import" accept=".json" hidden><section class="title-main"><div class="honro-logo-wrap"><h1 class="title-brand" aria-label="혼로"><svg class="title-ink-defs" width="0" height="0" aria-hidden="true" focusable="false">${ink}</svg><span class="title-hanja" aria-hidden="true">${hanja?`<img class="honro-logo honro-logo-hanja" src="${hanja}" alt="" width="1859" height="846" onerror="this.hidden=true;this.nextElementSibling.hidden=false"><span class="title-logo-fallback" hidden>魂路</span>`:'<span class="title-logo-fallback">魂路</span>'}</span><span class="title-hangul" aria-hidden="true">${["혼","로"].map((syllable,i)=>`<span class="title-reading-glyph title-reading-glyph-${i}">${logo?`<img class="honro-logo honro-logo-hangul" src="${logo}" alt="" width="1100" height="550" onerror="this.hidden=true;this.nextElementSibling.hidden=false"><span class="title-reading-fallback" hidden>${syllable}</span>`:`<span class="title-reading-fallback">${syllable}</span>`}</span>`).join("")}</span></h1></div><p class="title-tagline">떠나지 못한 이들을 위한 길.</p>${(dss?dssActions:actions)(options)}</section></main>`;}
function mount(host,options){
 // Switching profiles on the idle title only changes the controls. Keep
 // its live DSS canvas, including the current camera and uploaded assets.
 const title=host.querySelector('[data-startup-title]')||(options.dss&&
   host.querySelector('.title-dss[data-dss-phase="idle"][data-dss-state="ready"] .title-bg canvas[data-dss]')?.closest('.title-dss'));
 if(title){
   const actionsNode=title.querySelector('.title-actions');
   const next=actionsNode.cloneNode(false);
   next.innerHTML=(options.dss?dssActions:actions)(options);
   const currentButtons=actionsNode.querySelectorAll('button'),newButtons=next.querySelectorAll('button');
   if(options.dss&&currentButtons.length===3&&newButtons.length===3){
     currentButtons.forEach((button,i)=>{
       const replacement=newButtons[i];
       for(const name of button.getAttributeNames()){
         if(name!=='inert'&&!replacement.hasAttribute(name))button.removeAttribute(name);
       }
       for(const {name,value} of replacement.attributes)button.setAttribute(name,value);
       if(button.textContent!==replacement.textContent)button.textContent=replacement.textContent;
     });
   }else actionsNode.outerHTML=(options.dss?dssActions:actions)(options);
   if(!options.dss)title.querySelectorAll('.top button[disabled]').forEach(button=>button.disabled=false);
   title.querySelector('.top .debug-badge')?.remove();
   if(options.debugMode)title.querySelector('.top').insertAdjacentHTML('afterbegin','<span class="debug-badge">디버그</span>');
   title.removeAttribute('data-startup-title');title.removeAttribute('aria-busy');
 }else host.innerHTML=render(options);
 G.HonroStartup?.ready();
}
G.HonroTitleMarkup={scene,actions,progress,render,mount};
})(globalThis);
