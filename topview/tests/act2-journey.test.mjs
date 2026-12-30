import assert from 'node:assert/strict';
import {access,readFile,readdir} from 'node:fs/promises';
import {test} from 'node:test';
import {act2Chapters,act2Plans} from '../../shared/act2-data.mjs';
import {authored} from '../src/cte/campaign-pilot.mjs';

const root=new URL('../../',import.meta.url),json=async path=>JSON.parse(await readFile(new URL(path,root)));
const list=x=>x===undefined?[]:Array.isArray(x)?x:[x];
const chapters=await act2Chapters(),plans=act2Plans(chapters);
const conditions=new Set(['done','flag','is','broken','gone','alive','within','by','round','since','count','near','clear','any','all','not','r','who']);
const effects=new Set(['if','sound','set','unset','count','say','note','spawn','done','wake','free','dispel','reveal','walk','gather','follow','halt','stance','enter','leave','warp','mark','heal','bell','crush','remember','keep','snapshot','lose','brace']);
const kinds=new Set(['interact','rescue','reach','destroy','defeat','clear','hold','escort','when']);

// Everything a chapter's data speaks of, gathered once.
function read(plan){
  const at=new Set(),spawns=new Set(),units=new Set(),props=new Set(),done=new Set(),flags=new Set(),asked=new Set(),says=new Set(),groups=new Set();
  const place=v=>list(v).forEach(id=>at.add(id));
  const condition=c=>{
    if(!c)return;
    for(const [key,v] of Object.entries(c)){
      assert(conditions.has(key),'모르는 조건 '+key);
      if(key==='done')list(v).forEach(id=>done.add(id));
      if(key==='flag')list(v).forEach(id=>asked.add(id));
      if(key==='is'||key==='since')asked.add(v[0]);
      if(key==='broken')list(v).forEach(id=>props.add(id));
      if(key==='near'||key==='clear')place(v);
      if(key==='within'){units.add(v[0]);at.add(v[1]);}
      if(key==='alive')list(v).forEach(id=>units.add(id));
      if(key==='gone')list(v).forEach(id=>groups.add(id));
      if(key==='any'||key==='all')v.forEach(condition);
      if(key==='not')condition(v);
    }
  };
  const run=rows=>{for(const row of rows??[]){
    condition(row.if);
    for(const [verb,v] of Object.entries(row)){
      assert(effects.has(verb),'모르는 효과 '+verb);
      if(verb==='set')for(const q of list(v))typeof q==='string'?flags.add(q):Object.keys(q).forEach(id=>flags.add(id));
      if(verb==='say')says.add(v);
      if(verb==='spawn')list(v).forEach(id=>spawns.add(id));
      if(verb==='done')done.add(v);
      if(verb==='wake'||verb==='dispel')list(v).forEach(id=>groups.add(id));
      if(verb==='free'||verb==='halt'||verb==='leave')list(v).forEach(id=>units.add(id));
      if(verb==='walk'||verb==='gather'){list(v.units).forEach(id=>units.add(id));at.add(v.to);if(v.then)flags.add(v.then);}
      if(verb==='follow'){list(v.units).forEach(id=>units.add(id));units.add(v.to);}
      if(verb==='stance')list(v.units).forEach(id=>units.add(id));
      if(verb==='enter'){list(v.units??v).forEach(id=>units.add(id));if(v.at)at.add(v.at);}
      if(verb==='warp'){at.add(v.to);if(v.from)at.add(v.from);}
      if((verb==='heal'||verb==='crush'||verb==='reveal')&&v.at)at.add(v.at);
    }
  }};
  for(const s of plan.steps){
    assert(kinds.has(s.kind),s.id+' · 모르는 종류 '+s.kind);
    condition(s.or);condition(s.while);condition(s.when);condition(s.needs);run(s.effects);run(s.start);
    if(['interact','reach','hold','escort'].includes(s.kind)&&!s.target)place(s.at??s.id);
    if(s.kind==='rescue'){units.add(s.target);if(s.spirit)groups.add(s.spirit);}
    if(s.kind==='escort')list(s.units).forEach(id=>units.add(id));
    if(s.kind==='defeat')groups.add(s.target);
    list(s.requiresDone).forEach(id=>done.add(id));
    flags.add(s.id);
  }
  for(const u of plan.uses??[]){list(u.at??u.id).forEach(id=>at.add(id));condition(u.when);run(u.do);}
  for(const r of plan.rules??[]){condition(r.when);run(r.do);}
  if(plan.mist){at.add(plan.mist.to);condition(plan.mist.until);}
  Object.values(plan.entry??{}).forEach(id=>at.add(id));
  return {at,spawns,units,props,done,flags,asked,says,groups};
}

for(const [stage,plan] of Object.entries(plans))test(`${stage} · 자료가 스스로 어긋나지 않는다`,async t=>{
  const chapter=chapters[stage]??Object.values(chapters).find(c=>+c.stage===+stage),told=chapter.narrative,use=read(plan);
  const steps=new Set(plan.steps.map(s=>s.id)),people=new Set((plan.units??[]).map(u=>u.id));
  assert.equal(steps.size,plan.steps.length,'같은 이름의 할 일');
  assert.equal(new Set((plan.rules??[]).map(r=>r.id)).size,(plan.rules??[]).length,'같은 이름의 규칙');
  for(const id of use.done)assert(steps.has(id),'없는 할 일 '+id);
  for(const id of use.says)assert(told.events[id],'없는 대사 '+id);
  for(const id of use.units)assert(id==='party'||people.has(id)||use.groups.has(id),'없는 사람 '+id);
  // Flags that come from outside the chapter's own data.
  for(const id of use.asked)assert(use.flags.has(id)||['way','vanished','misted'].includes(id),'아무도 켜지 않는 상태 '+id);
  for(const key of Object.keys(told.beats??{}))assert(steps.has(key.split(':')[0]),'갈 곳 없는 대사 '+key);
  if(+stage===16){
    const source=await readFile(new URL('topview/src/genesis/unsang.mjs',root),'utf8');
    for(const [,key] of source.matchAll(/rows\('16\.events\.(\w+)'\)/g))use.says.add(key);
  }
  for(const key of Object.keys(told.events??{}))assert(use.says.has(key)||key.startsWith('trace-')||key.endsWith('-again')||['misted'].includes(key),'부르지 않는 대사 '+key);
  for(const s of plan.steps)if(s.effort)assert(told.events[s.id+'-again'],s.id+' · 다시 할 때의 말');

  const folder=`topview/editable/cte/${authored.entry(+stage).folder}`;
  if(!await access(new URL(folder+'/campaign.json',root)).then(()=>true,()=>false))return t.diagnostic('지도 없음');
  const {anchors={},actorSites={},spawnSites={}}=await json(folder+'/campaign.json'),map=await json(folder+'/final.hmap.json');
  const placed=new Set(JSON.stringify(map).match(/"id":\s*"[^"]+"/g).map(s=>s.match(/"([^"]+)"$/)[1]));
  const roles=new Set(Object.values(actorSites).map(a=>a.role)),spawned=new Set(Object.keys(spawnSites).map(id=>id.split('/')[0]));
  for(const id of use.at)assert(anchors[id]||actorSites[id],'지도에 없는 자리 '+id);
  for(const id of use.props)assert(placed.has(id),'지도에 없는 물건 '+id);
  for(const id of use.spawns)assert(spawned.has(id),'지도에 없는 증원 '+id);
  for(const id of use.groups)assert(roles.has(id)||actorSites[id]||spawned.has(id),'지도에 없는 무리 '+id);
  for(const u of plan.units??[])assert(actorSites[u.id]||u.offstage,'자리 없는 사람 '+u.id);
  for(const key of Object.keys(told.events??{}))if(key.startsWith('trace-'))assert(anchors[key],'지도에 없는 흔적 '+key);
});

test('whatever others ask of the journey, the journey offers',async()=>{
  const base=new URL('../../',import.meta.url),names=async dir=>(await readdir(new URL(dir,base),{recursive:true})).filter(f=>/\.m?js$/.test(f)).map(f=>dir+f);
  const own=await readFile(new URL('shared/runtime/act2-journey.js',base),'utf8');
  const offered=new Set(/G\.HonroAct2Journey=\{([^}]*)\}/.exec(own)[1].split(',').map(x=>x.split(':')[0].trim()));
  for(const file of [...await names('shared/runtime/'),...await names('topview/src/')]){
    const text=await readFile(new URL(file,base),'utf8');
    for(const [,name] of text.matchAll(/HonroAct2Journey(?:\?)?\.(\w+)/g))assert(offered.has(name),`${file} · ${name}`);
  }
});
