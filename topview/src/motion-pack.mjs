import {THREE} from '../characters/world-api.mjs';

// A hero's motion ships beside its model as `<kind>.motion.bin`:
// [u32 JSON byte length][JSON][float32 data]. The pack is the hero's whole
// clip set as the game plays it; the animations inside the GLB are the
// retarget source it was authored from and are not played. It is written by
// tools/character-pipeline/motion-p0/bake.mjs.
//
// JSON: {version:1, kind, source:{glbSha256}, clips:[{name, duration,
//   tracks:[[node, 'position'|'quaternion'|'scale', time offset, key count, value offset]]}]}
// Offsets count floats from the start of the data block.
const widths={position:3,scale:3,quaternion:4};

export function readMotionPack(buffer){
  const view=new DataView(buffer),length=view.getUint32(0,true);
  const header=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,4,length)));
  if(header.version!==1)throw Error('Unknown motion pack version '+header.version);
  const start=4+length,data=new Float32Array(buffer.slice(start,start+Math.floor((buffer.byteLength-start)/4)*4));
  const clips=header.clips.map(({name,duration,tracks})=>new THREE.AnimationClip(name,duration,tracks.map(([node,path,at,count,values])=>{
    const Track=path==='quaternion'?THREE.QuaternionKeyframeTrack:THREE.VectorKeyframeTrack;
    return new Track(`${node}.${path}`,data.subarray(at,at+count),data.subarray(values,values+count*widths[path]));
  })));
  return {kind:header.kind,source:header.source,clips};
}

// The model plays the pack's clips; a clip the pack does not hold is dropped.
// Shared by combat, rest and editor. A stale pair must not silently
// animate a different skeleton or use the wrong contact clock.
export function checkMotionSource(pack,kind,asset){
  const durations=asset.motion.clips;
  if(pack.kind!==kind||pack.source?.glbSha256!==asset.glbSha256||
    pack.clips.length!==Object.keys(durations).length||
    new Set(pack.clips.map(c=>c.name)).size!==pack.clips.length||
    pack.clips.some(c=>durations[c.name]!==c.duration))
    throw Error('Incompatible motion pack for '+kind);
  return pack;
}

export function applyMotionPack(model,pack){
  model.animations=pack.clips;
  model.clips=new Map(pack.clips.map(clip=>[clip.name,clip]));
  return model;
}

export function writeMotionPack(kind,source,clips){
  const floats=[],seen=new Map();
  let size=0;
  const put=array=>{
    const key=Array.from(array).join(',');
    if(seen.has(key))return seen.get(key);
    const at=size;seen.set(key,at);floats.push(array);size+=array.length;
    return at;
  };
  const header={version:1,kind,source,clips:clips.map(clip=>({name:clip.name,duration:clip.duration,tracks:clip.tracks.map(track=>{
    const dot=track.name.lastIndexOf('.'),path=track.name.slice(dot+1);
    if(!widths[path]||track.values.length!==track.times.length*widths[path])throw Error('Unsupported track '+track.name);
    return [track.name.slice(0,dot),path,put(track.times),track.times.length,put(track.values)];
  })}))};
  let json=new TextEncoder().encode(JSON.stringify(header));
  // Float data starts on a 4-byte boundary.
  const pad=(4-(4+json.length)%4)%4;
  if(pad)json=new TextEncoder().encode(JSON.stringify(header)+' '.repeat(pad));
  const out=new Uint8Array(4+json.length+size*4);
  new DataView(out.buffer).setUint32(0,json.length,true);
  out.set(json,4);
  const data=new Float32Array(size);let at=0;
  for(const array of floats){data.set(array,at);at+=array.length;}
  out.set(new Uint8Array(data.buffer),4+json.length);
  return out;
}
