import {cteTerrainTopology} from '../src/cte/map.mjs';
import {contextTerrain} from './context-terrain.mjs';
import {terrainNoise as noise,terrainFade as fade,terrainHash as hash} from './terrain-noise.mjs';

export {contextTerrain,extendTerrain} from './context-terrain.mjs';
export {terrainNoise} from './terrain-noise.mjs';

export const TERRAIN_PRESETS=[
  ['plain','들판','넓고 완만한 전술 지면',1.5,28,16,10],
  ['rolling','구릉','서로 이어지는 둥근 구릉',5,20,30,0],
  ['ridged','산악 능선','뾰족한 산마루와 갈라지는 지능선',11,21,34,24],
  ['pass','산마루·고개','두 고지 사이를 넘는 낮은 안부',9,22,28,18],
  ['escarpment','암벽·절벽','높낮이가 다른 실제 암벽과 굽은 절벽선',8,18,36,78],
  ['valley','계곡·협곡','양쪽 사면 사이의 굽은 골',8,20,29,8],
  ['basin','분지','비대칭 고지 아래에 자리한 넓은 저지',6,18,32,26],
  ['mixed','복합','골·안부와 능선이 이어지는 지형',10,20,32,20]
].map(([id,name,description,range,correlation,detail,direction])=>({id,name,description,range,correlation,detail,direction,
  sample:`presets/${id}.hmap.json`,thumbnail:`presets/${id}.jpg`}));
const interpolate=(a,b,t)=>a+(b-a)*t;
const clamp=(n,low,high)=>Math.max(low,Math.min(high,n));
const rounded=z=>Math.round(clamp(z,-1e5,1e5)*1e6)/1e6;

function segmentDistance(x,y,[a,b,c,d]) {
  const dx=c-a,dy=d-b;
  const t=clamp(((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy),0,1);
  return [Math.hypot(x-a-t*dx,y-b-t*dy),t];
}

function ridgeProfile(distance,width){
  const t=distance/width;
  return .56*Math.exp(-(t**1.25))+.44*Math.max(0,Math.min(1-t*.49,1.14-t*.8));
}

function landform(seed,length,detail,step,width,height,direction,sharpness) {
  const angle=direction===undefined?hash(seed,120,43)*Math.PI:direction*Math.PI/180;
  const sin=Math.sin(angle),cos=Math.cos(angle);
  const extent=(Math.abs(cos)*width+Math.abs(sin)*height)/2;
  // A crest narrower than two cells aliases into a stair-step when it
  // crosses the fixed grid triangulation at an oblique angle.
  const spineWidth=Math.max(step*2.4,length*interpolate(.26,.12,sharpness/100)),branchWidth=Math.max(step*2,length*.12);
  const spine=x=>(noise(seed+13,x/length*.85,3.2)*.62+noise(seed+37,x/length*.34,8.31)*.9)*length;
  const branches=[-.63,-.19,.34].map((offset,i)=>{
    const x=(offset+(hash(seed+41,i,17)-.5)*.16)*extent,y=spine(x),direction=i%2?1:-1;
    const reach=Math.max(length*.38,extent*(.32+hash(seed,i,7)*.28));
    const mid=[x+reach*(.22+.34*hash(seed+17,i,5)),y+direction*reach*.56];
    return [[x,y,...mid],[...mid,x+reach*(.55+.49*hash(seed+47,i,3)),y+direction*reach]];
  });
  return (x,y,preset)=>{
    const u=(x*cos+y*sin)/length;
    const v=(y*cos-x*sin)/length;
    const a=u+noise(seed+59,u*.45,v*.45)*.47;
    const b=v+noise(seed+73,u*.48,v*.42)*.55;
    const broad=noise(seed,a,b*.87);
    const grain=noise(seed+97,a*2.03,b*1.86);
    const fine=noise(seed+131,a*3.93,b*3.81);
    // Keep wavelengths above two samples when the cell size is large.
    const w2=clamp((length/2-step*2)/(step*2),0,1);
    const w4=clamp((length/4-step*2)/(step*2),0,1);
    // X5: broad connected rock masses take precedence over high-frequency grain.
    const rock=Math.max(Math.abs(a*.72+b*.30),Math.abs(b*.81-a*.21));
    const fracture=Math.max(-.35,Math.min(.35,noise(seed+311,a*.64,b*.92)*.8-rock*.04));
    const rolling=broad*.91+fracture*.24+detail*(w2*grain*.40+w4*fine*.11);
    if(preset==='rolling')return rolling;
    if(preset==='plain')return Math.tanh(broad*.9)*.66+grain*.065+fine*detail*.06;
    if(preset==='escarpment')return rolling*.45+noise(seed+136,u*.48,v*.72)*.55;

    const xMeters=u*length,yMeters=v*length;
    const center=spine(xMeters);
    const side=Math.abs(yMeters-center)/length;
    const ridge=ridgeProfile(side*length,spineWidth)*(.87+.29*noise(seed+233,a*2.5,.43));
    let spur=0;
    for(const [first,second] of branches){
      const [d1,t1]=segmentDistance(xMeters,yMeters,first);
      const [d2,t2]=segmentDistance(xMeters,yMeters,second);
      spur=Math.max(spur,ridgeProfile(d1,branchWidth)*(.85-t1*.18),
        ridgeProfile(d2,branchWidth)*(.66-t2*.49));
    }
    const broken=(1-Math.abs(noise(seed+197,a*1.43,b*1.76)))**2;
    const mountain=Math.max(ridge,spur)*1.38+broken*.20+rolling*(.19+detail*.13);
    if(preset==='ridged')return mountain;
    if(preset==='pass'){
      const notch=u+.23*noise(seed+221,v*.9,1.2),left=notch<0;
      const flank=1-Math.exp(-(Math.abs(notch/(left?.54:.83))**1.7));
      const shoulder=ridgeProfile(Math.abs(yMeters-center*.62),length*(left?.37:.51));
      return shoulder*(.17+flank*(left?1.72:1.36))+.3*spur*flank+.28*rolling;
    }
    if(preset==='basin'){
      const u1=u-.21+noise(seed+12,u*.53,v*.62)*.36,v1=v+.14+noise(seed+14,u*.66,v*.47)*.38;
      const radial=Math.hypot(u1*.7,v1*1.12);
      const wall=fade(clamp((radial-.44)/.81,0,1));
      return wall*(1.37+.35*rolling)+mountain*wall*.24+.17*rolling;
    }

    const valleyWidth=.25+(.5+.5*noise(seed+239,a*.61,1.72))*.47;
    const walls=1-Math.exp(-((side/valleyWidth)**1.28));
    const valley=walls*1.63+(.17+walls*.24)*rolling+noise(seed+253,a,0)*.19;
    if(preset==='valley')return valley;
    const blend=.5+.43*noise(seed+227,a*.7,b*.65);
    return interpolate(valley,mountain,blend)+rolling*.33;
  };
}

// Stable metre-space calibration for combining fields. The Selection tool
// retains its existing exact range normalization below.
const fieldScales={
  plain:[0,.91],rolling:[0,.46],ridged:[.78,.72],pass:[.72,.62],
  escarpment:[0,.20],valley:[.84,.61],basin:[.74,.60],mixed:[.83,.65],
};

export function terrainWorldField(grid,{preset,range,base,correlation,detail,seed,direction,sharpness=50}) {
  const {width,height,cellMeters,origin}=grid,w=width*cellMeters,h=height*cellMeters;
  const form=landform(seed,Math.max(correlation,cellMeters*2),detail/100,cellMeters,w,h,direction,sharpness);
  const [center,scale]=fieldScales[preset],cx=origin[0]+w/2,cy=origin[1]+h/2;
  return (x,y)=>base+range*(form(x-cx,y-cy,preset)-center)*scale;
}

// Build a single curved editable rock face. The high fan and the low fan
// retain independent real heights along each authored discontinuity.
function addEscarpment(map,region,range,seed,direction) {
  if(range<=1e-7)return;
  const {x,y,width:w,height:h}=region,{width,height}=map.grid;
  const full=x===0&&y===0&&w===width&&h===height;
  if(w<4||h<4)throw Error('절벽 프리셋에는 최소 4×4셀 영역이 필요합니다.');
  const topo=cteTerrainTopology(map),high=new Set();
  const angle=direction??78,alongX=Math.abs(Math.cos(angle*Math.PI/180))>Math.SQRT1_2;
  const reverse=(angle%360+360)%360>=180;
  const depth=alongX?h:w,length=alongX?w:h;
  let boundary;
  for(let u=0;u<length;u++){
    const desired=Math.round(depth*(.45+noise(seed+37,u/Math.max(5,length*.35),8.41)*.17));
    boundary=clamp(desired,boundary===undefined?1:boundary-1,boundary===undefined?depth-1:boundary+1);
    for(let v=reverse?boundary:0;v<(reverse?depth:boundary);v++){
      const a=x+(alongX?u:v),b=y+(alongX?v:u),c=topo.cell(a,b);
      if(!full&&(a<=x||a>=x+w-1||b<=y||b>=y+h-1)||c<0)continue;
      high.add(c);
    }
  }
  raiseCliffFans(map,topo,high,region,(a,b)=>range*(.69+.17*noise(seed+59,a/7,b/7)));
}

// Both generators use the same cell ownership and connected fan offsets.
export function raiseCliffFans(map,topo,high,region,dropAt) {
  const {x,y,width:w,height:h}=region,{width}=map.grid;
  const boundaryEdges=[],seamVertices=new Set();
  const seam=(a,b,axis,c)=>{
    if(c<0||high.has(c))return;
    const endX=a+Number(axis==='x'),endY=b+Number(axis==='y');
    if(dropAt(a,b)<=1e-7&&dropAt(endX,endY)<=1e-7)return;
    boundaryEdges.push({x:a,y:b,axis});
    for(const i of [topo.vertex(a,b),topo.vertex(endX,endY)]){
      if(topo.groups.has(i))throw Error('생성한 절벽이 기존 절벽과 만납니다. 범위를 바꾸거나 기존 절벽을 먼저 정리하세요.');
      seamVertices.add(i);
    }
  };
  for(const i of high){
    const a=i%width,b=Math.floor(i/width);
    seam(a,b,'y',topo.cell(a-1,b));seam(a+1,b,'y',topo.cell(a+1,b));
    seam(a,b,'x',topo.cell(a,b-1));seam(a,b+1,'x',topo.cell(a,b+1));
  }
  if(!boundaryEdges.length)throw Error('선택 영역에 이어지는 암벽선을 만들 수 없습니다.');
  map.terrain.cliffEdges.push(...boundaryEdges);
  const upper=cteTerrainTopology({...map,terrain:{...map.terrain,splitVertices:[]}},{ignoreOverrides:true});
  const offsets=new Map();
  for(let b=y;b<=y+h;b++)for(let a=x;a<=x+w;a++){
    const drop=dropAt(a,b);
    if(drop<=1e-7)continue;
    const i=topo.vertex(a,b),fans=upper.fans(a,b);
    const matches=fans.filter(fan=>fan.length&&fan.every(c=>high.has(c)));
    if(!matches.length)continue;
    if(fans.every(fan=>matches.includes(fan))){
      const old=map.terrain.heights[i],next=rounded(old+drop);
      map.terrain.heights[i]=next;offsets.set(i,next-old);continue;
    }
    if(!seamVertices.has(i))continue;
    for(const fan of matches){
      const c=fan[0];
      map.terrain.splitVertices.push({x:a,y:b,cellX:c%width,cellY:Math.floor(c/width),
        z:rounded(map.terrain.heights[i]+drop)});
    }
  }
  for(const split of map.terrain.splitVertices){
    const delta=offsets.get(topo.vertex(split.x,split.y));
    if(delta!==undefined)split.z=rounded(split.z+delta);
  }
  return boundaryEdges.length;
}

export function generateTerrain(source,options={}) {
  const {preset='rolling',mode='replace',range=8,base=0,correlation=20,detail=30,
    seed=1,rect,direction,sharpness=50}=options;
  if(['context','naturalize','exterior'].includes(mode))return contextTerrain(source,options);
  const {grid}=source,{width,height,cellMeters}=grid;
  const region=rect??{x:0,y:0,width,height};
  const {x,y,width:w,height:h}=region;
  const validRegion=[x,y,w,h].every(Number.isInteger)&&x>=0&&y>=0&&w>0&&h>0&&x+w<=width&&y+h<=height;
  if(!validRegion)throw Error('생성할 지형 범위가 지도를 벗어났습니다.');
  if(!TERRAIN_PRESETS.some(item=>item.id===preset)||!['replace','add'].includes(mode))
    throw Error('지형 유형과 생성 방식을 선택하세요.');
  if(![range,base,correlation,detail].every(Number.isFinite)||range<0||range>2000||Math.abs(base)>100000||
      correlation<.4||correlation>500||detail<0||detail>100||!Number.isInteger(seed)||seed<0||seed>0xffffffff||
      direction!==undefined&&!Number.isFinite(direction)||!Number.isFinite(sharpness)||sharpness<0||sharpness>100)
    throw Error('고도차, 기준 고도, 상관 길이, 세부 굴곡 또는 정수 Seed를 확인하세요.');

  const topology=cteTerrainTopology(source),samples=new Map();
  const form=landform(seed,Math.max(correlation,cellMeters*2),detail/100,cellMeters,w*cellMeters,h*cellMeters,direction,sharpness);
  let low=Infinity,high=-Infinity;
  for(let b=y;b<=y+h;b++)for(let a=x;a<=x+w;a++){
    const cells=topology.fans(a,b).flat();
    if(!cells.length)continue;
    // Shared vertices on the selection border belong to unchanged adjacent cells.
    const distance=Math.min(x?a-x:Infinity,y?b-y:Infinity,x+w<width?x+w-a:Infinity,y+h<height?y+h-b:Infinity);
    if(distance===0)continue;
    const weight=fade(Math.min(1,distance/2));
    const z=form((a-x-w/2)*cellMeters,(b-y-h/2)*cellMeters,preset);
    samples.set(topology.vertex(a,b),{z,weight});
    low=Math.min(low,z);high=Math.max(high,z);
  }
  if(!samples.size)throw Error('선택 밖의 공유 꼭짓점을 유지하려면 범위를 넓히세요.');

  const map=structuredClone(source),deltas=new Map();
  for(const [index,{z,weight}] of samples){
    const original=source.terrain.heights[index];
    const scale=preset==='escarpment'&&mode==='replace'?.3:1;
    const shape=high>low?(((z-low)/(high-low))-.5)*range*scale:0;
    const offset=(mode==='replace'?base+shape-original:shape)*weight;
    const next=clamp(original+Math.round(offset*1e6)/1e6,-1e5,1e5);
    map.terrain.heights[index]=next;
    deltas.set(index,next-original);
  }
  // Add the same local offset to every fan so each explicit cliff keeps its drop.
  for(const split of map.terrain.splitVertices)split.z+=deltas.get(topology.vertex(split.x,split.y))??0;
  if(preset==='escarpment'&&mode==='replace')addEscarpment(map,region,range,seed,direction);
  // Paint on a fresh whole-map generation only. Add, regional edits and
  // previously painted material layers retain all their author selections.
  if(mode==='replace'&&!x&&!y&&w===width&&h===height&&
     !source.terrain.cliffEdges.length&&!source.terrain.splitVertices.length&&!source.terrain.visualMaterials&&source.terrain.materials.every(id=>id==='grass')){
    const t=map.terrain;
    t.surfaceSeed=seed;
    const edges=new Set([...cteTerrainTopology(map).edges.values()].flatMap(e=>e.cells));
    const W=width+1;
    for(let i=0;i<t.materials.length;i++){
      const u=i%width,v=Math.floor(i/width),k=v*W+u;
      const corners=[k,k+1,k+W,k+W+1].map(j=>t.heights[j]);
      const slope=(Math.max(...corners)-Math.min(...corners))/cellMeters;
      const shade=noise(seed^421,u*cellMeters/9,v*cellMeters/9);
      if(edges.has(i)||slope>.62+shade*.22)t.materials[i]='rock';
      else if(slope>.39+shade*.24||shade<-.51)t.materials[i]='dirt';
    }
  }
  map.authoring={...map.authoring,randomSurface:{seed,preset,mode,range,base,correlation,detail,rect:{...region},
    ...(direction===undefined?{}:{direction}),...(sharpness===50?{}:{sharpness})}};
  cteTerrainTopology(map);
  return map;
}
