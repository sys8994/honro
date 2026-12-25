import {THREE} from '../../../characters/world-api.mjs';
import {personalDelay} from '../../resting-stance.mjs';

// People of the field who take no part in it: they sit, kneel, work and weep.
// They have no body, no turn and no place in a save.
//   people:[{id,kind:'npc_cave_woman',at:[x,y]|'anchor',look:[x,y]|'anchor',stance:'Weep',
//            surfaceId,z,scale,when:{flag,is}|(battle,ctx)=>boolean}]
// One who works at something names the thing itself with `tool:[x,y]`: he stands where his blow lands on it.
export const strikeReach={npc_seokgong:.49,npc_cave_man:.50,npc_gilchan:.72};
const far=75,sphere=new THREE.Sphere(),view=new THREE.Matrix4(),frustum=new THREE.Frustum();

export function createAmbient(ctx,rows){
  const people=rows.map((row,i)=>({row,id:'ambient:'+(row.id??i),stance:row.stance??'Idle',entry:null}));
  if(new Set(people.map(p=>p.id)).size!==people.length)throw Error('Act 2 ambient: two people share an id');
  let actors=null,disposed=false;
  const point=at=>typeof at==='string'?ctx.anchor(at):{x:at[0],y:at[1],z:at[2]};
  const present=({row:{when}})=>!when||(typeof when==='function'?!!when(ctx.battle,ctx):
    when.is===undefined?!!ctx.flag(when.flag):ctx.flag(when.flag)===when.is);
  const clear=()=>{
    for(const p of people)if(p.entry){
      if(actors.entries.get(p.id)===p.entry)actors.remove(p.id,p.entry);
      p.entry=null;
    }
  };
  function stand(p){
    const {row}=p,at=point(row.at);
    if(!at)throw Error(`Act 2 ambient: no place ${row.at} for ${p.id}`);
    const look=row.tool??(row.look&&point(row.look)),to=Array.isArray(look)?{x:look[0],y:look[1]}:look;
    let {x,y}=at;
    const yaw=to?Math.atan2(to.x-x,to.y-y):row.yaw??0,scale=row.scale??1;
    if(row.tool){
      const reach=(strikeReach[row.kind]??.6)*scale;
      x=to.x-Math.sin(yaw)*reach;y=to.y-Math.cos(yaw)*reach;
    }
    const z=row.z??at.z??ctx.land(x,y,Infinity,row.surfaceId);
    p.entry=actors.createEntry({id:p.id},row.kind);
    p.entry.ambient=true;
    p.entry.root.position.set(x,z,y);p.entry.root.rotation.y=yaw;p.entry.root.scale.setScalar(scale);
    p.entry.root.updateMatrixWorld(true);
  }
  return {
    people,
    /** Someone gets up, or sits down again. */
    pose(id,stance){const p=people.find(p=>p.id==='ambient:'+id);if(p)p.stance=stance;},
    update(){
      const stage=ctx.app?.scene?.actors3d;
      if(disposed||!stage)return;
      if(stage!==actors){if(actors)clear();actors=stage;}
      const camera=ctx.camera,still=ctx.app.scene.reducedMotion?.matches;
      if(camera)frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
      for(const p of people){
        const {row}=p,here=present(p);
        if(!actors.models.has(row.kind)){if(here)actors.requestMissing(row.kind);continue;}
        // A new battle on the same field starts with an empty cast.
        if(p.entry&&actors.entries.get(p.id)!==p.entry)p.entry=p.shown=null;
        if(!p.entry){if(!here)continue;stand(p);}
        const {root}=p.entry;
        sphere.center.copy(root.position);sphere.center.y+=.8;sphere.radius=2.4;
        root.visible=here&&(!camera||camera.position.distanceTo(root.position)<far&&frustum.intersectsSphere(sphere));
        if(!root.visible)continue;
        const {clips}=actors.manifest[row.kind],clip=Object.hasOwn(clips,p.stance)?p.stance:'Idle';
        const time=still?0:ctx.time;
        // The far ones are drawn at a lower beat.
        const beat=camera&&camera.position.distanceTo(root.position)>28?12:0;
        const tick=beat?Math.floor(time*beat+p.entry.stagger):null;
        if(tick!==null&&tick===p.tick&&p.shown===clip)continue;
        p.tick=tick;p.shown=clip;
        actors.setPose(p.entry,{clip,phase:(time+personalDelay(p.id))/clips[clip]%1,active:true},ctx.time);
      }
    },
    dispose(){if(disposed)return;disposed=true;if(actors)clear();actors=null;},
  };
}
