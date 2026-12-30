// Flat sheets of the party's painted faces, for topview/src/face-rig.mjs.
// Their skins are cut into many charts; the sheet is the outermost surface seen
// from the axis of the head, four texels to a step of the shared map.
//   node tools/human/bake-face-sheets.mjs
// What lies between the lids (faces/openings.json, millimetres) is left out of
// the sheet: its alpha is zero there and the rig draws a living eye instead.
// Run again after a party head or its skin texture changes.
import {createRequire} from 'node:module';
import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../..',import.meta.url)),out=path.join(root,'topview/assets/rebirth/characters');
const {chromium}=createRequire(import.meta.url)('playwright');
const types={'.mjs':'text/javascript','.js':'text/javascript'};
const server=http.createServer(async(q,r)=>{
  const file=decodeURIComponent(q.url.split('?')[0]);
  if(file==='/')return r.setHeader('content-type','text/html'),r.end('<!doctype html>');
  try{const data=await fs.readFile(path.join(root,path.normalize(file)));r.setHeader('content-type',types[path.extname(file)]??'application/octet-stream');r.end(data);}
  catch{r.statusCode=404;r.end();}
}).listen(0);
await new Promise(done=>server.on('listening',done));
const browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),page=await browser.newPage();
await page.goto(`http://127.0.0.1:${server.address().port}/`);
const openings=JSON.parse(await fs.readFile(new URL('./faces/openings.json',import.meta.url)));
const sheets=await page.evaluate(async openings=>{
  const {THREE,GLTFLoader,MeshoptDecoder}=await import('/topview/characters/world-api.mjs'),{skins,chart}=await import('/topview/src/face-rig.mjs');
  const W=400,H=560,renderer=new THREE.WebGLRenderer({preserveDrawingBuffer:true,antialias:true,alpha:true,premultipliedAlpha:false}),result={};
  renderer.setSize(W,H,false);renderer.setClearColor(0x000000,1);
  for(const [kind,own] of Object.entries(skins)){
    const {scene}=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(`/topview/assets/characters3d/${kind}.glb`);
    scene.updateMatrixWorld(true);
    let skin;scene.traverse(n=>{if(n.isSkinnedMesh&&own.name.test(n.material.name))skin=n;});
    chart(skin,own);
    // The opening, drawn once and mirrored about the midline.
    const lids=document.createElement('canvas'),ink=lids.getContext('2d'),{upper,lower}=openings[kind],px=16,x0=Math.min(...upper.map(p=>p[0]))-2,y1=Math.max(...upper.map(p=>p[1]))+3;
    lids.width=lids.height=1024;ink.fillStyle='#000';ink.fillRect(0,0,1024,1024);ink.fillStyle='#fff';ink.filter='blur(3px)';ink.beginPath();
    const at=([x,y])=>[(x-x0)*px,(y1-y)*px],curve=(points,first)=>{points=points.map(at);if(first)ink.moveTo(...points[0]);for(let i=0;i<points.length-1;i++){const a=points[Math.max(0,i-1)],b=points[i],c=points[i+1],d=points[Math.min(points.length-1,i+2)];
      ink.bezierCurveTo(b[0]+(c[0]-a[0])/6,b[1]+(c[1]-a[1])/6,c[0]-(d[0]-b[0])/6,c[1]-(d[1]-b[1])/6,...c);}};
    curve(upper,true);curve(lower.slice().reverse(),false);ink.fill();
    const open=new THREE.CanvasTexture(lids);open.flipY=false;
    const {map}=skin.material;map.anisotropy=8;
    const flat=new THREE.Mesh(skin.geometry,new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{map:{value:map},bind:{value:skin.bindMatrix},axis:{value:new THREE.Vector2(own.x0,own.z0)},open:{value:open},corner:{value:new THREE.Vector3(x0,y1,px/1024)}},
      vertexShader:`attribute vec2 faceAt;uniform mat4 bind;uniform vec2 axis;varying vec2 at;varying vec3 mm;
        void main(){vec3 p=(bind*vec4(position,1.)).xyz;mm=p*1000.;at=uv;vec2 s=(faceAt-vec2(78.,56.))/vec2(100.,140.);gl_Position=vec4(s.x*2.-1.,1.-s.y*2.,1.-length(p.xz-axis)*4.,1.);if(faceAt.x==0.)gl_Position=vec4(9.,9.,9.,1.);}`,
      fragmentShader:'uniform sampler2D map,open;uniform vec2 axis;uniform vec3 corner;varying vec2 at;varying vec3 mm;void main(){float x=axis.x*1000.-abs(mm.x-axis.x*1000.);vec2 q=vec2(x-corner.x,corner.y-mm.y)*corner.z;float hole=all(greaterThan(q,vec2(0.)))&&all(lessThan(q,vec2(1.)))?texture2D(open,q).r:0.;gl_FragColor=vec4(texture2D(map,at).rgb,1.-hole);\n#include <colorspace_fragment>\n}'}));
    flat.frustumCulled=false;
    const stage=new THREE.Scene();stage.add(flat);renderer.render(stage,new THREE.Camera());
    result[kind]=renderer.domElement.toDataURL('image/webp',.92);
  }
  return result;
},openings);
for(const [kind,url] of Object.entries(sheets)){
  const data=Buffer.from(url.split(',')[1],'base64');
  await fs.writeFile(path.join(out,`face-${kind}.webp`),data);console.log(`face-${kind}.webp`,data.length);
}
await browser.close();server.close();
