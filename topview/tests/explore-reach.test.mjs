// The places off the road (game/docs/genesis/craft/EXPLORATION.ko.md): each is walked to, and back, by the real motor.
// A route is what the land offers, not what a player must take.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {place,walk,arrives} from './ground-walk.mjs';

const ROUTES={
  'act1-06':{
    'rope-keeper':[[32,73,17],[26.6,69,18],[21.4,63.6,19],[16.8,59.2,21],[13.4,56.4,22]],
    'cairns and the arch':[[13.4,56.4,22],[15.4,47.6,22],[19.4,40.4,21],[22.6,33.4,20],[25.4,25.6,19],[30.6,19.6,18]],
    'mountain shrine':[[88,34.2,20],[90.6,42,21],[92.6,50,23],[91.2,58,24],[89.2,66.4,25]]},
  'act2-04':{
    'cell of small faces':[[21,60,4.5],[20.6,53,6.5],[16.6,51.8,7],[11.8,50.8,7]],
    'the bed':[[83,29,14],[88.4,27,14],[92.8,22.4,14]]},
  'act3-01':{
    'camp':[[20,70.4,2],[20.6,62.8,3]],
    'mill and crane':[[49,73,4],[46.4,81,3],[42,85.4,3],[37.4,88.6,2.5],[33.6,90.6,2],[27,90.6,1],[16.4,83,1],[18.6,73,2]],
    'great stones':[[42,47,6],[37.6,41.4,7],[36.8,33.6,9],[38.4,26.8,11]],
    'altar':[[92.4,20.8,12],[95.8,17.6,13],[104,15.4,13]],
    'garden':[[97.6,71.6,7],[97.2,76,7],[98.6,81.6,7],[102,85.4,7],[111,84.8,7]]},
  'act3-06':{
    'kiln':[[24,87,5],[24.4,80.6,5.5],[30.6,77,6],[31,70,6.5],[28.8,64.4,7.5],[25.4,64.4,8]],
    'hole':[[47.6,66,6.5],[45,60.4,6.5],[40,54,7],[35.4,50,7.8],[31.6,45.6,9.2],[25,38,12]],
    'hut and ridge':[[17.4,35,12.4],[13.6,28,13.5],[19,21,14.5],[30,18.6,15],[40,21,15.5]],
    'far bank':[[24.2,90.4,5],[24.4,94.4,4],[32,96.2,3],[34,100.2,3],[36,104.4,4],[48,105,4],[62,104.6,4],[76,104.4,4],[80,100.6,3],[82,97,4]],
    'mill and the back lane':[[102,85,5],[108,76,5.8],[107.8,73.6,6],[108,66,6.8],[106,60,7]]},
  'act4-02':{
    'shrine':[[42,39.4,8],[43.6,31,8],[44.4,26,8],[42.6,23.6,8.3],[37,22.4,10.8],[32,21.4,13.2],[31,19.4,14.3],[38,19.4,14.2],[42.4,19.8,14.4],[45.4,17.8,15.5],[48.6,16.4,17]],
    'grave':[[33.4,18.8,14.3],[29.8,18.4,14.5]],
    'bower':[[64.6,16.4,17],[71.6,15,15.1],[75.6,12.4,15.3],[80,13.6,15.4],[89,16.6,15.4]],
    'tower over the weir':[[91,104.4,2],[86,107.4,2],[80,108.8,2],[72.8,112.6,3.5]],
    'cove':[[134.6,45.6,3],[140.4,43,3.5],[143.4,45.6,3],[148.4,48.8,3]],
    'salt pan':[[25,73,4],[20.6,72.4,4.4],[17,67.4,5]]},
};
for(const [id,routes] of Object.entries(ROUTES))test(id+': the places off the road can be walked to and left again',async()=>{
  const land=await place(id),bad=[];
  for(const [name,way] of Object.entries(routes))for(const [dir,points] of [['to',way],['from',way.toReversed()]]){
    try{arrives(walk(land,points),`${name} ${dir}`);}catch(e){bad.push(e.message);}
  }
  assert.deepEqual(bad,[]);
});
test('what is found there has words',async()=>{
  const json=async f=>JSON.parse(await readFile(new URL('../../'+f,import.meta.url)));
  for(const [act,n] of [[2,4],[3,1],[3,6],[4,2]]){
    const id=String(n).padStart(2,'0'),events=(await json(`shared/data/act${act}/${id}.json`)).narrative.events;
    const {manifest}=await json(`topview/editable/cte/act${act}-${id}/campaign.json`).then(c=>({manifest:c.manifest??c}));
    for(const anchor of Object.keys(manifest.anchors))if(anchor.startsWith('trace-'))assert.ok(events[anchor]?.length,`act${act}-${id} ${anchor}`);
  }
});
