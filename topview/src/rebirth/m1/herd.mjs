import {THREE} from '../../../characters/world-api.mjs';
import {BeastBreath} from './beasts.mjs';

// The first beasts of the field, seen from the trail before the field opens:
// the same places, bearings and minds the field gives them.
export function firstBeasts({actorSites},support){
  return Object.entries(actorSites).filter(([,row])=>row.role==='E1'&&Array.isArray(row.site))
    .map(([id,{kind,site:[x,y],look,bell}])=>({id,kind,x,y,z:support(x,y).z,
      yaw:look?Math.atan2(look[0]-x,look[1]-y):-Math.PI/2,bell:!!bell}));
}

export function createHerd({actors,group,rows}){
  const drawn=new Map(),face=new THREE.Vector3();
  let breath;
  for(const {id,kind} of rows){
    const actor=actors.createEntry({id},kind);
    actor.root.visible=false;drawn.set(id,actor);
  }
  return {
    rows,
    // `her`: where she stands; `tug`: seconds since the harness bell was pulled.
    draw({herd:now,her,tug},{lens,height,time,dt,reduced}){
      face.set(her.x,her.z+1.42,her.y);
      for(const row of now){
        const actor=drawn.get(row.id),{root,beast}=actor,{clips}=actors.manifest[row.kind],{clip}=row;
        root.visible=true;
        root.position.set(row.x,row.z,row.y);root.rotation.y=row.yaw;
        const phase=clip==='Walk'?row.travel/actors.strideMeters(row.kind)%1:(time/clips.Idle+actor.stagger)%1;
        actors.setPose(actor,{clip,phase,active:true},time);
        if(!beast)continue;
        beast.attend(actor,time,{aware:row.aware,on:face,dt,clip,tug:row.bell?tug:undefined,reduced});
        beast.pose(actor,time,actor.sample,reduced);
        beast.update(actor,{awake:row.aware},{time,dt,camera:lens,height,clip,phase,reduced,breath:breath??=new BeastBreath(group)});
      }
      breath?.update(time,height);
    },
  };
}
