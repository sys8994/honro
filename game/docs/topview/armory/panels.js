let page='status';
const bios={
 archer:['궁수','멀리서 적의 빈틈을 살피는 궁수. 높은 곳에 올라 사선을 확보하고, 화살 한 발로 적의 대열을 무너뜨린다.'],
 mage:['도사','호리병과 진목을 다루는 도사. 바위에 술법을 튕겨 숨은 적을 치고, 길목에 진을 펼쳐 발을 묶는다.'],
 knight:['검객','무거운 검을 들고 가장 먼저 적진에 뛰어드는 검객. 방패로 동료의 앞을 지키다 틈이 열리면 단숨에 파고든다.'],
 occultist:['무녀','길을 잃은 혼의 목소리를 듣는 무녀. 떠도는 혼을 불러 동료를 돕고, 주박으로 적의 움직임을 옭아맨다.']
};
const labels={hp:'체력',mp:'기력',attack:'공격 배율',armor:'방어율',critChance:'치명 확률',critMultiplier:'치명 배율',move:'이동 거리',regen:'턴당 기력 회복',cost:'기력 소모 감소'};
const sets={personal:'전용',common:'공용'};
const stock=(h,s)=>Object.values(gear).filter(g=>g.slot===s&&(!g.cls||g.cls===h));
function extra(h){const first=stock(h,'personal')[0].id;return {trained:1,worn:{personal:first,common:null},category:'personal',item:first}}
function stats(n=state.trained,worn=state.worn){
 const {base,mods}=growth[hero][n],v={...base},b={};
 for(const [id,steps] of Object.entries(mods))Object.assign(v,steps[rank(id)]);
 for(const id of Object.values(worn))for(const x of gear[id]?.opts||[])b[x.key]=(b[x.key]||0)+x.value;
 for(const k of ['hp','mp','move','attack']){v[k]*=1+(b[k]||0)/100;if(k!=='attack')v[k]=Math.round(v[k])}
 v.move*=1.495/112.5;v.armor=Math.min(.7,v.armor+(b.armor||0)/100);v.critChance=Math.min(.75,v.critChance+(b.crit||0)/100);v.critMultiplier=Math.min(3.5,v.critMultiplier+(b.critMult||0));v.regen+=b.regen||0;v.cost=b.cost||0;return v
}
const num=x=>Number(x.toFixed(2)),fmt=(k,x)=>k==='move'?Math.round(x)+'m':['armor','critChance'].includes(k)?num(100*x)+'%':num(x)+(['attack','critMultiplier'].includes(k)?'×':k==='cost'?'%':'');
function rows(a,b,all=false){
 return Object.keys(labels).map(k=>{
 const x=fmt(k,a[k]),y=b?fmt(k,b[k]):'—',diff=b&&(x!==y||k==='move'&&a[k]!==b[k]);
 if(!all&&!diff||all&&k==='cost'&&!a.cost)return '';
 return '<tr><td>'+labels[k]+'</td><td>'+x+'</td><td class="'+(diff?(b[k]>a[k]?'gain':'loss'):'')+'">'+(diff?(x===y?'1m 미만 '+(b[k]>a[k]?'증가':'감소'):(b[k]>a[k]?'↑ ':'↓ ')+y):'—')+'</td></tr>'
 }).join('')
}
function well(html){return '<div class="well"><div class="read" tabindex="0">'+html+'</div><div class="rail"><i></i></div></div>'}
const budget=()=>'<span>수련점 <b>'+state.sp+'</b></span>';
function statusView(){
 const n=state.trained, next=n<19?stats(n+1):null;
 return `<section class="bio"><h3>${bios[hero][0]} <small>경지 9</small></h3><p>${bios[hero][1]}</p></section></aside>
 <section class="statusPane"><header><h2>능력치</h2><div class="xp">경험치　1,820 / ${nextXp.toLocaleString('ko-KR')}<div><i style="width:${182000/nextXp}%"></i></div></div></header>
 ${well('<table><thead><tr><th>능력</th><th>현재</th><th>단련 후</th></tr></thead><tbody>'+rows(stats(),next,true)+'</tbody></table>')}
 <div class="trainInfo"><b>기초 단련　${n}회</b><span>수련점 1을 써서 능력치를 함께 높인다. 기예와 수련점을 공유한다.</span></div>
 <footer>${budget()}${btn('work','-1','− 회수','action',!n,'기초 단련 1회 회수')}${btn('work','1','＋ 수련','action bright',!state.sp||!next,'기초 단련 1회 수련')}</footer></section>`
}
const holder=id=>Object.keys(party).find(h=>party[h].worn.common===id);
function gearView(){
 const s=state.category,g=gear[state.item],id=g.id,cur=state.worn[s],same=id===cur,owner=holder(id),borrow=owner&&owner!==hero,changes=rows(stats(),stats(state.trained,{...state.worn,[s]:same?null:id}));
 const worn=Object.keys(sets).map(k=>{const it=gear[state.worn[k]];return btn('category',k,'<div class="sloticon">'+(it?pic(it.id):'<strong>＋</strong>')+'</div><div><small>'+sets[k]+'</small><br>'+(it?.name||'빈칸')+'</div>','worn',false,'',k===s)}).join('');
 const list=stock(hero,s).map(o=>{const owner=holder(o.id);return btn('item',o.id,pic(o.id)+(o.id===cur?'<em>장착</em>':owner?'<em>'+crew[owner][0]+'</em>':''),'object',false,o.name,id===o.id)}).join('');
 const options=g.opts.map(o=>(o.key==='crit'?'치명 확률':o.key==='critMult'?'치명 배율':o.key==='attack'?'공격':o.key==='move'?'이동':o.key==='armor'?'방어':labels[o.key])+' +'+o.value+(o.unit==='고정'?'':o.unit==='배 가산'?'배':o.unit)).join('　');
 return `<section class="wornList">${worn}</section></aside><section class="book gearbook">
 <nav class="tabs">${Object.keys(sets).map(k=>btn('category',k,sets[k]+' 장비','tab',false,'',s===k)).join('')}</nav>
 <div class="gearPane"><div class="bag"><div class="objects">${list}</div></div>
 <article class="gearDetail"><header>${pic(id)}<div><h2>${g.name}</h2><small>${g.tier}등급 · ${same?'장착 중':borrow?crew[owner][0]+' 장착 중':sets[s]+' 장비'}</small></div></header>
 ${well('<p class="lore">'+g.lore+'</p><p class="options">'+options+'</p>'+(g.effect?'<p class="effect">'+g.effect+'</p>':'')+'<table><thead><tr><th>능력치</th><th>현재</th><th>'+(same?'해제 후':'장착 후')+'</th></tr></thead><tbody>'+changes+'</tbody></table>'+(!changes?'<small>표시 수치 변화 없음</small>':''))}
 </article><footer><span>${same?'장착 중':cur?'현재 · '+gear[cur].name:'빈칸'}</span>${btn('wear','',same?'해제':borrow?'옮겨 장착':cur?'교체':'장착','action '+(same?'':'bright'))}</footer></div></section>`
}
function wear(confirmed){
 const s=state.category,id=state.item,owner=holder(id),borrow=owner&&owner!==hero,same=state.worn[s]===id;
 if(borrow&&!confirmed)return modal(gear[id].name+' 이동','<p>'+crew[owner][0]+'의 장비를 해제하고 '+crew[hero][0]+'에게 장착할까요?</p><br>'+btn('close','','취소','action')+btn('transfer','','옮겨 장착','action bright'));
 save();if(borrow){undo.other=[owner,structuredClone(party[owner])];party[owner].worn.common=null}
 state.worn[s]=same?null:id;box.close();draw();tip(gear[id].name+(same?' 해제':' 장착'))
}
