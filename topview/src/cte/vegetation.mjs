const pine=Object.freeze({id:'red-pine',version:1,mode:'root-normal-grow-up',cliff:true,maxSlope:75,
  contactRadius:.42,maxEmbed:.16,parameters:Object.freeze(['bend','spread','crown','tint'])});
const stone=Object.freeze({id:'mountain-stone',version:1,mode:'surface-align',cliff:true,maxSlope:75,
  contactRadius:.48,maxEmbed:.20,parameters:Object.freeze(['form','tint'])});
const undergrowth=Object.freeze({id:'undergrowth',version:1,mode:'surface-align',cliff:false,maxSlope:70,
  contactRadius:.25,maxEmbed:.13,parameters:Object.freeze(['form','tint'])});
// Roots over ground: they follow the slope they hold, and no more is asked of it than of a stone.
const roots=Object.freeze({id:'bare-roots',version:1,mode:'surface-align',cliff:false,maxSlope:70,
  contactRadius:.45,maxEmbed:.3,parameters:Object.freeze([])});
const profiles=Object.freeze({
  pine_a:pine,pine_b:pine,rock_small:stone,rock_large:stone,
  schist:stone,bedrock:stone,erratic:stone,washstones:stone,'bedrock-slab':stone,
  shrub:undergrowth,fern:undergrowth,'mountain-grass':undergrowth,
  'act1-pine-foot-a':roots,'act1-pine-foot-b':roots,'act1-pine-foot-c':roots,'act1-sasa-a':undergrowth,'act1-sasa-b':undergrowth,
});
export const vegetationProfile=asset=>Object.hasOwn(profiles,asset)?profiles[asset]:undefined;
export const pineTrunkRange=Object.freeze({start:.42,end:2.12,maxExtension:4});
export const supportsPineTrunk=asset=>asset==='naru-pine'||vegetationProfile(asset)===pine;
export const pineModelScale=height=>height/197.86;
const clamp=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
const mix=(a,b,t)=>a+(b-a)*t;
const WALL_EPS=1e-5;

export function pineTrunkOffset(height,extension){
  const {start,end}=pineTrunkRange;
  const t=clamp((height-start)/(end-start),0,1);
  return extension*t*t*(3-2*t);
}

/** Values use separate deterministic channels so adding a control cannot change an authored seed. */
export function vegetationRandom(seed,channel) {
  let n=(seed>>>0)^0x9e3779b9;
  for(const c of String(channel))n=Math.imul(n^c.charCodeAt(0),0x01000193);
  n=Math.imul(n^(n>>>16),0x85ebca6b);
  n=Math.imul(n^(n>>>13),0xc2b2ae35);
  return ((n^(n>>>16))>>>0)/4294967296;
}

export function vegetationVariation(asset,seed,strength=.32,parameters={}) {
  const profile=vegetationProfile(asset);
  if(!profile)return;
  seed=seed>>>0;
  return {profile:profile.id,version:profile.version,seed,strength:clamp(Number.isFinite(strength)?strength:.32,0,1),
    parameters:Object.fromEntries(profile.parameters.map(key=>[key,Number.isFinite(parameters[key])?
      clamp(parameters[key],-1,1):2*vegetationRandom(seed,key)-1]))};
}

export const cliffEdgeId=({axis,x,y})=>`cliff:${axis}:${x}:${y}`;
const axisIndex=axis=>Number(axis==='y');

/** A wall keeps its authored side even if the two height fans cross along the edge. */
export function cliffAttachmentPose(cliff,attachment) {
  const {edge,side,along,heightRatio}=attachment;
  if(attachment.invalid||!cliff||!edge||cliff.id!==cliffEdgeId(edge)||(side!==0&&side!==1)||
    ![along,heightRatio].every(n=>Number.isFinite(n)&&n>=0&&n<=1))return;
  const [a,b]=cliff.ends;
  const [low,high]=[cliff.heights[side],cliff.heights[1-side]].map(([l,r])=>mix(l,r,along));
  if(high-low<=WALL_EPS)return;
  const sign=(side?1:-1)*(edge.axis==='x'?1:-1);
  const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);
  return {x:mix(a[0],b[0],along),y:mix(a[1],b[1],along),z:mix(low,high,heightRatio),
    normal:{x:-dy*sign/length||0,y:dx*sign/length||0,z:0},low,high};
}

export function cliffAttachmentFromHit(cliff,{x,y,z}) {
  if(!cliff||![x,y,z].every(Number.isFinite))return;
  const [,axis,ex,ey]=cliff.id.split(':');
  const edge={axis,x:Number(ex),y:Number(ey)};
  const [a,b]=cliff.ends,dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);
  if(Math.abs(dx*(y-a[1])-dy*(x-a[0]))>WALL_EPS*length)return;
  const along=((x-a[0])*dx+(y-a[1])*dy)/(length*length);
  if(along< -WALL_EPS||along>1+WALL_EPS)return;
  const t=clamp(along,0,1), heights=cliff.heights.map(([l,r])=>mix(l,r,t));
  const low=Math.min(...heights), high=Math.max(...heights);
  if(high-low<=WALL_EPS||z<low-WALL_EPS||z>high+WALL_EPS)return;
  return {kind:'cliff',edge,...(cliff.sourceEnds?{chart:true}:{}),side:Number(heights[1]<heights[0]),along:t,heightRatio:clamp((z-low)/(high-low),0,1)};
}

/** Remap a wall using the transformed edge and exposed side, not a ground-height lookup. */
export function remapCliffAttachment(row,source,next,project) {
  const attachment=row.attachment;
  if(attachment?.kind!=='cliff'||attachment.invalid)return row;
  const {edge,side,along}=attachment;
  if(!edge||!['x','y'].includes(edge.axis))return row;
  const {origin,cellMeters:m}=source.grid;
  const u=axisIndex(edge.axis),v=1-u;
  const a=[origin[0]+edge.x*m,origin[1]+edge.y*m], b=a.slice(), anchor=a.slice();
  b[u]+=m;
  anchor[u]+=m*along;
  const exposed=anchor.slice();
  exposed[v]+=(side?1:-1)*m*.25;
  const [left,right,point,out]=[a,b,anchor,exposed].map(project);
  const invalid=()=>({...row,attachment:{...attachment,invalid:true}});
  if(!left||!right||!point||!out)return invalid();
  const nu=Number(Math.abs(right[1]-left[1])>Math.abs(right[0]-left[0])),nv=1-nu;
  const grid=next.grid, axis=nu?'y':'x';
  if(Math.abs(right[nv]-left[nv])>WALL_EPS||Math.abs(out[nv]-point[nv])<=WALL_EPS)return invalid();
  const alongGrid=(point[nu]-grid.origin[nu])/grid.cellMeters;
  const acrossGrid=(point[nv]-grid.origin[nv])/grid.cellMeters;
  if(Math.abs(acrossGrid-Math.round(acrossGrid))*grid.cellMeters>WALL_EPS)return invalid();
  // At a vertex prefer the segment in the direction of the original edge's interior.
  const middle=(left[nu]+right[nu])/2, step=grid.cellMeters;
  const candidates=next.terrain.cliffEdges.filter(candidate=>{
    if(candidate.axis!==axis)return false;
    const [a,b]=nu?[candidate.y,candidate.x]:[candidate.x,candidate.y];
    const lo=grid.origin[nu]+a*step, hi=lo+step;
    return b===Math.round(acrossGrid)&&alongGrid>=a-WALL_EPS&&alongGrid<=a+1+WALL_EPS&&
      Math.min(hi,Math.max(left[nu],right[nu]))>Math.max(lo,Math.min(left[nu],right[nu]))+WALL_EPS;
  });
  const coord=candidate=>nu?candidate.y:candidate.x;
  candidates.sort((a,b)=>Math.abs(grid.origin[nu]+(coord(a)+.5)*step-middle)-
    Math.abs(grid.origin[nu]+(coord(b)+.5)*step-middle));
  if(!candidates.length)return invalid();
  const target=candidates[0];
  return {...row,attachment:{...attachment,edge:{axis,x:target.x,y:target.y},side:Number(out[nv]>point[nv]),
    along:clamp(alongGrid-coord(target),0,1)}};
}

// This is the same shortest-arc up→normal frame used for the asset's pose.
function tangentFrame(n) {
  const d=1+n.z, xy=-n.x*n.y/d;
  return [{x:1-n.x*n.x/d,y:xy,z:-n.x},{x:xy,y:1-n.y*n.y/d,z:-n.y}];
}

function contactCircle(center,normal,radius) {
  const [u,v]=tangentFrame(normal);
  return Array.from({length:8},(_,i)=>{
    const x=radius*Math.cos(i*Math.PI/4), y=radius*Math.sin(i*Math.PI/4);
    return {x:center.x+u.x*x+v.x*y,y:center.y+u.y*x+v.y*y,z:center.z+u.z*x+v.z*y};
  });
}

const translated=(p,n,s)=>({x:p.x+n.x*s,y:p.y+n.y*s,z:p.z+n.z*s});
const unit=({x,y,z})=>{
  const length=Math.hypot(x,y,z);
  return {x:x/length,y:y/length,z:z/length};
};
const dot=(p,n)=>p.x*n.x+p.y*n.y+p.z*n.z;
const delta=(a,b)=>({x:a.x-b.x,y:a.y-b.y,z:a.z-b.z});

function convexFootprint(points) {
  const sorted=[...points].sort((a,b)=>a.x-b.x||a.y-b.y);
  const turn=(a,b,c)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
  const chain=values=>{
    const result=[];
    for(const {x,y} of values){
      const point={x,y};
      while(result.length>1&&turn(result.at(-2),result.at(-1),point)<=WALL_EPS**2)result.pop();
      result.push(point);
    }
    return result.slice(0,-1);
  };
  return [...chain(sorted),...chain(sorted.toReversed())];
}

/** Resolve terrain contact independent of the actor's walkable slope. */
export function resolveVegetationSupport(row,{profile,prop,collision,cliffAt,radius,scale}) {
  const fail=reason=>{throw Error(row.id+': '+reason);};
  const minimum=Math.cos(profile.maxSlope*Math.PI/180)-WALL_EPS;
  const contact=Math.min(radius,profile.contactRadius*scale);
  const ground=(x,y)=>collision.support(x,y,row.ceiling??Infinity,
    f=>f.kind==='ground'&&f.surfaceId===row.surfaceId&&f.landable);
  const slopeOkay=point=>point&&point.normal.z>=minimum&&prop.surfaces.includes(point.material);
  let anchor,normal,embed;
  if(row.attachment){
    const attachment=row.attachment,edge=attachment.edge;
    if(!profile.cliff||attachment.kind!=='cliff'||!edge||!['x','y'].includes(edge.axis)||
      !Number.isInteger(edge.x)||!Number.isInteger(edge.y))fail('this asset cannot attach to the specified cliff');
    const cliff=cliffAt(cliffEdgeId(edge));
    anchor=cliffAttachmentPose(cliff,attachment);
    if(!anchor)fail('cliff face was removed, has no drop, or faces the other side');
    normal=anchor.normal;
    const along=axisIndex(edge.axis);
    const [a,b]=cliff.ends,dx=b[0]-a[0],dy=b[1]-a[1];
    const samples=contactCircle(anchor,normal,contact*.84);
    for(const point of samples) {
      const fraction=attachment.along+((point.x-anchor.x)*dx+(point.y-anchor.y)*dy)/(dx*dx+dy*dy);
      const offset=Math.floor(fraction+WALL_EPS);
      const nextEdge={...edge,x:edge.x+(along?0:offset),y:edge.y+(along?offset:0)};
      let wall=cliffAttachmentPose(cliffAt(cliffEdgeId(nextEdge)),{...attachment,edge:nextEdge,
        along:clamp(fraction-offset,0,1),heightRatio:.5});
      if(!wall&&Math.abs(fraction-offset)<WALL_EPS){
        const previous={...nextEdge,x:nextEdge.x-(along?0:1),y:nextEdge.y-(along?1:0)};
        wall=cliffAttachmentPose(cliffAt(cliffEdgeId(previous)),{...attachment,edge:previous,along:1,heightRatio:.5});
      }
      if(!wall||point.z<wall.low-.035||point.z>wall.high+.035)fail('root contact extends beyond the exposed cliff');
      const inside=[point.x-normal.x*.045,point.y-normal.y*.045];
      if(!prop.surfaces.includes(ground(...inside)?.material))fail('cliff contact has an unsupported material');
    }
    // A finite air gap prevents mounting a root inside opposite terrain.
    if(collision.solidAt(translated(anchor,normal,Math.max(.10,contact*.75))))fail('cliff contact is blocked on its exposed side');
    embed=Math.min(profile.maxEmbed*scale,.045*scale);
  }else{
    anchor=ground(row.x,row.y);
    if(!slopeOkay(anchor))fail(`requires a ground surface within the ${profile.maxSlope}° vegetation slope and material limits`);
    normal=anchor.normal;
    const {x,y}=anchor;
    // Different height fans may have the same surface ID. Exclude explicit
    // walls before reading neighboring samples with the ground query.
    for(const face of collision.faces(x-contact,y-contact,x+contact,y+contact)){
      if(face.kind!=='cliff')continue;
      const dx=Math.max(face.min.x-x,0,x-face.max.x),dy=Math.max(face.min.y-y,0,y-face.max.y);
      if(Math.hypot(dx,dy)<contact-WALL_EPS)fail('root contact crosses a cliff; use a cliff face anchor');
    }
    const sum={x:normal.x*3,y:normal.y*3,z:normal.z*3};
    for(const point of contactCircle(anchor,normal,contact*.68)){
      const surface=ground(point.x,point.y);
      if(!slopeOkay(surface))fail('root contact reaches void, an unsupported material or an excessive slope');
      sum.x+=surface.normal.x;
      sum.y+=surface.normal.y;
      sum.z+=surface.normal.z;
    }
    normal=unit(sum);
    let gap=0;
    for(const point of contactCircle(anchor,normal,contact)){
      const surface=ground(point.x,point.y);
      if(!slopeOkay(surface))fail('root contact reaches void, an unsupported material or an excessive slope');
      gap=Math.max(gap,-dot(delta(surface,point),normal));
    }
    if(gap>profile.maxEmbed*scale)fail('root contact would leave a gap');
    // Flat ground keeps its original root height. Curved faces can recess a little.
    embed=gap;
  }
  const point={x:anchor.x,y:anchor.y,z:anchor.z+(row.zOffset??0)};
  const pose={normal,embed};
  const body={};
  if(profile===stone||profile===pine&&normal.z<.95){
    const height=profile===stone?.8*scale*Math.min(1.2,prop.width/95.04):.55*scale;
    const base=contactCircle(translated(point,normal,-Math.max(embed,.025*scale)),normal,radius);
    const top=base.map(p=>translated(p,normal,height));
    const vertices=[...base,...top];
    body.foundations=[convexFootprint(vertices)];
    body.blockingHeights=[Math.min(...vertices.map(p=>p.z)),Math.max(...vertices.map(p=>p.z))];
    if(prop.projectile)body.projectileHull={base,top};
  }
  return {point,pose,body};
}
