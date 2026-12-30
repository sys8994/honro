// The authored list (editable/cte/gimmicks.json) as map entities. Every map
// builder ends with this, so a rebuilt map keeps its loosed things.
import {readFileSync} from 'node:fs';
export const listFile=new URL('../editable/cte/gimmicks.json',import.meta.url);
export const readGimmicks=()=>JSON.parse(readFileSync(listFile,'utf8'));
export const isGimmick=e=>/^trap-/.test(e.id);
export const gimmickEntities=(map,list=readGimmicks())=>(list[map]??[]).map(({id,asset,x,y,rotation=0,scale})=>({kind:'doodad',asset,id,x,y,surfaceId:'ground',rotation,...(scale&&{scale})}));
/** `plants`: whether an entity may give way to a trap standing on it. */
export function withGimmicks(entities,map,plants=()=>false){
  const own=gimmickEntities(map);
  return [...entities.filter(e=>!isGimmick(e)&&!(plants(e)&&own.some(o=>Math.hypot(o.x-e.x,o.y-e.y)<1.7))),...own];
}
