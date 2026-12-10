// ENV-A2 R2: finish the existing cave kit, with the actual Act 1 PBR sources.
// Does not rewrite catalog, physical hulls, part contracts, HMAP or runtime IDs.
// node experiments/environment-3d/scripts/env-a2-r2-finish.mjs [--acquire]
import {readFileSync,writeFileSync,mkdirSync,existsSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {createHash} from 'node:crypto';
import sharp from 'sharp';
import {encode} from './env-a2-model.mjs';
import {caveFacilities} from './env-a2-facilities.mjs';
import {temple,buddha,bell} from './env-a2-landmarks.mjs';
// Existing P2 generator owns the 19 natural/living props; its top-level writes are intentional.
import {writeCaveKitBase} from './cave-kit.mjs';
writeCaveKitBase();
const root=resolve(import.meta.dirname,'../../..');
const lib=resolve(root,'topview/assets/world3d/props');
const materialDir=resolve(root,'topview/assets/world3d/materials');
const srcdir=resolve(root,'experiments/environment-3d/assets/textures/cave-r2-sources');
const terrainDir=resolve(root,'topview/assets/terrain');
const materialOut=resolve(materialDir,'cave-r2');
mkdirSync(srcdir,{recursive:true});mkdirSync(materialOut,{recursive:true});
const sha=b=>createHash('sha256').update(b).digest('hex');
const sourceLog={};
const clamp=(v,a=0,b=255)=>Math.max(a,Math.min(b,v));
const mix=(a,b,t)=>a+(b-a)*t;
const rgb=(r,g,b)=>[r,g,b];
const luminance=(a,i)=>.2126*a[i]+.7152*a[i+1]+.0722*a[i+2];
const N=512;
async function pixels(buffer,n=N){
 return sharp(buffer).resize(n,n,{fit:'fill'}).removeAlpha().toColourspace('srgb').raw().toBuffer();
}
async function png(a,n=N){return sharp(a,{raw:{width:n,height:n,channels:3}}).png({compressionLevel:7}).toBuffer()}
async function jpg(a,n=N){return sharp(a,{raw:{width:n,height:n,channels:3}}).jpeg({quality:90,chromaSubsampling:'4:4:4'}).toBuffer()}
function getGLB(buf){
 const len=buf.readUInt32LE(12);
 return {j:JSON.parse(buf.toString('utf8',20,20+len)),bin:buf.subarray(28+len)};
}
const srcs={
 wood:{id:'rough_wood',color:'diff',normal:'nor_gl',rough:'rough'},
 iron:{id:'metal_plate_02',color:'diff',normal:'nor_gl',rough:'rough'},
 cloth:{id:'book_pattern',color:'col1',normal:'nor_gl',rough:'rough'}
};
// Acquisition is explicit. Rebuilds read retained source derivatives and their manifest.
let prior={};try{prior=JSON.parse(readFileSync(resolve(srcdir,'sources.json'),'utf8'))}catch{}
async function acquire(name,spec){
 const found={};
 const tasks=await Promise.allSettled(['color','normal','rough'].map(async ch=>{
   const file=resolve(srcdir,name+'-'+ch+'.png');
   if(existsSync(file)&&prior[name]?.[ch]){
     const bytes=readFileSync(file);
     if(sha(bytes)!==prior[name][ch].derivativeSha256)throw Error('source derivative checksum '+name+'/'+ch);
     return [ch,bytes,prior[name][ch]];
   }
   if(!process.argv.includes('--acquire'))throw Error('not acquired');
   const fmt=ch==='normal'?'png':'jpg';
   let url='https://dl.polyhaven.org/file/ph-assets/Textures/'+fmt+'/1k/'+spec.id+'/'+spec.id+'_'+spec[ch]+'_1k.'+fmt;
   let response=await fetch(url,{signal:AbortSignal.timeout(18000)});
   if(!response.ok){
     const data=await fetch('https://api.polyhaven.com/files/'+spec.id,{signal:AbortSignal.timeout(12000)}).then(r=>{if(!r.ok)throw Error('metadata '+r.status);return r.json()});
     const entry=Object.entries(data).find(([key])=>key.toLowerCase()===spec[ch].toLowerCase())?.[1]?.['1k'];
     const obj=entry?.[fmt]??entry?.jpg??entry?.png;
     if(!obj?.url)throw Error('no 1k channel '+name+'/'+ch);
     url=obj.url;response=await fetch(url,{signal:AbortSignal.timeout(18000)});
   }
   if(!response.ok)throw Error('HTTP '+response.status+' '+url);
   const original=Buffer.from(await response.arrayBuffer());
   const bytes=await png(await pixels(original));
   writeFileSync(file,bytes);
   return [ch,bytes,{source:'https://polyhaven.com/a/'+spec.id,license:'CC0-1.0',url,originalSha256:sha(original),derivativeSha256:sha(bytes),resolution:N}];
 }));
 const log={};
 for(const t of tasks)if(t.status==='fulfilled'){
   const [ch,b,meta]=t.value;found[ch]=await pixels(b);log[ch]=meta;
 }else console.log('R2 source fallback '+name+': '+t.reason.message);
 sourceLog[name]=log;
 return found;
}
const [photoWood,photoIron,photoCloth]=await Promise.all(Object.entries(srcs).map(([k,v])=>acquire(k,v)));
const existing=async(name,ch)=>pixels(readFileSync(resolve(materialDir,'cc0-'+name+'-'+ch+'.webp')));
const granite={color:await existing('granite','color'),normal:await existing('granite','normal'),rough:await existing('granite','rough')};
const moss={color:await existing('moss','color'),normal:await existing('moss','normal'),rough:await existing('moss','rough')};
const wet={color:await existing('wet','color'),normal:await existing('wet','normal'),rough:await existing('wet','rough')};
const deck=await pixels(readFileSync(resolve(terrainDir,'deck-grain.webp')));
const structure=getGLB(readFileSync(resolve(lib,'structures.glb')));
const atlasImage=structure.j.images.find(x=>x.name==='HONRO structure colours');
const av=structure.j.bufferViews[atlasImage.bufferView];
const atlas=structure.bin.subarray(av.byteOffset??0,(av.byteOffset??0)+av.byteLength);
const atlas384=await sharp(atlas).resize(384,512,{fit:'fill'}).png().toBuffer();
const atlasTile=async(x,y)=>pixels(await sharp(atlas384).extract({left:128*x+5,top:128*y+5,width:118,height:118}).png().toBuffer());
const woodTile=await atlasTile(0,3),ironTile=await atlasTile(0,1),clothTile=await atlasTile(2,2);
sourceLog.existing={granite:'topview/assets/world3d/materials/cc0-granite-{color,normal,rough}.webp; Rock 01, Poly Haven, CC0; existing provenance experiments/world-3d/m15b-local/materials/sources.json',wet:'cc0-wet-*; Brown Mud Rocks 01, Poly Haven, CC0',moss:'cc0-moss-*; Ground037, ambientCG, CC0',wood:'topview/assets/terrain/deck-grain.webp + structures.glb HONRO structure colours, original Act 1 atlas',iron:'structures.glb iron cell, original',cloth:'structures.glb ochre cell, original'};
writeFileSync(resolve(srcdir,'sources.json'),JSON.stringify(sourceLog,null,2)+'\n');
const defs={
 damp_dark_wood:{kind:'wood',base:[81,68,55],rough:.76,metal:0,scale:.6},
 smoked_old_wood:{kind:'wood',base:[65,57,49],rough:.87,metal:0,scale:.5},
 patched_aged_wood:{kind:'wood',base:[110,94,77],rough:.81,metal:0,scale:.55},
 wet_cave_stone:{kind:'stone',base:[106,109,108],rough:.72,metal:0,scale:.62},
 weathered_carved_stone:{kind:'stone',base:[113,114,108],rough:.83,metal:0,scale:.60},
 soot_stained_stone:{kind:'stone',base:[76,82,82],rough:.86,metal:0,scale:.48},
 faded_cloth:{kind:'cloth',base:[116,99,76],rough:.92,metal:0,scale:.28},
 oxidized_metal:{kind:'iron',base:[94,101,91],rough:.75,metal:.45,scale:.3},
 oxidized_bronze:{kind:'bronze',base:[104,95,82],rough:.68,metal:.52,scale:.88},
 dirty_ceramic:{kind:'clay',base:[112,77,53],rough:.69,metal:0,scale:.20},
 cave_moss_surface:{kind:'moss',base:[65,82,46],rough:.94,metal:0,scale:.38},
 wax_old:{kind:'wax',base:[156,143,109],rough:.79,metal:0,scale:.12}
};
const texFor={wood:photoWood.color??deck,iron:photoIron.color??ironTile,bronze:photoIron.color??ironTile,cloth:photoCloth.color??clothTile,stone:granite.color,moss:moss.color,clay:wet.color,wax:granite.color};
const mean=a=>{let s=0;for(let i=0;i<a.length;i+=3)s+=luminance(a,i);return s/(a.length/3)||1};
const means=Object.fromEntries(Object.entries(texFor).map(([k,v])=>[k,mean(v)]));
const meanGranite=mean(granite.color),woodMean=mean(woodTile);
const rawIndex=(x,y)=>(((y+N)%N)*N+((x+N)%N))*3;
const maps={};
for(const [name,d] of Object.entries(defs)){
 let albedo=Buffer.alloc(N*N*3),normal=Buffer.alloc(N*N*3),mr=Buffer.alloc(N*N*3);
 let src=texFor[d.kind],nm=d.kind==='stone'?granite.normal:d.kind==='moss'?moss.normal:d.kind==='wood'?photoWood.normal:['iron','bronze'].includes(d.kind)?photoIron.normal:d.kind==='cloth'?photoCloth.normal:wet.normal;
 let rough=d.kind==='stone'?granite.rough:d.kind==='moss'?moss.rough:d.kind==='wood'?photoWood.rough:['iron','bronze'].includes(d.kind)?photoIron.rough:d.kind==='cloth'?photoCloth.rough:wet.rough;
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
   let i=rawIndex(x,y),u=x/N,v=y/N,l=luminance(src,i)/means[d.kind],grain=luminance(granite.color,i)/meanGranite;
   // Broad water tracks/oxide are material-specific, layered over real image evidence.
   const runoff=Math.pow(.5+.5*Math.sin(u*31+Math.sin(v*4)*1.7),7)*(.35+.65*Math.pow(.5+.5*Math.sin(v*9+u*5),2));
   const worn=.5+.5*Math.sin(u*7.2+Math.cos(v*12.1))*Math.cos(v*6.1-u*8.6);
   const patina=Math.max(0,Math.min(1,(grain-.64)*1.25))*(.38+.62*worn);
   let shade=.72+.28*l, tint=d.base, roughness=d.rough, metal=d.metal;
   if(d.kind==='wood'){
      let a=luminance(woodTile,i)/woodMean;shade=.55+.38*l+.12*a-.15*runoff-.10*worn;
      roughness+=.12*(worn-.5)-.11*runoff;
   }else if(d.kind==='stone'){
      shade=.55+.45*l-.13*runoff+.09*patina;
      if(name==='wet_cave_stone'){shade-=.08*worn;roughness-=.17*runoff}
      if(name==='weathered_carved_stone')tint=d.base.map((c,k)=>c+(k===0?14:k===1?10:2)*patina);
   }else if(d.kind==='bronze'){
      const oxide=clamp(.07+.52*patina+.37*runoff+.14*(1-worn),.05,.98);
      // Warm surviving bronze, near-neutral black oxide and restrained blue-green mineral deposit.
      const deposit=Math.pow(oxide,2.1);tint=[mix(mix(136,59,oxide),67,deposit),mix(mix(106,61,oxide),94,deposit),mix(mix(76,58,oxide),91,deposit)];
      shade=.50+.50*l;metal=.72-.53*oxide;roughness=.49+.40*oxide;
   }else if(d.kind==='iron'){shade=.56+.40*l-.12*runoff;roughness+=.10*worn;metal=.40-.15*worn}
   else if(d.kind==='cloth'){
      const weave=photoCloth.color?1:(.89+.055*Math.cos(x*.8)+.055*Math.cos(y*.91));
      shade=(.68+.31*l-.18*worn)*weave;roughness=.95;
   }else if(d.kind==='clay'){
      const thrown=.94+.06*Math.sin(v*136+Math.sin(u*6)*.6);
      shade=(.75+.20*grain-.18*runoff-.11*worn)*thrown;roughness+=.12*worn-.08*runoff;
   }else if(d.kind==='moss'){shade=.56+.48*l;roughness=.96}
   else if(d.kind==='wax'){shade=.87+.11*grain;roughness=.80}
   for(let k=0;k<3;k++){
     // Keep a bounded fraction of the scanned RGB variation, not only the monochrome intensity.
     const sourceTint=clamp(src[i+k]/Math.max(8,luminance(src,i)),.72,1.28);
     const chroma=['stone','wood','moss','cloth'].includes(d.kind)?.30:.10;
     albedo[i+k]=Math.round(clamp(tint[k]*shade*mix(1,sourceTint,chroma)));
   }
   // Use real OpenGL normal channels when available; gradient from the actual deck/atlas is fallback.
   let dx,dy;
   if(nm){dx=(nm[i]/255*2-1);dy=(nm[i+1]/255*2-1)}
   else{
      dx=(luminance(src,rawIndex(x-1,y))-luminance(src,rawIndex(x+1,y)))/100;
      dy=(luminance(src,rawIndex(x,y+1))-luminance(src,rawIndex(x,y-1)))/100;
   }
   let strength=d.kind==='clay'?.19:d.kind==='wax'?.10:d.kind==='bronze'?.27:d.kind==='cloth'?.55:.75;
   if(d.kind==='clay')dy=dy*.4+.11*Math.cos(v*136);
   if(d.kind==='cloth'&&!photoCloth.normal){dx+=.14*Math.sin(x*.8);dy+=.14*Math.sin(y*.91)}
   dx*=strength;dy*=strength;let len=Math.hypot(dx,dy,1);
   normal[i]=Math.round((.5+.5*dx/len)*255);normal[i+1]=Math.round((.5+.5*dy/len)*255);normal[i+2]=Math.round((.5+.5/len)*255);
   if(rough)roughness=mix(roughness,luminance(rough,i)/255,.28);
   mr[i]=255;mr[i+1]=Math.round(clamp(roughness,.24,.98)*255);mr[i+2]=Math.round(clamp(metal,0,1)*255);
 }
 const a={color:await png(albedo),normal:await png(normal),mr:await png(mr),embeddedColor:await jpg(albedo)};
 maps[name]=a;
 for(const ch of ['color','normal','mr'])writeFileSync(resolve(materialOut,name+'-'+ch+'.png'),a[ch]);
}
// Derived maps above are shared sources, not 34 ad hoc palettes.
// Reuse the actual Act 1 deck-grain surface for broad plank seams; use the shared photo-based
// grain at finer scale and preserve the CTE deck's exact geometric top/support.
const plankColor=await pixels(maps.damp_dark_wood.color),plankNormal=await pixels(maps.damp_dark_wood.normal),plankMR=await pixels(maps.damp_dark_wood.mr);
const deckMean=mean(deck);
for(let y=0;y<N;y++)for(let x=0;x<N;x++){
 const i=(y*N+x)*3,phase=(y/N*3)%1, seam=Math.exp(-Math.pow(Math.min(phase,1-phase)/.025,2));
 const tone=(.80+.20*luminance(deck,i)/deckMean)*(1-.47*seam);
 for(let c=0;c<3;c++)plankColor[i+c]=Math.round(clamp(plankColor[i+c]*tone));
 plankNormal[i+1]=Math.round(clamp(plankNormal[i+1]+34*seam*Math.sign(phase-.5)));
}
for(const [ch,raw] of Object.entries({color:plankColor,normal:plankNormal,mr:plankMR}))writeFileSync(resolve(terrainDir,'cave-r2-deck-wood-'+ch+'.png'),await png(raw));
for(const [stem,m] of [['damp-wood','damp_dark_wood'],['weathered-stone','weathered_carved_stone']]){
 for(const ch of ['color','normal','mr'])writeFileSync(resolve(terrainDir,'cave-r2-'+stem+'-'+ch+'.png'),maps[m][ch]);
}
function choose(id,part,name){
 if(name==='Cave flame'||name==='flame')return 'flame';
 if(defs[name])return id==='cave-candle'&&name==='faded_cloth'?'wax_old':name;
 if(name==='Cave shared matte')return id==='cave-fungi'?'dirty_ceramic':'wet_cave_stone';
 if(name==='wood')return /roof|frame|hoist|braces|suspension/.test(part)?'smoked_old_wood':'damp_dark_wood';
 if(name==='bronze')return 'oxidized_bronze';
 if(name==='iron')return 'oxidized_metal';
 if(name==='damp')return 'wet_cave_stone';
 if(name==='stone')return /roof/.test(part)?'soot_stained_stone':/cliff|anchor|bearing/.test(part)?'wet_cave_stone':'weathered_carved_stone';
 throw Error('unknown material '+id+' '+part+' '+name);
}
function finishGLB(id,buf){
 const {j,bin}=getGLB(buf);
 const newViews=[],chunks=[],remap=new Map(),oldViews=j.bufferViews;let offset=0;
 const append=(b,other={})=>{
   let at=newViews.push({buffer:0,byteOffset:offset,byteLength:b.length,...other})-1;
   chunks.push(b);offset+=b.length;
   let padding=(4-offset%4)%4;if(padding){chunks.push(Buffer.alloc(padding));offset+=padding}return at;
 };
 function get(a){
   const v=oldViews[a.bufferView];return new Float32Array(bin.buffer,bin.byteOffset+(v.byteOffset??0)+(a.byteOffset??0),a.count*(a.type==='VEC2'?2:3));
 }
 // Preserve all accessors, including exact original indices and positions. Drop superseded 96px map buffers.
 for(const a of j.accessors){
   const n=a.bufferView;if(!remap.has(n)){const v=oldViews[n];remap.set(n,append(bin.subarray(v.byteOffset??0,(v.byteOffset??0)+v.byteLength),v.target?{target:v.target}:{}))}
   a.bufferView=remap.get(n);
 }
 const materials=[],images=[],textures=[],materialIds=new Map();
 const tex=(m,ch)=>{
   const b=ch==='color'?maps[m].embeddedColor:maps[m][ch],view=append(b);
   const i=images.push({bufferView:view,mimeType:ch==='color'?'image/jpeg':'image/png',name:'HONRO R2 '+m+' '+ch})-1;
   return textures.push({source:i,sampler:0})-1;
 };
 const mat=(m)=>{
   if(materialIds.has(m))return materialIds.get(m);
   const d=defs[m];
   const obj=m==='flame'?{name:m,pbrMetallicRoughness:{baseColorFactor:[1,.42,.06,1],metallicFactor:0,roughnessFactor:.7},emissiveFactor:[1,.42,.06]}:
      {name:m,pbrMetallicRoughness:{baseColorFactor:[1,1,1,1],baseColorTexture:{index:tex(m,'color')},metallicRoughnessTexture:{index:tex(m,'mr')},metallicFactor:1,roughnessFactor:1},normalTexture:{index:tex(m,'normal'),scale:.72},doubleSided:m==='faded_cloth'||m==='cave_moss_surface'};
   const n=materials.push(obj)-1;materialIds.set(m,n);return n;
 };
 for(const node of j.nodes){
   if(node.mesh===undefined)continue;
   for(const p of j.meshes[node.mesh].primitives){
     const old=j.materials[p.material]?.name??'stone',m=choose(id,node.name??'',old);
     p.material=mat(m);
     // Existing R2 UV maps are authored per board/lathe; use those for the 17 meshes.
     // P3 has no UV; project at physical scale using face normals and cylindrical bell/relief surfaces.
     const pa=j.accessors[p.attributes.POSITION],na=j.accessors[p.attributes.NORMAL],ca=p.attributes.COLOR_0===undefined?null:j.accessors[p.attributes.COLOR_0];
     const po=oldViews.find((v,i)=>remap.get(i)===pa.bufferView),no=oldViews.find((v,i)=>remap.get(i)===na.bufferView);
     const pos=new Float32Array(bin.buffer,bin.byteOffset+(po.byteOffset??0)+(pa.byteOffset??0),pa.count*3);
     const nor=new Float32Array(bin.buffer,bin.byteOffset+(no.byteOffset??0)+(na.byteOffset??0),na.count*3);
     let cols=null;
     if(ca){const cv=oldViews.find((v,i)=>remap.get(i)===ca.bufferView);cols=new Float32Array(bin.buffer,bin.byteOffset+(cv.byteOffset??0)+(ca.byteOffset??0),ca.count*3)}
     if(m!=='flame'){
       let uv=null;if(p.attributes.TEXCOORD_0!==undefined){
         const a=j.accessors[p.attributes.TEXCOORD_0],v=oldViews.find((v,i)=>remap.get(i)===a.bufferView);
         uv=new Float32Array(bin.buffer,bin.byteOffset+(v.byteOffset??0)+(a.byteOffset??0),a.count*2);
       }
       if(!uv){
         uv=new Float32Array(pa.count*2);
         const k=1/defs[m].scale;
         for(let i=0;i<pa.count;i++){
           const x=pos[i*3],y=pos[i*3+1],z=pos[i*3+2],nx=Math.abs(nor[i*3]),ny=Math.abs(nor[i*3+1]),nz=Math.abs(nor[i*3+2]);
           let u,v;
           // Stone/metal with smooth curved bodies: physical-scale planar faces or cylindrical mapping.
           // The latter uses periodic longitude for the bell's broad casting surface.
           if(id.startsWith('cave-mukjong')&&/bell-body|casting-bands/.test(node.name)){u=Math.atan2(z,x)/(2*Math.PI)*12;v=y*k}
           else if(ny>.72){u=x*k;v=z*k}
           else if(nx>nz){u=z*k;v=y*k}
           else{u=x*k;v=y*k}
           uv[i*2]=u;uv[i*2+1]=v;
         }
         p.attributes.TEXCOORD_0=j.accessors.push({bufferView:append(Buffer.from(uv.buffer),{target:34962}),componentType:5126,count:pa.count,type:'VEC2'})-1;
       }
       // Retain local vertex shading as *relative* weathering, not multiply an already dark linear palette twice.
       let color=new Float32Array(pa.count*3);
       const oldMean=cols?Array.from({length:pa.count},(_,i)=>.2126*cols[i*3]+.7152*cols[i*3+1]+.0722*cols[i*3+2]).reduce((a,b)=>a+b,0)/pa.count:1;
       for(let i=0;i<pa.count;i++){
         const x=pos[i*3],y=pos[i*3+1]+(node.translation?.[1]??0),z=pos[i*3+2];
         const oldL=cols?(.2126*cols[i*3]+.7152*cols[i*3+1]+.0722*cols[i*3+2]):oldMean;
         let tone=clamp(.88+.32*(oldL/Math.max(.035,oldMean)-1),.52,1);
         // Contact dirt at the base, sheltered blackening under eaves and light mineral tracks on relief.
         if(y<.22)tone*=.79+.20*Math.max(0,y/.22);
         if(id==='cave-relief-buddha')tone*=.77+.20*Math.cos(x*1.7+z*.9)*Math.cos(y*.42);
         if(id==='cave-fungi'&&cols)tone=oldL>oldMean?1:.72;
         if(m==='oxidized_bronze'){
           // Casting-scale irregular patina breaks up the giant surface; no per-frame shader or geometry cost.
           const broad=.5+.5*Math.sin(x*.79+z*.49+Math.sin(y*.72))*Math.cos(y*.46-z*.91);
           const streak=Math.pow(.5+.5*Math.sin(Math.atan2(z,x)*13.0+Math.sin(y*.35)*1.8),5);
           const a=clamp(.12+.54*broad+.27*streak,0,1);
           const v=[mix(1,.57,a),mix(.93,.76,a),mix(.80,.77,a)];
           for(let q=0;q<3;q++)color[i*3+q]=clamp(tone*v[q],.34,1);
         }else for(let q=0;q<3;q++)color[i*3+q]=clamp(tone,.48,1);
       }
       p.attributes.COLOR_0=j.accessors.push({bufferView:append(Buffer.from(color.buffer),{target:34962}),componentType:5126,count:pa.count,type:'VEC3'})-1;
     }
   }
 }
 j.asset.generator='HONRO ENV-A2 R2 photo-source PBR';j.bufferViews=newViews;j.buffers=[{byteLength:offset}];j.materials=materials;j.images=images;j.textures=textures;j.samplers=[{magFilter:9729,minFilter:9987,wrapS:10497,wrapT:10497}];
 const json=Buffer.from(JSON.stringify(j)),l=(json.length+3)&~3,h=Buffer.alloc(20),tail=Buffer.alloc(8);
 h.writeUInt32LE(0x46546c67,0);h.writeUInt32LE(2,4);h.writeUInt32LE(28+l+offset,8);h.writeUInt32LE(l,12);h.writeUInt32LE(0x4e4f534a,16);tail.writeUInt32LE(offset,0);tail.writeUInt32LE(0x004e4942,4);
 return Buffer.concat([h,json,Buffer.alloc(l-json.length,32),tail,...chunks]);
}
const p3=[...caveFacilities(),temple(),buddha(),bell('cave-mukjong-hung','묵종 · 매달림',true),bell('cave-mukjong-seated','묵종 · 석좌 안착',false)];
const catalog=JSON.parse(readFileSync(resolve(root,'topview/editable/terrain/doodads.json'),'utf8'));
const ids=Object.keys(catalog).filter(x=>x.startsWith('cave-'));
if(ids.length!==34)throw Error('expected 34 cave objects, got '+ids.length);
const p3ById=new Map(p3.map(x=>[x.id,x]));
const receipt=[];
for(const id of ids){
 const p3Asset=p3ById.get(id);
 const bytes=finishGLB(id,p3Asset?encode(p3Asset):readFileSync(resolve(lib,id+'.glb')));
 writeFileSync(resolve(lib,id+'.glb'),bytes);
 const {j}=getGLB(bytes);
 receipt.push({id,bytes:bytes.length,sha256:sha(bytes),materials:j.materials.map(m=>m.name),parts:j.nodes.map(n=>({name:n.name,pivot:n.translation??[0,0,0]})),triangles:j.meshes.flatMap(m=>m.primitives).reduce((s,p)=>s+(p.indices===undefined?j.accessors[p.attributes.POSITION].count:j.accessors[p.indices].count)/3,0)});
}
writeFileSync(resolve(import.meta.dirname,'cave-r2-inventory.json'),JSON.stringify({baseline:'df6c3235d526b94c03855f148dd9b1b3d8caaa3a',materialSources:'../assets/textures/cave-r2-sources/sources.json',mapResolution:N,materials:Object.keys(defs),models:receipt},null,2)+'\n');
console.log('R2 generated '+receipt.length+' GLBs, '+Object.keys(defs).length+' shared 512px PBR sets; '+receipt.reduce((s,x)=>s+x.bytes,0)+' bytes.');
