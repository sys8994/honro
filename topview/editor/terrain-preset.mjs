// Terrain-only X4 recipe; no stage placements, route, walkability or seed scoring.
import {TERRAIN_KITS,addTerrainKits} from './terrain-kit.mjs';
import {createMap} from './terrain-edit.mjs';
import {TERRAIN_PRESETS,generateTerrain} from './random-terrain.mjs';
import {makeTerrainBody} from '../src/cte/terrain-sculpt.mjs';
import {makeRockProfile} from '../src/cte/rock-surface.mjs';

export const TERRAIN_TYPE_PRESETS=Object.freeze({
  general:[{id:'flat',name:'평지'},{id:'random',name:'자동 생성'},...TERRAIN_PRESETS],
  kit:Object.entries(TERRAIN_KITS).map(([id,{name}])=>({id,name})),
  cave:[{id:'great-cavern',name:'거대한 암반 공동'},{id:'pillar-cavern',name:'석주와 종유석 공동'}],
  floating:[{id:'empty',name:'빈 공간'},{id:'central-island',name:'거대한 중심 부유섬'},{id:'archipelago',name:'다층 부유섬과 암반 파편'}]
});
const require=(ok,msg)=>{if(!ok)throw Error('CTE-X4: '+msg);};
function rng(seed){let a=seed>>>0;return ()=>{a=(a+0x6d2b79f5)>>>0;let t=a;t=Math.imul(t^(t>>>15),t|1);t^=t+Math.imul(t^(t>>>7),t|61);return ((t^(t>>>14))>>>0)/4294967296;};}
const lerp=(a,b,t)=>a+(b-a)*t;
const round=v=>Math.round(v*1e5)/1e5;
function macro(id,center,half,shape,seed,variation,features=[],target=45000){
  // Conservative local domain includes the maximal coherent silhouette and a
  // sculpt halo. Select pitch by bounded sample count, not global voxel pitch.
  const margin=half.map(v=>v*.18+Math.max(1.5,Math.min(4,v*.14)));
  let step=Math.max(.25,Math.min(...half)/9);
  const samples=p=>half.reduce((n,v,i)=>n*(Math.ceil((2*(v+margin[i])+.03)/p)+1),1);
  const maxPitch=Math.min(4,Math.min(...half)/2.5);
  step=Math.min(step,maxPitch);
  while(samples(step)>target&&step<maxPitch)step=Math.min(maxPitch,step*1.08);
  step=Math.min(maxPitch,Math.ceil(step*100)/100);
  require(step>=.2&&samples(step)<=180000,'크기/두께가 현재 국소 지형 샘플 예산을 벗어납니다.');
  const b=makeTerrainBody(id,center,half,{step,shape});
  b.domain=[center.map((v,i)=>v-half[i]-margin[i]-.013),center.map((v,i)=>v+half[i]+margin[i]+.017)];
  b.base={...b.base,seed,variation,features};
  return b;
}
const ext=(center,half)=>[center.map((v,i)=>v-half[i]*1.18),center.map((v,i)=>v+half[i]*1.18)];
const separated=(a,b)=>a[0].some((v,i)=>v>b[1][i]+.05||a[1][i]<b[0][i]-.05);
export function generateTerrainPresetPlan(plan){
  require(plan?.kind==='terrain-preset'&&plan.version===1,'지원하지 않는 지형 recipe입니다.');
  const {mapType,preset,seed,grid}=plan;
  require(plan.artVersion===undefined||plan.artVersion===2,'지원하지 않는 조형 판본입니다.');
  require(plan.environmentPreset===undefined||mapType==='cave'&&plan.environmentPreset==='cave','지원하지 않는 환경 기본값입니다.');
  require(TERRAIN_TYPE_PRESETS[mapType]?.some(p=>p.id===preset),'지도 유형/프리셋을 확인하세요.');
  require(Number.isInteger(seed)&&seed>=0&&seed<=0xffffffff,'Seed는 0–4294967295 정수입니다.');
  if(mapType==='kit'){
    require(grid&&(!grid.origin||grid.origin.every(v=>v===0)),'키트 표본의 원점은 0,0입니다.');
    const base=createMap({...grid,id:plan.mapId,title:plan.title,tileset:plan.tileset,initialHeight:plan.initialHeight,playBounds:plan.playBounds});
    const at=[grid.width*grid.cellMeters/2,grid.height*grid.cellMeters/2];
    const {map}=addTerrainKits(base,{seed,allowThrough:plan.allowThrough,kits:[
      {at,...plan.kit,id:preset,use:preset}
    ]});
    map.authoring.terrainPreset=structuredClone(plan);
    return map;
  }
  if(mapType==='general'){
    const source=createMap({id:plan.mapId??'new-map',title:plan.title??'새 지도',width:grid.width,height:grid.height,cellMeters:grid.cellMeters,tileset:plan.tileset,initialHeight:plan.initialHeight,playBounds:plan.playBounds,hydrology:{mode:'auto',autoBasins:true,flowVersion:2}});
    require(!grid.origin||grid.origin.every(v=>v===0),'새 지도 grid origin은 0,0이어야 합니다.');
    if(preset==='flat')return source;
    const row=preset==='random'?TERRAIN_PRESETS[seed%TERRAIN_PRESETS.length]:TERRAIN_PRESETS.find(r=>r.id===preset);
    const {id,range,correlation,detail,direction}=row;
    return generateTerrain(source,{seed,preset:id,range,correlation,detail,direction,base:source.authoring.initialHeight,...(plan.artVersion===2?{artVersion:2}:{})});
  }
  const height=Number(plan.heightMeters),density=Number(plan.density),variation=Number(plan.variation),base=Number(plan.initialHeight??0);
  require(Number.isFinite(height)&&height>=8&&height<=160&&Number.isFinite(density)&&density>=0&&density<=1&&Number.isFinite(variation)&&variation>=0&&variation<=1&&Number.isFinite(base),'높이/밀도/자연 변이 범위를 확인하세요.');
  require(grid&&(!grid.origin||grid.origin.every(v=>v===0)),'새 지도 grid origin은 0,0이어야 합니다.');
  const {width,height:rows,cellMeters}=grid;
  const w=width*cellMeters,h=rows*cellMeters;
  require(Math.min(w,h)>=16,'공동/부유는 가로·세로 각각 16m 이상입니다.');
  const source=createMap({id:plan.mapId??'new-map',title:plan.title??'새 지도',width,height:rows,cellMeters,tileset:plan.tileset,initialHeight:base,playBounds:plan.playBounds});
  // A void heightmap is only grid metadata, not physical ground.
  source.terrain.voidMask.fill(true);
  source.authoring.terrainPreset=structuredClone(plan);
  source.terrainBodies=[];
  const random=rng(seed),subseed=()=>Math.floor(random()*4294967296);
  if(mapType==='cave'){
    const center=[w*.5,h*.5,base+height*.45],half=[w*.39,h*.39,height*.48],features=[];
    if(preset==='pillar-cavern'){
      const count=3+Math.round(5*density);
      for(let i=0;i<count;i++){
        const angle=(i+random()*.8)*Math.PI*2/count,rad=lerp(.25,.53,random());
        const column=i%3===0;
        features.push({kind:column?'column':'hanging',x:round(rad*Math.cos(angle)),y:round(rad*Math.sin(angle)),
          radius:round(lerp(.095,.16,random())),bottom:column?-.9:round(lerp(-.10,.37,random())),top:.95,phase:random()*6.283});
      }
    }
    source.terrainBodies.push(macro('cavern',center,half,'cavern',subseed(),variation,features,65000));
  }else if(preset==='central-island'){
    source.terrainBodies.push(macro('central-island',[w*.49,h*.52,base+height*.56],[w*.35,h*.32,height*.28],'island',subseed(),variation,[],38000));
  }else if(preset==='archipelago'){
    // Irregular distribution, independent geological bodies. The exclusion
    // below only prevents actual solids intersecting; no movement distance.
    const n=9+Math.round(11*density),boxes=[];
    for(let i=0;i<n;i++){
      const size=i===0?.23:lerp(.032,.115,Math.pow(random(),1.65));
      const half=[w*size,h*size*lerp(.62,.95,random()),Math.max(1.15,height*size*lerp(.72,1.65,random()))];
      let center,box;
      for(let attempt=0;attempt<180;attempt++){
        const candidate=[lerp(half[0]*1.20,w-half[0]*1.20,random()),lerp(half[1]*1.20,h-half[1]*1.20,random()),base+lerp(height*.08,height*.96,random())];
        const b=ext(candidate,half);
        if(boxes.every(old=>separated(old,b))){center=candidate;box=b;break;}
      }
      require(center,'공간에 독립 암반을 배치할 수 없습니다. 크기/높이/밀도를 조정하세요.');
      boxes.push(box);
      source.terrainBodies.push(macro('island-'+(i+1),center,half,'island',subseed(),variation,[],i===0?14000:3500));
    }
  }
  if(plan.artVersion===2){
    for(const body of source.terrainBodies){
      body.base.artVersion=2;
      body.surfaceProfile=makeRockProfile(body.base.shape==='cavern'?'vertical-joints':'granite-fractured',body.base.seed,body.step);
    }
  }
  if(plan.environmentPreset==='cave'){
    source.environment.look='cave';
    for(const body of source.terrainBodies){
      body.visualMaterial='limestone-dry';
      body.surfaceProfile=makeRockProfile('limestone-karst',body.base.seed,body.step);
    }
  }
  return source;
}
