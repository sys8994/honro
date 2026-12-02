import {cteTerrainTopology} from '../src/cte/map.mjs';

const interpolate=(a,b,t)=>a+(b-a)*t;
const fade=t=>t*t*t*(t*(6*t-15)+10);
const clamp=(n,low,high)=>Math.max(low,Math.min(high,n));

function hash(seed,x,y) {
  let n=seed^Math.imul(x,0x9e3779b9)^Math.imul(y,0x85ebca6b);
  n=Math.imul(n^n>>>16,0x7feb352d);
  n=Math.imul(n^n>>>15,0x846ca68b);
  return ((n^n>>>16)>>>0)/0xffffffff;
}

function noise(seed,x,y) {
  const i=Math.floor(x),j=Math.floor(y),s=fade(x-i),t=fade(y-j);
  const top=interpolate(hash(seed,i,j),hash(seed,i+1,j),s);
  const bottom=interpolate(hash(seed,i,j+1),hash(seed,i+1,j+1),s);
  return interpolate(top,bottom,t)*2-1;
}

function segmentDistance(x,y,[a,b,c,d]) {
  const dx=c-a,dy=d-b;
  const t=clamp(((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy),0,1);
  return [Math.hypot(x-a-t*dx,y-b-t*dy),t];
}

const ridgeProfile=(distance,width)=>Math.exp(-((distance/width)**1.25));

function landform(seed,length,detail,step,width,height) {
  const angle=hash(seed,120,43)*Math.PI;
  const sin=Math.sin(angle),cos=Math.cos(angle);
  const extent=(Math.abs(cos)*width+Math.abs(sin)*height)/2;
  // A crest narrower than two cells aliases into a stair-step when it
  // crosses the fixed grid triangulation at an oblique angle.
  const spineWidth=Math.max(step*2.4,length*.19),branchWidth=Math.max(step*2,length*.12);
  const spine=x=>(noise(seed+13,x/length*.85,3.2)*.62+noise(seed+37,x/length*.34,8.31)*.9)*length;
  const branches=[-.58,-.13,.3].map((offset,i)=>{
    const x=offset*extent,y=spine(x),direction=i%2?1:-1;
    const reach=Math.max(length*.38,extent*(.32+hash(seed,i,7)*.28));
    const mid=[x+reach*.34,y+direction*reach*.56];
    return [[x,y,...mid],[...mid,x+reach*.9,y+direction*reach]];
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
    const rolling=broad+detail*(w2*grain*.57+w4*fine*.23);
    if(preset==='rolling')return rolling;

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
    const mountain=Math.max(ridge,spur)*1.22+broken*.38+rolling*(.21+detail*.22);
    if(preset==='ridged')return mountain;

    const valleyWidth=.25+(.5+.5*noise(seed+239,a*.61,1.72))*.47;
    const walls=1-Math.exp(-((side/valleyWidth)**1.28));
    const valley=walls*1.63+(.17+walls*.24)*rolling+noise(seed+253,a,0)*.19;
    if(preset==='valley')return valley;
    const blend=.5+.43*noise(seed+227,a*.7,b*.65);
    return interpolate(valley,mountain,blend)+rolling*.33;
  };
}

export function generateTerrain(source,{preset='rolling',mode='replace',range=8,base=0,
  correlation=20,detail=30,seed=1,rect}={}) {
  const {grid}=source,{width,height,cellMeters}=grid;
  const region=rect??{x:0,y:0,width,height};
  const {x,y,width:w,height:h}=region;
  const validRegion=[x,y,w,h].every(Number.isInteger)&&x>=0&&y>=0&&w>0&&h>0&&x+w<=width&&y+h<=height;
  if(!validRegion)throw Error('생성할 지형 범위가 지도를 벗어났습니다.');
  if(!['rolling','ridged','valley','mixed'].includes(preset)||!['replace','add'].includes(mode))
    throw Error('지형 유형과 생성 방식을 선택하세요.');
  if(![range,base,correlation,detail].every(Number.isFinite)||range<0||range>2000||Math.abs(base)>100000||
      correlation<.4||correlation>500||detail<0||detail>100||!Number.isInteger(seed)||seed<0||seed>0xffffffff)
    throw Error('고도차, 기준 고도, 상관 길이, 세부 굴곡 또는 정수 Seed를 확인하세요.');

  const topology=cteTerrainTopology(source),samples=new Map();
  const form=landform(seed,Math.max(correlation,cellMeters*2),detail/100,cellMeters,w*cellMeters,h*cellMeters);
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
    const shape=high>low?(((z-low)/(high-low))-.5)*range:0;
    const offset=(mode==='replace'?base+shape-original:shape)*weight;
    const delta=Math.round(offset*1e6)/1e6;
    map.terrain.heights[index]=original+delta;
    deltas.set(index,delta);
  }
  // Add the same local offset to every fan so each explicit cliff keeps its drop.
  for(const split of map.terrain.splitVertices)split.z+=deltas.get(topology.vertex(split.x,split.y))??0;
  map.authoring={...map.authoring,randomSurface:{seed,preset,mode,range,base,correlation,detail,rect:{...region}}};
  cteTerrainTopology(map);
  return map;
}
