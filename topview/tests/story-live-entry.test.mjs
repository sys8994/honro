// Execute the current story, bark, objective and framing owners directly.
// Only the DOM, app shell and persistence boundary are local doubles. This is
// not a reconstructed legacy App, browser/Continue-button or visual acceptance.
import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {buildCore} from '../../game/engine/build.mjs';
import {cteCampaignMap} from '../src/cte/campaign-placement.mjs';
import {createWorldCombat} from '../src/world3d-combat.mjs';
import {center,terrainSpace} from '../src/terrain.mjs';
import {arrivalRadius} from '../src/arrival-radius.mjs';
import {spatialEngine} from '../src/engine.mjs';

const root=new URL('../../',import.meta.url),read=path=>readFile(new URL(path,root),'utf8');
const plain=value=>JSON.parse(JSON.stringify(value));
const [core,catalogue,compat,contracts,install,...runtime]=await Promise.all([
  buildCore({topview:true}),read('shared/data/narrative-current.json'),
  read('shared/data/narrative-compat-v1.json'),read('shared/data/stage-contracts.json'),
  read('topview/src/install.mjs'),...['narrative-catalogue','content','story-content-v1',
    'story-content','quest-targets','objectives','objective-guidance','story-framing',
    'story','story-barks'].map(name=>read(`shared/runtime/${name}.js`)),
]);
const packet=JSON.parse(gunzipSync(await readFile(new URL('../data/cte-act1-01-world3d.json.gz',import.meta.url))));
const map=cteCampaignMap(packet,packet.campaign.manifest),world=createWorldCombat(map,packet);
// These fixtures declare no monster archetypes. Native spatial integration is
// still real; no replacement stepWorldBodies or planar stepper is installed.
globalThis.HonroWorld={archetypes:{}};
const groundSiteSource=install.slice(install.indexOf('product.atGroundSite='),install.indexOf('product.map3SpawnActions='));
assert(groundSiteSource.includes('product.atExit='));

function element(){
  const classes=new Set(),attributes=new Map(),buttons=new Map();
  const button=selector=>{if(!buttons.has(selector))buttons.set(selector,{disabled:false,textContent:'',addEventListener(){},focus(){}});return buttons.get(selector);};
  return {innerHTML:'',textContent:'',dataset:{},hidden:false,
    classList:{add:name=>classes.add(name),remove:name=>classes.delete(name),contains:name=>classes.has(name),
      toggle(name,on=!classes.has(name)){on?classes.add(name):classes.delete(name);}},
    setAttribute:(name,value)=>attributes.set(name,String(value)),getAttribute:name=>attributes.get(name)??null,
    querySelector(selector){
      if(selector==='.story-actions,.narration-actions')return this.innerHTML.includes('story-actions')?{insertAdjacentHTML(){},querySelector:button}:null;
      if(selector==='.story-bark-card')return this.innerHTML.includes('story-bark-card')?button(selector):null;
      if(selector.startsWith('[data-action="dialogue-'))return this.innerHTML.includes('data-action="dialogue-')?button(selector):null;
      return null;
    },
    get firstElementChild(){return button('first');},closest(){return null;},appendChild(){},
  };
}

function fresh(id=1){
  let now=1000,saved;
  const nodes=new Map(['banter','turn-banner','dialogue-root','objective-text','objective-end-text'].map(id=>[id,element()]));
  const g=vm.createContext({console,structuredClone,performance:{now:()=>now},
    document:{hidden:false,body:element(),getElementById:id=>nodes.get(id)??null,createElement:element},
    HONRO_NARRATIVE_CATALOGUE:JSON.parse(catalogue),HONRO_NARRATIVE_COMPAT:JSON.parse(compat),
    HONRO_STAGE_CONTRACTS:JSON.parse(contracts),
    HonroPortraits:{markup:()=>'',release(){}},
    // No encounter or custom-objective behavior is under test here.
    HonroEncounters:{pending:()=>0},
    HonroAuthored:{objectiveState:b=>b.honroCustom?{complete:false,summary:'편집한 전장',targets:[],allTargets:[]}:null},
  });
  vm.runInContext(core,g);
  for(const source of runtime)vm.runInContext(source,g);
  const C=g.HONRO_CORE,profile=C.defaults();
  profile.seen??={};
  const b=C.createBattle(id,profile,'practice',{party:['archer'],wind:0});
  {
    Object.assign(b,{mode:'campaign',honroStage:id,session:`story-fixture-${id}`,honroState:{flags:{}},
      honroMarkers:[{id:'mission-exit',type:'exit',x:5000,y:600}],honroMapAnchors:{exit:{x:5000,y:600}}});
    for(const u of b.units)if(u.side===0)u.name=g.HONRO_CONTENT.hero[u.cls].name;
  }
  const Engine=spatialEngine(C,terrainSpace(map,world),null,world),engine=new Engine(b);
  const app={profile,engine,stage:plain(g.HONRO_CONTENT.stages[id-1]),
    screen:'battle',dialogue:null,training:false,done:false,acc:0,dirty:false,
    root:element(),modal:element(),scene:{x:300,y:400,scale:.7,manual:false,focusUnit(){},storyRelease(){}},
    persist(){saved=plain(this.profile);return true;},cancelInput(){this.inputCancels=(this.inputCancels||0)+1;},
    speakerUnits(who){return b.units.filter(u=>u.name===who);},canSpeak(who){return this.speakerUnits(who).some(u=>!u.dead&&u.hp>0);},
    canInput(){return engine.canAct()&&!this.dialogue&&!this.modal.classList.contains('open')&&!g.HonroStory.turnPaused(this);},
  };
  return {g,app,b,nodes,advance(ms=250){now+=ms;g.HonroStoryBarks.tick(app,now);},saved:()=>saved};
}

function drainLive(h){for(let i=0;i<100;i++)h.advance();}
function canonicalCte(g,app){
  const product={world3d:true,spatial:world};
  new Function('G','product','center','arrivalRadius',groundSiteSource)(g,product,center,arrivalRadius);
  g.HonroTopview=product;
  Object.assign(app.engine.b,{honroTopview:1,tvCteCampaign:'cte-act1',honroCanonical:true});
  const site=id=>{const p=map.anchors[id];return{x:p.x*map.cell,y:p.y*map.cell,z:p.z,surfaceId:p.surfaceId};};
  const b=app.engine.b,start=site('start'),exit=site('exit'),u=app.engine.active;
  Object.assign(u,{x:start.x,y:start.y+u.h*.5,vx:0,vy:0});
  Object.assign(b.honroMarkers.find(m=>m.type==='exit'),exit);
  b.honroMapAnchors.exit={...exit};
  b.honroMapAnchors.witness=site('witness');
  return {start,exit,u};
}

test('an explicitly live first-act entry keeps inputs and the engine running without saving the live cursor',()=>{
  const h=fresh(),{g,app,b}=h,node=h.nodes.get('banter');
  const lines=[['설오','나루로 가는 길을 열어야겠어.',{delivery:'bark',rowId:'fixture.act1.entry',storyId:'fixture-entry'}]];
  assert(g.HonroStory.start(app,lines,{after:'entry',journeyInterludeId:'fixture-interlude'}));
  assert.equal(app.dialogue,null);assert.equal(b.honroStory,null);
  h.advance();assert(app.canInput(),'The ordinary first-turn notice expires without opening a reader');
  const age=b.turnAge;app.engine.tick(g.HONRO_CORE.STEP);assert(b.turnAge>age);
  const queue=b.honroState.reviewedBarks.queue;
  assert.equal(queue.length,1);assert.equal(queue[0].lines[0][2].rowId,'fixture.act1.entry');
  assert(node.innerHTML.includes('story-bark-card'));
  const elapsed=queue[0].elapsed;
  app.modal.classList.add('open');h.advance();assert.equal(queue[0].elapsed,elapsed);
  app.modal.classList.remove('open');
  g.HonroStory.save(app);
  assert.equal(h.saved(),undefined);
  drainLive(h);
  assert.equal(b.honroState.reviewedBarks.queue.length,0);
  assert.equal(app.profile.seen['fixture-interlude'],true);
  assert.equal(app.dialogue,null);assert(app.canInput());
  assert.equal(h.saved(),undefined);
});

test('canonical CTE01 composes one live destination line and enters play without an exit reader or camera',()=>{
  const h=fresh(),{g,app,b}=h,{exit,u}=canonicalCte(g,app);
  const before=JSON.stringify({markers:b.honroMarkers,anchors:b.honroMapAnchors});
  const state=g.HonroObjectives.state(b,app.stage),help=g.HonroObjectives.help(app);
  assert.equal(state.complete,false);assert(g.HonroObjectives.focus(app,'exit'));
  const rows=g.HonroObjectives.entry(app,{interlude:false});
  assert.equal(b.honroState.entryScheduled,true,'Scheduling still runs before the presentation decision');
  assert(Array.isArray(b.honroState.deferredStory));
  assert.equal(rows.length,1,'The authored destination already replaces the duplicate blocking exit guide');
  assert.equal(rows[0][2].rowId,'1.story:ef0399ec3f');assert.equal(rows[0][2].delivery,'bark');
  const scene=JSON.stringify({x:app.scene.x,y:app.scene.y,scale:app.scene.scale});
  const bind=g.HonroStoryFraming.bind;let bound=0;
  g.HonroStoryFraming.bind=function(...args){bound++;return bind.apply(this,args);};
  try{assert(g.HonroStory.start(app,rows,{after:'entry',title:app.stage.name,journeyInterludeId:'fixture-cte01-entry'}));}
  finally{g.HonroStoryFraming.bind=bind;}
  assert.equal(app.dialogue,null);assert.equal(b.honroStory,null);assert.equal(bound,0);
  assert.equal(JSON.stringify({x:app.scene.x,y:app.scene.y,scale:app.scene.scale}),scene);
  const queue=b.honroState.reviewedBarks.queue;assert.equal(queue.length,1);assert.equal(queue[0].lines.length,1);
  assert.equal(queue[0].options.after,'entry');
  h.advance();assert(app.canInput());
  drainLive(h);assert.equal(queue.length,0);assert.equal(app.profile.seen['fixture-cte01-entry'],true);
  assert.equal(app.dialogue,null);
  assert.deepEqual(plain(g.HonroObjectives.state(b,app.stage)),plain(state));
  assert.deepEqual(plain(g.HonroObjectives.help(app)),plain(help));
  assert.equal(JSON.stringify({markers:b.honroMarkers,anchors:b.honroMapAnchors}),before);
  g.HonroObjectives.refresh(app);assert(app.scene.missionTargets.some(t=>t.kind==='witness'));
  assert.equal(state.complete,false);
  (b.honroState.completedStory??={})['act1-v6:event-1-witness']=true;
  g.HonroObjectives.refresh(app);assert(app.scene.missionTargets.some(t=>t.kind==='exit'));
  assert(h.nodes.get('objective-text').textContent);assert(help.guide);
  Object.assign(u,{x:exit.x,y:exit.y+u.h*.5});
  assert(g.HonroTopview.atExit(b,u,b.honroMarkers.find(m=>m.type==='exit')),'The shipped CTE arrival reader accepts its real goal support');
  assert.equal(g.HonroObjectives.state(b,app.stage).complete,true);
  app.stage={...app.stage,story:app.stage.story.map(([who,text,meta])=>[who,text,{...meta,rowId:'fixture.renamed-live-entry'}])};
  assert.equal(g.HonroObjectives.entry(app,{interlude:false}).length,1,'Authoring metadata, not a copied row hash, owns this presentation');
});

test('only 2D, practice and custom fields follow the opening with a guide page',()=>{
  const {g,app,b}=fresh();
  const guided=(h={g,app})=>h.g.HonroObjectives.entry(h.app,{interlude:false}).some(row=>row[2]?.kind==='guide');
  assert(guided());
  canonicalCte(g,app);b.mode='practice';app.training=true;assert(guided());
  b.mode='campaign';app.training=false;b.honroCustom=true;assert(guided());b.honroCustom=false;
  g.HonroTopview.world3d=false;assert(guided());g.HonroTopview.world3d=true;
  // On the act's own field the road, the people and the target line say it.
  assert(!guided());
  app.stage={...app.stage,story:[]};assert(!guided());
  const second=fresh(2),story=second.app.stage.story.map(row=>row[2].rowId);
  assert(guided(second));
  canonicalCte(second.g,second.app);
  assert(!guided(second));
  assert.deepEqual(plain(second.g.HonroObjectives.entry(second.app,{interlude:false}).map(row=>row[2]?.rowId).filter(id=>story.includes(id))),plain(story));
});

test('a blocking exit reader frames the exit but never writes a battle cursor',()=>{
  const {g,app,b}=fresh();canonicalCte(g,app);
  const guides=[['안내','고개 끝의 도착 지점으로 이동하세요.',{kind:'guide',focus:'exit',storyId:'guide-1'}],
    ['안내','도착 지점을 확인한 뒤 이동하세요.',{kind:'guide',focus:'exit',storyId:'guide-1'}]];
  assert(g.HonroStory.start(app,guides,{after:'entry',title:app.stage.name}));
  g.HonroStory.next(app);
  const cursor=plain(b.honroStory);assert.equal(cursor.index,1);assert.equal(cursor.lines[1][2].kind,'guide');
  assert.equal(app.profile.honroBattle,undefined);
  assert(app.scene.storyFrame.camera.targets.some(t=>t.objective==='exit'));
  assert.equal(app.canInput(),false);
});

test('what is said at the shelter follows what was done on the way up',()=>{
  const {g,app,b}=fresh();
  b.honroNarrativeCatalogueRevision=1;
  const dog={id:'foe-0',side:1,hp:96,dead:false,honroType:'hound',honroCluster:'map3-E1'};
  const cart={id:'trace-cart',type:'trace',action:'readSite'};
  const lamps=['foot','bridge','yard'].map(id=>({id:'lamp-'+id,type:'rest'}));
  b.units.push(dog);b.honroMarkers.push(cart,...lamps);
  const rows=()=>g.HonroStoryContent.eventLines(app,{id:'witness'}),said=()=>rows().map(row=>row[1]).join('\n');
  // Round the cart and past its dogs, in the dark.
  assert.match(said(),/다 쫓지는 못했습니다/);
  assert.match(said(),/수레에 걸린 방울도 떼어/);
  assert.match(said(),/오던 길로 조심히/);
  Object.assign(dog,{hp:0,dead:true});cart.collected=true;for(const lamp of lamps)lamp.collected=true;
  assert.match(said(),/수레 곁에 있던 놈들은 정리했습니다/);
  assert.match(said(),/수레에서 떼어 온 그 방울/);
  assert.match(said(),/등을 켜 두었으니/);
  // The words not spoken stay out of the reader and the saved cursor.
  for(const [,,meta] of rows())assert(!Object.keys(meta).some(key=>key.endsWith('Text')),JSON.stringify(meta));
  // He takes the bell along, unless the woodcutter has already said he will.
  const looked=()=>g.HonroStoryContent.interaction(app,cart),seen=()=>looked().map(row=>row[1]).join('\n');
  assert.match(seen(),/방울은 떼어 가자/);
  b.honroState.flags['event:witness']=true;
  assert.match(seen(),/방울은 두자/);
  assert.doesNotMatch(seen(),/떼어 가자/);
  assert(looked().every(([,,meta])=>!('metText' in meta)));
});
