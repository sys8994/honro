// On every chapter's shipped ground a foe is thrown and arrows fly, from places the explorers reach. What is hit there
// (a wall, a jar, a tree) must answer, and the turn must come to rest.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readdir,readFile} from 'node:fs/promises';
import {C,place} from './ground-walk.mjs';
import {sculpted} from '../src/rebirth/props.mjs';

const routes=new URL('./explore-routes/',import.meta.url);
for(const file of (await readdir(routes)).sort()){
  const id=file.slice(0,-5);
  test(id,async()=>{
    const all=Object.values(JSON.parse(await readFile(new URL(file,routes)))).flat(),site=await place(id);
    // The first editor's own models have no texture: each needs its new sculpt. The two great trees are grown elsewhere, and
    // the lone stalagmite is the cave kit's own.
    assert.deepEqual([...new Set(site.packet.placements.filter(p=>p.kind==='doodad'&&!/^(act\d|land|cave|tavern)-|^(dangsan|ginkgo|trap-column)$/.test(p.asset)&&!sculpted(p.asset)).map(p=>p.asset))],[],id);
    const spots=Array.from({length:12},(_,i)=>all[Math.floor((i+.5)*all.length/12)]);
    for(const [i,spot] of spots.entries()){
      const a=site.at(spot.slice(0,3)),b=site.at(spots[(i+1)%12].slice(0,3)),label=`${id} ${spot}`;
      const {e,b:battle,hero}=site.stand(a,a),W=e.worldBodies,foe=e.unit('foe'),turn=i*2.4,M=W.profile(foe).mass;
      battle.units.splice(battle.units.indexOf(hero),1);W.get(foe);W.advance(1/30);
      W.impulse(foe,{x:Math.cos(turn)*11*M,y:Math.sin(turn)*11*M,z:2*M},{owner:'x',skill:'M01',shot:1});
      let n=0;do W.advance(1/30);while(W.bodyBusy(foe)&&++n<600);
      const p=W.get(foe).position;
      assert.ok(n<600,label+': a thrown body never rests');assert.ok([p.x,p.y,p.z].every(Number.isFinite),label);
      const shot=site.stand(a,b);assert.ok(shot.e.fire('A01',turn,.6,false,undefined,20),label);
      for(let k=0;k<900&&shot.b.projectiles.length;k++)for(const q of [...shot.b.projectiles])shot.e.stepProjectile(q,1/30);
      assert.equal(shot.b.projectiles.length,0,label+': an arrow never lands');
    }
  });
}
