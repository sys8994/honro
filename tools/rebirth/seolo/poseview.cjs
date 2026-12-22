#!/usr/bin/env node
// Pose tester: plays the shipped motion pack on a rebirth GLB with the game's own Three.js.
// node poseview.cjs out.jpg model.glb --cells "Idle@0:0/5/1.9/.95/28;Walk@.25:180/5/1.9/.95/28;sit@0:…" [--light dusk|neutral|fire] [--size 500x800]
//   cell = clip@phase : yaw/pitch/span/targetY/fov[/tx/tz]   (span = visible height in metres), clip "bind", "sit" or "sit30" (hem bones pitched 30 degrees down) need no pack
//   [--focus] keeps only what the game's first-person lens keeps (left arm, right hand, bow, string, arrow)
//   [--engine] uses the game's own skin, hair and cornea materials (topview/src/rebirth/people.mjs, read only)
//   [--dump file.json] writes the world matrix of every named node per cell (for posecheck.py)
//   [--hide regex] [--only regex] [--wire] [--cols n] [--ortho] [--bone head]   (targets follow that bone, targetY becomes an offset)
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'../../..'),argv=process.argv.slice(2),opt={light:'dusk',size:'500x800',cells:'bind@0:0/3/1.95/.88/28'},files=[];
for(let i=0;i<argv.length;i++)if(argv[i].startsWith('--')){const k=argv[i].slice(2);opt[k]=['wire','ortho','ground','focus','engine'].includes(k)?true:argv[++i];}else files.push(path.resolve(argv[i]));
const out=files.shift(),[W,H]=opt.size.split('x').map(Number);
const server=http.createServer((q,r)=>{const u=decodeURIComponent(q.url.split('?')[0]),f=u.startsWith('/abs/')?'/'+u.slice(5):path.join(root,u);
 if(u==='/'){r.setHeader('content-type','text/html');return r.end('<body></body>');}
 fs.readFile(f,(e,d)=>{if(e){r.statusCode=404;return r.end();}r.setHeader('content-type',{'.mjs':'text/javascript','.js':'text/javascript'}[path.extname(f)]??'application/octet-stream');r.end(d);});});
server.listen(0,async()=>{
 const base='http://127.0.0.1:'+server.address().port,b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 try{const p=await b.newPage();p.on('console',m=>{if(m.type()==='error'||/^VIEW/.test(m.text()))console.log(m.text().slice(0,1500));});p.on('pageerror',e=>console.log('ERR',e.message));
 await p.goto(base+'/');
 const {url,dump}=await p.evaluate(async({file,W,H,opt})=>{
  const {THREE,GLTFLoader,MeshoptDecoder}=await import('/topview/characters/world-api.mjs'),{readMotionPack}=await import('/topview/src/motion-pack.mjs');
  const pack=readMotionPack(await (await fetch('/topview/assets/characters3d/seolo.motion.bin')).arrayBuffer());
  const cv=document.createElement('canvas');cv.width=W;cv.height=H;
  const r=new THREE.WebGLRenderer({canvas:cv,antialias:true,preserveDrawingBuffer:true});r.setSize(W,H,false);
  r.toneMapping=THREE.AgXToneMapping;r.toneMappingExposure=1.25;r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;
  const env=new THREE.Scene(),grad={dusk:[[.16,.2,.34],[.95,.55,.34],[.10,.09,.08],3],neutral:[[.7,.78,.9],[.9,.9,.88],[.32,.3,.27],0],fire:[[.05,.07,.13],[.16,.12,.13],[.05,.04,.03],0]}[opt.light];
  env.add(new THREE.Mesh(new THREE.SphereGeometry(10,48,32),new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,
   uniforms:{z:{value:new THREE.Vector3(...grad[0])},h:{value:new THREE.Vector3(...grad[1])},g:{value:new THREE.Vector3(...grad[2])},w:{value:grad[3]}},
   vertexShader:'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
   fragmentShader:'varying vec3 d;uniform vec3 z,h,g;uniform float w;void main(){vec3 n=normalize(d);float a=pow(max(0.,dot(normalize(n.xz),normalize(vec2(-.8,-.25)))),2.);vec3 c=mix(mix(h,z,.55*step(.5,w)*(1.-a)),z,smoothstep(0.,.5,n.y));c+=vec3(1.,.45,.18)*w*a*exp(-abs(n.y-.05)*9.);c=mix(c,g,smoothstep(.02,-.12,n.y));gl_FragColor=vec4(c,1.);}'})));
  const scene=new THREE.Scene();scene.environment=new THREE.PMREMGenerator(r).fromScene(env,.02).texture;scene.background=new THREE.Color(opt.light==='neutral'?0x8d9196:0x2b2d33);
  const key=new THREE.DirectionalLight(opt.light==='dusk'?0xffb27a:opt.light==='fire'?0x8fa3cc:0xffffff,opt.light==='fire'?.5:2.6);key.castShadow=true;key.shadow.mapSize.set(2048,2048);key.shadow.bias=-.0004;key.shadow.normalBias=.004;Object.assign(key.shadow.camera,{left:-1.3,right:1.3,top:1.3,bottom:-1.3,near:.01,far:8});scene.add(key,key.target);
  if(opt.light==='fire'){const f=new THREE.PointLight(0xff8a3c,14,12,2);f.position.set(1.0,.7,1.3);scene.add(f);}
  const loader=new GLTFLoader();loader.setMeshoptDecoder(MeshoptDecoder);
  const o=(await loader.loadAsync('/abs'+file)).scene;let tris=0;
  o.traverse(m=>{if(!m.isMesh)return;m.castShadow=m.receiveShadow=true;m.frustumCulled=false;tris+=(m.geometry.index?.count??m.geometry.attributes.position.count)/3;
   const label=m.name+' '+m.parent.name+' '+m.material.name;if(opt.hide&&new RegExp(opt.hide).test(label)||opt.only&&!new RegExp(opt.only).test(label))m.visible=false;if(opt.wire)m.material.wireframe=true;
   if(opt.focus){if(/skinned_body/.test(m.name+' '+m.parent.name)){const re=/^(upperarm|lowerarm|hand|index|middle|pinky|ring|thumb).*_l$|^(hand|index|middle|pinky|ring|thumb).*_r$/,arm=m.skeleton.bones.map(b=>re.test(b.name)),g=m.geometry,s=g.attributes.skinIndex,w=g.attributes.skinWeight,k=[],ix=[];for(let i=0;i<s.count;i++){let v=0;for(let j=0;j<4;j++)if(arm[s.getComponent(i,j)])v+=w.getComponent(i,j);k.push(v>=.55);}for(let i=0;i<g.index.count;i+=3){const a=[0,1,2].map(j=>g.index.getX(i+j));if(a.every(q=>k[q]))ix.push(...a);}g.setIndex(ix);console.log('VIEW focus '+m.material.name+' '+ix.length/3);}else if(!/^Seolo(Bow|Arrow)/.test(m.name+m.parent.name))m.visible=false;}});
  if(opt.engine)(await import('/topview/src/rebirth/people.mjs')).rebirthPeople(o);
  scene.add(o);console.log('VIEW tris='+tris);
  if(opt.ground){const g=new THREE.Mesh(new THREE.CircleGeometry(6,48).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({color:0x5a4c3c,roughness:1}));g.receiveShadow=true;scene.add(g);}
  const rest=[];o.traverse(n=>rest.push([n,n.position.clone(),n.quaternion.clone(),n.scale.clone()]));
  const dump={clips:pack.clips.map(c=>c.name),poses:{}},cells=opt.cells.split(';').filter(Boolean),cols=+(opt.cols??cells.length),sheet=document.createElement('canvas');sheet.width=W*cols;sheet.height=H*Math.ceil(cells.length/cols);const ctx=sheet.getContext('2d');
  const turn=(name,axis,deg)=>{const n=o.getObjectByName(name);n.updateWorldMatrix(true,false);const q=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(...axis),deg*Math.PI/180),pq=n.parent.getWorldQuaternion(new THREE.Quaternion());n.quaternion.premultiply(pq.clone().invert().multiply(q).multiply(pq));};
  cells.forEach((cell,i)=>{
   for(const [n,p,q,s] of rest){n.position.copy(p);n.quaternion.copy(q);n.scale.copy(s);}
   const [pose,view]=cell.split(':'),[clip,phase]=pose.split('@');
   if(/^sit/.test(clip)){for(const s of ['l','r']){const k=s==='l'?1:-1;turn('thigh_'+s,[1,0,0],-84);turn('thigh_'+s,[0,1,0],10*k);turn('calf_'+s,[1,0,0],80);turn('follow_hem_'+s,[1,0,0],+clip.slice(3)||0);turn('upperarm_'+s,[0,0,1],-35*k);turn('lowerarm_'+s,[1,0,0],-10);}}
   else if(clip!=='bind'){const c=pack.clips.find(c=>c.name===clip);if(!c)throw Error('no clip '+clip);const m=new THREE.AnimationMixer(o);m.clipAction(c).play();m.setTime(c.duration*Math.min(.9999,+phase||0));m.stopAllAction&&0;}
   o.updateMatrixWorld(true);if(opt.dump){const d=dump.poses[pose]={};o.traverse(n=>{if(n.isBone)d[n.name]=n.matrixWorld.toArray();});return;}
   let [yaw,pitch,span,ty,fov=28,tx=0,tz=0]=view.split('/').map(Number);const a=yaw*Math.PI/180,e=pitch*Math.PI/180,t=new THREE.Vector3(tx,ty,tz);
   if(opt.bone){t.add(o.getObjectByName(opt.bone).getWorldPosition(new THREE.Vector3()));}else if(clip!=='bind'&&!/^sit/.test(clip)){const w=o.getObjectByName('pelvis').getWorldPosition(new THREE.Vector3());t.x+=w.x;t.z+=w.z;}
   const d=opt.ortho?6:span/2/Math.tan(fov*Math.PI/360),cam=opt.ortho?new THREE.OrthographicCamera(-span/2*W/H,span/2*W/H,span/2,-span/2,.01,50):new THREE.PerspectiveCamera(fov,W/H,.02,50);
   cam.position.set(t.x+Math.sin(a)*Math.cos(e)*d,t.y+Math.sin(e)*d,t.z+Math.cos(a)*Math.cos(e)*d);cam.lookAt(t);
   key.target.position.set(t.x,.9,t.z);key.position.set(t.x,.9,t.z).add(new THREE.Vector3(-1.1,.85,.75).multiplyScalar(2.2));
   r.render(scene,cam);ctx.drawImage(cv,i%cols*W,Math.floor(i/cols)*H);
  });
  return {url:sheet.toDataURL('image/jpeg',.9),dump};
 },{file:files[0],W,H,opt});
 if(opt.dump){fs.writeFileSync(opt.dump,JSON.stringify(dump));return console.log('dumped',Object.keys(dump.poses).length);}
 fs.mkdirSync(path.dirname(path.resolve(out)),{recursive:true});fs.writeFileSync(out,Buffer.from(url.split(',')[1],'base64'));console.log('wrote',out);
 }finally{await b.close();server.close();}
});
