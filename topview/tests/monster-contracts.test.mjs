import {test} from 'node:test';

// Keep the existing detailed acceptance fixtures in the normal Full 3D gate.
test('monster pattern state, finite resources and native geometry contracts',async()=>{
  await import('../../tests/monster-rework-mechanics.mjs');
});
test('A1 response, control, HPX contact and saved-state contracts',async()=>{
  await import('../../tests/monster-effects-mechanics.mjs');
});
test('monster HUD status and exact fresh-world opt-in contracts',async()=>{
  await import('../../tests/monster-signals.mjs');
});
