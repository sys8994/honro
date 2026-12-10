// Deterministic HONRO cave floor kit. Local Y up; metres. Shared matte vertex palette, no textures.
import {mkdirSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {createCaveR2} from './cave-kit-r2.mjs';
function buildCaveKit(){
 const stone=[.29,.33,.34],lime=[.40,.405,.356],wood=[.25,.16,.10],dark=[.13,.09,.065],roof=[.25,.28,.29],clay=[.29,.14,.085],moss=[.16,.26,.13],cream=[.56,.47,.32],iron=[.23,.24,.24],gold=[1,.45,.095];
 const ring=(y,rx,rz,n=8,x=0,z=0,j=.08)=>Array.from({length:n},(_,i)=>{const a=i*2*Math.PI/n,k=1+j*Math.sin(i*4.63+y*9);return [x+rx*k*Math.cos(a),y,z+rz*k*Math.sin(a)]});
 const boxRing=(x,y,z,w,d)=>[[x-w/2,y,z-d/2],[x+w/2,y,z-d/2],[x+w/2,y,z+d/2],[x-w/2,y,z+d/2]];
 const sub=(a,b)=>a.map((x,i)=>x-b[i]),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
 const normalize=a=>{const l=Math.hypot(...a);return a.map(x=>l?x/l:0)};
 const out=[];
 const refined=new Set(['cave-stalagmite','cave-stalactite','cave-stone-column','cave-flowstone','cave-stone-house','cave-lean-house','cave-moss','cave-root','cave-vine']);
 function make(id,name,material,tags,fn){
  const tris=[],hulls=[];
  const tri=(a,b,c,color,emissive=false)=>{const normal=normalize(cross(sub(b,a),sub(c,a)));if(Math.hypot(...normal)<.5)return;const [x,y,z]=a;const shade=refined.has(id)?1+.09*Math.sin(x*5.4+y*3.2+z*4.1)+.045*Math.cos(y*9.7-z*7.2):1+.075*Math.sin(tris.length*3.59);tris.push({p:[a,b,c],n:normal,c:color.map(v=>Math.min(1,v*shade)),e:emissive})};
  function loft(rings,color,solid=false,emissive=false){for(let j=0;j<rings.length-1;j++){const lo=rings[j],hi=rings[j+1];for(let i=0;i<lo.length;i++){const k=(i+1)%lo.length;tri(lo[i],hi[k],lo[k],color,emissive);tri(lo[i],hi[i],hi[k],color,emissive)}}for(const [r,top] of [[rings[0],false],[rings.at(-1),true]]){for(let i=1;i<r.length-1;i++)tri(r[0],r[top?i+1:i],r[top?i:i+1],color,emissive)}if(solid)hulls.push(rings.map(r=>r.map(p=>p.map(v=>+v.toFixed(5)))))}
  const box=(x,y,z,w,h,d,c,solid=false)=>loft([boxRing(x,y,z,w,d),boxRing(x,y+h,z,w,d)],c,solid);
  const bowl=(x,z,profile,c,n=12,solid=false,emissive=false)=>loft(profile.map(([y,r,rz=r])=>ring(y,r,rz,n,x,z,0)),c,solid,emissive);
  const stem=(points,radii,c)=>{
    const rows=points.map(([x,y,z],i)=>{
      const axis=normalize(sub(points[Math.min(i+1,points.length-1)],points[Math.max(0,i-1)]));
      const tangent=normalize(cross([1,0,0],axis)),bitangent=cross(axis,tangent);
      return ring(0,radii[i],radii[i]*.77,6,0,0,0).map(([a,,b])=>[x+a*tangent[0]+b*bitangent[0],y+a*tangent[1]+b*bitangent[1],z+a*tangent[2]+b*bitangent[2]]);
    });
    loft(rows,c);
  };
  fn({loft,box,bowl,ring,boxRing,stem});
  const points=tris.flatMap(t=>t.p),size=[2*Math.max(...points.map(p=>Math.abs(p[0]))),2*Math.max(...points.map(p=>Math.abs(p[2]))),Math.max(...points.map(p=>p[1]))].map(v=>+v.toFixed(4));
  const meta={name,regionTags:tags,type:id.includes('house')?'building':'ground',width:40*size[0],height:40*size[2],rx:20*size[0],ry:13.75*size[1],anchor:[.5,.84],movement:!!material,projectile:!!material,surfaces:['grass','dirt','path','rock'],act1Model:{library:'props',axes:[1,1,1],solid:size},thumbnail:`world3d/props/cave-thumbnails/${id}.svg`,...(material?{physical:{material,height:size[2]},collisionRings:hulls}:{})};
  out.push({id,meta,tris,size});
 }
 make('cave-fallen-rock','동굴 낙석','rock',['cave'],({loft,ring})=>loft([ring(0,.63,.47,7),ring(.22,.79,.57,7,-.03,.02),ring(.56,.61,.48,7,.06,-.05),ring(.85,.31,.22,7,.13,.08)],stone,true));
 make('cave-stalagmite','석순','rock',['cave'],({loft,ring})=>loft([ring(0,.52,.43,9),ring(.23,.55,.39,9),ring(.72,.34,.29,9,.035,.02),ring(1.30,.19,.16,9,-.06,.01),ring(1.78,.06,.05,9,.025,-.045),ring(1.88,.025,.025,9,.01,-.045)],lime,true));
 make('cave-stone-column','석주','rock',['cave'],({loft,ring})=>loft([ring(0,.85,.62,10),ring(.35,.76,.54,10),ring(1.15,.53,.40,10,.035,.04),ring(2.0,.42,.37,10,-.05,.02),ring(2.85,.56,.47,10,.03,-.035),ring(3.35,.79,.55,10),ring(3.65,.8,.60,10)],lime,true));
 make('cave-fungi','동굴 버섯 군락',null,['cave'],({bowl})=>{for(const [x,z,h,r] of [[-.13,.03,.23,.11],[.11,.08,.33,.145],[.01,-.16,.19,.09],[-.21,-.10,.16,.08],[.21,-.15,.13,.065]]){bowl(x,z,[[0,.033],[h*.85,.025],[h,.035]],cream,7);bowl(x,z,[[h*.91,r*.63],[h,r],[h+.07,r*.66],[h+.09,.025]],clay,9)}});
 make('cave-stone-house','암단 석조 민가','stone',['cave','village'],({box,loft,boxRing})=>{box(0,0,0,3.18,.24,2.25,stone,true);box(0,.24,0,2.95,1.56,2.03,stone,true);for(let j=0;j<4;j++)for(let i=0;i<5;i++){if((i===2&&j<3)||(i===0&&j===2))continue;box((i-2)*.56+(j%2?.081:-.055),.25+j*.36,1.025+Math.sin(i*4+j)*.019,.51+.016*Math.sin(i*2+j),.31+.025*Math.cos(i+j*2),.10,(i+2*j)%3?lime:stone)}box(0,.25,1.10,.68,1.28,.1,dark);for(let i=0;i<3;i++)box(-.25+i*.25,.25,1.16,.21,1.25,.045,wood);box(-1.15,.99,1.10,.40,.36,.13,dark);box(-1.15,1.16,1.18,.40,.055,.04,wood);loft([boxRing(0,1.80,0,3.32,2.47),boxRing(0,2.13,0,2.90,1.90),boxRing(0,2.38,0,2.80,.22)],roof);for(let i=0;i<6;i++)box(-1.38+i*.55,1.79,1.17,.35,.10,.12,wood)});
 make('cave-timber-gateway','굴 입구 목조 보강 · 장식',null,['cave','village'],({box})=>{for(const x of [-1.35,1.35]){box(x,0,0,.38,2.80,.44,wood);box(x,0,0,.61,.24,.63,stone);box(x,2.49,0,.55,.19,.48,dark)}box(0,2.74,0,3.21,.32,.48,wood);box(0,3.04,0,3.03,.13,.58,roof)});
 make('cave-jar','저장 항아리','stone',['cave','village'],({bowl})=>{bowl(0,0,[[0,.21],[.08,.28],[.26,.43],[.54,.46],[.76,.35],[.86,.24],[.91,.25]],clay,14,true);bowl(0,0,[[.86,.26],[.91,.28],[.95,.27]],dark,14);bowl(0,0,[[.95,.24],[.985,.16],[1.015,.07]],wood,12)});
 make('cave-oil-lamp','호롱불',null,['cave','village','temple'],({bowl})=>{bowl(0,0,[[0,.105],[.035,.14],[.09,.15],[.13,.105],[.18,.075],[.21,.105]],clay,12);bowl(0,0,[[.21,.095],[.23,.075]],iron,10);bowl(0,0,[[.23,.013],[.28,.04],[.35,.012],[.39,.002]],gold,7,false,true)});
 make('cave-workbench','석공 작업대','wood',['cave','village'],({box})=>{for(const x of [-.67,.67])for(const z of [-.30,.30])box(x,0,z,.18,.80,.18,dark,true);box(0,.73,0,1.72,.15,.83,wood,true);box(0,.30,0,1.28,.10,.18,wood);box(-.35,.88,.02,.40,.15,.30,stone);box(.33,.88,.07,.30,.065,.11,iron);box(.43,.88,-.05,.12,.07,.31,wood)});
 make('cave-candle','작은 법등 · 촛불',null,['cave','temple','village'],({bowl})=>{bowl(0,0,[[0,.13],[.03,.14],[.065,.09]],stone,10);bowl(0,0,[[.06,.055],[.22,.053],[.25,.045]],cream,10);bowl(0,0,[[.25,.008],[.30,.023],[.35,.009],[.38,.001]],gold,6,false,true)});
 make('cave-stalactite','종유석 군집',null,['cave'],({loft,ring})=>{for(const [x,z,r,h] of [[0,0,.28,1.55],[-.34,.08,.16,.82],[.30,-.12,.17,1.01]])loft([ring(0,r,r*.9,8,x,z),ring(h*.25,r*.8,r*.7,8,x+.035,z),ring(h*.7,r*.38,r*.35,8,x-.035,z+.03),ring(h,.018,.019,8,x-.05,z+.04)],lime)});
 make('cave-flowstone','암벽 유석',null,['cave'],({loft,ring})=>{for(let i=0;i<5;i++){const x=(i-2)*.19,r=.12+.04*Math.sin(i*2),z=(i%2)*.14;loft([ring(0,r,.59,8,x,z),ring(.065,r*.92,.56,8,x,z),ring(.18+.025*i,r*.67,.48,8,x+.02,z+.04),ring(.28,r*.20,.31,8,x-.02,z+.09)],i%2?lime:stone)}});
 make('cave-moss','암반 이끼 군락',null,['cave','mountain'],({loft,ring})=>{
  const patches=[[0,0,.27],[-.24,.03,.18],[.28,-.08,.17],[-.15,-.23,.14],[.16,.21,.19],[.42,.10,.09],[-.36,.15,.10]];
  for(const [i,[x,z,w]] of patches.entries()){
   const top=.031+.029*Math.cos(i*1.56)**2;
   loft([ring(0,w,w*.86,10,x,z,.20),ring(top,w*.86,w*.70,10,x+.013,z+.02,.24),ring(top+.014,w*.37,w*.43,10,x-.024,z+.013,.26)],
    i%3?moss:[.23,.29,.112]);
  }
 });
 make('cave-root','천장 뿌리',null,['cave'],({stem})=>{
  for(const [i,x,z,h] of [[0,-.18,.08,1.22],[1,.04,-.10,1.39],[2,.22,.12,.85],[3,-.31,-.12,.69]]){
   const p=[0,.24,.52,.79,1].map(t=>[x+.15*t*Math.sin(t*5+i),h*t,z+.18*t*Math.cos(t*4+i)]);
   stem(p,[.073,.061,.044,.025,.006],dark);
   for(const [j,sign] of [[1,-1],[2,1],[3,-1]]){
    const [x,y,z]=p[j];
    stem([p[j],[x+sign*.13,y+.20,z-.089],[x+sign*.22,y+.47,z+.04]],[.031,.016,.004],wood);
   }
  }
 });
 make('cave-vine','암벽 덩굴',null,['cave'],({loft,ring,stem})=>{
  for(const [i,start,len] of [[0,-.20,1.20],[1,.15,.90],[2,.32,1.04]]){
   const points=Array.from({length:8},(_,j)=>[start+.12*Math.sin(j*.90+i),.036+j*.012,-.55+j*len/7]);
   stem(points,[.034,.026,.023,.019,.016,.012,.009,.004],wood);
   for(const [j,[x,y,z]] of points.entries()){
    const side=j%2?1:-1,dx=side*(.081+.039*Math.sin(j*2+i));
    loft([ring(y-.012,.05,.09,5,x+dx,z+.02,.20),ring(y+.025,.021,.051,5,x+dx*.87,z+.015,0)],j%3?moss:[.22,.29,.126]);
   }
  }
 });
 make('cave-lean-house','암벽 기대 민가','wood',['cave','village'],({box,loft,boxRing})=>{box(0,0,0,2.75,.19,1.82,stone,true);box(0,.19,0,2.48,1.65,1.60,dark,true);for(let i=0;i<8;i++)box(-1.08+i*.31,.2,.83,.27,1.57,.075,wood);box(-.36,.2,.88,.67,1.43,.1,dark);box(.62,.92,.89,.55,.44,.09,dark);box(.62,.99,.95,.46,.30,.02,cream);const a=boxRing(0,1.84,0,2.95,2.10),b=a.map(([x,y,z])=>[x,y+.10+(z<0?.37:.03),z]);loft([a,b],roof);for(let i=0;i<8;i++){const x=-1.23+i*.35;box(x,1.844,1.05,.293,.066,.15,i%3?dark:wood)}});
 make('cave-market','암단 소형 장터 · 차양 장식',null,['cave','village'],({box,loft,boxRing})=>{for(const x of [-1.20,1.20])for(const z of [-.71,.71])box(x,0,z,.14,1.91,.14,wood);box(0,1.84,0,2.66,.13,.12,dark);let a=boxRing(0,1.93,0,2.90,1.89),b=a.map(([x,y,z])=>[x,y+.07+(z<0?.17:0),z]);loft([a,b],[.38,.29,.17]);box(0,.70,.29,2.30,.12,.74,wood);for(const x of [-.92,.92])box(x,0,.29,.15,.70,.52,dark)});
 make('cave-storage-door','저장굴 닫힌 목문','wood',['cave','village'],({box})=>{for(let i=0;i<6;i++)box(-.53+i*.21,0,0,.205,1.69,.14,wood,true);for(const x of [-.73,.73])box(x,0,0,.17,1.86,.29,dark,true);box(0,1.69,0,1.63,.17,.29,dark,true);for(const y of [.38,1.21])box(0,y,.09,1.25,.12,.07,dark);box(.37,.88,.14,.075,.12,.07,iron)});
 make('cave-work-lamp','암벽 걸이 작업등',null,['cave','village'],({box,loft,ring})=>{box(0,0,0,.24,.08,.42,dark);box(0,.12,-.04,.10,.25,.08,iron);box(0,.25,-.13,.25,.22,.12,iron);const rows=[[.02,.01],[.07,.04],[.14,.015],[.17,.001]].map(([y,r])=>ring(y,r,r,7).map(([x,y,z])=>[x,.28+z,-.19-y]));loft(rows,gold,false,true)});
 for(const a of out){const mounts={'cave-stalactite':'ceiling','cave-flowstone':'wall','cave-moss':'any','cave-root':'ceiling','cave-vine':'wall','cave-work-lamp':'wall'};if(mounts[a.id])a.meta.surfaceMount=mounts[a.id];if(a.id==='cave-oil-lamp'||a.id==='cave-candle'||a.id==='cave-work-lamp')a.meta.practicalLight=true;}

 return out;
}
function encodeGLB(a){
 const materials=[{name:'Cave shared matte',pbrMetallicRoughness:{baseColorFactor:[1,1,1,1],metallicFactor:0,roughnessFactor:.87}},{name:'Cave flame',pbrMetallicRoughness:{baseColorFactor:[1,1,1,1],metallicFactor:0,roughnessFactor:.7},emissiveFactor:[1,.48,.1]}];
 const views=[],accessors=[],chunks=[],primitives=[];let offset=0;
 function attr(values,position=false){const raw=new Float32Array(values),bytes=new Uint8Array(raw.buffer);const v=views.push({buffer:0,byteOffset:offset,byteLength:bytes.length,target:34962})-1;offset+=bytes.length;chunks.push(bytes);const a={bufferView:v,componentType:5126,count:values.length/3,type:'VEC3'};if(position){a.min=[0,1,2].map(k=>Math.min(...values.filter((_,i)=>i%3===k)));a.max=[0,1,2].map(k=>Math.max(...values.filter((_,i)=>i%3===k)))}return accessors.push(a)-1}
 for(const [e,material] of [[false,0],[true,1]]){const t=a.tris.filter(x=>x.e===e);if(!t.length)continue;primitives.push({attributes:{POSITION:attr(t.flatMap(x=>x.p.flat()),true),NORMAL:attr(t.flatMap(x=>[...x.n,...x.n,...x.n])),COLOR_0:attr(t.flatMap(x=>[...x.c,...x.c,...x.c]))},material,mode:4})}
 const json=JSON.stringify({asset:{version:'2.0',generator:'HONRO cave kit'},scene:0,scenes:[{nodes:[0]}],nodes:[{mesh:0,name:a.id}],meshes:[{primitives}],materials,buffers:[{byteLength:offset}],bufferViews:views,accessors});
 const jp=(json.length+3)&~3,total=12+8+jp+8+offset,bytes=new Uint8Array(total),d=new DataView(bytes.buffer);d.setUint32(0,0x46546c67,true);d.setUint32(4,2,true);d.setUint32(8,total,true);d.setUint32(12,jp,true);d.setUint32(16,0x4e4f534a,true);for(let i=0;i<jp;i++)bytes[20+i]=i<json.length?json.charCodeAt(i):32;d.setUint32(20+jp,offset,true);d.setUint32(24+jp,0x004e4942,true);let at=28+jp;for(const c of chunks){bytes.set(c,at);at+=c.length}return bytes;
}
function thumbnail(a){const p=v=>[v[0]*.86-v[2]*.5,(-v[1]+.32*v[0]+.55*v[2])*.86,.5*v[0]+.86*v[2]+.4*v[1]];const ts=a.tris.map(t=>({v:t.p.map(p),c:t.c,n:t.n,e:t.e}));const vv=ts.flatMap(t=>t.v),bounds=[0,1].map(k=>[Math.min(...vv.map(v=>v[k])),Math.max(...vv.map(v=>v[k]))]),s=98/Math.max(...bounds.map(b=>b[1]-b[0]));const xy=v=>v.slice(0,2).map((x,k)=>(64+(x-(bounds[k][0]+bounds[k][1])/2)*s).toFixed(1)).join(',');return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><rect width="128" height="128" rx="8" fill="#262d30"/>'+ts.sort((a,b)=>a.v.reduce((s,v)=>s+v[2],0)-b.v.reduce((s,v)=>s+v[2],0)).map(t=>{const l=t.e?1:.58+.42*Math.max(0,t.n[1]*.85+t.n[0]*.25+t.n[2]*.3);const c=t.c.map(x=>Math.round(255*Math.pow(Math.min(1,x*l),.5)));return `<polygon points="${t.v.map(xy).join(' ')}" fill="rgb(${c.join(',')})"/>`}).join('')+'</svg>'}
const root=new URL('../../../topview/assets/world3d/props/',import.meta.url);
mkdirSync(fileURLToPath(new URL('cave-thumbnails/',root)),{recursive:true});
// R2 authors 17 of the existing IDs. The old fallen rock and fungi remain as-is.
const r2=createCaveR2();
const terrainRoot=new URL('../../../topview/assets/terrain/',import.meta.url);
for(const [channel,bytes] of Object.entries(r2.materialMaps('damp_dark_wood')))writeFileSync(new URL('cave-r2-damp-wood-'+channel+'.png',terrainRoot),bytes);
for(const a of buildCaveKit()){
  const next=r2.models[a.id];
  writeFileSync(new URL(a.id+'.glb',root),next?r2.encode(next):encodeGLB(a));
  writeFileSync(new URL('cave-thumbnails/'+a.id+'.svg',root),next?r2.thumbnail(next):thumbnail(a));
}
export {buildCaveKit,encodeGLB,thumbnail};
