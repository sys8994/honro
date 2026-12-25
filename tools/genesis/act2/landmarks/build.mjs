// node tools/genesis/act2/landmarks/build.mjs <deps> [name...]
// <deps>: a folder whose node_modules hold sharp and meshoptimizer.
import path from 'node:path';import {repo} from './stone.mjs';
const props=path.join(repo,'topview/assets/world3d/props/'),wanted=process.argv.slice(3),wood=()=>import('./wood.mjs');
const jobs={
  'act2-buddha':async f=>(await import('./buddha.mjs')).buildBuddha(f),'act2-mukjong':async f=>(await import('./bell.mjs')).buildBell(f),'act2-stone-gate':async f=>(await import('./gate.mjs')).buildGate(f),
  'act2-bell-seat':async f=>(await wood()).buildSeat(f),'act2-bell-frame':async f=>(await wood()).buildFrame(f),'act2-hoist':async f=>(await wood()).buildHoist(f),'act2-jamunsa':async f=>(await wood()).buildHall(f),'act2-jamunsa-stair':async f=>(await wood()).buildStair(f),
};
for(const [name,run] of Object.entries(jobs))if(!wanted.length||wanted.includes(name))await run(props+name+'.glb');
