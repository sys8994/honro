const crew={archer:['설오','절명','곡사','강궁','궁술 기예'],mage:['담허','호리병술','파문술','진법','도법'],knight:['휘겸','검술','돌격','검기','무예'],occultist:['소단','혼행','주박','초혼','영매술']};
const ids=Object.keys(skills),group=(h,i)=>ids.filter(k=>skills[k].cls===h&&skills[k].group===i);
const make=h=>{let [a,b]=group(h,0),c=group(h,1)[0],d=group(h,2)[0],p=group(h,3)[0];return {...extra(h),slots:[group(h,-1)[0],a,d,null],rank:{[a]:1,[b]:1,[c]:1,[d]:2,[p]:1},sp:12,sel:a,tab:0}};
let party=Object.fromEntries(Object.keys(crew).map(h=>[h,make(h)])),hero='archer',state,choosing=false,drag=null,undo=null,timer,previous=null;
const $=id=>document.getElementById(id),frame=$('frame'),box=$('box');
function pic(id){
 const portrait={archer:'seoro',mage:'damheo',knight:'hwigyeom',occultist:'sodan'}[id];
 const path=portrait?'portraits/approved-v1/'+portrait:(id.startsWith('itm_')?'item-icons':'skill-icons')+'/v1/'+id;
 return '<img src="../../../../shared/assets/'+path+'.webp" alt="" draggable="false">'
}
const rank=k=>state.rank[k]||0;
function locked(k){let pre=skills[k].pre;return pre&&!rank(pre)?skills[pre].name+' 1단계 필요':''}
function tip(msg){clearTimeout(timer);$('toast').textContent=msg;$('toast').className='show';timer=setTimeout(()=>$('toast').className='',1850)}
function btn(cmd,val,html,cls='',disabled=false,label='',active=null){return '<button type="button" class="'+cls+'" data-c="'+cmd+'" data-v="'+val+'" '+(disabled?'disabled ':'')+(label?'aria-label="'+label+'" title="'+label+'" ':'')+(active!==null?'aria-pressed="'+active+'" ':'')+'>'+html+'</button>'}
function show(k){state.sel=k;choosing=false;if(skills[k].group>=0)state.tab=skills[k].group}
function save(){undo={hero,data:structuredClone(state)}}
function put(k,i){
 if(!k||i<1||i>3||!rank(k)||skills[k].cls!==hero||skills[k].group===3)return;
 let l=state.slots,j=l.indexOf(k);if(j===i){choosing=false;return draw()}
 save();if(j>0)l[j]=l[i];l[i]=k;show(k);box.close();draw(i);tip(skills[k].name+' · '+(i+1)+'번 칸 장착')
}
function change(n){
 let k=state.sel,t=skills[k],r=rank(k),l=state.slots,i=l.indexOf(null);
 if(t.group<0||r+n<0||r+n>8||n>0&&(!state.sp||locked(k)))return;
 if(n<0&&r===1){let child=ids.find(x=>skills[x].pre===k&&rank(x));if(child)return tip(skills[child].name+'부터 회수하세요.')}
 save();choosing=false;state.rank[k]=r+n;state.sp-=n;
 if(!r&&n>0&&t.group!==3&&i>0){l[i]=k;draw(i);tip(t.name+' 습득 · '+(i+1)+'번 칸 자동 장착');return}
 if(r+n===0&&l.includes(k))l[l.indexOf(k)]=null;
 draw();tip(n<0?'수련점 1 회수':r?t.name+' '+(r+1)+'단계':t.name+(t.group===3?' · 상시 적용':' 습득 · 바꿀 칸을 선택하세요.'));
 if(!r&&t.group!==3&&i<0){choosing=true;draw()}
}
function modal(title,html){box.innerHTML='<header><h2>'+title+'</h2>'+btn('close','','×','close',false,'닫기')+'</header>'+html;box.showModal()}
function picker(i){
 let rows=ids.filter(k=>skills[k].cls===hero&&skills[k].group>=0&&skills[k].group<3&&rank(k)&&state.slots.indexOf(k)!==i);
 modal((i+1)+'번 칸 · 기예 선택','<div class="picker">'+rows.map(k=>btn('put',i+':'+k,pic(k)+skills[k].name+'<small>'+(state.slots.includes(k)?(state.slots.indexOf(k)+1)+'번과 교환':rank(k)+'단계')+'</small>')).join('')+'</div>'+(rows.length?'':'장착 가능한 기예가 없습니다.')+(state.slots[i]?btn('remove',i,'이 칸 비우기','action'):''))
}
function table(k){
 let t=skills[k],r=rank(k),base=t.group===-1,max=r===8||base;
 const data=Object.entries(t.rows);
 return '<table><thead><tr><th>'+(base?'기본 효과':r===8?'최대 수련':'수련 효과')+'</th><th>'+(base?'현재':r?r+'단계':'미습득')+'</th>'+(max?'<th></th>':'<th>'+(r+1)+'단계</th>')+'</tr></thead><tbody>'+data.map(([key,arr])=>{
 let a=base?arr[0]:arr[r-1]||'—',b=arr[r],changed=a!==b;
 return '<tr><td>'+key+'</td><td>'+a+'</td>'+(max?'<td></td>':'<td class="'+(changed?'gain':'')+'">'+(changed&&r?(key.includes('소모')||key.includes('비용')&&!b.includes('감소')||key.includes('필요 기력')||key==='점프 소비'?'↓ ':'↑ '):'')+b+'</td>')+'</tr>'
 }).join('')+'</tbody></table>'
}
function measure(){
 const pane=frame.querySelector('.read'),track=frame.querySelector('.rail');
 if(!pane)return;
 const bar=track.firstChild;
 const refresh=()=>{
 const h=pane.clientHeight,full=pane.scrollHeight,extra=full-h;
 track.hidden=extra<2;
 if(extra>1){
 const size=Math.max(16,h*h/full);
 bar.style.height=size+'px';
 bar.style.transform='translateY('+((h-size)*pane.scrollTop/extra)+'px)';
 }
 };
 pane.onscroll=refresh;
 function move(e){const rect=track.getBoundingClientRect(),len=rect.height-bar.offsetHeight;if(len>0)pane.scrollTop=(e.clientY-rect.y-bar.offsetHeight/2)/len*(pane.scrollHeight-pane.clientHeight)}
 track.onpointerdown=e=>{track.setPointerCapture(e.pointerId);move(e)};
 track.onpointermove=e=>{if(track.hasPointerCapture(e.pointerId))move(e)};
 refresh();
}
window.addEventListener('resize',measure);
document.fonts.ready.then(measure);
function draw(flash=-1){
 state=party[hero];const {sel:k,tab,slots:l,sp}=state,t=skills[k],r=rank(k),fixed=t.group<0,pass=t.group===3,i=l.indexOf(k),empty=l.indexOf(null),lock=locked(k),who=crew[hero];
 const act=fixed?'고정 기본기':pass?(r?'상시 적용 중':'습득 시 상시 적용'):choosing?'선택 취소':i>0?'장착 해제':r?(empty>0?'빈칸에 장착':'교체할 칸 선택'):(empty>0?'습득 시 '+(empty+1)+'번 칸에 장착':'습득 후 교체 가능');
 let oldBag=frame.querySelector('.bag'),bagY=oldBag?.scrollTop||0;let focus=document.activeElement,oldScroll=document.querySelector('.read')?.scrollTop||0;
 frame.dataset.page=page;const header=`<header class="top"><nav class="pages">${['status','skills','gear'].map((v,j)=>btn('page',v,['상태','기예','장비'][j],'page',false,'',page===v)).join('')}</nav><nav class="party">${Object.keys(crew).map(h=>btn('hero',h,'<span>'+pic(h)+'</span>'+crew[h][0],'hero',false,crew[h][0],h===hero)).join('')}</nav><div class="tools">${btn('undo','','↶','',!undo,'한 단계 되돌리기')}${btn('reset','','초기화','',false,'시안 초기화')}</div></header>
 <div class="grid"><aside>
 <div class="portrait">${pic(hero)}<div class="identity"><h1>${who[0]}</h1><span>수련점 <b>${sp}</b></span></div></div>
 `;
 frame.innerHTML=header+(page==='status'?statusView():page==='gear'?gearView():`<section class="kit"><h3>${choosing?'교체할 칸 선택':'장착 기예'}</h3><div class="slots ${choosing?'picking':''}">${l.map((x,j)=>btn('slot',j,'<div class="sloticon">'+(x?pic(x):'<strong>＋</strong>')+'<em>'+(j||!x?j+1:'기본')+'</em></div><small>'+(x?skills[x].name:'빈칸')+'</small>','slot '+(flash===j?'flash':'')+(x?'':' empty'),choosing&&j===0,(j+1)+'번 '+(x?skills[x].name:'빈칸'),x===k)).join('')}</div>
 ${btn('kit','','기예 교체','action kitbtn',choosing)}</section></aside>
 <section class="book"><nav class="tabs">${who.slice(1).map((name,g)=>btn('tab',g,pic(group(hero,g)[0])+'<span>'+name+'</span>','tab',false,'',g===tab)).join('')}</nav>
 <div class="leaf"><div class="tree ${tab===3?'pass':''}">${group(hero,tab).map((x,n)=>{let equipped=l.indexOf(x),lr=rank(x);
 return btn('select',x,'<div class="coin">'+pic(x)+(equipped>0?'<em>'+ (equipped+1)+'</em>':'')+'</div><div>'+skills[x].name+'<small>'+(lr?lr+' / 8':locked(x)?'잠김':'습득 가능')+'</small></div>','skill '+(locked(x)?'locked':lr?'learned':'available'),false,skills[x].name+' '+(locked(x)||lr+'단계'),x===k)}).join('')}</div>
 <article class="detail"><section class="head"><div class="big">${pic(k)}</div><div class="summary"><div class="name"><h2>${t.name}</h2><small>${fixed?'기본기':pass?'상시 기예':i>0?(i+1)+'번 장착 중':r?'미장착':'미습득'}</small></div>
 <p>${t.short}</p>${fixed?'<div class="train"></div>':`<div class="train">${btn('minus','','−','step',!r,'수련점 1 회수')}<div class="level"><strong>SP　${r} / 8</strong><div>${Array.from({length:8},(_,n)=>'<i class="'+(n<r?'on':'')+'"></i>').join('')}</div></div>${btn('plus','',r===8?'최대':r?'＋':'습득','plus',!!lock||!sp||r===8,'수련점 1 사용')}</div>`}</div></section>
 <div class="well"><div class="read" tabindex="0" aria-label="전투 효과와 수련 수치"><div class="description">${t.desc}</div>${table(k)}</div><div class="rail"><i></i></div></div></article>
 <footer>${lock?'<span class="lock">'+lock+'</span>':!sp&&!fixed&&r<8?'<span>수련점 부족</span>':fixed?'<span></span>':('<span>수련점 <b>'+sp+'</b></span>')}${fixed?'':btn('mastery','','통달','mastery',false,'통달 미리보기')}${btn('equip','',act,'action '+(i<0&&r&&!pass?'bright':''),fixed||pass||!r)}</footer></div></section>`)+'</div>';
 document.querySelectorAll('.skill,.slot,.big').forEach(el=>{let id=el.classList.contains('big')?k:el.dataset.c==='slot'?l[+el.dataset.v]:el.dataset.v;if(rank(id)&&skills[id].group!==3){el.draggable=true;el.ondragstart=e=>{drag=id;e.dataTransfer.setData('text/plain',id)};el.ondragend=()=>drag=null}});
 const key=hero+page+(page==='skills'?k:page==='gear'?state.item:'');if(previous===key)document.querySelector('.read').scrollTop=oldScroll;previous=key;measure();
 if(page==='gear'){
 const bag=frame.querySelector('.bag'),item=bag.querySelector('[aria-pressed=true]');
 if(oldBag?.dataset.list===hero+state.category)bag.scrollTop=bagY;
 bag.dataset.list=hero+state.category;
 if(item.offsetTop<bag.scrollTop)bag.scrollTop=item.offsetTop-5;
 else if(item.offsetTop+item.offsetHeight>bag.scrollTop+bag.clientHeight)bag.scrollTop=item.offsetTop+item.offsetHeight-bag.clientHeight+6
 }
 if(focus?.dataset?.c)frame.querySelector('[data-c="'+focus.dataset.c+'"][data-v="'+focus.dataset.v+'"]')?.focus({preventScroll:true})
}
document.addEventListener('click',e=>{
 let el=e.target.closest('button');if(!el)return;let {c,v}=el.dataset;let k=state.sel,l=state.slots,i=l.indexOf(k),empty=l.indexOf(null);
 switch(c){
 case 'page':page=v;choosing=false;break;
 case 'work':if(+v>0&&!state.sp||+v<0&&!state.trained)return;save();state.trained+=+v;state.sp-=+v;tip(+v>0?'기초 단련 1회 완료':'수련점 1 회수');break;
 case 'category':state.category=v;state.item=state.worn[v]||stock(hero,v)[0].id;break;
 case 'item':state.item=v;break;
 case 'wear':return wear(false);
 case 'transfer':return wear(true);
 case 'mastery':return modal(skills[k].name+' · 통달','<p>추후 추가될 기능입니다. 이 시안에서는 버튼 위치만 확인할 수 있습니다.</p>');
 case 'hero':hero=v;choosing=false;break;
 case 'tab':show(group(hero,+v)[0]);break;
 case 'select':show(v);break;
 case 'slot':if(choosing)return put(k,+v);if(!l[v])return picker(+v);if(l[v]===k&&+v)return picker(+v);show(l[v]);break;
 case 'plus':return change(1);
 case 'minus':return change(-1);
 case 'kit':return modal('교체할 칸 선택','<div class="picker">'+l.map((x,j)=>j?btn('choose',j,(x?pic(x):'＋')+(j+1)+'번 · '+(x?skills[x].name:'빈칸')):'').join('')+'</div>');
 case 'choose':box.close();return picker(+v);
 case 'put':return put(v.split(':')[1],+v.split(':')[0]);
 case 'equip':if(choosing)choosing=false;else if(i>0){save();l[i]=null;tip('장착 해제')}else if(empty>0)return put(k,empty);else choosing=true;break;
 case 'remove':save();l[v]=null;box.close();break;
 case 'undo':if(undo){hero=undo.hero;party[hero]=undo.data;if(undo.other)party[undo.other[0]]=undo.other[1];undo=null;choosing=false;tip('직전 변경을 되돌렸습니다.')}break;
 case 'reset':return modal('시안을 처음 상태로 되돌릴까요?',btn('close','','취소','action')+btn('restart','','초기화','action bright'));
 case 'restart':Object.keys(crew).forEach(h=>party[h]=make(h));hero='archer';undo=null;choosing=false;box.close();break;
 case 'close':return box.close()
 }draw()
});
frame.ondragover=e=>{if(drag&&e.target.closest('.slot'))e.preventDefault()};
frame.ondrop=e=>{e.preventDefault();let el=e.target.closest('.slot');if(el&&drag)put(drag,+el.dataset.v);drag=null};
box.onclick=e=>{if(e.target===box)box.close()};
document.onkeydown=e=>{if(e.key==='Escape'&&!box.open&&choosing){choosing=false;draw()}};
draw()
