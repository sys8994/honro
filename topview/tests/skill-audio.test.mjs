import assert from'node:assert/strict';import{createHash}from'node:crypto';import vm from'node:vm';import{readFile,writeFile}from'node:fs/promises';import{buildCore}from'../../game/engine/build.mjs';
// Exercise the exact bank consumed by the current native data registration.
// The retired Game/Workshop builder is not a test dependency.
const manifest=JSON.parse(await readFile('web/manifest.json','utf8'));
const registration=[...manifest.common,...manifest.gameOnly].find(p=>p.includes('/HONRO_SKILL_AUDIO.'));
const wrapper=await readFile(registration,'utf8');
const packet=wrapper.match(/loadData\("([^"]+)"/)[1];
const bank=JSON.parse(await readFile(packet,'utf8')).assets;
for(const asset of Object.values(bank)){
 const file=asset.src.$honroAsset;
 assert(file?.startsWith('web/graphics/'),'Runtime audio must use a published asset');
 const bytes=await readFile(file),record=manifest.files.find(f=>f.path===file);
 assert(record,'Runtime audio must belong to the active release graph');
 assert.equal(bytes.length,record.bytes);
 assert.equal(createHash('sha256').update(bytes).digest('hex'),record.sha256);
 asset.src='data:audio/mpeg;base64,'+bytes.toString('base64');
}
assert.equal(bank.bow_release.file,'bowstring_release.mp3');assert.equal(createHash('sha256').update(Buffer.from(bank.bow_release.src.split(',')[1],'base64')).digest('hex'),'d359936cf63869053ace383263162c9b45bb1e52af1a9bf1612d27a31107872a');for(const[name,a]of Object.entries(bank))a.src=name;
let now=0,requests=[],decodes=[],sources=[],fail=new Set(),pending=new Map();
const param=()=>({value:1,calls:[],setValueAtTime(v,t){this.calls.push(['set',v,t]);this.value=v;},linearRampToValueAtTime(v,t){this.calls.push(['ramp',v,t]);},setTargetAtTime(v,t,d){this.calls.push(['target',v,t,d]);this.value=v;},cancelScheduledValues(t){this.calls.push(['cancel',t]);}});
const ctx={state:'running',currentTime:10,createGain:()=>({gain:param(),connect(){},disconnect(){}}),createBufferSource:()=>{const s={playbackRate:param(),connect(){},disconnect(){},start(at,offset,length){this.startAt=at;this.playLength=length;},stop(at){this.stopAt=at;}};sources.push(s);return s;},decodeAudioData:async bytes=>{const name=new TextDecoder().decode(bytes);decodes.push(name);return{asset:name,duration:bank[name].duration,length:Math.ceil(bank[name].duration*48000),numberOfChannels:1};}};
const g=vm.createContext({console,performance:{now:()=>now},Date:class extends Date{static now(){return now;}},structuredClone,document:{hidden:false},setTimeout,clearTimeout,AbortController,requestIdleCallback(){},HONRO_SKILL_AUDIO:{assets:bank},fetch:async name=>{requests.push(name);if(pending.has(name))await pending.get(name).promise;return{ok:!fail.has(name),arrayBuffer:async()=>new TextEncoder().encode(name).buffer};}});vm.runInContext(await buildCore(),g);const C=g.HONRO_CORE,A=new C.AudioEngine(),P=A.skills.constructor,host={enabled:true,volume:.55,context:ctx,master:ctx.createGain(),voices:new Set()},p=new P(host),checks=[];const event=(skill='A01',phase='launch',cast='one',extra={})=>({skill,phase,cast,actor:'hero',autonomous:false,...extra});const unit={id:'hero',side:0,dead:false,loadout:['A01']};function test(name,fn){return Promise.resolve(fn()).then(()=>{checks.push(name);console.log('PASS',name);});}function end(){for(const s of sources)if(!s.ended){s.ended=true;s.onended?.({});}}
await test('title allocates no asset; party/skill preparation shares fetch and decode',async()=>{assert.equal(requests.length,0);p.prepareSkill('A01');p.prepareSkill('A01');await p.prepareWanted();assert.deepEqual(requests.slice().sort(),['arrow_block','bow_charge','bow_charge_loop','bow_hit','bow_release','draft']);assert.equal(new Set(requests).size,6);assert.equal(decodes.length,6);const n=requests.length;for(let i=0;i<120;i++)p.prepareSkill('A01');await p.prepareWanted();assert.equal(requests.length,n);});
await test('actual root bell1.85s/gain1, echo is quiet, ten-target thunder one body',async()=>{p.prepareSkill('O15');p.prepareSkill('M05');await p.prepareWanted();for(let i=0;i<10;i++)p.event(event('M05','hit','thunder',{target:'t'+i}));assert.equal(sources.filter(s=>s.buffer?.asset==='cheonroe_thunder').length,1);for(let i=0;i<30;i++){p.event(event('O15','launch','bell'));now+=101;}const bell=sources.filter(s=>s.buffer?.asset==='sodan_release');assert.equal(bell.length,1);assert.equal(bell[0].buffer.duration,1.85);assert.equal(bell[0].playbackRate.value,1);p.event(event('O15','launch','copy',{autonomous:true}));assert.equal(sources.filter(s=>s.buffer?.asset==='sodan_release').length,1);assert.equal(sources.at(-1).buffer.asset,'qi_launch');end();});
await test('attack40ms crossfade/loop; gradual gain;20ms release cancels scheduled loop',async()=>{assert(p.startCharge(unit,'A01'));const attack=sources.at(-2),loop=sources.at(-1);assert.equal(loop.buffer.asset,'bow_charge_loop');assert(loop.loop);assert(Math.abs(loop.startAt-(ctx.currentTime+bank.bow_charge.duration-.04))<1e-9);const c=p.charge;const bowTrim=Math.pow(10,23.7/20);assert(Math.abs(c.gain.gain.value-.22*bowTrim)<1e-9);p.updateCharge(unit,'A01',2.4,true);assert(Math.abs(c.gain.gain.value-.27*bowTrim)<1e-9);p.stopCharge();assert.equal(attack.stopAt,10.02);assert.equal(loop.stopAt,10.02);assert(loop.stopAt<loop.startAt);assert.equal(p.stats().charging,false);end();});
await test('cancel/death/skill switch/invalid input/pause/mute clean held voices',async()=>{for(const cancel of[()=>p.stopCharge(),()=>p.updateCharge({...unit,dead:true},'A01',1,true),()=>p.updateCharge(unit,'A02',1,true),()=>p.updateCharge(unit,'A01',1,false),()=>p.setPaused(true),()=>{host.enabled=false;p.configure();}]){p.setPaused(false);host.enabled=true;assert(p.startCharge(unit,'A01'));cancel();assert.equal(p.stats().active,0);assert(!p.stats().charging);end();}host.enabled=true;p.setPaused(false);});
await test('all Hwigyeom skills preload and play held qi charge, release stops it',async()=>{for(let i=0;i<=15;i++){const skill='S'+String(i).padStart(2,'0');assert.equal(C.PLAYER_SKILL_AUDIO[skill].charge,'qi');p.prepareSkill(skill);await p.prepareWanted();assert(p.startCharge(unit,skill),skill);assert.equal(sources.at(-2).buffer.asset,'qi_charge');assert.equal(sources.at(-1).buffer.asset,'qi_charge_loop');p.updateCharge(unit,skill,2.4,true);p.stopCharge();assert.equal(p.stats().charging,false);assert.equal(p.stats().active,0);end();}});
await test('global16/family3/bell2 limits, deterministic bounded rates and bounded dedup',async()=>{p.prepareSkill('S09');p.prepareSkill('M06');await p.prepareWanted();for(let i=0;i<400;i++){now+=50;const ev=event(['A01','O01','S09','M06'][i%4],'launch','cast'+i);assert(p.event(ev));const drift=sources.at(-1).playbackRate.value/(C.skillAudioCue(ev).rate??1);assert(drift>=.97-1e-8&&drift<=1.03+1e-8);}assert(p.stats().active<=16);const by={};for(const v of p.stats().voices)by[v.family]=(by[v.family]||0)+1;assert(Object.entries(by).every(([f,n])=>n<=(f==='bell'?2:3)));assert(p.stats().seen<=256);assert(sources.filter(s=>s.buffer.asset==='sodan_release').every(s=>s.playbackRate.value===1));p.stopAll();end();});
await test('slow/503 drop old events; bounded retry recovers only new action, no procedural fallback',async()=>{const q=new P(host);let resolve;pending.set('sodan_release',{promise:new Promise(r=>resolve=r)});q.prepareSkill('O01');assert.equal(q.event(event('O01','launch','old')),false);const started=sources.length;resolve();await q.prepareWanted();pending.delete('sodan_release');assert.equal(sources.length,started);assert.equal(q.event(event('O01','launch','old')),false);assert(q.event(event('O01','launch','new')));end();q.dispose();const r=new P(host);fail.add('bow_release');r.prepareSkill('A01');await r.prepareWanted();const count=requests.length;r.event(event('A01','launch','fail'));await r.prepareWanted();assert.equal(requests.length,count);fail.delete('bow_release');now+=1001;await r.prepareWanted();assert(r.event(event('A01','launch','recovered')));r.stopAll();r.dispose();end();});
await test('a coincident body and burst merge, independent phases and ordinals survive',async()=>{
 const q=new P(host);for(const id of ['M01','M11','S07','O01'])q.prepareSkill(id);await q.prepareWanted();
 for(const id of ['M01','O01']){
   assert(q.event(event(id,'burst',id),0));assert(!q.event(event(id,'hit',id),5));
   assert(q.event(event(id,'hit',id,{target:'next'}),80));end();
 }
 for(const phase of ['burst','hit','reflect'])assert(q.event(event('M11',phase,'wave'),0));
 end();
 for(const ordinal of [1,2,3])assert(q.event(event('S07','swing','combo',{ordinal}),0));
 assert(!q.event(event('S07','swing','combo',{ordinal:3}),99));end();q.dispose();
});
await test('one filtered air loop per release, updates never resurrect a cancelled voice',async()=>{
 const fx=new P(host);fx.prepareSkill('A11');await fx.prepareWanted();
 let i=0;
 for(const stop of [send=>send('stop'),()=>fx.setPaused(true),()=>fx.stopAll(),
   ()=>fx.syncFlight([]),()=>{host.volume=0;fx.configure();},()=>{g.document.hidden=true;fx.syncFlight([{id:7}]);}]){
   const cast='flight'+i++,send=(state,speed=11)=>fx.event(event('A11','flight',cast,{target:'7',speed,state}));
   assert(send('start'));assert(!send('start'));const v=sources.at(-1);
   assert(v.loop&&v.buffer.asset==='bow_charge_loop');
   assert(send('update',18));assert.equal(v.playbackRate.calls.at(-1)[0],'target');
   fx.syncFlight([{id:7}]);assert(fx.stats().flying);
   stop(send);host.volume=1;g.document.hidden=false;fx.setPaused(false);
   assert(!send('update')&&!send('start'));assert.equal(v.stopAt,10.02);
   assert.equal(fx.stats().active,0);end();
 }
 fx.dispose();
});
await test('specific energy is bounded, duplicate receipt and seam suppressed, falling after wall stays audible',async()=>{
 const q=new P(host);q.prepareParty([]);await q.prepareWanted();
 const ev={actor:'hero',material:'rock',speed:12,energy:30,key:'1',kind:'wall'};
 assert(q.contact(ev));assert(!q.contact(ev));assert(!q.contact({...ev,key:'2'}));
 assert(q.contact({...ev,key:'3',kind:'landing'}));assert(!q.contact({...ev,energy:1,key:'4'}));
 const cue=data=>C.contactAudioCue({...ev,...data});
 assert.equal(cue({material:'wetWood'}).asset,'enemy_clatter');
 assert(cue({energy:10}).gain<cue({energy:60}).gain);
 assert.equal(cue({energy:1000}).gain,cue({energy:1e9}).gain);
 q.dispose();end();
});
await test('muted/hidden/Continue never replay old events or recreate cache',async()=>{p.prepareParty([unit]);await p.prepareWanted();const count=requests.length,decoded=decodes.length;host.enabled=false;assert(!p.event(event('A01','launch','muted')));host.enabled=true;g.document.hidden=true;assert(!p.event(event('A01','launch','hidden')));g.document.hidden=false;assert(!p.event(event('A01','launch','muted')));assert(!p.event(event('A01','launch','hidden')));p.prepareParty([unit]);await p.prepareWanted();assert.equal(requests.length,count);assert.equal(decodes.length,decoded);p.dispose();assert.equal(p.stats().active,0);assert.equal(host.voices.size,0);});
await (await import('node:fs/promises')).mkdir('_local/reports/skill-sfx-runtime-20261023',{recursive:true});await writeFile('_local/reports/skill-sfx-runtime-20261023/player.json',JSON.stringify({checks,requests:requests.length,decodes:decodes.length,limits:['Controlled WebAudio double; actual decoding/start observed separately in Chromium.']},null,2));

await test('a one-shot uses the resolved material rate before small repeat drift',async()=>{
 const q=new P(host);q.prepareParty([unit]);await q.prepareWanted();
 for(const [i,mul] of [1,.97,1.03].entries()){
   const ev=event('A05','hit','hide'+i,{targetKind:'stag',speed:15});
   const cue=C.skillAudioCue(ev);
   assert(cue.rate<.9);assert(q.event(ev));assert(Math.abs(sources.at(-1).playbackRate.value-cue.rate*mul)<1e-8);
 }
 end();q.dispose();
});
await test('scenery uses the party bank, thins simultaneous impacts, and follows pause',async()=>{
 const q=new P(host);q.prepareParty([unit]);await q.prepareWanted();
 for(const kind of ['trunk','ground','leaves','brush','wood','rock','fieldstone','roll','pottery','quench']){
   now+=300;
   assert(q.scenery(kind,.35,.5),kind);assert(!q.scenery(kind,.35,.9));
   end();
 }
 now+=300;
 for(const kind of ['trunk','wood','leaves'])assert(q.scenery(kind,.3,.5));
 assert(!q.scenery('ground',.4,.8));
 assert.equal(q.stats().active,3);
 q.setPaused(true);assert.equal(q.stats().active,0);
 assert(!q.scenery('ground',.4,.8));
 end();q.dispose();
});
await test('wood and leaves decode during stage entry before party setup, no replay or silent gain',async()=>{
 const q=new P(host);
 now+=500;
 q.prepareScenery();await q.prepareWanted();
 assert(!q.scenery('wood',.01,.5));
 assert(q.scenery('wood',.46,.5));
 assert(q.scenery('leaves',.08,.4));
 assert(!q.scenery('wood',.46,.5));end();
 q.prepareParty([]);await q.prepareWanted();now+=151;
 assert(q.scenery('wood',.46,.5));end();q.dispose();
});
await test('quest accents reuse three party samples, replace one voice, and honor pause/mute',async()=>{
 const q=new P(host);
 q.prepareParty([unit]);await q.prepareWanted();
 const fetches=requests.length,bytes=q.stats().bufferBytes;
 for(const cue of ['enter','update','complete','unblocked','recall']){
   now+=730;
   assert(q.quest(cue));
   assert.equal(q.stats().voices.filter(v=>v.family==='quest').length,1);
   const source=sources.at(-1);
   assert(source.playLength/source.playbackRate.value<=.61+1e-10);
 }
 end();
 assert.equal(q.questVoice,null);
 assert(q.quest('recall'));
 q.cancelQuest();
 assert.equal(q.stats().active,0);
 q.setPaused(true);assert(!q.quest('recall'));q.setPaused(false);
 host.enabled=false;assert(!q.quest('recall'));host.enabled=true;
 g.document.hidden=true;assert(!q.quest('recall'));g.document.hidden=false;
 assert.equal(requests.length,fetches);assert.equal(q.stats().bufferBytes,bytes);
 end();q.dispose();
});
await test('연참의 세 칼은 무엇을 베어도 1 · 1 · 1.8의 힘만큼 크기가 다르다',async()=>{
 for(const targetKind of ['human','boar','sealGuard','minecart'])for(const material of [undefined,'guard']){
  const [a,b,c]=[.35,.35,1.5].map((strength,ordinal)=>C.skillAudioCue({...event('S07','hit','cut',targetKind),material,strength,ordinal}).gain);
  assert.equal(a,b);assert(Math.abs(c/a-1.8)<1e-9,targetKind+' '+a+' '+c);
 }
 // 가벼운 칼에서도 바람 소리가 칼이 걸리는 소리보다 앞서지 않는다.
 for(const [ordinal,strength]of [[0,.35],[1,.35],[2,1.5]])
  assert(C.skillAudioCue(event('S07','swing','cut',{ordinal,strength:.7})).gain<.7*C.skillAudioCue({...event('S07','hit','cut','boar'),strength,ordinal}).gain);
});
