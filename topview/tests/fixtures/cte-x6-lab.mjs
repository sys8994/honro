// CTE-X6 (WORLDCRAFT Phase 1) composite technical specimen. Not campaign content.
// One ordinary CTE source: heightmap gorge + authored stream + two bridges +
// embedded rock (natural arch, overhang, spires, crag) + a local volume region
// (cave mouth, chamber, skylight) + a real void edge + non-colliding scenery.
import {createMap} from '../../editor/terrain-edit.mjs';
import {previewCteFlood} from '../../src/cte/map.mjs';
import {makeTerrainBody} from '../../src/cte/terrain-sculpt.mjs';

export const CTE_X6_LAB_ID='cte-x6-composite-lab';
const W=96,H=72,RIM=14,FLOOR=2,BED=1,LEVEL=1.55;
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t);};
export const x6Axis=y=>48+3.5*Math.sin(y/10);
const brush=(center,direction,normal,radius,depth,shape='circle',tool='push')=>({tool,center,direction,normal,radius,depth,shape,
  softness:.15,randomness:0,seed:60611,variationMeters:2,allowThrough:true});
// A walkable ramp woven into the wall: [x,y,z] polyline, flat half-width, feather.
const ramps=[
  {points:[[12,66,RIM+.9],[24,60,10.4],[33,55,6.2],[40.6,51,FLOOR]],half:2.2,feather:2.6},
  {points:[[55.4,53,FLOOR],[63,57,6.2],[72,61,10.4],[84,66,RIM+.9]],half:2.2,feather:2.6}];
function rampAt(x,y,z){
  for(const {points,half,feather} of ramps){
    let best=Infinity,level=0;
    for(let i=1;i<points.length;i++){
      const [ax,ay,az]=points[i-1],[bx,by,bz]=points[i],dx=bx-ax,dy=by-ay;
      const t=Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy))),d=Math.hypot(x-ax-dx*t,y-ay-dy*t);
      if(d<best){best=d;level=az+(bz-az)*t;}
    }
    if(best<half+feather)z=level+(z-level)*smooth((best-half)/feather);
  }
  return z;
}
export function x6Height(x,y){
  const d=Math.abs(x-x6Axis(y));
  const wall=FLOOR+(RIM-FLOOR)*smooth((d-7)/5)+Math.max(0,d-12)*.06;
  return Math.round(rampAt(x,y,d<2.6?BED+(FLOOR-BED)*smooth((d-1.6)/1):wall)*1000)/1000;
}
// Bridges need level footings that end exactly at a grid line: [x0,x1,y0,y1,z].
const STONE={y:8,x:[47,54],z:FLOOR+.6},WOOD={y:24,x:[38,63],z:RIM+.1};
const footings=[[45,47,6,10,STONE.z],[54,56,6,10,STONE.z],[35,38,22,26,WOOD.z],[63,66,22,26,WOOD.z]];
export function createCteX6Lab({cast=true}={}){
  const map=createMap({id:CTE_X6_LAB_ID,title:'CTE-X6 복합 3D 지형 실증',width:W,height:H,cellMeters:1,initialHeight:0,material:'rock'});
  const {terrain}=map;
  for(let y=0;y<=H;y++)for(let x=0;x<=W;x++)terrain.heights[y*(W+1)+x]=x6Height(x,y);
  for(const [x0,x1,y0,y1,z] of footings)for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++)terrain.heights[y*(W+1)+x]=z;
  // Real drop: the north-east rim ends in void cells. No hidden floor.
  for(let y=0;y<34;y++)for(let x=86;x<W;x++)terrain.voidMask[y*W+x]=true;
  const {seed,cells,halves}=previewCteFlood(map,{x:x6Axis(30),y:30},LEVEL);
  map.water.push({id:'x6-stream',seed,cells,halves,level:LEVEL,flow:[0,1]});
  map.structures.push(
    {id:'x6-stone-bridge',kind:'bridge',start:[STONE.x[0],STONE.y],end:[STONE.x[1],STONE.y],width:2.2},
    {id:'x6-wood-bridge',kind:'bridge',start:[WOOD.x[0],WOOD.y],end:[WOOD.x[1],WOOD.y],width:2.6});
  const rock=(id,center,half,options)=>({...makeTerrainBody(id,center,half,options),embed:true});
  const spire=(id,x,y,radius,height,seed)=>{
    const half=[radius,radius*.82,height/2],body=rock(id,[x,y,FLOOR+height/2-1.2],half,{shape:'island',step:.6});
    body.base={...body.base,seed,variation:.75,features:[],artVersion:2};
    return body;
  };
  map.terrainBodies=[
    // Natural rock bridge: both ends run into the rims and are walked onto across the seam.
    rock('x6-arch',[x6Axis(18),18,12.4],[18,2.6,2.2],{shape:'ellipsoid',step:.8}),
    // Shelf that grows out of the east rim and roofs the gorge floor below it.
    rock('x6-overhang',[x6Axis(36)+12.5,36,13.4],[6.5,4,1.5],{shape:'ellipsoid',step:.6}),
    spire('x6-spire-a',x6Axis(44)-4.6,44,2.2,16,1701),
    spire('x6-spire-b',x6Axis(47)+4.6,47,1.9,11,1702),
    // Embedded rock on top of the cave region: body and region share XY.
    rock('x6-crag',[33,31.5,RIM+1.2],[1.8,1.6,2],{shape:'ellipsoid',step:.4}),
    // Non-colliding scenery beyond the collision grid.
    {...spire('x6-far-spire',112,22,5,46,1703),step:2,embed:undefined,scenic:true,
      domain:[[104,14,-8],[120,30,50]]}
  ].map(body=>{if(body.embed===undefined)delete body.embed;return body;});
  // Cave: mouth in the west wall at floor level, chamber, and a skylight to the rim.
  terrain.volumeSculpt={version:1,id:'x6-cave',cells:[22,28,41,40],step:.4,layers:[38,38],bodyIds:[],ops:[
    {...brush([39.9,34,3.7],[-1,0,0],[1,0,0],1.7,9,'square'),softness:0},
    {...brush([32.4,34,4.6],[-1,0,0],[1,0,0],2.6,6,'square'),softness:0},
    brush([32,34,5.6],[-1,0,0],[1,0,0],3,5.2),
    brush([28.4,34,RIM+.9],[0,0,-1],[0,0,1],1.3,8.6)]};
  if(cast)map.entities.push(
    {id:'x6-seolo',kind:'unit',asset:'seolo',team:'player',x:26,y:18,surfaceId:'ground',radius:21/112.5},
    {id:'x6-arch-foe',kind:'unit',asset:'human',team:'enemy',x:x6Axis(18)+2,y:18,surfaceId:'x6-arch',radius:21/112.5},
    {id:'x6-cave-foe',kind:'unit',asset:'human',team:'enemy',x:29.6,y:34.6,surfaceId:'ground',ceiling:6,radius:21/112.5},
    {id:'x6-floor-foe',kind:'unit',asset:'human',team:'enemy',x:x6Axis(40)-4,y:40,surfaceId:'ground',ceiling:6,radius:21/112.5});
  return map;
}
