#!/usr/bin/env node
// Packs CC0 Poly Haven scans into the REBIRTH ground array.
// <n>a.webp: base colour, brought to one evening-forest palette. <n>b.webp: normal.xy + height.
// node tools/rebirth/ground-textures.cjs <folder with the downloaded scans> [layer,...]
const path=require('path'),fs=require('fs'),sharp=require(path.resolve(__dirname,'../../node_modules/sharp'));
const src=process.argv[2],only=process.argv[3]?.split(',').map(Number),N=1024;
const out=path.resolve(__dirname,'../../topview/assets/rebirth/terrain');
// name, target linear mean, colour variation kept, contrast
const layers=[
 ['forest_leaves_03',[.092,.058,.031],.55,.92],   // 0 needle and leaf litter
 ['leafy_grass',[.066,.074,.029],.75,1.05],       // 1 low turf and moss
 ['rocky_trail',[.150,.106,.070],.55,1.0],        // 2 trodden trail
 ['dirt_floor',[.185,.127,.080],.6,1.25],         // 3 swept yard
 ['rock_face_03',[.148,.140,.128],.42,1.05],      // 4 granite
 ['aerial_rocks_02',[.088,.090,.056],.62,.95],    // 5 mossy rock
 ['river_small_rocks',[.088,.078,.064],.55,1.1],  // 6 wet bank gravel
 ['sparse_grass',[.088,.064,.031],.7,1.15],       // 7 dry grass roots
];
const lin=v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4,enc=v=>{v=Math.max(0,Math.min(1,v));return v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055;};
const L=Float32Array.from({length:256},(_,i)=>lin(i/255));
async function raw(file,channels){return sharp(file).resize(N,N,{kernel:'lanczos3'}).removeAlpha().toColourspace(channels===1?'b-w':'srgb').raw({depth:'uchar'}).toBuffer({resolveWithObject:true});}
(async()=>{await Promise.all(layers.map(async([name,target,keep,contrast],i)=>{
 if(only&&!only.includes(i))return;
 const dir=path.join(src,name),{data:c}=await raw(path.join(dir,'diffuse.jpg'),3),{data:n}=await raw(path.join(dir,'nor_gl.jpg'),3);
 const hs=await sharp(path.join(dir,'displacement.png')).resize(N,N,{kernel:'lanczos3'}).toColourspace('b-w').raw({depth:'ushort'}).toBuffer({resolveWithObject:true});
 const hd=new Uint16Array(hs.data.buffer,hs.data.byteOffset,hs.data.byteLength/2),hc=hs.info.channels;
 const m=[0,0,0];for(let k=0;k<N*N;k++)for(let j=0;j<3;j++)m[j]+=L[c[k*3+j]];m.forEach((v,j)=>m[j]=v/N/N);
 const ml=m[0]*.2126+m[1]*.7152+m[2]*.0722;
 // Remove slow brightness drift so tiles do not read as a grid from above.
 const small=await sharp(path.join(dir,'diffuse.jpg')).resize(N,N).greyscale().blur(90).raw().toBuffer();
 let sm=0;for(const v of small)sm+=L[v];sm/=N*N;
 const a=Buffer.alloc(N*N*3),b=Buffer.alloc(N*N*3);
 const sorted=Uint16Array.from({length:65536},(_,k)=>hd[((k*16)%(N*N))*hc]).sort(),lo=sorted[650],hi=sorted[64880];
 const sc=small.length/(N*N);
 for(let k=0;k<N*N;k++){
  const r=L[c[k*3]],g=L[c[k*3+1]],bl=L[c[k*3+2]],l=r*.2126+g*.7152+bl*.0722,even=(sm/Math.max(.004,L[small[k*sc]]))**.75,rel=(l*even/ml)**contrast;
  [r/m[0],g/m[1],bl/m[2]].forEach((v,j)=>{const own=v*ml/l;a[k*3+j]=255*enc(target[j]*rel*(1+(own-1)*keep));});
  b[k*3]=n[k*3];b[k*3+1]=n[k*3+1];b[k*3+2]=255*Math.max(0,Math.min(1,(hd[k*hc]-lo)/(hi-lo)));
 }
 const opt={raw:{width:N,height:N,channels:3}};
 const [x,y]=await Promise.all([sharp(a,opt).webp({quality:84,smartSubsample:true,effort:5}).toFile(path.join(out,i+'a.webp')),
  sharp(b,opt).webp({quality:88,smartSubsample:true,effort:5}).toFile(path.join(out,i+'b.webp'))]);
 console.log(i,name,(x.size/1024|0)+'k',(y.size/1024|0)+'k');
}));})();
