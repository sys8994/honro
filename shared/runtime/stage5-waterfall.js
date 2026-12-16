(function(G){'use strict';
const active=b=>b?.honroStage===5&&b.honroStage5WaterfallRevision===1&&!b.honroCustom;
const guide='담허로 물길진에 들어가 물길을 비트세요. 담허가 진을 떠나면 물길이 닫힙니다. 낙수 뒤 주박목을 파괴한 뒤 적 행동이 두 번 끝날 때까지 일행을 보호하세요.';
function freshContent(st){return G.HonroNarrativeCatalogue.stage(st,5);}
function text(v){return typeof v==='string'?v.replaceAll('절벽 고리쇠','동굴의 주박목').replaceAll('고리쇠','주박목').replaceAll('주박목를','주박목을').replaceAll('주박목가','주박목이').replaceAll('담허의 받이진','담허의 물길진').replaceAll('받이진','물길진').replaceAll('담허의 의식','물길 비틀기').replaceAll('의식 시작','물길 비틀기').replaceAll('의식 유지 중','물길 비트는 중'):v;}
const enhance=G.HonroObjectiveGuide.enhance;
G.HonroObjectiveGuide.enhance=function(b,st,r){const v=enhance(b,st,r);if(!active(b))return v;const mapRows=rows=>rows?.map(q=>({...q,label:text(q.label),text:text(q.text)}));return{...v,summary:text(v.summary),currentInstruction:text(v.currentInstruction),completionText:'주박목 파괴 뒤 적 행동을 두 번 버티면 완료',failureText:text(v.failureText),targets:mapRows(v.targets),allTargets:mapRows(v.allTargets),checklist:mapRows(v.checklist),visibleChecklist:mapRows(v.visibleChecklist)};};
G.HonroStage5Waterfall={active,freshContent,guide,text,textFor:(b,value)=>active(b)?text(value):value};
})(globalThis);
