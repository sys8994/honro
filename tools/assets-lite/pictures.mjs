import {createRequire} from 'node:module';
const sharp=createRequire(import.meta.url)('sharp');

const linear=Float32Array.from({length:256},(_,i)=>{const c=i/255;return c<=.04045?c/12.92:((c+.055)/1.055)**2.4;});
const encoded=v=>255*(v<=.0031308?v*12.92:1.055*v**(1/2.4)-.055);

/**
 * The next mip level, made as the graphics card makes it: a 2×2 mean, colour in
 * linear light. A picture whose level 0 no camera reaches then draws the same.
 */
export async function halve(bytes,role){
  const {data,info:{width,height,channels}}=await sharp(bytes).raw().toBuffer({resolveWithObject:true});
  const w=width>>1,h=height>>1,out=Buffer.alloc(w*h*channels),color=role==='color';
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)for(let c=0;c<channels;c++){
    const a=(y*2*width+x*2)*channels+c,b=a+width*channels,row=[data[a],data[a+channels],data[b],data[b+channels]];
    out[(y*w+x)*channels+c]=Math.round(color&&c<3?encoded(row.reduce((s,v)=>s+linear[v],0)/4):row.reduce((s,v)=>s+v,0)/4);
  }
  return sharp(out,{raw:{width:w,height:h,channels}}).png({compressionLevel:0}).toBuffer();
}

const quality={color:88,normal:90,data:84};
export const webp=(bytes,role,own)=>sharp(bytes).webp({quality:own??quality[role],alphaQuality:95,smartSubsample:true,effort:6}).toBuffer();
export const sizeOf=async bytes=>{const {width,height}=await sharp(bytes).metadata();return [width,height];};
