// Production story/cursor and engine, with the existing DOM/storage doubles.
// Browser size, actual type readability and normal-play evidence are separate.
import assert from 'node:assert/strict';
import test from 'node:test';
import vm from 'node:vm';
import {readFile} from 'node:fs/promises';
import {appHarness} from '../../tests/app-regression-helpers.mjs';

test('an explicitly live first-act entry keeps inputs and the engine running and persists its own cursor',async()=>{
  const h=await appHarness(),g=h.g;
  vm.runInContext(await readFile('shared/runtime/story-barks.js','utf8'),g);
  const app=h.load(h.profileThrough(0));app.launch(1);h.finish(app);
  const node=h.nodes.get('banter');
  node.firstElementChild={addEventListener(){}};
  let now=performance.now();
  for(let i=0;i<100;i++)g.HonroStoryBarks.tick(app,now+=250);
  const lines=[['설오','나루로 가는 길을 열어야겠어.',{delivery:'bark',rowId:'fixture.act1.entry',storyId:'fixture-entry'}]];
  assert(g.HonroStory.start(app,lines,{after:'entry',journeyInterludeId:'fixture-interlude'}));
  assert.equal(app.dialogue,null);
  app.turnNotice=null;
  assert(app.canInput());
  const age=app.engine.b.turnAge;
  app.engine.tick(g.HONRO_CORE.STEP);
  assert(app.engine.b.turnAge>age);
  const queue=app.engine.b.honroState.reviewedBarks.queue;
  assert.equal(queue.length,1);
  assert.equal(queue[0].lines[0][2].rowId,'fixture.act1.entry');
  assert(node.innerHTML.includes('story-bark-card'));
  g.HonroStoryBarks.tick(app,now+=250);
  const elapsed=queue[0].elapsed;
  app.modal.classList.add('open');
  g.HonroStoryBarks.tick(app,now+=250);
  assert.equal(queue[0].elapsed,elapsed);
  app.modal.classList.remove('open');
  const saved=structuredClone(app.engine.b.honroState.reviewedBarks);
  assert.equal(saved.queue[0].session,app.engine.b.session);
  for(let i=0;i<30;i++)g.HonroStoryBarks.tick(app,now+=250);
  assert.equal(queue.length,0);
  assert.equal(app.profile.seen['fixture-interlude'],true);
  assert.equal(app.dialogue,null);
  assert(app.canInput());
});
