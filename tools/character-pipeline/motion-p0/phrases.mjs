// Clips a hero's art needs that the GLB does not carry, laid out from its own
// strokes before the scores are written on them: the legs and hips keep the
// shipped footwork, and the blade's path is authored anew (blade.mjs strikes).
//
// {Name:{seconds,of:[[clip,from,to,start,end],…]}}: seconds of `clip` between
// the shares `from` and `to`, played over the shares `start`..`end`.
import {THREE} from '../../../topview/characters/world-api.mjs';
import {sampleTimes,setTrack} from './compose.mjs';

export const phrases={
  hwigyeom:{
    // 평참·횡참 · 왼 어깨 뒤에 감았다가 허리째 오른쪽 끝까지.
    Sweep:{seconds:.90,of:[['Slash',0,1,0,1]]},
    // 내리참 · 몸을 세워 머리 뒤로 넘겼다가 무릎을 꺾으며 정면 아래로.
    DownSlash:{seconds:.98,of:[['Slash',0,1,0,1]]},
    // 결사일섬 · 오른발을 크게 내디디며 곧게 찌르고 뺀다.
    Thrust:{seconds:.96,of:[['Slash',0,1,0,1]]},
    // 연참 · 올려 베기, 머리 위로 돌려 내려 베기, 온몸의 가로 베기.
    Combo:{seconds:1.06,of:[['Slash',0,.86,0,.47],['BackSlash',.10,1,.53,1]]}
  }
};

export function phrase(kind,model){
  const clips=new Map(model.animations.map(clip=>[clip.name,clip]));
  for(const [name,{seconds,of}] of Object.entries(phrases[kind]??{})){
    if(clips.has(name))throw Error(`${kind} already has a clip named ${name}`);
    const clip=new THREE.AnimationClip(name,seconds,[]);
    const frames=Array.from({length:Math.round(seconds*48)+1},(_,i,all=Math.round(seconds*48))=>seconds*i/all);
    const names=new Set(of.flatMap(([source])=>clips.get(source).tracks.map(t=>t.name)));
    for(const key of names){
      const rotation=key.endsWith('.quaternion'),rows=of.map(([source,from,to,start,end])=>{
        const at=clips.get(source),track=at.tracks.find(t=>t.name===key);
        return track&&{start,end,read:share=>track.createInterpolant().evaluate(Math.min(.999999,from+(to-from)*(share-start)/(end-start))*at.duration)};
      }).filter(Boolean);
      const values=[];let last=null;
      for(const time of frames){
        const share=time/seconds;
        let i=rows.findIndex(row=>share<=row.end);if(i<0)i=rows.length-1;
        const now=rows[i],before=rows[i-1];let value;
        if(before&&share<now.start){
          const t=THREE.MathUtils.smoothstep(share,before.end,now.start),a=before.read(before.end),b=now.read(now.start);
          value=rotation?new THREE.Quaternion().fromArray(a).slerp(new THREE.Quaternion().fromArray(b),t).toArray():Array.from(a,(v,k)=>v+(b[k]-v)*t);
        }else value=Array.from(now.read(Math.max(now.start,share)));
        if(rotation&&last&&value.reduce((s,v,k)=>s+v*last[k],0)<0)value=value.map(v=>-v);
        values.push(...value);last=value;
      }
      const cut=key.lastIndexOf('.');
      setTrack(clip,key.slice(0,cut),key.slice(cut+1),frames,values);
    }
    model.animations.push(clip);
  }
}
