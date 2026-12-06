import {test} from 'node:test';

test('production Scene settles hit feedback and releases expired summon references without editing combat',async()=>{
  await import('../../tests/settled-hit-summon-lifecycle.mjs');
});
