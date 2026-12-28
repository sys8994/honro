// 1막 오픈월드. Nine grounds of act 1 stand where the land wants them, and one
// country runs between them: the great river along the south, the falls' water
// coming down past the bier road, the drowned gorge breaking out to the north.
//   node --max-old-space-size=12000 topview/editable/cte/act1-world/build.mjs [--dry] [--ground]
import fs from 'node:fs';
import {fileURLToPath} from 'node:url';
import {chapter,form} from '../act2-kit/kit.mjs';
import {SIZE,MAP,STAMPS,fromStage} from '../../../src/openworld/atlas.mjs';
import {openAll,parts,layer,rim} from './stamp.mjs';
import {roads} from './roads.mjs';
import {places} from './places.mjs';

const out=fileURLToPath(new URL('world.hmap.json',import.meta.url));
const k=chapter({stage:11,title:'연목 골짜기',size:SIZE,origin:[0,0],play:[2,2,SIZE[0]-2,SIZE[1]-2],seed:20261228,mapId:MAP,out,
  world:{bodies:640,faces:4e6},environment:{cameraBounds:[-6,-6,SIZE[0]+6,SIZE[1]+6],look:'afternoon'}});
const stamps=openAll(),by=id=>stamps.find(s=>s.id===id);
export const context={k,form,stamps,by,at:fromStage,held:(x,y)=>stamps.reduce((m,s)=>Math.max(m,s.weight(x,y)),0)};

k.mass(rim(stamps));
roads(context);
places(context);
k.lay(layer(stamps));
k.paint((x,y,q,m)=>{for(const s of stamps)if(s.weight(x,y)>.72)return s.material(x,y);return m;});
// Pools whose water now comes from, or goes on into, a river of the world are laid again with it.
const again={s02:()=>true,s01:r=>r.id==='brook',s03:()=>true,s05:r=>r.id==='camp-run',s07:r=>r.id==='valley-run'};
for(const s of stamps)k.stamp(parts(s,{water:again[s.id],drop:e=>e.asset==='grain_cart'&&false}));
if(process.argv.includes('--ground')){const {sketch}=await import('./sketch.mjs');sketch(k.land,'/tmp/world.png');process.exit();}
const {map,packet,land}=await k.build({check:false});
if(!process.argv.includes('--dry')){
  // The walked lines of the world, for the ground that remembers feet and wheels.
  const ways=land.trails.map(t=>t.line.filter((_,i)=>i%3===0||i===t.line.length-1).map(q=>[+q[0].toFixed(2),+q[1].toFixed(2)]));
  fs.writeFileSync(new URL('../../../src/openworld/ways.mjs',import.meta.url),`// Written by topview/editable/cte/act1-world. World metres.\nexport default ${JSON.stringify({ways,carts:land.trails.flatMap((t,i)=>t.cart?[i]:[]),crops:k.plan.crops??[]})};\n`);
}
