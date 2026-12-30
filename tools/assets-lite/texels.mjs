#!/usr/bin/env node
// node tools/assets-lite/texels.mjs <folder with node_modules> file.glb …
// Pixels of picture per metre of surface, material by material (area-weighted
// tenth, middle and ninetieth). A 1080-line view reaches 400 a metre at 3 m.
import {createRequire} from 'node:module';
import path from 'node:path';
const [,,deps,...files]=process.argv,need=createRequire(path.resolve(deps,'x.js'));
const {NodeIO}=need('@gltf-transform/core'),{ALL_EXTENSIONS}=need('@gltf-transform/extensions'),{MeshoptDecoder}=need('meshoptimizer');
await MeshoptDecoder.ready;
const io=new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({'meshopt.decoder':MeshoptDecoder});
for(const file of files){
  const found=new Map();
  for(const node of (await io.read(file)).getRoot().listNodes()){
    if(!node.getMesh()||/lod[1-9]/.test(node.getName()))continue;
    const scale=node.getWorldScale();
    for(const prim of node.getMesh().listPrimitives()){
      const at=prim.getAttribute('POSITION'),uv=prim.getAttribute('TEXCOORD_0'),index=prim.getIndices(),material=prim.getMaterial(),size=material?.getBaseColorTexture()?.getSize();
      if(!uv||!size)continue;
      const name=material.getName(),{rows}=found.get(name)??found.set(name,{size,rows:[]}).get(name);
      for(let i=0;i<(index??at).getCount();i+=3){
        const corners=[0,1,2].map(k=>index?index.getScalar(i+k):i+k),p=corners.map(k=>at.getElement(k,[]).map((v,c)=>v*scale[c])),t=corners.map(k=>uv.getElement(k,[]));
        const e=p[1].map((v,c)=>v-p[0][c]),g=p[2].map((v,c)=>v-p[0][c]),area=Math.hypot(e[1]*g[2]-e[2]*g[1],e[2]*g[0]-e[0]*g[2],e[0]*g[1]-e[1]*g[0]);
        const flat=Math.abs((t[1][0]-t[0][0])*(t[2][1]-t[0][1])-(t[2][0]-t[0][0])*(t[1][1]-t[0][1]));
        if(area>1e-9)rows.push([Math.sqrt(flat*size[0]*size[1]/area),area]);
      }
    }
  }
  console.log(file);
  for(const [name,{size,rows}] of found){
    rows.sort((a,b)=>a[0]-b[0]);
    const all=rows.reduce((n,r)=>n+r[1],0),part=share=>{let n=0;for(const r of rows)if((n+=r[1])>=all*share)return Math.round(r[0]);};
    console.log(' ',name,size.join('×'),part(.1),part(.5),part(.9));
  }
}
