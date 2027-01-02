// The places off the road (game/docs/genesis/craft/EXPLORATION.ko.md): each is walked to, and back, by the real motor.
// A route is what the land offers, not what a player must take.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,readdir} from 'node:fs/promises';
import {place,walk,arrives,reversed} from './ground-walk.mjs';

// One file for each stage: {name: [[x, y, z roughly, 'jump'?], …]}. Every point is stood on, at its own height (ground-walk.mjs).
// {way: […], back: false} is a way one does not come back by: down from a roof.
const folder=new URL('explore-routes/',import.meta.url),ROUTES=Object.fromEntries((await readdir(folder)).sort().map(f=>[f.slice(0,-5),new URL(f,folder)]));
for(const [id,file] of Object.entries(ROUTES))test(id+': the places off the road can be walked to and left again',async()=>{
  const land=await place(id),bad=[],routes=JSON.parse(await readFile(file));
  for(const [name,row] of Object.entries(routes)){const way=row.way??row;for(const [dir,points] of [['to',way],...(row.back===false?[]:[['from',reversed(way)]])]){
    try{arrives(walk(land,points),`${name} ${dir}`);}catch(e){bad.push(e.message);}
  }  }
  assert.deepEqual(bad,[]);
});
test('what is found there has words',async()=>{
  const json=async f=>JSON.parse(await readFile(new URL('../../'+f,import.meta.url)));
  for(const act of [2,3,4])for(let n=1;n<=10;n++){
    const id=String(n).padStart(2,'0'),events=(await json(`shared/data/act${act}/${id}.json`)).narrative.events;
    const {manifest}=await json(`topview/editable/cte/act${act}-${id}/campaign.json`).then(c=>({manifest:c.manifest??c}));
    for(const anchor of Object.keys(manifest.anchors))if(anchor.startsWith('trace-'))assert.ok(events[anchor]?.length,`act${act}-${id} ${anchor}`);
  }
});
