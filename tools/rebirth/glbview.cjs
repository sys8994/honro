#!/usr/bin/env node
// Contact-sheet renderer for GLB assets, using the game's own Three.js bundle.
// node tools/rebirth/glbview.cjs out.jpg a.glb [b.glb …] [--views q,front,side,back,top,ground | "yaw/pitch/zoom/ty/fov"]
//   [--light dusk|neutral|fire] [--size 900x700] [--ground] [--human] [--anim Name@phase]
//   [--combine] all GLBs in one scene  [--cam ex/ey/ez/tx/ty/tz/fov,…] absolute three.js cameras instead of --views  [--fires x/y/z,…] warm lights
//   view tuple: degrees yaw (0 = +Z front), degrees pitch, zoom (1 fits bbox), ty (target height 0..1 of bbox), vertical fov
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'../..'),argv=process.argv.slice(2),opt={views:'q,front,side,back',light:'dusk',size:'900x700'},files=[];
for(let i=0;i<argv.length;i++)if(argv[i].startsWith('--')){const k=argv[i].slice(2);opt[k]=['ground','human','wire','combine'].includes(k)?true:argv[++i];}else files.push(path.resolve(argv[i]));
const out=files.shift(),[W,H]=opt.size.split('x').map(Number);
const named={q:'35/12/1/.5/30',front:'0/5/1/.5/30',side:'90/5/1/.5/30',back:'180/5/1/.5/30',top:'20/65/1/.5/30',ground:'25/2/.8/.35/45',head:'20/2/6/.93/25',face:'0/0/7/.93/25'};
const types={'.mjs':'text/javascript','.js':'text/javascript','.glb':'model/gltf-binary','.html':'text/html','.webp':'image/webp','.bin':'application/octet-stream'};
const server=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]);const f=u.startsWith('/abs/')?'/'+u.slice(5):path.join(root,u);
 if(u==='/'){r.setHeader('content-type','text/html');return r.end('<body></body>');}
 fs.readFile(f,(e,d)=>{if(e){r.statusCode=404;return r.end();}r.setHeader('content-type',types[path.extname(f)]??'application/octet-stream');r.end(d);});});
server.listen(0,async()=>{
 const base='http://127.0.0.1:'+server.address().port;
 const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 try{
 const p=await b.newPage();p.on('console',m=>{if(m.type()==='error'||/^VIEW/.test(m.text()))console.log(m.text().slice(0,1500));});p.on('pageerror',e=>console.log('ERR',e.message));
 await p.goto(base+'/');
 const url=await p.evaluate(async({files,views,W,H,opt})=>{
  const {THREE,GLTFLoader,MeshoptDecoder}=await import('/topview/characters/world-api.mjs');
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;
  const r=new THREE.WebGLRenderer({canvas:cv,antialias:true,preserveDrawingBuffer:true});r.setSize(W,H,false);
  r.toneMapping=THREE.AgXToneMapping;r.toneMappingExposure=1.25;r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;
  const env=new THREE.Scene();
  const grad={dusk:[[.16,.2,.34],[.95,.55,.34],[.10,.09,.08],3],neutral:[[.7,.78,.9],[.9,.9,.88],[.32,.3,.27],0],fire:[[.05,.07,.13],[.16,.12,.13],[.05,.04,.03],0]}[opt.light];
  env.add(new THREE.Mesh(new THREE.SphereGeometry(10,48,32),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,
   uniforms:{z:{value:new THREE.Vector3(...grad[0])},h:{value:new THREE.Vector3(...grad[1])},g:{value:new THREE.Vector3(...grad[2])},w:{value:grad[3]}},
   vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec3 d;uniform vec3 z,h,g;uniform float w;void main(){vec3 n=normalize(d);float a=pow(max(0.,dot(normalize(n.xz),normalize(vec2(-.8,-.25)))),2.);vec3 c=mix(mix(h,z,.55*step(.5,w)*(1.-a)),z,smoothstep(0.,.5,n.y));c+=vec3(1.,.45,.18)*w*a*exp(-abs(n.y-.05)*9.);c=mix(c,g,smoothstep(.02,-.12,n.y));gl_FragColor=vec4(c,1.);}'})));
  const pm=new THREE.PMREMGenerator(r),tex=pm.fromScene(env,.02).texture;
  const scene=new THREE.Scene();scene.environment=tex;scene.background=new THREE.Color(opt.light==='neutral'?0x8d9196:0x2b2d33);
  const key=new THREE.DirectionalLight(opt.light==='dusk'?0xffb27a:opt.light==='fire'?0x8fa3cc:0xffffff,opt.light==='fire'?.5:2.6);scene.add(key,key.target);
  if(opt.light==='fire'){const f=new THREE.PointLight(0xff8a3c,30,12,2);f.position.set(1.4,.6,1.6);scene.add(f);}
  const loader=new GLTFLoader();loader.setMeshoptDecoder(MeshoptDecoder);
  const sheet=document.createElement('canvas');sheet.width=W*views.length;sheet.height=H*(opt.combine?1:files.length);const ctx=sheet.getContext('2d');
  for(const f of (opt.fires||'').split(',').filter(Boolean)){const [x,y,z,k=12]=f.split('/').map(Number);const l=new THREE.PointLight(0xff9a4e,k,9,2);l.position.set(x,y,z);scene.add(l);}
  const cams=(opt.cam||'').split(',').filter(Boolean);if(cams.length){views=cams;sheet.width=W*cams.length;}
  for(let i=0;i<(opt.combine?1:files.length);i++){
   const g=await loader.loadAsync('/abs'+files[i]),o=g.scene;
   if(opt.combine)for(const f of files.slice(1))o.add((await loader.loadAsync('/abs'+f)).scene);
   if(opt.anim){const [n,ph]=opt.anim.split('@'),a=g.animations.find(a=>a.name===n);if(a){const m=new THREE.AnimationMixer(o);m.clipAction(a).play();m.setTime(a.duration*(+ph||0));}}
   o.updateMatrixWorld(true);let tris=0,mats=new Set(),texs=new Set();
   o.traverse(m=>{if(m.isMesh){m.castShadow=m.receiveShadow=true;m.frustumCulled=false;const c=m.geometry.index?m.geometry.index.count/3:m.geometry.attributes.position.count/3;tris+=c;for(const x of [].concat(m.material)){mats.add(x);if(/^RB_foliage/.test(x.name)){x.vertexColors=false;x.alphaTest=.45;x.transparent=false;x.side=THREE.DoubleSide;}if(opt.wire)x.wireframe=true;for(const v of Object.values(x))if(v?.isTexture)texs.add(v.image?.width+'x'+v.image?.height);}}});
   const box=new THREE.Box3().setFromObject(o,true),s=box.getSize(new THREE.Vector3()),c=box.getCenter(new THREE.Vector3());
   console.log('VIEW '+files[i].split('/').pop()+' tris='+tris+' mats='+mats.size+' tex='+[...texs].join(',')+' min='+box.min.toArray().map(v=>v.toFixed(3))+' max='+box.max.toArray().map(v=>v.toFixed(3)));
   const grp=new THREE.Group();grp.add(o);
   if(opt.ground){const m=new THREE.Mesh(new THREE.CircleGeometry(Math.max(s.x,s.z)*3,48).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({color:0x5a4c3c,roughness:1}));m.receiveShadow=true;m.position.y=opt.ground===true?0:box.min.y;grp.add(m);}
   if(opt.human){const m=new THREE.Mesh(new THREE.CapsuleGeometry(.2,1.32,6,16),new THREE.MeshStandardMaterial({color:0x888888}));m.position.set(box.max.x+.5,.86,c.z);grp.add(m);}
   scene.add(grp);const R=s.length()/2;
   key.position.copy(c).add(new THREE.Vector3(-1.1,.85,.75).multiplyScalar(R*2.5));key.target.position.copy(c);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.bias=-.0004;key.shadow.normalBias=R*.004;Object.assign(key.shadow.camera,{left:-R*1.2,right:R*1.2,top:R*1.2,bottom:-R*1.2,near:.01,far:R*6});key.shadow.camera.updateProjectionMatrix();key.shadow.map?.dispose();key.shadow.map=null;
   for(let j=0;j<views.length;j++){
    if(cams.length){const [ex,ey,ez,tx,ty,tz,fov]=cams[j].split('/').map(Number),cam=new THREE.PerspectiveCamera(fov,W/H,.05,500);cam.position.set(ex,ey,ez);cam.lookAt(tx,ty,tz);
     const R=14;key.target.position.set(tx,ty,tz);key.position.set(tx,ty,tz).add(new THREE.Vector3(-1.1,.85,.75).multiplyScalar(R*2.5));key.shadow.normalBias=.03;Object.assign(key.shadow.camera,{left:-R,right:R,top:R,bottom:-R,near:.1,far:R*6});key.shadow.camera.updateProjectionMatrix();r.render(scene,cam);ctx.drawImage(cv,j*W,i*H);continue;}
    const [yaw,pitch,zoom,ty,fov]=views[j].split('/').map(Number),a=yaw*Math.PI/180,e=pitch*Math.PI/180;
    const cam=new THREE.PerspectiveCamera(fov,W/H,.01,500),t=new THREE.Vector3(c.x,box.min.y+s.y*ty,c.z),d=R/Math.sin(Math.min(fov,2*Math.atan(Math.tan(fov*Math.PI/360)*W/H)*180/Math.PI)*Math.PI/360)*.92/zoom;
    cam.position.set(t.x+Math.sin(a)*Math.cos(e)*d,t.y+Math.sin(e)*d,t.z+Math.cos(a)*Math.cos(e)*d);cam.lookAt(t);
    r.render(scene,cam);ctx.drawImage(cv,j*W,i*H);
   }
   scene.remove(grp);
  }
  return sheet.toDataURL('image/jpeg',.9);
 },{files,views:opt.views.split(',').map(v=>named[v]??v),W,H,opt});
 fs.mkdirSync(path.dirname(path.resolve(out)),{recursive:true});fs.writeFileSync(out,Buffer.from(url.split(',')[1],'base64'));console.log('wrote',out);
 }finally{await b.close();server.close();}
});
