import {createMap} from './terrain-edit.mjs';
import {makeTerrainBody,applyTerrainSculpt} from '../src/cte/terrain-sculpt.mjs';

export const CTE_X2_LAB_ID='cte-x2-sculpt-lab';
export function createCteX2Lab(){
  const map=createMap({id:CTE_X2_LAB_ID,title:'CTE-X2 자유 조형 실증',width:24,height:14,cellMeters:1,initialHeight:0,material:'rock'});
  // The island has no heightmap below it. The cave is a real closed body,
  // not props or roof decals. Its own tunnel floor and ceiling are solid.
  for(let y=0;y<14;y++)for(let x=0;x<24;x++)map.terrain.voidMask[y*24+x]=x>=13;
  const cave=makeTerrainBody('tunnel',[7,7,3.2],[3.6,3.2,3.2]);
  const cut={tool:'push',center:[3.4,7,2.8],direction:[1,0,0],normal:[-1,0,0],
    radius:1.8,depth:7.9,shape:'square',softness:.35,randomness:0,seed:314159,variationMeters:2,allowThrough:true};
  const tunnel=applyTerrainSculpt(cave,cut);
  const island=makeTerrainBody('island',[18,7,6],[2.6,2.4,1.4],{shape:'ellipsoid'});
  map.terrainBodies=[tunnel,island];
  // Spawn on the actual inner floor (not the highest roof).
  map.entities.push({id:'x2-seolo',kind:'unit',asset:'seolo',team:'player',x:5,y:7,surfaceId:'tunnel',ceiling:2.1,radius:21/112.5});
  return map;
}
