// CTE locations and campaign anchors are XY metres. Support supplies height.
export function compileRestMetadata(stage,locations,manifest,placements){
  if(stage===2||stage===10||manifest.rest?.enabled===false)return null;
  const source=manifest.rest??{};
  const id=source.locationId??`rest-act1-${String(stage).padStart(2,'0')}`;
  const location=locations.find(row=>row.id===id);
  if(!location){if(manifest.rest)throw Error(`Unknown rest location ${id}`);return null;}
  const {x,y,width,height}=location.rect;
  const start=manifest.anchors?.start;
  const xy=point=>Array.isArray(point)&&point.length===2&&point.every(Number.isFinite);
  const inside=([u,v])=>u>=x&&u<=x+width&&v>=y&&v<=y+height;
  const center=source.center??[x+width/2,y+height/2];
  if(!xy(start)||!xy(center)||!inside(center))throw Error(`Invalid rest center or start anchor for ${id}`);
  const direction=source.heading??[start[0]-center[0],start[1]-center[1]];
  if(!xy(direction)||Math.hypot(...direction)<.01)throw Error(`Invalid rest heading for ${id}`);
  const route=source.departure?.route;
  if(route&&(!Array.isArray(route)||route.length<2||!route.every(xy)||route.some((p,i)=>i&&Math.hypot(p[0]-route[i-1][0],p[1]-route[i-1][1])<.01)||!inside(route[0])||
    Math.hypot(route.at(-1)[0]-start[0],route.at(-1)[1]-start[1])>.02))throw Error(`Invalid rest departure route for ${id}`);
  const camera=source.camera;
  if(camera&&(![camera.eye,camera.target].every(p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite))||
    Math.hypot(...camera.eye.map((value,index)=>value-camera.target[index]))<.5))throw Error(`Invalid rest camera for ${id}`);
  const objects={},used=new Set();
  for(const [role,ref] of Object.entries(source.objects??{})){
    const model=placements.find(p=>p.kind==='doodad'&&p.id===ref);
    if(!['campfire','practice','departure'].includes(role)||!model||used.has(ref)||!inside([model.x,model.y]))throw Error(`Invalid rest ${role} for ${id}`);
    used.add(ref);objects[role]={id:ref,x:model.x,y:model.y,z:model.z,radius:model.radius};
  }
  const innkeeper=source.innkeeper;
  if(innkeeper&&(!xy(innkeeper)||!inside(innkeeper)))throw Error(`Invalid innkeeper foot for ${id}`);
  return {id,name:location.name,rect:[x,y,x+width,y+height],stage,center,direction,objects,start,route,camera,innkeeper};
}

export function placeMapRest(packet,spatial,classes){
  const rest=packet.campaign?.rest;
  if(!rest)return null;
  const {rect:[left,top,right,bottom],center,direction}=rest;
  const [px,py,pr,pb]=packet.cte.playBounds;
  const insidePlay=(x,y)=>x>=px&&x<=pr&&y>=py&&y<=pb;
  const d=Math.hypot(...direction),forward=direction.map(n=>n/d),side=[forward[1],-forward[0]];
  const solid=packet.placements.filter(p=>p.blocksMovement);
  const occupied=[];
  const floor=(x,y)=>{
    const support=spatial.support(x,y,Infinity,t=>t.landable&&t.kind!=='water');
    const water=spatial.support(x,y,Infinity,t=>t.kind==='water');
    if(!support||water&&water.z>=support.z-.02)return null;
    return support;
  };
  const samples=[[0,0],[0,-.5],[0,.5],[-.5,0],[.5,0],[-.45,-.45],[.45,-.45],[-.45,.45],[.45,.45],
    [0,-1],[0,1],[-1,0],[1,0],[-.7,1],[.7,1],[-.7,-1],[.7,-1]];
  function place(origin,across,ahead,radius,candidates=samples){
    for(const [ax,ay] of candidates){
      const x=origin[0]+side[0]*(across+ax)+forward[0]*(ahead+ay);
      const y=origin[1]+side[1]*(across+ax)+forward[1]*(ahead+ay);
      if(x-radius<left||x+radius>right||y-radius<top||y+radius>bottom||
        [[x-radius,y],[x+radius,y],[x,y-radius],[x,y+radius]].some(([u,v])=>insidePlay(u,v)))continue;
      const foot=floor(x,y);
      if(!foot)continue;
      if(solid.some(p=>Math.abs(p.z-foot.z)<2&&Math.hypot(p.x-x,p.y-y)<(p.radius??.25)+radius)||
        occupied.some(p=>Math.hypot(p.x-x,p.y-y)<p.radius+radius+.17))continue;
      if([[x-radius,y],[x+radius,y],[x,y-radius],[x,y+radius]].some(([u,v])=>{
        const edge=floor(u,v);return !edge||Math.abs(edge.z-foot.z)>radius*.38;
      }))continue;
      occupied.push({x,y,radius});return {x,y,z:foot.z};
    }
    throw Error(`No dry rest support at ${rest.id}`);
  }
  for(const p of Object.values(rest.objects)){
    const r=p.radius??.45;
    if(p.x-r<left||p.x+r>right||p.y-r<top||p.y+r>bottom||
      [[p.x-r,p.y],[p.x+r,p.y],[p.x,p.y-r],[p.x,p.y+r]].some(([x,y])=>insidePlay(x,y)||!floor(x,y))||
      Math.abs((floor(p.x,p.y)?.z??Infinity)-p.z)>.12)throw Error(`Rest doodad lacks dry support at ${rest.id}: ${p.id}`);
    occupied.push({...p,radius:r});
  }
  const route=rest.route?.map(([x,y])=>({x,y,z:floor(x,y)?.z}));
  if(route){
    if(route.some(p=>!Number.isFinite(p.z)))throw Error(`Rest route lacks support at ${rest.id}`);
    for(let i=1;i<route.length;i++){
      const a=route[i-1],b=route[i],run=Math.hypot(b.x-a.x,b.y-a.y),steps=Math.ceil(run/.24);
      let previous=a.z;
      for(let step=1;step<=steps;step++){
        const x=a.x+(b.x-a.x)*step/steps,y=a.y+(b.y-a.y)*step/steps,foot=floor(x,y);
        if(!foot||Math.abs(foot.z-previous)>.13||solid.some(p=>Math.abs(p.z-foot.z)<1.7&&
          Math.hypot(p.x-x,p.y-y)<(p.radius??.25)+.22))throw Error(`Rest route is blocked at ${rest.id}`);
        previous=foot.z;
      }
    }
  }
  const actors=new Map();
  if(route&&classes.includes('archer'))actors.set('archer',place(rest.route[0],0,0,.28,[samples[0]]));
  const campfire=rest.objects.campfire??place(center,0,-.85,.54);
  const seats=[[-1,.24],[-.65,-1.28],[1,.24],[.65,-1.28]];
  for(const [index,cls] of classes.entries()){
    if(!actors.has(cls))actors.set(cls,place(center,...seats[index],.3));
  }
  const practice=rest.objects.practice??place(center,-1.95,.48,.36);
  const departure=rest.objects.departure??place(center,1.9,.6,.32);
  const host=rest.innkeeper&&place(rest.innkeeper,0,0,.26);
  return {rest,actors,host,forward,campfire,practice,departure,route,floor};
}

export function sampleDeparture(route,meters,floor){
  let remaining=meters;
  for(let i=1;i<route.length;i++){
    const a=route[i-1],b=route[i],dx=b.x-a.x,dy=b.y-a.y,run=Math.hypot(dx,dy);
    if(remaining<=run||i===route.length-1){
      const t=Math.max(0,Math.min(1,remaining/run)),x=a.x+dx*t,y=a.y+dy*t;
      return {x,y,z:floor(x,y)?.z??a.z+(b.z-a.z)*t,heading:Math.atan2(dx,dy)};
    }
    remaining-=run;
  }
}
