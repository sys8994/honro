// Worldcraft geometry only. Compile metric gestures into ordinary X3 regions,
// keeping the original CTE heightfield, shared prism mesher and brush history.
import {serializeCteMap,cteVolumeRegions,setCteVolumeRegion,previewCteVolumeSculpt} from '../src/cte/map.mjs';
import {makeTerrainBody,previewTerrainSculpt} from '../src/cte/terrain-sculpt.mjs';
import {makeRockProfile} from '../src/cte/rock-surface.mjs';
import {terrainNoise} from '../src/cte/terrain-noise.mjs';
import {seedOf,shapeSigned} from './landform-presets.mjs';
import {sampleHeights} from './landform-compose.mjs';

const check=(ok,message)=>{if(!ok)throw Error('Terrain Kit · '+message);};
const range=(v,min,max)=>Number.isFinite(v)&&v>=min&&v<=max;
const vector=(p,n)=>Array.isArray(p)&&p.length===n&&p.every(Number.isFinite);
const step=.5;
const add=(p,q)=>p.map((v,i)=>v+q[i]);
const mul=(p,k)=>p.map(v=>v*k);
const unit=p=>mul(p,1/Math.hypot(...p));

// X runs along a span/wall. Y faces the valley. Z=0 is the root of the rock.
// Each stroke is part of the same solid. Eccentric shoulders and joints belong
// to the silhouette, while the X5 profile only finishes exposed faces.
function spire({lay,port,w,h,bend}){
  const r=w*.35,lean=w*(.13+bend*.1);
  lay([-.13*w,0,-.6],[lean,-.06*w,h*.96],r);
  lay([-.17*w,.04*w,-.5],[-.28*w,.02*w,h*.64],r*.83);
  lay([.13*w,-.08*w,-.6],[.34*w,-.12*w,h*.72],r*.68);
  lay([-.04*w,.19*w,-.4],[.02*w,.37*w,h*.39],r*.75);
  lay([lean-.09*w,-.07*w,h*.69],[lean+.09*w,0,h],r*.76);
  lay([.28*w,.02*w,-.5],[.21*w,.16*w,h*.23],r*.92);
  lay([-.22*w,-.22*w,-.5],[-.31*w,-.24*w,h*.48],r*.72);
  lay([.16*w,-.02*w,h*.38],[.37*w,-.15*w,h*.83],r*.51);
  port('crest',[lean+.09*w,0,h],[0,0,1],r*1.5);
}

function arch({lay,port,w,h,bend}){
  const radius=w*.145,y=w*.055*bend;
  // The western pier splits into a tall horn. The opposite springer leans
  // into the hollow. A low, crooked pair of beds fuse across their shoulders.
  lay([-.37*w,0,-.6],[-.34*w,-.05*w,h],radius*1.19);
  lay([-.46*w,.06*w,-.6],[-.4*w,.09*w,h*.53],radius*.84);
  lay([.39*w,.02*w,-.6],[.32*w,y,h*.76],radius);
  lay([.44*w,-.05*w,-.3],[.46*w,-.1*w,h*.43],radius*.85);
  lay([-.37*w,0,h*.48],[-.18*w,y,h*.76],radius*.91);
  lay([.36*w,y,h*.39],[.18*w,y,h*.69],radius*.87);
  lay([-.4*w,-.02*w,h*.74],[.04*w,y,h*.81],radius*.82);
  lay([-.04*w,y,h*.81],[.39*w,y,h*.67],radius*.74);
  lay([-.28*w,-.06*w,h*.71],[.2*w,y-.055*w,h*.73],radius*.63);
  lay([-.44*w,-.075*w,-.55],[-.45*w,-.083*w,h*.73],radius*.84);
  lay([-.32*w,.08*w,-.6],[-.29*w,.13*w,h*.42],radius*.79);
  lay([.37*w,.1*w,-.7],[.43*w,.07*w,h*.57],radius*.83);
  lay([.235*w,y,h*.5],[.31*w,-.08*w,h*.82],radius*.79);
  port('west',[-.34*w,0,h*.78],[-1,0,0],2*radius);
  port('east',[.34*w,y,h*.69],[1,0,0],2*radius);
  port('eye',[0,y,h*.36],[0,1,0],w*.29);
}

function shelf({lay,port,w,h,bend}){
  const r=w*.24;
  lay([-.16*w,-.18*w,-.5],[-.09*w,-.15*w,h],r*1.18);
  lay([.15*w,-.21*w,-.6],[.22*w,-.18*w,h*.73],r);
  lay([-.18*w,-.14*w,h*.43],[-.08*w,.19*w,h*.66],r*.88);
  lay([-.08*w,-.13*w,h*.68],[.07*w*bend,.51*w,h*.71],r*.72);
  lay([.18*w,-.21*w,h*.57],[.22*w,.32*w,h*.68],r*.62);
  lay([.18*w,-.22*w,-.4],[.3*w,-.28*w,h*.61],r*.83);
  lay([-.19*w,-.18*w,h*.33],[-.29*w,.24*w,h*.62],r*.63);
  lay([-.13*w,.13*w,h*.65],[.16*w,.42*w,h*.74],r*.67);
  port('lip',[.07*w*bend,.46*w,h*.71+r*.72],[0,1,0],r*1.44);
}

function wall({lay,port,w,h,bend}){
  const r=w*.175;
  for(const [x,y,z,lean,size] of [[-.39,.01,.59,.08,.77],[-.21,-.01,1,.06,1.1],
    [.02,.02,.77,.06,.96],[.18,-.02,.85,.04,.9],[.37,-.06,.46,.03,.77]]){
    lay([x*w,y*w,-.5],[(x+lean*bend)*w,(y+.06)*w,z*h],r*size);
  }
  lay([-.29*w,.04*w,h*.47],[.13*w,.17*w,h*.61],r*.72);
  port('shoulder',[.13*w,.17*w,h*.61+r*.72],[0,1,0],r);
}

function grotto({lay,cut,port,w,h,bend},branch,sky){
  const r=w*.29,throat=w*.135,z=throat+.23;
  // Offset overlapping lobes leave a solid haunch beside the branch.
  lay([-.19*w,.01*w,-.6],[-.16*w,-.035*w,h],r*1.13);
  lay([.11*w,0,-.6],[.17*w,0,h*.85],r*1.06);
  lay([.31*w,0,-.4],[.34*w,.04*w,h*.61],r*.73);
  lay([-.23*w,.13*w,-.4],[-.25*w,.08*w,h*.63],r*.76);
  lay([-.12*w,-.12*w,h*.6],[.14*w,-.09*w,h*.74],r*.8);
  cut([-.09*w,.45*w,z],[0,-.06*w,z+.15],throat);
  cut([0,.08*w,z+.12],[.09*w*bend,-.45*w,z+.55],throat*.88);
  cut([-.13*w,.34*w,z+.32],[-.08*w,.075*w,z+throat*.74],throat*.73);
  cut([.018*w,.32*w,z-.22],[.04*w,.02*w,z+.12],throat*.68);
  if(branch){
    cut([-.17*w,0,z+.46],[.17*w,.01*w,z+.66],throat*1.32);
    cut([.04*w,0,z+.2],[.58*w,.075*w,z+.58],throat*.83);
    port('side',[.49*w,.06*w,z+.5],[1,0,0],throat*1.66);
  }
  if(sky){
    cut([-.05*w,0,z+.4],[-.14*w,.03*w,h+1.3],throat*.78);
    cut([-.018*w,.024*w,z+.47],[-.04*w,-.07*w,h*1.08],throat*.63);
    port('sky',[-.14*w,.03*w,h],[0,0,1],throat*1.56);
  }
  port('mouth',[-.07*w,.32*w,z],[0,1,0],2*throat);
}

function ravine({lay,cut,port,w,h,bend}){
  // Incised slot with a flared, slanting rim on one side and a broken
  // undercut on the other. Its floor is a real surface below the root.
  for(const [x,y,z,r] of [[-.31,.23,.58,.16],[.04,.27,.9,.19],[.32,.24,.43,.14],
    [-.27,-.24,.94,.19],[.02,-.28,.48,.16],[.29,-.23,.74,.18]]){
    lay([x*w,y*w,-.55],[(x+.045*bend)*w,y*.73*w,z*h],r*w);
  }
  cut([-.32*w,-.03*w,.45],[-.05*w,.025*w,-h*.26],.13*w);
  cut([-.07*w,.025*w,-h*.26],[.23*w,-.025*w,-h*.21],.125*w);
  cut([.21*w,-.025*w,-h*.21],[.41*w,0,.32],.1*w);
  cut([0,0,1],[0,.018*w,-h*.28],.135*w);
  port('notch',[0,0,0],[1,0,0],w*.22);
}

export const TERRAIN_KITS=Object.freeze({
  spire:{name:'절리 암봉',width:7,height:18,profile:'vertical-joints',shape:spire},
  'stone-arch':{name:'자연 암교',width:14,height:10,profile:'granite-fractured',shape:arch},
  shelf:{name:'돌출 절벽 선반',width:9,height:10,profile:'layered-weathered',shape:shelf},
  wall:{name:'산정 암벽',width:13,height:13,profile:'vertical-joints',shape:wall},
  passage:{name:'관통 석굴',width:11,height:8,profile:'granite-fractured',shape:f=>grotto(f,false,false)},
  chamber:{name:'분기 공동',width:12,height:9,profile:'granite-fractured',shape:f=>grotto(f,true,false)},
  skylight:{name:'하늘구멍 공동',width:12,height:9,profile:'limestone-karst',shape:f=>grotto(f,true,true)},
  ravine:{name:'절리 협곡',width:13,height:10,profile:'vertical-joints',shape:ravine}
});

export const OUTCROP_KITS=['spire','stone-arch','shelf','wall'];

function outcrop(map,spec,seed){
  const {use,id,at,mode,yawDeg=0,variation=.85,lean=0}=spec;
  check(OUTCROP_KITS.includes(use)&&['embed','scenic'].includes(mode),id+' · 이 결합 방식에는 암봉·암교·선반·암벽이 필요합니다.');
  const def=TERRAIN_KITS[use],{width=def.width,height=def.height,depth=width*(use==='spire'?.83:.38)}=spec;
  const pitch=spec.step??Math.min(4,Math.max(.5,Math.max(width,height,depth)/(mode==='scenic'?10:18)),Math.min(width,depth,height)/3);
  check(/^[a-z0-9][a-z0-9-]{0,79}$/.test(id)&&typeof id==='string'&&[width,height,depth].every(v=>range(v,pitch*2,160))&&
    range(pitch,.2,4)&&range(yawDeg,-360,360)&&range(variation,0,1)&&range(lean,-.45,.45)&&
    (!lean||use==='spire'||use==='wall'),id+' · 치수·간격·방향·기울기를 확인하세요.');
  check(spec.group===undefined&&spec.sculpt===undefined,id+' · 독립 암체는 group 없이 만들고 개별 3D 브러시로 다듬으세요.');
  const {width:w,height:h,origin:[ox,oy],cellMeters:m}=map.grid;
  check(vector(at,3)||mode==='embed'&&vector(at,2),id+' · 원경은 XYZ, 박힌 암체는 XY 또는 XYZ가 필요합니다.');
  const [x,y]=at;
  if(mode==='embed')check(x>=ox&&y>=oy&&x<=ox+w*m&&y<=oy+h*m,id+' · 지형 안에 놓으세요.');
  const z=at[2]??sampleHeights({W:w+1,H:h+1,m,ox,oy},map.terrain.heights,x,y)-height*.22;
  const half=[width/2,depth/2,height/2],center=[x,y,z+half[2]];
  const body=makeTerrainBody(id,center,half,{shape:'island',step:pitch,margin:1});
  // Allow displaced crowns without paying for a cube around a narrow peak.
  const pad=[.35+Math.abs(lean),.39,.25].map((v,i)=>half[i]*v+pitch*1.45);
  body.domain=[-1,1].map(sign=>center.map((v,i)=>v+sign*(half[i]+pad[i]+.017)));
  Object.assign(body.base,{artVersion:2,seed,variation,outcrop:{kind:use,lean}});
  body[mode]=true;
  if(yawDeg)body.transform={offset:[0,0,0],yawDeg,scale:1};
  body.surfaceProfile=makeRockProfile(spec.profile??def.profile,seed,pitch);
  if(spec.weathering!==undefined)body.surfaceProfile.weathering=spec.weathering;
  if(spec.material&&spec.material!=='rock')body.visualMaterial=spec.material;
  const a=yawDeg*Math.PI/180,c=Math.abs(Math.cos(a)),s=Math.abs(Math.sin(a));
  const dx=half[0]+pad[0],dy=half[1]+pad[1],rx=dx*c+dy*s,ry=dx*s+dy*c;
  return {body,footprint:{id,mode,bounds:[x-rx,y-ry,x+rx,y+ry]}};
}

function frame(map,spec,seed,ops,ports){
  const def=TERRAIN_KITS[spec.use],{id,at,yawDeg=0,variation=.75}=spec;
  check(Object.hasOwn(TERRAIN_KITS,spec.use),id+' · 알 수 없는 키트');
  check(typeof id==='string'&&/^[a-z0-9][a-z0-9-]{0,79}$/.test(id),'키트 ID를 확인하세요.');
  const {width:w=def.width,height:h=def.height}=spec;
  check(range(w,def.width*.72,def.width*1.6)&&range(h,def.height*.65,def.height*2.2)&&
    range(yawDeg,-360,360)&&range(variation,0,1),id+' · 폭/높이/방향/변이 범위를 확인하세요.');
  check(vector(at,2)||vector(at,3),id+' · at에 월드 XY 또는 XYZ가 필요합니다.');
  const {width,height,cellMeters:m,origin:[ox,oy]}=map.grid;
  check(at[0]>=ox&&at[0]<=ox+width*m&&at[1]>=oy&&at[1]<=oy+height*m&&
    (at.length===2||range(at[2],-98000,98000)),id+' · 지형 내부에 기준점을 놓으세요.');
  const root=[at[0],at[1],at[2]??sampleHeights({W:width+1,H:height+1,m,ox,oy},map.terrain.heights,...at)];
  const a=yawDeg*Math.PI/180,c=Math.cos(a),s=Math.sin(a);
  const rotate=([x,y,z])=>[c*x-s*y,s*x+c*y,z];
  const world=p=>add(root,rotate(p));
  const noise=i=>terrainNoise(seed,i+.33,3.17)*variation;
  let stroke=0;
  function sweep(tool,from,to,radius){
    const q=to.map((v,i)=>v-from[i]),length=Math.hypot(...q),count=Math.ceil(length/11.9);
    check(range(length,1.42,96)&&range(radius,.71,8),id+' · 획은 길이 1.42~96m, 반경 0.71~8m가 필요합니다. 비례를 조정하세요.');
    check(ops.length+count<=96,id+' · 96획을 넘습니다. 결합할 키트나 추가 조형을 줄이세요.');
    const direction=unit(rotate(q)),normal=tool==='pull'?direction:mul(direction,-1);
    // Split along the gesture, never across the entire map. The built-in
    // backward brush halo joins consecutive segments without a flat gap.
    for(let j=0;j<count;j++){
      const depth=length/count;
      ops.push({tool,shape:'circle',center:world(add(from,mul(q,j/count))),direction,normal,
        radius,depth,softness:.8,randomness:.83*variation,variationMeters:Math.max(2,radius*1.7),
        allowThrough:true,seed:seedOf(seed,stroke++)});
    }
  }
  def.shape({w,h,bend:noise(7),port:(name,xyz,direction,width)=>ports.push({id:id+'.'+name,xyz:world(xyz),direction:rotate(direction),width}),
    lay:(p,q,r)=>{
      const dx=noise(stroke*3)*w*.044,dy=noise(stroke*3+1)*w*.055;
      const end=add(q,[dx,dy,noise(stroke*3+2)*h*.057]);
      const length=end[2]-p[2];
      // A single pull ends in a plane. Stack offset, oblique beds into
      // a broken crown and leave a broader haunch at the ground.
      if(length>r*1.35&&length>3.4&&r>1.08){
        const sign=p[0]<0?-1:1,shift=sign*r*(.27+noise(stroke)*.18);
        const shoulder=add(end,[-shift*.45,r*.13,-Math.min(length*.38,r*1.18)]);
        sweep('pull',p,shoulder,r);
        sweep('pull',add(shoulder,[-shift*.6,0,-.84]),add(end,[shift*.4,0,-r*.47]),r*.79);
        sweep('pull',add(end,[-shift,r*.21,-Math.max(1.62,r*1.32)]),add(end,[shift,-r*.13,0]),Math.max(.75,r*.54));
      }else sweep('pull',p,end,r);
    },cut:(p,q,r)=>sweep('push',p,q,r)});
  // Optional local strokes follow the root and yaw. They are compiled into
  // the generated prefix, separate from later freehand world-space edits.
  check(spec.sculpt===undefined||Array.isArray(spec.sculpt),id+' · sculpt 획 목록을 확인하세요.');
  for(const {tool,from,to,radius} of spec.sculpt??[]){
    check(['push','pull'].includes(tool)&&vector(from,3)&&vector(to,3),id+' · push/pull과 로컬 XYZ가 필요합니다.');
    sweep(tool,from,to,radius);
  }
}

// Conservative analytic envelope of circular CTE brush strokes. Let the
// compiler enforce exact halo, protection, local sample and manifold limits.
function regionBounds(map,ops,id){
  const {width,height,cellMeters:m,origin:[ox,oy]}=map.grid;
  const lo=[Infinity,Infinity,Infinity],hi=mul(lo,-1);
  for(const {center,direction,radius,depth,softness,randomness} of ops){
    const k=softness*Math.min(step*2,radius*.35);
    const r=radius+randomness*Math.min(radius*.22,depth*.2)+k;
    for(let i=0;i<3;i++){
      const d=direction[i],pad=r*Math.sqrt(Math.max(0,1-d*d))+.25;
      const a=(-step*1.5-k)*d,b=(depth+k)*d;
      lo[i]=Math.min(lo[i],center[i]+Math.min(a,b)-pad);
      hi[i]=Math.max(hi[i],center[i]+Math.max(a,b)+pad);
    }
  }
  const cells=[Math.floor((lo[0]-ox)/m),Math.floor((lo[1]-oy)/m),Math.ceil((hi[0]-ox)/m),Math.ceil((hi[1]-oy)/m)];
  const [x0,y0,x1,y1]=cells;
  check(m<=1&&x0>=1&&y0>=1&&x1<width&&y1<height,id+' · 1m 이하 격자와 바깥 한 칸이 필요합니다. '+cells);
  let low=Infinity,high=-Infinity;
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
    const z=map.terrain.heights[y*(width+1)+x];
    low=Math.min(low,z);high=Math.max(high,z);
  }
  const layers=[high-lo[2],hi[2]-low].map(d=>Math.max(6,Math.ceil(d/step)+4));
  return {cells,layers};
}

export function addTerrainKits(source,{kits,seed,allowThrough},protectedAt=()=>false){
  check(allowThrough===true,'지면 결합과 굴착에는 allowThrough: true가 필요합니다.');
  check(Number.isInteger(seed)&&range(seed,0,4294967295),'32비트 정수 시드를 입력하세요.');
  check(Array.isArray(kits)&&kits.length>0&&kits.length<=32,'키트 수를 확인하세요.');
  const groups=new Map(),ids=new Set(),ports=[],bodies=[];
  const mapBase=structuredClone(source);
  const occupied=new Set([...cteVolumeRegions(source),...(source.terrainBodies??[])].map(r=>r.id));
  for(const spec of kits){
    check(spec&&typeof spec==='object'&&Object.keys(spec).every(key=>
      ['id','use','at','width','height','yawDeg','variation','group','profile','material','weathering','sculpt','mode','depth','step','lean'].includes(key)),
      '키트 이름·월드 위치·치수·방향·변이·암반 속성만 지정하세요.');
    check(!ids.has(spec.id),'키트 ID 중복 '+spec.id);
    ids.add(spec.id);
    if(spec.mode!==undefined&&spec.mode!=='volume'){
      check(!occupied.has(spec.id),spec.id+' · 기존 조형을 교체할 수 없습니다.');
      const {body,footprint}=outcrop(source,spec,seedOf(seed,spec.id));
      (mapBase.terrainBodies??=[]).push(body);
      occupied.add(spec.id);
      bodies.push(footprint);
      continue;
    }
    check([spec.depth,spec.step,spec.lean].every(v=>v===undefined),'깊이·간격·기울기는 독립 암체에만 적용됩니다.');
    const key=spec.group??spec.id;
    check(typeof key==='string'&&/^[a-z0-9][a-z0-9-]{0,79}$/.test(key),'영역 ID 오류');
    if(!groups.has(key))groups.set(key,{first:spec,ops:[]});
    else check([spec.profile,spec.material,spec.weathering].every(v=>v===undefined),
      key+' · 결합 표면 속성은 첫 키트에만 지정하세요.');
    frame(source,spec,seedOf(seed,spec.id),groups.get(key).ops,ports);
  }
  let map=mapBase;
  const {width,cellMeters:m,origin:[ox,oy]}=map.grid;
  const keep=source.authoring?.draft?.plan?.worldcraft?.keep??[];
  for(const {id,mode,bounds:[left,top,right,bottom]} of bodies){
    if(mode!=='embed')continue;
    const x0=Math.max(0,Math.floor((left-ox)/m)),y0=Math.max(0,Math.floor((top-oy)/m));
    for(let y=y0;y<map.grid.height&&oy+y*m<bottom;y++)for(let x=x0;x<width&&ox+x*m<right;x++){
      const wx=ox+(x+.5)*m,wy=oy+(y+.5)*m;
      check(!protectedAt(wx,wy,'terrain')&&!keep.some(row=>shapeSigned(row.shape,wx,wy)<=0),
        id+' · 박힌 암체가 보호 영역과 겹칩니다. '+x+','+y);
    }
  }
  const regions=[];
  for(const [id,{first,ops}] of groups){
    check(!occupied.has(id),id+' · 기존 조형 영역은 교체할 수 없습니다.');
    const {cells,layers}=regionBounds(map,ops,id);
    const [a,b,c,d]=cells;
    for(let y=b;y<d;y++)for(let x=a;x<c;x++){
      const i=y*width+x,t=map.terrain,wx=ox+(x+.5)*m,wy=oy+(y+.5)*m;
      check(!t.voidMask[i]&&t.materials[i]!=='path'&&!t.visualMaterials?.[i]&&
        !protectedAt(wx,wy,'materials')&&!protectedAt(wx,wy,'terrain')&&!keep.some(row=>shapeSigned(row.shape,wx,wy)<=0),
        id+' · 보호 영역, 길, 공백 또는 지정 재질과 겹칩니다. '+x+','+y);
      t.materials[i]='rock';
    }
    check(first.material===undefined||['rock-wet','limestone-dry','rock'].includes(first.material),id+' · 암반 재질을 확인하세요.');
    const surfaceProfile=makeRockProfile(first.profile??TERRAIN_KITS[first.use].profile,seedOf(seed,id),step);
    surfaceProfile.directionDeg=(surfaceProfile.directionDeg+(first.yawDeg??0)+360)%360;
    if(first.weathering!==undefined)surfaceProfile.weathering=first.weathering;
    const recipe={version:1,id,cells,step,layers,bodyIds:[],ops,surfaceProfile};
    if(first.material&&first.material!=='rock')recipe.visualMaterial=first.material;
    map=setCteVolumeRegion(map,recipe);
    regions.push({id,cells,layers,strokes:ops.length});
  }
  return {map,regions,ports,bodies};
}

// CLI and palette use the same CTE previews, including the reverse-face guard.
export function sculptTerrain(source,{id,tool,at,direction,normal,radius,depth,shape='circle',softness=.35,
  variation=0,variationMeters=2,seed=314159,allowThrough=false},catalog){
  check(vector(at,3)&&vector(direction,3)&&Math.hypot(...direction)>0,'XYZ와 방향을 확인하세요.');
  const axis=unit(direction),op={tool,center:at,direction:axis,normal:normal??mul(axis,tool==='pull'?1:-1),
    radius,depth,shape,softness,randomness:variation,variationMeters,seed,allowThrough};
  const regions=cteVolumeRegions(source);
  if(regions.some(r=>r.id===id)){
    const p=previewCteVolumeSculpt(source,op,catalog,undefined,id);
    check(p.added.length||p.removed.length,id+' · 변경된 면 없음');
    return setCteVolumeRegion(source,p.candidate);
  }
  const body=source.terrainBodies?.find(b=>b.id===id);
  check(body&&!regions.some(r=>r.bodyIds?.includes(id)),id+' · 독립 지형체 또는 조형 영역을 선택하세요.');
  check(vector(normal,3),'독립 지형체에는 실제 표면 법선 normal이 필요합니다.');
  const p=previewTerrainSculpt(body,op);
  check(!p.blocked&&(p.added.length||p.removed.length),id+' · 반대 면 보호 또는 변경된 면 없음');
  return {...source,terrainBodies:source.terrainBodies.map(b=>b===body?p.candidate:b)};
}

// Regeneration is intentionally narrow. Only replace an intact generated
// prefix. Keep the hand-sculpted tail, surface overrides, painted cells and
// every other region. Grow neither the XY footprint nor the selection.
export function regenerateTerrainKits(source,plan,{x,y,width,height}){
  const old=source.authoring?.draft?.plan;
  const same=(a,b)=>serializeCteMap(a)===serializeCteMap(b);
  const omitKits=p=>({...p,worldcraft:{...p.worldcraft,kits:[]}});
  check(old?.worldcraft&&plan.worldcraft&&source.mapId===plan.mapId&&same(source.grid,plan.grid)&&
    same(omitKits(old),omitKits(plan)),'동일한 지도·기획에서 키트 설정만 바꿀 수 있습니다.');
  const before=old.worldcraft.kits,after=plan.worldcraft.kits;
  const keys=rows=>rows?.map(r=>[r.id,r.group??r.id]);
  check(before?.length&&same(keys(before),keys(after)),'추가·삭제·재정렬은 새 초안 또는 국소 편집으로 진행하세요.');
  let map=structuredClone(source);
  const ports=[];
  const changed=new Set(after.flatMap((row,i)=>same(row,before[i])?[]:[row.group??row.id]));
  check(changed.size,'변경된 키트가 없습니다.');
  for(const id of changed){
    check([...before,...after].every(r=>r.id!==id||!r.mode||r.mode==='volume'),id+' · 독립 암체는 기존 변형·조형 도구로 편집하세요. 자동 교체하지 않습니다.');
    const region=cteVolumeRegions(map).find(r=>r.id===id);
    check(region,id+' · 기존 영역이 없습니다.');
    const [a,b,c,d]=region.cells;
    check(a>=x&&b>=y&&c<=x+width&&d<=y+height,id+' · 전체 영역을 선택하세요.');
    const rebuild=rows=>{
      const base={...map,terrain:{...map.terrain,volumeSculpt:[]}};
      const kits=rows.filter(r=>(r.group??r.id)===id);
      const assembled=addTerrainKits(base,{...plan.worldcraft,kits,seed:plan.seed});
      if(rows===after)ports.push(...assembled.ports);
      return cteVolumeRegions(assembled.map)[0];
    };
    const prior=rebuild(before),next=rebuild(after);
    const [l,t,r,u]=next.cells;
    check(a<=l&&b<=t&&c>=r&&d>=u,id+' · 변경이 기존 영역을 벗어납니다. 새 초안에서 비교하세요.');
    check(same(prior.ops,region.ops.slice(0,prior.ops.length)),id+' · 원형 또는 밑지형을 수동 수정했습니다.');
    const tail=region.ops.slice(prior.ops.length);
    check(!tail.length||same(next.ops,prior.ops),id+' · 수동 획이 있는 암반의 형상 변경은 새 초안에서 비교하세요.');
    const candidate={...region,ops:[...next.ops,...tail],
      layers:region.layers.map((n,i)=>Math.max(n,next.layers[i]))};
    for(const k of ['surfaceProfile','visualMaterial']){
      if(same(prior[k],next[k]))continue;
      check(same(region[k],prior[k]),id+' · 수동 표면 편집과 충돌합니다.');
      if(next[k]===undefined)delete candidate[k];else candidate[k]=next[k];
    }
    map=setCteVolumeRegion(map,candidate);
  }
  map.authoring.draft.plan=structuredClone(plan);
  return {map,ports};
}
