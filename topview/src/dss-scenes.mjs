export const titleScene={id:'title-naru',sourceMapId:'dss-title-naru',locationId:'title-act1-naru'};
export const titleSceneSource=new URL('../editable/cte/dss/title-naru/final.hmap.json',import.meta.url);

const vec3=value=>Array.isArray(value)&&value.length===3&&value.every(Number.isFinite);

export function dssScenery(source,packet,textures){
  const location=source.locations.find(row=>row.id===titleScene.locationId);
  const scene=source.environment?.dss;
  if(source.mapType!=='scenery'||packet.cte.mapId!==titleScene.sourceMapId||!location||source.campaign||
    packet.placements.some(row=>row.kind!=='doodad'))throw Error('Invalid independent DSS source');
  for(const view of ['landscape','portrait']){
    const pose=scene?.cameras?.[view];
    if(!vec3(pose?.eye)||!vec3(pose.target)||Math.hypot(...pose.eye.map((n,i)=>n-pose.target[i]))<.2||
      !Number.isFinite(pose.fov)||pose.fov<15||pose.fov>100)throw Error('Invalid DSS camera: '+view);
  }
  const special=packet.placements.filter(row=>row.sceneModel||row.mount||row.visual.act1Model?.motion);
  const direct=new Map(special.map(row=>[row.id,row]));
  const props=special.map(row=>{
    const {model=row.asset,library,tint,motion,mount,axes}=row.visual.act1Model;
    const parent=row.mount&&direct.get(row.mount.parent);
    const at=[row.x,row.z,row.y];
    const prop={id:row.id,model,library,tint,at,yaw:row.rotation,scale:axes.map(n=>n*row.scale),
      motion:motion??(mount==='eave'?'lantern':mount==='trunk'?'cloth':undefined),pivot:row.mount?.pivot};
    if(parent){
      const parentAxes=parent.visual.act1Model.axes;
      const {point,pivot=[0,0,0],offset=[0,0,0]}=row.mount;
      const scale=row.scale/parent.scale,yaw=row.rotation-parent.rotation;
      const [px,pz,py]=pivot.map((n,i)=>n*axes[i]*scale),c=Math.cos(yaw),s=Math.sin(yaw);
      const tip=[px*c+py*s,pz,py*c-px*s];
      const socket=point.map((n,i)=>(n+offset[i])/parentAxes[i]-tip[i]);
      return {...prop,at:undefined,parent:parent.id,socket,yaw,scale:axes.map(n=>n*scale)};
    }
    return prop;
  });
  const {version,metersPerCell,bounds,elevationRevision,surfaceFields,surfaceEffects,surfaces,
    hydrology,connectors,bridges,falls,placements}=packet;
  const {deepWater,playBounds,...cte}=packet.cte;
  return {version,cte,metersPerCell,bounds,elevationRevision,surfaceFields,surfaceEffects,surfaces,
    hydrology,connectors,bridges,falls,placements:placements.filter(row=>!direct.has(row.id)),textures,scene,
    location:{id:location.id,rect:location.rect,props,mist:location.scenery?.mist??[]}};
}
