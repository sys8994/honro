import {loadAtlas} from '../../topview/characters/renderer.mjs';
import {loadWorkerAtlas} from '../../topview/characters/mailbox.mjs';
import {fieldActors} from '../../topview/src/field-art.mjs';

const asset=new URL('../../topview/assets/characters3d/',import.meta.url);
const manifest=await(await fetch(new URL('manifest.json',asset))).json();
const mode=new URLSearchParams(location.search).get('mode')??'A';
const options={profile:true,shareSkin:true,specialize:true};
const scene=mode.startsWith('A');
const atlas=scene?await loadAtlas(asset,manifest,{path:'direct',...options,cpu:mode==='A-cpu'}):
  await loadWorkerAtlas(asset,manifest,{path:'retained',...options,tight:true,budget:true,pace:true,cpu:mode==='B-cpu'});
const w=Math.round(1180/1.7*1.25),h=Math.round(637/1.7*1.25);
const canvas=scene?atlas.canvas:document.createElement('canvas');
if(!scene){canvas.width=1180;canvas.height=637;}
document.body.append(canvas);
const c=scene?null:canvas.getContext('2d');
const artRenderer={art:id=>byId.get(id)?.entry,atlas,cacheCells:true,artMs:0,artWrites:0,
  paint:(...args)=>atlas.paint(...args)};
const painter=scene?null:fieldActors(new Map(),null,artRenderer);
const byId=new Map(),names=Object.keys(manifest);
const angles=[7,1.5,5,6.5,2,3.5,4,.5].map(i=>{
  const t=i*Math.PI/4,x=Math.sin(t),y=2*Math.cos(t);
  return Math.atan2(y-x,y+x);
});
let config,frame,fence,shown=[],completed=0,presentation=[],ageSamples=[],shots=0,echoes=0,versions=new Map(),ready=false;
function subjects(seconds){
  const {count,scenario,single}=config,cols=count<=4?count:count<=24?6:8,rows=Math.ceil(count/Math.max(1,cols));
  return Array.from({length:count},(_,i)=>{
    const kind=single?'seolo':names[i%names.length],clips=manifest[kind].clips;
    const action=clips.Skill?'Skill':'Release';
    const clip=scenario==='mixed'?(i%6===0?'Walk':i%8===3?action:'Idle'):'Walk';
    const phase=scenario==='static'?.36:((seconds/clips[clip]+.137*i)%1);
    return {id:'unit-'+i,kind,clip,phase,active:false,yaw:angles[i%8],
      x:(.1+.8*(i%cols+.5)/cols-.5)*1180/1.7,y:(.21+.72*(Math.floor(i/cols)+.5)/rows-.5)*637/1.7};
  });
}
function show(id,stamp,at,now,phase,clip,readyAt){
  shots++;ageSamples.push(now-at);
  if(versions.get(id)===stamp){echoes++;return;}
  versions.set(id,stamp);presentation.push({id,at:now,age:now-at,afterReady:readyAt==null?null:Math.max(0,now-readyAt),phase,clip});
}
function tick(){
  const begin=performance.now(),seconds=begin/1000,units=subjects(seconds);
  if(scene){
    const gl=atlas.gl;
    if(fence){
      const state=gl.clientWaitSync(fence.sync,0,0);
      if(state===gl.WAIT_FAILED)throw Error('GPU fence failed');
      if(state!==gl.TIMEOUT_EXPIRED){
        gl.deleteSync(fence.sync);completed++;
        shown=fence.units.map(u=>({...u,at:fence.begin}));
        fence=null;
      }
    }
    for(const u of shown)show(u.id,u.phase,u.at,begin,u.phase,u.clip);
    if(units.length&&!fence&&(config.scenario!=='static'||versions.size===0)){
      atlas.drawWorld(units,w,h);
      fence={sync:gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0),begin,units};
      gl.flush();
    }
    ready=(!units.length||versions.size===units.length);
  }else{
    atlas.draw(units,new Set(units.map(u=>u.id)),1.7,seconds);
    c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,1180,637);
    c.setTransform(1.7,0,0,1.7,590,318.5);
    byId.clear();for(const u of units)byId.set(u.id,u);
    for(const u of units){
      if(!u.entry)continue;
      const item=painter.frame(u,false,u.active,seconds),p={x:u.x,y:u.y};
      painter.shadow(c,item,p,{lift:0,rx:10});
      painter.actor(c,item,p,0);
      show(u.id,u.entry.stamp,u.entry.sampledAt*1000,begin,u.entry.phase,u.entry.clip,u.entry.readyAt);
    }
    completed=atlas.serial;
    ready=units.every(u=>u.entry);
  }
  frame=requestAnimationFrame(tick);
}
window.bench={
  set(value){
    cancelAnimationFrame(frame);
    config=value;ready=false;completed=0;
    if(fence){atlas.gl.deleteSync(fence.sync);fence=null;}
    atlas.clear();atlas.setMaterial(undefined);
    if(scene)atlas.facade.clear();
    shown=[];presentation=[];ageSamples=[];shots=echoes=0;versions.clear();
    tick();
  },
  reset(){presentation=[];ageSamples=[];shots=echoes=0;return completed;},
  stats(){const stats=atlas.stats();return {ready,completed,shots,echoes,ageSamples:ageSamples.splice(0),presentation:presentation.splice(0),...stats};}
};
