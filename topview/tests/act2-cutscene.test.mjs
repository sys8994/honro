import assert from 'node:assert/strict';
import {access,readFile} from 'node:fs/promises';
import {test} from 'node:test';
import vm from 'node:vm';
import {act2Chapters,applyAct2Narrative} from '../../shared/act2-data.mjs';
import {authored} from '../src/cte/campaign-pilot.mjs';
import {act2Cards,sceneCards} from '../src/act2-cutscenes.mjs';
import {act,actor,anchor,archer,occultist,shot,spot,walk} from '../src/act2-cutscenes/kit.mjs';
import {addCard,Director,installCutsceneDirector} from '../src/cutscene-director.mjs';

const root=new URL('../../',import.meta.url),json=async path=>JSON.parse(await readFile(new URL(path,root)));
const chapters=await act2Chapters(),catalogue=applyAct2Narrative(await json('shared/data/narrative-current.json'),chapters);

// story-direction.js and story-staging.js as the game loads them.
const G=globalThis;
G.HONRO_NARRATIVE_COMPAT=await json('shared/data/narrative-compat-v1.json');
G.HonroNarrativeCatalogue={data:catalogue,rows:key=>structuredClone(catalogue.scenes[key]??[]),active:()=>true};
for(const name of ['story-direction','story-staging'])
  vm.runInThisContext(await readFile(new URL(`shared/runtime/${name}.js`,root),'utf8'),{filename:name});

test('every act 2 card names words, people and places of its own chapter',async()=>{
  for(const card of Object.values(sceneCards(act2Cards))){
    const [,kind,...rest]=card.source.split('.'),stage=catalogue.stages[card.stage];
    const words=kind==='story'||kind==='outro'?stage[kind]:kind==='beats'?stage.beats[rest.join('.')]:catalogue.scenes[card.source];
    assert(words?.length,`${card.id} · 대사 없음 ${card.source}`);
    assert(card.beats.at(-1).at<words.length,`${card.id} · 대사보다 긴 카드`);
    const path=`topview/editable/cte/${authored.entry(card.stage).folder}/campaign.json`;
    if(!await access(new URL(path,root)).then(()=>true,()=>false))continue;
    const {anchors}=await json(path),text=JSON.stringify(card.beats);
    for(const [,id] of text.matchAll(/"anchor":"([\w-]+)"/g))assert(anchors[id],`${card.id} · 없는 자리 ${id}`);
  }
});

test('directions written in the chapter files are ones the stage understands',()=>{
  const b={units:[{id:'p-archer',cls:'archer',side:0},{id:'npc-child',side:2}]};
  const {written}=G.HonroStoryDirection;
  assert.deepEqual(written(b,'look:archer/point'),[{type:'look',actor:'archer',pose:'point',camera:false,duration:650}]);
  assert.deepEqual(written(b,'look:mage>npc-child')[0].at,{actor:'npc-child'});
  assert.deepEqual(written(b,'walk:npc-child>well')[0].to,{anchor:'well'});
  const seen=[];
  (function read(value){
    if(typeof value?.direction==='string')seen.push(value.direction);
    if(value&&typeof value==='object')Object.values(value).forEach(read);
  })(Object.values(chapters).map(row=>row.narrative));
  for(const text of seen)assert.equal(written(b,text).length,1,text);
});

test('a wrong card is refused with its name',()=>{
  const card=(extra,beat={at:0})=>()=>sceneCards([[14,[{id:'14-1',source:'14.story',beats:[beat],...extra}]]]);
  assert.equal(card({})()['14-1'].stage,14);
  assert.throws(card({id:'4-1'}),/act2-04 · 4-1/);
  assert.throws(card({source:'13.story'}),/source/);
  assert.throws(card({},{at:0,shot:shot([undefined])}),/14-1/);
  assert.throws(card({},{at:0,shot:shot([{place:'well'}])}),/인물이나 자리/);
  assert.throws(card({},{at:0,shot:shot([anchor('well')],1,{view:{eye:[0,1,2],look:[0,0,1],fov:40}})}),/view/);
  assert.throws(card({},{at:-1,walk:[walk(archer,anchor('well'))]}),/걸음/);
});

// One talk in a two-storey cave: the well below, a gallery above it.
const M=112.5,cell=16;
function stage(source){
  const lines=[['설오','하나'],['소단','둘'],['설오','셋']].map(([who,text],i)=>[who,text,{rowId:`${source}:${i}`,storyId:'talk'}]);
  const child={id:'npc-child',name:'달이',side:2,x:0,y:0,h:0,r:18,hp:10,facing:1};
  const b={honroStage:14,honroNarrativeRevision:1,units:[child],honroMarkers:[],honroMapAnchors:{well:{x:4*M,y:0,z:-12,surfaceId:'ground'}},
    honroJourney:{flags:{},steps:{}},honroStaging:{version:1,cinematic:2,once:{},hidden:{}},honroState:{},tvCteCampaign:'cte-act2',honroTopview:1};
  const floors=[{surfaceId:'ground',z:-12},{surfaceId:'gallery',z:-6}];
  const engine={b,unit:id=>b.units.find(u=>u.id===id),actorWorld:u=>({x:u.x/M,y:u.y/M,z:-12}),
    combat3d:{support:()=>null,toWorld:(x,y,_,surfaceId,z)=>({x:x/M,y:y/M,z:floors.findLast(f=>(!surfaceId||f.surfaceId===surfaceId)&&f.z<=z).z})}};
  const app={engine,screen:'battle',stage:{id:14},ui1:{battle:{isConnected:true}},modal:{classList:{contains:()=>false}},scene:{world3d:true,reducedMotion:{matches:false},
    frameCutscene:points=>{app.framed=points.map(p=>p.world);return {x:0,y:0,zoom:1,z:0};},placeCamera(){},visibleActors:[]}};
  const walked=[];
  const product=G.HonroTopview={space:{cell,map:{anchors:{well:{}}},point:()=>({x:4*M,y:0,z:-6,surfaceId:'gallery'}),
      surface:q=>({...q,...floors.findLast(f=>(!q.surfaceId||f.surfaceId===q.surfaceId)&&f.z<=(q.z??Infinity))})},
    presentation:{setCinematic:(_,row)=>{app.shown=row;}},
    storyWalk:(_,u,to,dt,skip,speed)=>{
      walked.push(skip);
      u.x=skip?to.x:Math.min(to.x,u.x+speed*dt);
      return u.x===to.x?'arrived':null;
    }};
  installCutsceneDirector(product);
  G.HonroStory={save(){},draw(){}};
  return {app,b,child,lines,walked,cutscenes:product.cutscenes};
}
globalThis.document??={hidden:false};

test('a companion is found by the name on the card, whichever way the chapter numbers the party',()=>{
  for(const [i,id] of ['p-archer','archer'].entries()){
    const source=`14.events.named${i}`;
    addCard({id:`14-named${i}`,stage:14,source,beats:[{at:0,shot:{at:[actor('p-archer')],zoom:1}}]});
    const s=stage(source);
    s.b.units.push({id,name:'설오',cls:'archer',side:0,x:7*M,y:0,h:0,r:18,hp:10,facing:1});
    const {lines,options}=G.HonroStoryStaging.directed(s.app,s.lines,{});
    s.app.dialogue={lines,index:0,...options};
    s.cutscenes.display(s.app,lines[0],{});
    s.app.scene.cutscene.camera(s.app.scene,s.app.engine,320,180);
    assert.equal(s.app.framed?.[0]?.x,7,id);
  }
});

test('a card walks its people as part of the story, played, skipped or reopened',()=>{
  addCard({id:'14-walk',stage:14,source:'14.events.walk',beats:[{at:1,walk:[walk(actor('npc-child'),anchor('well'),{speed:2})]}]});
  const open=()=>{
    const s=stage('14.events.walk'),{lines,options}=G.HonroStoryStaging.directed(s.app,s.lines,{});
    s.app.dialogue={lines,index:0,...options};
    return s;
  };
  const played=open(),{staging}=played.app.dialogue;
  assert.deepEqual(staging.cues.map(row=>row.map(step=>step.type)),[[],['move'],[]]);
  played.app.dialogue.index=1;
  const T=G.HonroStoryStaging;
  T.tick(played.app,0);
  for(let now=50;now<=1000;now+=50)T.tick(played.app,now);
  assert(played.child.x>1.5*M&&played.child.x<2.5*M,'two metres a second');
  // A battle saved here goes on from here.
  assert.equal(played.b.honroStory.staging.cues[1][0].actor,'npc-child');
  for(let now=1050;now<=3200;now+=50)T.tick(played.app,now);
  assert.equal(played.child.x,4*M);
  assert(!played.walked.includes(true));

  const skipped=open();
  T.finish(skipped.app);
  assert.equal(skipped.child.x,4*M);
  assert.deepEqual(skipped.walked,[true]);
});

test('the words wait for the state of the journey, and not for ever',()=>{
  addCard({id:'14-wait',stage:14,source:'14.events.wait',beats:[{at:0,shot:shot([anchor('well')]),until:{flag:'gate',is:'open',max:3}}]});
  const s=stage('14.events.wait'),director=new Director(s.app,{stage:14,beats:[{at:0,shot:shot([anchor('well')]),until:{flag:'gate',is:'open',max:3}}]});
  s.app.dialogue=director.dialogue={lines:s.lines,index:0};
  let next=0;
  director.read(0,{},true);
  assert.equal(director.ready(()=>next++),false);
  for(let now=0;now<=1000;now+=100)director.update(now);
  assert.equal(next,0);
  s.b.honroJourney.flags.gate='open';
  director.update(1100);
  assert.equal(next,1);
  const late=new Director(s.app,director.card);late.dialogue=director.dialogue;
  s.b.honroJourney.flags={};
  late.read(0,{},true);late.ready(()=>next++);
  for(let now=0;now<=3200;now+=100)late.update(now);
  assert.equal(next,2);
});

test('a shot is taken on the floor the card names, and one card of two is chosen by the journey',()=>{
  const at=(ref,b=stage('14.events.floor'))=>{
    const director=new Director(b.app,{stage:14,beats:[{at:0,shot:shot([ref])}]});
    director.dialogue={lines:b.lines,index:0};director.read(0,{},true);
    director.camera(b.app.scene,b.app.engine,800,600);
    return b.app.framed[0];
  };
  assert.equal(at(anchor('well')).z,-6);
  assert.equal(at(anchor('well',{surfaceId:'ground'})).z,-12);
  assert.equal(at(anchor('well',{z:-12,lift:1.5})).z,-10.5);
  assert.deepEqual(at(spot(3,4,-9)),{x:3,y:4,z:-9});
  const row={stage:14,source:'14.events.pick'};
  addCard({...row,id:'14-cut',when:{flag:'cord',is:'cut'},beats:[{at:0,shot:shot([anchor('well')]),acts:[act(archer,occultist,'guard')]}]});
  addCard({...row,id:'14-kept',beats:[{at:0,shot:shot([anchor('well')])}]});
  const s=stage('14.events.pick');
  const card=()=>{
    s.app.scene.cutscene=null;s.app.dialogue={lines:s.lines,index:0};
    s.cutscenes.display(s.app,s.lines[0],{});
    return s.app.scene.cutscene.card.id;
  };
  assert.equal(card(),'14-kept');
  s.b.honroJourney.flags.cord='cut';
  assert.equal(card(),'14-cut');
  assert.equal(s.app.shown.line,'하나');
});

test('whoever is called to the end of a road gets a place of their own there',()=>{
  const before=[G.HonroAct2Journey,G.HonroTopview],ids=['npc-a','npc-b','npc-c'];
  G.HonroAct2Journey={steps:()=>[{id:'hand',kind:'interact'},{id:'out',kind:'reach',effects:[{gather:{units:ids,to:'quay'}}]}],point:()=>({x:0,y:0})};
  G.HonroTopview={};
  const unit=(id,side,cls)=>({id,cls,side,hp:1,x:0,y:0,h:0}),b={honroStage:39,honroJourney:{},honroStaging:{cinematic:2,hidden:{}},
    units:[unit('p-archer',0,'archer'),unit('p-mage',0,'mage'),...ids.map(id=>unit(id,2)),{...unit('npc-dead',2),dead:true}]};
  const app={engine:{b},screen:'battle',speakerUnits:who=>({담허:[b.units[1]],설오:[b.units[0]],없음:[b.units.at(-1)]})[who]??[]};
  try{
    const lines=[['설오','가'],['담허','나'],['없음','다'],['서술','라']],joins=G.HonroStoryDirection.build(app,lines,{after:'outcome'}).cues[0].filter(s=>s.type==='join');
    assert.deepEqual(joins.map(s=>s.actor),[...ids,'p-mage']);
    for(const [i,a] of joins.entries())for(const b of joins.slice(0,i))assert(Math.hypot(a.to.dx-b.to.dx,a.to.dy-b.to.dy)>112,`${a.actor} · ${b.actor} 겹침`);
    assert.equal(joins.at(-1).to.actor,'p-archer');
    assert.equal(G.HonroStoryDirection.build(app,lines,{after:'entry'}),null);
  }finally{[G.HonroAct2Journey,G.HonroTopview]=before;}
});
