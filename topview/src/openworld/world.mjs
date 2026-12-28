// The one great map of act 1, as the page receives it: bytes made by the map tool
// (editable/cte/act1-world/bake.mjs), opened a slice at a time.
import {decodeWorldSteps} from './codec.mjs';
import {worldLand} from './land.mjs';
import {gently} from '../steps.mjs';

export const WORLD_STAGE=11;
const folder=new URL('../../data/openworld/',import.meta.url);

async function bytes(progress){
  const list=await fetch(new URL('act1-world.json',folder)).then(r=>{if(!r.ok)throw Error('월드 목록을 읽지 못했습니다.');return r.json();});
  let done=0;
  const part=async i=>{
    const response=await fetch(new URL(`act1-world.${i}.bin?${list.revision}`,folder));
    if(!response.ok)throw Error(`월드를 읽지 못했습니다: ${i+1}/${list.parts} (HTTP ${response.status})`);
    // Told as it comes in: this is the one long wait of the whole journey.
    const counted=response.body.pipeThrough(new TransformStream({transform(chunk,out){done+=chunk.length;progress?.(done,list.bytes);out.enqueue(chunk);}}));
    return new Response(counted).blob();
  };
  const whole=new Blob(await Promise.all(Array.from({length:list.parts},(_,i)=>part(i))));
  return new Uint8Array(await new Response(whole.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
}
function directions(packed){
  const out=new Float32Array(packed.length/2*3);
  for(let i=0,k=0;k<packed.length;i+=3,k+=2){
    let u=packed[k]/127.5-1,v=packed[k+1]/127.5-1;const y=1-Math.abs(u)-Math.abs(v);
    if(y<0)[u,v]=[(1-Math.abs(v))*(u<0?-1:1),(1-Math.abs(u))*(v<0?-1:1)];
    const l=Math.hypot(u,y,v)||1;out[i]=u/l;out[i+1]=y/l;out[i+2]=v/l;
  }
  return out;
}
async function picture(name){
  const response=await fetch(new URL(name,folder));
  if(!response.ok)throw Error('월드의 땅 그림을 읽지 못했습니다: '+name);
  const image=await createImageBitmap(await response.blob(),{premultiplyAlpha:'none',colorSpaceConversion:'none'});
  const canvas=new OffscreenCanvas(image.width,image.height),context=canvas.getContext('2d',{willReadFrequently:true});
  context.drawImage(image,0,0);image.close();
  return context.getImageData(0,0,canvas.width,canvas.height);
}

// The scenes of the chapters read where their own people and posts stood.
async function chapters(){
  const ids=['s02','s03','s04','s05','s06','s07','s08','s09'];
  return Object.fromEntries(await Promise.all(ids.map(async id=>[id,await fetch(new URL(`../../editable/cte/act1-${id.slice(1)}/campaign.json`,import.meta.url)).then(r=>r.json())])));
}

/** @returns the packet of the world with its ground already worked out. */
export async function openWorld(progress){
  const [raw,colour,shade,scenes]=await Promise.all([bytes(progress),picture('ground-a.webp'),picture('ground-b.webp'),chapters()]);
  const packet=await gently(decodeWorldSteps(raw));
  packet.campaign={...packet.campaign,scenes};
  const mask=new Uint8Array(colour.data.buffer),dark=shade.data;
  for(let i=0;i<mask.length;i+=4)mask[i+3]=dark[i];
  const {nx,raw:steps,road}=packet.ground,height=new Float32Array(steps.length),ways=new Float32Array(road.length);
  for(let i=0,z=0;i<steps.length;i++){z=i%nx?z+steps[i]:steps[i];height[i]=z/1000;ways[i]=road[i]/100;}
  const {normals:ground}=packet.finish.ground,{normals:steep}=packet.finish.steep;
  packet.finish.ground.normals=directions(ground);
  packet.finish.steep.normals=directions(steep);
  packet.land=worldLand({raw:height,road:ways,mask});
  delete packet.ground;
  return packet;
}
