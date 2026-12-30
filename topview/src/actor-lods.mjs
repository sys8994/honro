// A figure keeps its sculpted skin close to the lens and takes fewer triangles
// among the same vertices farther off. Every tier may leave the sculpt by `slack`
// metres (tools/assets-lite/actors.mjs writes them); one is shown only where that
// is half a drawn pixel or less, so the change itself cannot be seen.
export const slack=[0,.0015,.004,.010];

/** The delivery models beside the canonical GLBs, or none. */
export async function deliveryModels(assets){
  const folder=new URL('runtime/',assets),list=await fetch(new URL('models.json',folder),{cache:'no-cache'}).then(r=>r.ok?r.json():{}).catch(()=>({}));
  // A canonical file that has moved on since is drawn itself.
  return (kind,glbSha256)=>{
    const row=list[kind];
    return row&&(!glbSha256||row.sourceSha256===glbSha256)?new URL(`${kind}.glb?v=${row.sha256.slice(0,12)}`,folder):null;
  };
}

// Tiers travel as meshes no node shows: `tier1|<mesh name>`, primitive by primitive.
export async function readTiers({scene,parser}){
  const meshes=parser.json.meshes,far=new Map(meshes.map((m,i)=>[m.name,i])),found=[];
  scene.traverse(part=>{
    const at=part.isMesh&&parser.associations.get(part);
    if(!at||at.meshes===undefined)return;
    const rows=slack.slice(1).map((_,t)=>meshes[far.get(`tier${t+1}|${meshes[at.meshes].name}`)]?.primitives[at.primitives??0]?.indices);
    if(rows.every(row=>row!==undefined))found.push({geometry:part.geometry,rows});
  });
  await Promise.all(found.map(async row=>{row.index=await Promise.all(row.rows.map(i=>parser.getDependency('accessor',i)));}));
  // Called when nothing reads the index as a list of all triangles any more.
  return ()=>{
    for(const {geometry,index} of found){
      if(geometry.userData.tiers)continue;
      const lists=[geometry.index,...index].map(a=>a.array),all=new geometry.index.array.constructor(lists.reduce((n,l)=>n+l.length,0)),tiers=[];
      let at=0;
      for(const list of lists){all.set(list,at);tiers.push([at,list.length]);at+=list.length;}
      geometry.setIndex(new geometry.index.constructor(all,1));
      geometry.setDrawRange(...tiers[0]);
      geometry.userData={...geometry.userData,tiers};
    }
  };
}

export const coarsest=(metresPerPixel,now=0)=>{
  let tier=0;
  // Eight per cent either way before it changes its mind.
  for(let t=1;t<slack.length;t++)if(slack[t]<=.5*metresPerPixel*(t<=now?1.08:.92))tier=t;
  return tier;
};

/** One picker per figure: its parts change together. `root` stands at the feet. */
export class FigureTiers{
  constructor(root){this.root=root;this.tier=0;}
  colour(renderer,camera){
    const lens=camera.projectionMatrix.elements,height=renderer.getRenderTarget()?.height??renderer.domElement.height;
    let pixel=2/(lens[5]*height);
    if(lens[11]===-1){
      const e=this.root.matrixWorld.elements,c=camera.matrixWorld.elements,k=this.root.scale.y;
      // Measured to the nearest point of a standing or a fallen body.
      const reach=Math.hypot(e[12]-c[12],e[13]+.9*k-c[13],e[14]-c[14])-1.05*k;
      pixel*=Math.max(.05,reach);
    }
    return this.tier=coarsest(pixel/this.root.scale.y,this.tier);
  }
  // A shadow is no finer than the texel of its map.
  shade(renderer,camera){
    const lens=camera.projectionMatrix.elements;
    if(lens[11]===-1)return Math.max(1,this.tier);
    return coarsest(4/(lens[0]*(renderer.getRenderTarget()?.width??1024)));
  }
  dress(part){
    if(!part.geometry.userData.tiers)return;
    const show=(geometry,tier)=>{const {tiers}=geometry.userData;if(tiers)geometry.setDrawRange(...tiers[tier]);};
    part.onBeforeRender=(renderer,scene,camera,geometry)=>show(geometry,this.colour(renderer,camera));
    part.onBeforeShadow=(renderer,object,camera,light,geometry)=>show(geometry,this.shade(renderer,light));
    part.onAfterRender=(renderer,scene,camera,geometry)=>show(geometry,0);
    part.onAfterShadow=(renderer,object,camera,light,geometry)=>show(geometry,0);
  }
}
