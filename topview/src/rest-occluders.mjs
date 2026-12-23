// Visual volumes of CTE scenery for the rest camera.
//
// Collision keeps only trunks and rock cores, so a pine crown, a fern or the
// visible flank of a boulder can stand between the rest lens and the party
// while every collision sweep reports a clear view. These volumes follow the
// rendered models instead. Ratios were measured from the shipped instanced
// meshes (world box half-width / visual width px, top / visual height px) and
// rounded up, so the proxy is never thinner than the drawn prop.
// asset: [radius per visual px, top per visual px, profile]
const forms={
  pine_a:[.0168,.0258,'pine'],pine_b:[.0155,.0258,'pine'],'naru-pine':[.0168,.0258,'pine'],
  guardtree:[.0168,.0258,'tree'],'sacred-zelkova':[.0131,.0256,'tree'],'ancient-guardtree':[.0131,.0256,'tree'],
  fern:[.0246,.0418,'dome'],shrub:[.0228,.0386,'dome'],'mountain-grass':[.0323,.0296,'dome'],
  rock_small:[.0218,.028,'dome'],rock_large:[.0226,.0295,'dome'],schist:[.0182,.041,'dome'],
  bedrock:[.0187,.0442,'dome'],'bedrock-slab':[.0187,.0442,'dome'],erratic:[.0226,.0295,'dome'],
  washstones:[.0172,.0362,'dome'],'cave-fallen-rock':[.0226,.0295,'dome'],
  hut:[.0156,.0283,'box'],shed:[.0152,.023,'box'],shrine:[.0078,.0188,'box'],well:[.0125,.0088,'box'],
  terrace_wall:[.0145,.0083,'dome'],grain_cart:[.0125,.0105,'box'],'cut-log':[.033,.0113,'box'],
  deadfall:[.042,.009,'box'],broken_pier:[.033,.007,'box'],
  // Straight walls: half length per px along the placement's heading.
  palisade:[.0126,.0197,'wall'],ruin_gate:[.0126,.0147,'wall'],
};
const fallback=[.02,.0262,'box'];
const pineProfile=[[0,.2],[.12,.12],[.22,0],[.29,.17],[.38,.5],[.46,.95],[.54,1],[.71,.93],[.79,.78],[.88,.6],[1,.56]];
const THREE_clamp=v=>Math.max(0,Math.min(1,v));
const cell=4;

export function restOccluderRows(placements,ignore=new Set()){
  const rows=[];
  for(const p of placements??[]){
    if(p.kind!=='doodad'||ignore.has(p.id)||p.mount?.parent||!Number.isFinite(p.z))continue;
    const [perWidth,perHeight,shape]=forms[p.asset]??fallback;
    const width=p.visual?.width,height=p.visual?.height;
    const radius=Math.max(width?width*perWidth:0,(p.radius??.25)*1.05);
    const top=height?height*perHeight:1.1;
    // Pines: model scale, bough start and the shader's trunk extension,
    // which lifts everything above .42 model units by up to `extension`.
    const scale=(height??197.86)/197.86,extension=shape==='pine'?p.trunkExtension??0:0;
    const heading=p.rotation??0;
    rows.push({id:p.id,asset:p.asset,shape,x:p.x,y:p.y,z:p.z,radius,top,scale,extension,
      axis:[Math.cos(heading),-Math.sin(heading)],
      trunk:shape==='pine'||shape==='tree'?Math.max(.22,(p.radius??.4)*.55):0});
  }
  return rows;
}

// Radius of the volume at height h above its base, or -1 outside it.
function reach(row,h){
  if(row.extension){
    // Undo the trunk stretch: .42..2.12 model units ramp up to the full lift.
    const a=.42*row.scale,b=2.12*row.scale,e=row.extension;
    h=h<=a?h:h>=b+e?h-e:a+(h-a)*(b-a)/(b-a+e);
  }
  if(h<-.05||h>row.top)return -1;
  const t=Math.max(0,h)/row.top;
  if(row.shape==='pine'){
    // Radial reach of pine-veg-lod0 per height (fraction of the widest bough):
    // roots, a bare trunk to a quarter of the height, then the crown.
    let i=1;
    while(i<pineProfile.length-1&&pineProfile[i][0]<t)i++;
    const [t0,r0]=pineProfile[i-1],[t1,r1]=pineProfile[i];
    return Math.max(row.trunk,row.radius*(r0+(r1-r0)*THREE_clamp((t-t0)/(t1-t0))));
  }
  if(row.shape==='tree'){
    const crown=t<.3?0:row.radius*(1-(t-.3)/.7*.9);
    return Math.max(row.trunk,crown);
  }
  if(row.shape==='dome')return row.radius*Math.sqrt(Math.max(0,1-t*t));
  return row.radius;
}

export function createRestOccluders(placements,ignore){
  const rows=restOccluderRows(placements,ignore),grid=new Map();
  const key=(i,j)=>i*100003+j;
  for(const row of rows){
    const r=row.radius;
    for(let i=Math.floor((row.x-r)/cell);i<=Math.floor((row.x+r)/cell);i++)
      for(let j=Math.floor((row.y-r)/cell);j<=Math.floor((row.y+r)/cell);j++){
        const k=key(i,j);
        if(!grid.has(k))grid.set(k,[]);
        grid.get(k).push(row);
      }
  }
  // First volume met on the segment from a to b (XY ground, Z up), ignoring
  // the last `spare` metres before b. Returns {row,distance} or null.
  function first(a,b,spare=0,step=.16){
    const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,length=Math.hypot(dx,dy,dz),end=length-spare;
    for(let s=.05;s<=end;s+=step){
      const t=s/length,x=a.x+dx*t,y=a.y+dy*t,z=a.z+dz*t;
      const bucket=grid.get(key(Math.floor(x/cell),Math.floor(y/cell)));
      if(!bucket)continue;
      for(const row of bucket){
        const r=reach(row,z-row.z);
        if(r<=0)continue;
        const u=x-row.x,v=y-row.y;
        if(row.shape==='wall'?Math.abs(u*row.axis[0]+v*row.axis[1])<=r&&Math.abs(u*row.axis[1]-v*row.axis[0])<=.55:
          Math.hypot(u,v)<=r)return {row,distance:s};
      }
    }
    return null;
  }
  return {rows,first,blocked:(a,b,spare)=>!!first(a,b,spare)};
}
