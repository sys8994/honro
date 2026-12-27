// Scene cards of acts 2 and 3, chapter by chapter, for the same director as act 1.
// Each topview/src/act2-cutscenes/NN.mjs (01 is chapter 11) exports an array;
// an empty one plays the words over the battle picture. A card belongs to the
// lines of one place in shared/data/act2/NN.json, named by `source`:
//   '11.story'  '11.outro'  '11.beats.<step>'  '11.events.<say>'
// and only shows them. What happens is decided there, never here.
//
//   import {act,actor,anchor,archer,occultist,shot,spot,walk} from the kit beside them;
//   const man=actor('npc-resident-11'),fall=anchor('falls-top');
//   export default [
//     {id:'11-1',source:'11.beats.resident',beats:[
//       // `at` is the line, 0 first; -1 is the picture before anyone speaks.
//       {at:-1,shot:shot([man],1.1,{cut:true})},
//       // He turns to her and half a step closer; the next line waits 1.2 s.
//       {at:0,shot:shot([man,occultist],1.2,{near:7}),acts:[act(man,occultist,'recover',.5)],gate:1.2},
//       // A lens of its own: metres from the anchor, [east, south, up].
//       {at:1,shot:shot([fall],1,{cut:true,view:{anchor:fall,eye:[-6,9,2.4],look:[1,-3,1.2],fov:46,
//         to:{eye:[-5,8,2.2],look:[1,-3,1.4]},over:8}})},
//       // He goes there on his own feet. The next line waits until he has
//       // arrived; a skip puts him there. Metres a second, 1.5 when left out.
//       {at:2,walk:[walk(man,anchor('shelter-seat'),{speed:1.1})],shot:shot([man],1.05,{track:true})},
//       // From this line on he is not in the picture any more.
//       {at:3,gone:[man]},
//       // The lens stays until the world has changed, five seconds at most.
//       {at:3,shot:shot([anchor('gate')]),until:{flag:'gate-open',max:5}}
//     ]},
//     // Two cards may share a source; the first whose `when` holds is played.
//     {id:'11-2b',source:'11.outro',when:{flag:'cord-west',is:'cut'},beats:[…]}
//   ];
//
// Who and where: actor(id) for anyone on the map ('p-archer' …), marker(id),
// anchor(id), spot(x,y,z) in map metres. An anchor or a marker stands on its
// own floor. Where another floor is meant, say which: anchor('well',
// {surfaceId:'ground'}) or anchor('well',{z:-12}); `lift` raises the point.
// Under a roof a plain shot goes in below it like the battle lens. A `view` is
// taken as written, so look at it. `view:{pair:[a,b],toward:c,eye,look,fov}` is
// measured between two people instead: x from a to b, y toward the lens.
import {authored} from './cte/campaign-pilot.mjs';
import c11 from './act2-cutscenes/01.mjs';
import c12 from './act2-cutscenes/02.mjs';
import c13 from './act2-cutscenes/03.mjs';
import c14 from './act2-cutscenes/04.mjs';
import c15 from './act2-cutscenes/05.mjs';
import c16 from './act2-cutscenes/06.mjs';
import c17 from './act2-cutscenes/07.mjs';
import c18 from './act2-cutscenes/08.mjs';
import c19 from './act2-cutscenes/09.mjs';
import c20 from './act2-cutscenes/10.mjs';
import {act3Cards} from './act3-cutscenes/index.mjs';
import {act4Cards} from './act4-cutscenes/index.mjs';

const numbers=(list,n)=>Array.isArray(list)&&list.length===n&&list.every(Number.isFinite);
const refs=beat=>[...[beat.shot,beat.next].filter(Boolean).flatMap(({at,view})=>[...at,...view?.pair??[],...[view?.anchor,view?.toward].filter(Boolean)]),
  ...(beat.acts??[]).flatMap(row=>row.towards?[row.actor,row.towards]:[row.actor]),...(beat.walk??[]).flatMap(row=>[row.actor,row.to]),...(beat.gone??[])];
const placed=ref=>['actor','anchor','marker'].some(key=>typeof ref?.[key]==='string')||numbers(ref?.at,3);

// A wrong card fails the test with its name. In the game it is left out and
// its words play over the battle picture.
export function sceneCards(chapters,report=error=>{throw error;}){
  const cards={};
  for(const [stage,rows] of chapters)for(const row of rows)try{check(cards,stage,row);cards[row.id]={...row,stage};}catch(error){report(error);}
  return cards;
}
function check(cards,stage,row){
  const bad=text=>{throw Error(`${authored.entry(stage).folder} · ${row.id??'컷씬'} · ${text}`);};
  if(typeof row.id!=='string'||!row.id.startsWith(stage+'-')||cards[row.id])bad('카드 ID는 전역 장 번호로 시작하고 겹치지 않아야 합니다.');
  if(!row.source?.startsWith(stage+'.'))bad('이 장의 대사(source)를 지정하세요.');
  if(!Array.isArray(row.beats)||!row.beats.length)bad('beats가 비어 있습니다.');
  let last=-2;
  for(const beat of row.beats){
    if(!Number.isInteger(beat.at)||beat.at<-1||beat.at<=last)bad('beats는 대사 순서대로 -1부터 적습니다.');
    last=beat.at;
    if(refs(beat).some(ref=>!placed(ref)))bad(`${beat.at}번 대사 · 인물이나 자리를 확인하세요.`);
    for(const {view} of [beat.shot,beat.next].filter(row=>row?.view))
      if(!numbers(view.eye,3)||!numbers(view.look,3)||!(view.fov>10&&view.fov<90)||!view.anchor===!view.pair||
        view.pair&&!view.toward||view.to&&!(numbers(view.to.eye,3)&&numbers(view.to.look,3)&&view.over>0))bad(`${beat.at}번 대사 · view를 확인하세요.`);
    if(beat.walk?.length&&beat.at<0)bad('걸음은 대사가 시작된 뒤에 둡니다.');
    if(beat.until&&typeof beat.until.flag!=='string')bad(`${beat.at}번 대사 · until에 상태 이름을 적으세요.`);
  }
}
export const act2Cards=[[11,c11],[12,c12],[13,c13],[14,c14],[15,c15],[16,c16],[17,c17],[18,c18],[19,c19],[20,c20]];
export const act2Cutscenes=sceneCards([...act2Cards,...act3Cards,...act4Cards],error=>console.error(error.message));
