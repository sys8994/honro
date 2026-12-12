import {paintTerrainCell,visualMaterialAt} from '../src/cte/environment-catalog.mjs';
import {buildCtePacket,resolveCtePlacement} from '../src/cte/map.mjs';
import {createCtePlacementIndex,placementBounds} from '../src/cte/movement.mjs';
import {cliffAttachmentFromHit,vegetationProfile,vegetationRandom} from '../src/cte/vegetation.mjs';
import {draftSeed,shapeWeight} from './map-draft-plan.mjs';
import {autoSurface} from './stamp-surface.mjs';
import {terrainNoise} from './terrain-noise.mjs';
import {vegetationCandidate} from './vegetation-tools.mjs';

const densityPerSquareMeter=.18, maxCandidates=4800;
const assets={
  pine_a:['pine',1.1],pine_b:['pine',.9],
  rock_small:['stone',.52],rock_large:['stone',.19],schist:['stone',.32],
  bedrock:['stone',.12],erratic:['stone',0],'bedrock-slab':['stone',0],washstones:['shore',.2],
  shrub:['cover',.83],fern:['cover',.62],'mountain-grass':['cover',.68],
  deadfall:['shore',.055],'cut-log':['shore',0]
};
const defaults={density:1,variation:.35,scaleMin:.78,scaleMax:1.24,clusterMeters:7,minSpacing:.95,
  shoreMeters:3,allowCliff:true,slopeAdapt:true,maxObjects:720};
const surfaceDefaults={slopeDegrees:31,transitionDegrees:8,shoreMeters:1.6};
const tileSurface={
  dirt:{material:'dirt',weight:.64,slopeDegrees:34,shoreMeters:1.9},
  rock:{material:'rock',weight:.60,slopeDegrees:26},
  path:{material:'dirt',weight:.61}
};
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const mix=(a,b,t)=>a+(b-a)*t;
const rounded=n=>Number(n.toFixed(5));
const wetFace=face=>face.kind==='water'&&face.n.z>1e-7;
const addCount=(row,key)=>row[key]=(row[key]??0)+1;

function regionProfiles(plan,key) {
  const rows=plan.regions.filter(row=>key==='ecology'||row[key]);
  return (x,y,base)=>{
    let result=base,id='global';
    for(const row of rows){
      const feather=key==='ecology'?row.ecology?.featherMeters??row.featherMeters:row.featherMeters;
      const weight=clamp(shapeWeight(row.shape,x,y,feather)*(row.weight??1),0,1);
      if(!weight)continue;
      if(weight>=.5)id=row.id;
      const source=row[key]===false?{density:0}:row[key];
      if(!source)continue;
      const profile={...result};
      for(const [name,value] of Object.entries(source)){
        if(name==='assetWeights'){
          profile.assetWeights={...profile.assetWeights};
          for(const [asset,n] of Object.entries(value))
            profile.assetWeights[asset]=mix(profile.assetWeights[asset]??1,n,weight);
        }else if(typeof value==='number'&&typeof profile[name]==='number'){
          profile[name]=mix(profile[name],value,weight);
        }else if(weight>=.5)profile[name]=value;
      }
      result=profile;
    }
    return {profile:result,id};
  };
}

function squaredDistance(x,y,a,b) {
  const dx=b[0]-a[0],dy=b[1]-a[1];
  const t=clamp(((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1),0,1);
  return (x-a[0]-dx*t)**2+(y-a[1]-dy*t)**2;
}

function roadSegments(paths) {
  const xy=point=>Array.isArray(point)?point:[point.x,point.y];
  return paths.flatMap(({parts,points=[],width=2.5,radius,actorRadius})=>
    (parts??[points]).flatMap(line=>line.slice(1).map((end,i)=>({
      start:xy(line[i]),end:xy(end),half:width/2,clearance:Math.max(radius??0,actorRadius??0)
    }))));
}

function flowPolygons(packet) {
  const {grid}=packet.cte,[ox,oy]=grid.origin,m=grid.cellMeters;
  const polygons=[];
  for(const row of packet.collision.surfaces){
    // Basin triangles are already passed by editorWaters. Only upward flow
    // surfaces with the water substrate count here; fall curtains do not.
    if(row.kind!=='water'||row.material!=='water'||packet.editorWaters.has(row.id))continue;
    for(let i=0;i<row.points.length;i+=9){
      const polygon=[row.points.slice(i,i+3),row.points.slice(i+3,i+6),row.points.slice(i+6,i+9)];
      const x=Math.floor((polygon.reduce((sum,p)=>sum+p[0],0)/3-ox)/m);
      const y=Math.floor((polygon.reduce((sum,p)=>sum+p[1],0)/3-oy)/m);
      if(x>=0&&y>=0&&x<grid.width&&y<grid.height)polygons.push({cell:y*grid.width+x,polygon});
    }
  }
  return polygons;
}

export function draftSurface(map,plan,{catalog={},protectedAt=()=>false,paths=[],report={}}={}) {
  const packet=buildCtePacket(map,catalog,{draft:true});
  const seed=draftSeed(plan.seed,'surface'),tileset=map.environment?.tileset;
  const base={...surfaceDefaults,...tileSurface[tileset],...plan.surface};
  const profiles=regionProfiles(plan,'surface');
  const settings=(x,y)=>profiles(x,y,base).profile;
  const flow=flowPolygons(packet);
  const {map:painted}=autoSurface(map,{...base,seed,packet,protection:'replace',profileAt:settings,additionalWetPolygons:flow});
  const {materials,voidMask}=painted.terrain;
  const {origin:[ox,oy],width,cellMeters:m}=painted.grid,roads=roadSegments(paths);
  const counts={grass:0,dirt:0,rock:0,path:0};
  let changed=0,protectedCells=0;
  for(let i=0;i<materials.length;i++){
    if(voidMask[i])continue;
    const previous=map.terrain.materials[i],previousVisual=visualMaterialAt(map.terrain,i);
    const x=ox+(i%width+.5)*m,y=oy+(Math.floor(i/width)+.5)*m;
    const corners=[[x,y],[x-m/2,y-m/2],[x+m/2,y-m/2],[x-m/2,y+m/2],[x+m/2,y+m/2]];
    if(previousVisual!==previous||previous==='path'&&map.authoring?.initialMaterial!=='path'||
      corners.some(([a,b])=>protectedAt(a,b,'materials'))){
      paintTerrainCell(painted.terrain,i,previousVisual);
      protectedCells++;
    }else if(roads.some(({start,end,half})=>squaredDistance(x,y,start,end)<=half*half)){
      materials[i]='path';
    }else if(materials[i]==='grass'){
      const {material,weight=.7}=settings(x,y);
      const mottling=terrainNoise(seed,x/5,y/5)*.72+terrainNoise(seed^0x41336,x/1.9,y/1.9)*.28;
      if(material&&mottling<weight*2-1)materials[i]=material;
      else if(mottling>.67)materials[i]='dirt';
    }
    counts[materials[i]]++;
    if(previous!==materials[i])changed++;
  }
  report.surface={counts,changed,protected:protectedCells,flowTriangles:flow.length};
  return painted;
}

function shoreDistance(collision,{x,y,z},reach) {
  if(!reach)return Infinity;
  let min=reach*reach;
  for(const face of collision.faces(x-reach,y-reach,x+reach,y+reach)){
    if(!wetFace(face)||face.max.z<z-reach||face.min.z>z+reach)continue;
    const corners=face.vertices.map(p=>[p.x,p.y]);
    const elevation=Math.max(face.min.z-z,z-face.max.z,0);
    for(let i=0;i<3;i++)min=Math.min(min,elevation**2+squaredDistance(x,y,corners[i],corners[(i+1)%3]));
  }
  return Math.sqrt(min);
}

function chooseAsset(catalog,profile,habitat,seed,{cliff=false}={}) {
  const {slope,shore,altitude,rock}=habitat;
  const weights={pine:(1.15-.6*slope)*(1-.72*shore)*(.78+.45*altitude)*(rock ? .7 : 1),
    stone:(.64+.92*slope)*(rock?1.55:1),shore:.12+2.6*shore,cover:1.08-.44*slope+.46*shore};
  const choices=[];
  let total=0;
  for(const [asset,[kind,base]] of Object.entries(assets)){
    if(!Object.hasOwn(catalog,asset)||cliff&&!vegetationProfile(asset)?.cliff)continue;
    const weight=(base||1)*(profile.assetWeights?.[asset]??Number(base>0))*weights[kind];
    total+=weight;
    if(weight>0)choices.push({asset,kind,limit:total});
  }
  return choices.find(choice=>choice.limit>vegetationRandom(seed,'asset')*total);
}

function preferred(value,range,fade) {
  if(!range)return 1;
  return clamp(1-Math.max(range[0]-value,value-range[1],0)/fade,0,1);
}

function footprintRadius(placed) {
  const [left,top,right,bottom]=placementBounds(placed);
  return Math.hypot(Math.max(placed.x-left,right-placed.x),Math.max(placed.y-top,bottom-placed.y));
}

export function draftScatter(map,plan,{catalog={},protectedAt=()=>false,paths=[],report={}}={}) {
  const base={...defaults,...plan.ecology,...(plan.ecology===false?{density:0}:null)};
  const profiles=regionProfiles(plan,'ecology');
  const summary=report.scatter={density:base.density,densityPerSquareMeter,
    target:0,attempted:0,accepted:0,cliff:0,byAsset:{},regions:Object.create(null),skipped:{}};
  const maxDensity=Math.max(base.density,...plan.regions.map(row=>row.ecology?.density??0));
  if(plan.ecology===false||!maxDensity||!base.maxObjects)return map;
  const packet=buildCtePacket(map,catalog,{draft:true});
  const {editorCollision:collision,editorSupportMovement:movement}=packet;
  const valid=createCtePlacementIndex(packet.placements);
  const reserved=createCtePlacementIndex(packet.draftPlacements.map(row=>({...row,radius:row.radius??.5})));
  const roads=roadSegments(paths),hasWater=packet.collision.surfaces.some(row=>row.kind==='water');
  const added=new Map();
  const bounds=base.playBoundsOnly?packet.cte.playBounds:packet.bounds;
  const [left,top,right,bottom]=bounds,area=(right-left)*(bottom-top);
  const inBounds=(x,y)=>x>=left&&x<=right&&y>=top&&y<=bottom;
  const step=Math.max(.68,Math.sqrt(area/maxCandidates),Math.sqrt(1/(4*densityPerSquareMeter*maxDensity)));
  const clusterSeed=draftSeed(plan.seed,'scatter-clusters');
  const usedIds=new Set([map.terrain.surfaceId,...[map.entities,map.locations,map.water,map.structures,packet.cte.cliffs]
    .flatMap(rows=>rows.map(row=>row.id))]);
  const retained=map.entities.filter(row=>row.generatedBy===plan.generatorVersion&&
    (!base.playBoundsOnly||inBounds(row.x,row.y))).length;
  const cap=Math.max(0,base.maxObjects-retained);
  let minZ=Infinity,maxZ=-Infinity;
  for(const z of map.terrain.heights){minZ=Math.min(minZ,z);maxZ=Math.max(maxZ,z);}
  const surfaceId=map.terrain.surfaceId;

  function regionState(id){
    return summary.regions[id]??={target:0,accepted:0,cliff:0,skipped:{}};
  }

  function attempt({id,x,y,seed,point,attachment}) {
    const {id:region,profile}=profiles(x,y,base),result=regionState(region);
    const skip=reason=>{addCount(summary.skipped,reason);addCount(result.skipped,reason);};
    if(base.playBoundsOnly&&!inBounds(x,y))return;
    if(!profile.density||attachment&&!profile.allowCliff)return skip('density-or-cliff-disabled');
    if(protectedAt(x,y,'scatter'))return skip('protected');
    if(roads.some(({start,end,half,clearance})=>squaredDistance(x,y,start,end)<(half+clearance)**2))
      return skip('route');
    if(!attachment)result.target+=densityPerSquareMeter*profile.density*step*step;
    if(usedIds.has(id))return skip('retained-id');
    const cluster=terrainNoise(clusterSeed,x/profile.clusterMeters,y/profile.clusterMeters);
    const probability=attachment?Math.min(.55,.14*map.grid.cellMeters*profile.density*(1+.55*cluster)):
      Math.min(.94,densityPerSquareMeter*profile.density*step*step*(.9+.75*cluster));
    if(vegetationRandom(seed,'density')>=probability)return skip('density');
    point??=movement.surfaceAt(x,y,Infinity,surfaceId);
    if(!point)return skip('support');
    if(hasWater&&movement.waterDepth(point)>.015)return skip('wet');
    const slope=Math.acos(clamp(point.normal?.z??0,-1,1))*180/Math.PI;
    const preference=preferred(point.z,profile.heightRange,4)*preferred(slope,profile.slopeRange,18);
    if(vegetationRandom(seed,'habitat')>=preference)return skip('habitat');
    const shore=hasWater&&profile.shoreMeters>0?1-shoreDistance(collision,point,profile.shoreMeters)/profile.shoreMeters:0;
    const choice=chooseAsset(catalog,profile,{shore,slope:clamp(slope/56,0,1),
      altitude:clamp((point.z-minZ)/Math.max(1,maxZ-minZ),0,1),rock:point.material==='rock'},seed,{cliff:!!attachment});
    if(!choice)return skip('asset');
    const {asset,kind}=choice;
    const shape=vegetationCandidate(asset,seed,{...profile,strength:profile.variation},
      {scale:rounded(mix(profile.scaleMin,profile.scaleMax,vegetationRandom(seed,'scale'))),
        rotation:vegetationProfile(asset)?0:rounded(2*Math.PI*vegetationRandom(seed,'yaw'))});
    const row={id,kind:'doodad',asset,x,y,surfaceId,...shape,...(attachment?{z:point.z,attachment}:null),
      generatedBy:plan.generatorVersion};
    let placed;
    summary.attempted++;
    try{placed=resolveCtePlacement(row,{collision,movement,doodads:catalog,placementIndex:valid});}
    catch(error){return skip(error.message.includes('overlaps')?'overlap':'placement');}
    const radius=footprintRadius(placed);
    if(base.playBoundsOnly&&(!inBounds(x-radius,y-radius)||!inBounds(x+radius,y+radius)))
      return skip('play-boundary');
    for(let i=0;i<8;i++){
      const angle=i*Math.PI/4;
      if(protectedAt(x+radius*Math.cos(angle),y+radius*Math.sin(angle),'scatter'))return skip('protected-footprint');
    }
    if(roads.some(({start,end,half,clearance})=>squaredDistance(x,y,start,end)<(half+clearance+radius)**2))
      return skip('route-footprint');
    if(reserved.query(placed).length)return skip('existing-invalid-footprint');
    const gap=profile.minSpacing*(kind==='pine'?1.55:kind==='cover'?.74:1);
    if(valid.queryBounds(x-gap,y-gap,x+gap,y+gap).some(p=>Math.hypot(p.x-x,p.y-y)<gap))
      return skip('spacing');
    map.entities.push(row);
    if(base.playBoundsOnly||plan.worldcraft)added.set(id,{asset,result,attachment});
    usedIds.add(id);
    valid.add(placed);
    summary.accepted++;
    result.accepted++;
    addCount(summary.byAsset,asset);
    if(attachment){summary.cliff++;result.cliff++;}
  }

  const cliffCap=Math.max(1,Math.ceil(cap*.10));
  for(const cliff of packet.cte.cliffs){
    if(summary.accepted>=cap||summary.cliff>=cliffCap)break;
    const id='draft-veg-'+cliff.id.replaceAll(':','-');
    const seed=draftSeed(plan.seed,id),along=mix(.32,.68,vegetationRandom(seed,'cliff-along'));
    const [low,high]=cliff.heights.map(([a,b])=>mix(a,b,along)).sort((a,b)=>a-b);
    if(high-low<1.1)continue;
    const [a,b]=cliff.ends,[x,y]=[mix(a[0],b[0],along),mix(a[1],b[1],along)];
    const z=mix(low,high,mix(.49,.79,vegetationRandom(seed,'wall-height')));
    const point={id:cliff.id,x,y,z};
    const attachment=cliffAttachmentFromHit(cliff,point);
    if(attachment)attempt({id,x,y,seed,point,attachment});
  }

  // IDs and jitter belong to world-space slots, so a local edit or selection
  // does not change random channels elsewhere on the same map.
  const candidates=[];
  for(let j=Math.floor(top/step);j*step<bottom;j++)for(let i=Math.floor(left/step);i*step<right;i++){
    const id=`draft-veg-${i}-${j}`,seed=draftSeed(plan.seed,id);
    const x=rounded((i+mix(.08,.92,vegetationRandom(seed,'x')))*step);
    const y=rounded((j+mix(.08,.92,vegetationRandom(seed,'y')))*step);
    if(x>left&&y>top&&x<right&&y<bottom)candidates.push({id,x,y,seed});
  }
  candidates.sort((a,b)=>a.seed-b.seed);
  for(const candidate of candidates.slice(0,maxCandidates)){
    if(summary.accepted>=cap){summary.capped=true;break;}
    attempt(candidate);
  }
  // A new root can lock additional cells to the original ground triangles.
  // Check the final ground, since the candidate index used the pre-scatter mesh.
  // Each pass removes at least one new placement or stops. Keep historic
  // map output unchanged, but let a Worldcraft draft settle all its roots.
  const maxPasses=plan.worldcraft?added.size:2;
  for(let pass=0;added.size&&pass<maxPasses;pass++){
    const {diagnostics}=buildCtePacket(map,catalog,{draft:true});
    const rejected=diagnostics.filter(row=>row.kind==='entities'&&added.has(row.id));
    if(!rejected.length)break;
    for(const {id} of rejected){
      const {asset,result,attachment}=added.get(id);
      added.delete(id);
      summary.accepted--;result.accepted--;summary.byAsset[asset]--;
      if(attachment){summary.cliff--;result.cliff--;}
      addCount(summary.skipped,'compiled-placement');addCount(result.skipped,'compiled-placement');
    }
    const removed=new Set(rejected.map(row=>row.id));
    map.entities=map.entities.filter(row=>!removed.has(row.id));
  }
  for(const row of Object.values(summary.regions)){
    row.target=Math.round(row.target);
    summary.target+=row.target;
  }
  return map;
}
