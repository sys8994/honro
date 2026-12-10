import {paintTerrainCell} from '../src/cte/environment-catalog.mjs';
import {makeRockProfile} from '../src/cte/rock-surface.mjs';
import {createMap,createTerrainStroke} from './terrain-edit.mjs';
import {makeTerrainBody} from '../src/cte/terrain-sculpt.mjs';

const brush=(center,direction,normal,radius,depth,shape='circle',tool='push')=>({tool,center,direction,normal,radius,depth,shape,
  softness:.15,randomness:0,seed:314159,variationMeters:2,allowThrough:true});

export function createCteX3MixedLab(){
  const map=createMap({id:'cte-x3-mixed-lab',title:'CTE-X3 혼합 지형 실증',width:12,height:12,cellMeters:1,initialHeight:0,material:'rock'});
  map.terrainBodies=[makeTerrainBody('joined',[8,6,.6],[.9,1.1,1],{shape:'ellipsoid'})];
  map.terrain.volumeSculpt={version:1,id:'local-volume',cells:[2,2,10,10],step:.35,layers:[14,10],
    bodyIds:['joined'],ops:[brush([5,6,0],[0,0,-1],[0,0,1],1.2,2.3)]};
  map.entities.push({id:'x3-seolo',kind:'unit',asset:'seolo',team:'player',x:3.5,y:3.5,surfaceId:map.terrain.surfaceId,ceiling:.1,radius:.15});
  return map;
}

export function createCteX3CaveLab(){
  // Genuine ground/body union, horizontal chamber and a sloping passage
  // cut from the chamber's south edge through the roof. The passage is
  // composed of two overlapping metric cuts (the existing depth limit).
  const map=createMap({id:'cte-x3-cave-lab',title:'CTE-X3 공동 실증',width:28,height:16,cellMeters:1,initialHeight:0,material:'rock'});
  map.terrainBodies=[makeTerrainBody('cave-rock',[14.5,8,3],[9,4,3.5])];
  // A level alcove connects the chamber to the foot of the actual ramp.
  // Use a straight, overlapping horizontal approach and a planar cut.
  // Offset the plane from the sample grid's exact zeros so tiny clamp
  // perturbations do not produce steep sliver triangles on a gentle ramp.
  // Keep a margin below the 35 degree walk limit; the roof is at 6.5m.
  const d=[2/Math.sqrt(5),0,1/Math.sqrt(5)],n=d.map(v=>-v),center=[8.025,5.8,1.4/d[0]];
  map.terrain.volumeSculpt={version:1,id:'cave-volume',cells:[2,2,26,14],step:.35,layers:[12,38],bodyIds:['cave-rock'],ops:[
    brush([5,8,1.8],[1,0,0],[-1,0,0],1.8,10.2,'square'),
    {...brush([5,5.8,1.4],[1,0,0],[-1,0,0],1.4,3,'square'),softness:0},
    brush([10,9,3.6],[0,0,-1],[0,0,-1],.8,1.5,'circle','pull'),
    {...brush(center,d,n,1.4,9.5,'square'),softness:0},
    {...brush(center.map((v,i)=>v+8*d[i]),d,n,1.4,8.5,'square'),softness:0}
  ]};
  map.entities.push({id:'x3-seolo',kind:'unit',asset:'seolo',team:'player',x:10,y:7.5,surfaceId:map.terrain.surfaceId,ceiling:1,radius:.15});
  // An ordinary authored enemy on the roof makes the same public F5 lab
  // useful for layer pursuit, projectile LOS and actual player review.
  map.entities.push({id:'x3-roof-foe',kind:'unit',asset:'human',team:'enemy',x:21.5,y:5.8,surfaceId:map.terrain.surfaceId,ceiling:7,radius:21/112.5});
  return map;
}

export function createCteX3FloatingLab(){
  const map=createMap({id:'cte-x3-floating-lab',title:'CTE-X3 부유섬 실증',width:24,height:16,cellMeters:1,initialHeight:0,material:'rock'});
  map.terrain.voidMask.fill(true);
  map.terrainBodies=[
    makeTerrainBody('lower-island',[6,8,4],[2.5,2.3,1.3],{shape:'ellipsoid'}),
    makeTerrainBody('upper-island',[6,8,10],[2.2,2,1.3],{shape:'ellipsoid'}),
    // A real short gap with a broad receiving surface inside the existing
    // HPX hop envelope. The upper island and the open east void remain.
    makeTerrainBody('next-island',[6,12.75,4.15],[2.4,2.2,1.25])
  ];
  map.entities.push({id:'x3-seolo',kind:'unit',asset:'seolo',team:'player',x:6,y:8,surfaceId:'lower-island',ceiling:6,radius:.15});
  return map;
}

// One non-campaign authoring specimen. Keep the proven X3 chamber recipe;
// extend the heightmap outside its protected ring for material comparisons.
export function createEnvA2P1Lab(height=20){
  const cave=createCteX3CaveLab(),map=createMap({id:'env-a2-p1-lab',title:'ENV-A2 산지·동굴 재질 비교',width:44,height,cellMeters:1,material:'rock'});
  map.environment.climate='cave';
  map.terrainBodies=cave.terrainBodies;
  map.terrain.volumeSculpt={...cave.terrain.volumeSculpt,visualMaterial:'rock-wet'};
  for(let y=0;y<20;y++)for(let x=28;x<44;x++){
    const id=x>=38?(y<12?'grass':'path'):x>=35?'cave-sediment':y>=11?'slate-weathered':x>=34?'rock-wet':'limestone-dry';
    paintTerrainCell(map.terrain,y*44+x,id);
  }
  map.terrain.surfaceProfile={...makeRockProfile('limestone-karst',31871),rect:[29,3,5,5]};
  map.entities.push(...cave.entities,
    {id:'env-pine',kind:'doodad',asset:'pine_a',x:41.5,y:4.5,surfaceId:'ground'},
    {id:'env-lantern',kind:'doodad',asset:'stone_lantern',x:37.5,y:15.5,surfaceId:'ground'});
  return map;
}

// Reuse the P1 chamber; one representative P2 authoring specimen, not campaign content.
export function createEnvA2P2Lab(height=20){
  const m=createEnvA2P1Lab(height);m.mapId='env-a2-p2-lab';m.environment.title='ENV-A2 동굴·지하수·암단 마을';
  const t=m.terrain, w=m.grid.width;
  // The Boolean seam needs an entire unprotected rock ring, not slate/path.
  for(let y=11;y<=19;y++)for(let x=28;x<35;x++)paintTerrainCell(t,y*w+x,'rock-wet');
  m.terrain.volumeSculpt=[{...t.volumeSculpt,environmentZone:'cave'},
    {version:1,id:'abyss-volume',cells:[29,12,35,19],step:.35,layers:[14,5],bodyIds:[],
      visualMaterial:'rock-wet',environmentZone:'abyss-red',ops:[brush([32,15.5,0],[0,0,-1],[0,0,1],1.35,3.1)]}];
  // The water basin is outside the protected Boolean regions; use the original water authoring tool.
  createTerrainStroke(m).apply([[20,16],[21,16],[22,16],[20,17],[21,17],[22,17]],{tool:'water',level:-.35,flow:[0,1]});
  for(let y=4;y<=9;y++)for(let x=35;x<=40;x++)m.terrain.heights[y*(w+1)+x]=1.2;
  // P1's pine was on the new village terrace shoulder; keep it on level ground.
  Object.assign(m.entities.find(row=>row.id==='env-pine'),{x:42.5,y:2.5});
  const add=(id,asset,x,y)=>m.entities.push({id,kind:'doodad',asset,x,y,surfaceId:'ground',rotation:0});
  add('p2-upper-home','cave-lean-house',37.5,6.5);
  add('p2-lower-home','cave-stone-house',39.5,11.5);
  add('p2-workbench','cave-workbench',36.3,11.5);
  add('p2-oil','cave-oil-lamp',36.5,14);
  add('p2-candle','cave-candle',40.5,15.5);
  add('p2-fungi','cave-fungi',27.5,7.5);
  return m;
}

// Extend the published P2 specimen once so its original material, volume and
// village examples are still in the same HMAP as the finished landmarks.
export function createEnvA2FinalLab(){
  const m=createEnvA2P2Lab(39);
  m.environment.title='ENV-A2 산지·동굴 환경 애셋';
  m.environment.climate='clear';
  const chasm=m.terrain.volumeSculpt[1];
  chasm.layers=[30,5];
  chasm.ops=[brush([32,15.5,0],[0,0,-1],[0,0,1],1.67,8.45)];
  const {terrain:t,grid:{width:w,height:h}}=m;
  for(let y=20;y<h;y++)for(let x=0;x<w;x++){
    paintTerrainCell(t,y*w+x,x<26?'rock-wet':x<31?'limestone-dry':'slate-weathered');
  }
  // The actual cut retains both rock shoulders and enough open space below the span.
  for(let y=20;y<=36;y++)for(let x=28;x<=29;x++){
    const shoulder=Math.min(1,(y-19)/3,(37-y)/3);
    t.heights[y*(w+1)+x]=-shoulder*(4.9+.39*Math.sin(y*1.71+x*5.3));
  }
  // A narrow ledge above the gap leaves a forecourt around the hall.
  for(let y=22;y<=36;y++)for(let x=30;x<=43;x++)t.heights[y*(w+1)+x]=1.85;
  for(let y=26;y<=30;y++)for(let x=25;x<=27;x++)t.heights[y*(w+1)+x]=1.85;
  for(let y=20;y<=21;y++)for(let x=30;x<=43;x++){
    const edge=Math.min(1,(x-29)/3,(44-x)/3);
    t.heights[y*(w+1)+x]=edge*(10.3+1.43*Math.sin(x*.66)+.53*Math.sin(x*2.1));
    paintTerrainCell(t,y*w+x,'rock-wet');
  }
  // R2: the village rests against its real rock shoulder, not an open flat test pad.
  // Outside the protected Boolean volumes and original placement foundations.
  for(let x=35;x<=40;x++){
    t.heights[3*(w+1)+x]=3.8+.28*Math.sin(x*1.7);
    paintTerrainCell(t,3*w+x,'rock-wet');
  }
  for(let y=6;y<=19;y++){
    t.heights[y*(w+1)+44]=4.4+.65*Math.sin(y*.68);
    paintTerrainCell(t,y*w+43,'rock-wet');
  }
  // Outer backdrop only: leave the tested Boolean seam and all authored supports intact.
  for(let x=35;x<=40;x++){
    t.heights[x]=4.8+.9*Math.sin(x*.77);
    paintTerrainCell(t,x,'rock-wet');
  }
  for(let y=23;y<=36;y++){
    t.heights[y*(w+1)+44]=4.8+1.3*Math.sin(y*.48);
    paintTerrainCell(t,y*w+43,'rock-wet');
  }
  for(let x=2;x<=26;x++){
    t.heights[39*(w+1)+x]=4.0+1.1*Math.cos(x*.57);
    paintTerrainCell(t,38*w+x,'rock-wet');
  }
  // Keep the chasm's x35 halo intact. This is the separate village terrace.
  for(let y=6;y<=19;y++)for(let x=37;x<=42;x++)
    paintTerrainCell(t,y*w+x,y<10?'cave-sediment':'slate-weathered');
  const add=(id,asset,x,y,extra={})=>m.entities.push({id,kind:'doodad',asset,x,y,surfaceId:'ground',rotation:0,...extra});
  // Begin F5 at the entrance to the outdoor shelf, outside the closed roof.
  Object.assign(m.entities.find(row=>row.id==='x3-seolo'),{x:30.3,y:9.1,ceiling:1});
  add('jamunsa-hall','cave-jamunsa',36.7,30.8,{scale:.82});
  add('jamunsa-relief','cave-relief-buddha',36.5,24.3);
  add('jamunsa-offering','altar',31.5,27.1,{scale:.7});
  add('jamunsa-lamp','cave-candle',40,27.4);
  add('mukjong-suspended','cave-mukjong-hung',19.25,24.3);
  add('quarry-hoist','cave-hoist',12.8,26.3);
  add('quarry-cart','cave-quarry-cart',9.8,26.3);
  add('mukjong-seated','cave-mukjong-seated',9,33.5,{scale:.80});
  add('cave-gate','cave-rock-portal',31.5,5.5,{rotation:Math.PI/2,scale:.76});
  add('sluice','cave-sluice-open',20.9,19.2,{scale:.65});
  add('r2-market','cave-market',40.6,17.8,{rotation:-.12});
  add('r2-storage-jar','cave-jar',38.6,17.0,{scale:.78});
  add('r2-stone-column','cave-stone-column',24.7,17.4,{scale:.85});
  add('r2-stalagmite','cave-stalagmite',17.8,17.6,{scale:.85});
  add('chamber-stalactite','cave-stalactite',6.964285714285715,7.428571428571429,
    {z:3.6,surfaceId:'cave-volume',terrainMount:{triangleId:'cave-volume/body/15741'}});
  add('chamber-work-lamp','cave-work-lamp',11.866666666666667,9.8,
    {z:2.065,surfaceId:'cave-volume',terrainMount:{triangleId:'cave-volume/body/11883'}});
  m.structures.push({id:'quarry-walk',kind:'bridge',style:'cave-timber',start:[26.9,28],end:[30.1,28],width:2.6,deckLift:.04});
  return m;
}
