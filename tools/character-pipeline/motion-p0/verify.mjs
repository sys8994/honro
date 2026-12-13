// The game launches projectiles and judges sword contact from the sockets
// recorded in the manifest. This reports how far the motion pack's sockets
// sit from those records at each cast or contact phase.
//   node tools/character-pipeline/motion-p0/verify.mjs [--source]
// --source measures the GLB's own clips instead (the state before the pack).
import {THREE} from '../../../topview/characters/world-api.mjs';
import {loadActor,manifest} from '../../motion-audit/clips.mjs';
import {poser} from './compose.mjs';

export async function socketDrift(kind,{motion=true}={}){
  const sockets=manifest[kind].geometry?.sockets,rows=[];
  if(!sockets)return rows;
  const model=await loadActor(kind,{motion}),rig=model.scene;
  const at=name=>rig.getObjectByName(name).getWorldPosition(new THREE.Vector3());
  const gap=(name,want)=>at(name).distanceTo(new THREE.Vector3().fromArray(want));
  const pose=(clip,phase,read)=>{const p=poser(rig,model.clips.get(clip));p.at(model.clips.get(clip).duration*phase);const out=read();p.done();return out;};
  for(const [clip,cast] of Object.entries(sockets.casts??{})){
    if(!model.clips.has(clip))continue;
    rows.push({clip,what:cast.socket+' @'+cast.phase,drift:pose(clip,cast.phase,()=>gap(cast.socket,cast.origin))});
    const trace=cast.trace.map((want,i)=>pose(clip,Math.min(.999999,Math.max(0,cast.phase-.16)+.08*i),()=>gap(cast.socket,want)));
    rows.push({clip,what:cast.socket+' trace',drift:Math.max(...trace)});
  }
  for(const [clip,marker] of Object.entries(sockets.markers??{})){
    if(!model.clips.has(clip))continue;
    for(const key of ['grip','tip','edge','heel'])if(marker[key])
      rows.push({clip,what:sockets.names[key]+' @'+marker.phase,drift:pose(clip,marker.phase,()=>gap(sockets.names[key],marker[key]))});
  }
  if(sockets.stowed&&sockets.names)for(const [key,want] of Object.entries(sockets.stowed)){
    const name=sockets.names[key];
    if(name&&rig.getObjectByName(name))rows.push({clip:sockets.clip??'Idle',what:name+' stowed',drift:pose(sockets.clip??'Idle',sockets.phase??0,()=>gap(name,want))});
  }
  return rows;
}

if(process.argv[1]?.endsWith('verify.mjs')){
  const motion=!process.argv.includes('--source');
  for(const kind of ['seolo','damheo','hwigyeom','sodan'])for(const row of await socketDrift(kind,{motion}))
    console.log(kind.padEnd(9),row.clip.padEnd(11),row.what.padEnd(22),(row.drift*100).toFixed(2).padStart(7)+' cm');
}
