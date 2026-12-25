#!/usr/bin/env node
// node tools/rebirth/map-c/kit/view.cjs <out.jpg> <set.glb> [name,name…] [--views 25/12/1,115/12/1] [--size 520x400] [--lod 0]
//   [--light day|dawn|night] [--person] [--per 3] [--with other.glb]
// One row per model, one cell per view (yaw/pitch/zoom[/target height 0..1]; yaw 0 looks at the +z side, 90 at the +x side).
// HR_* names carry the game's own pictures here, bound the same way as in play.
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const root=path.resolve(__dirname,'../../../..'),argv=process.argv.slice(2),opt={views:'25/12/1,115/12/1,205/12/1',size:'520x400',light:'day',lod:'0',per:'1'},list=[];
for(let i=0;i<argv.length;i++)if(argv[i].startsWith('--')){const k=argv[i].slice(2);opt[k]=k==='person'?true:argv[++i];}else list.push(argv[i]);
const [out,file,names='*']=list,types={'.mjs':'text/javascript','.js':'text/javascript'};
const server=http.createServer((q,r)=>{
  const u=decodeURIComponent(q.url.split('?')[0]);if(u==='/'){r.setHeader('content-type','text/html');return r.end('<body></body>');}
  fs.readFile(u.startsWith('/abs/')?u.slice(4):path.join(root,u),(e,d)=>{if(e){r.statusCode=404;return r.end();}r.setHeader('content-type',types[path.extname(u)]??'application/octet-stream');r.end(d);});
});
server.listen(0,'127.0.0.1',async()=>{
  const base='http://127.0.0.1:'+server.address().port,b=await chromium.launch({args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  try{
    const p=await b.newPage();p.on('console',m=>{if(m.type()==='error'||/^VIEW/.test(m.text()))console.log(m.text().slice(0,900));});p.on('pageerror',e=>console.log('ERR',e.message));
    await p.goto(base+'/');
    const url=await p.evaluate(async({file,names,opt})=>{
      const {THREE}=await import('/topview/characters/world-api.mjs'),{loadModels}=await import('/topview/src/rebirth/cover.mjs'),{createBinder}=await import('/topview/src/rebirth/m1/hero-kit.mjs');
      const {foliageMaterial}=await import('/topview/src/rebirth/foliage.mjs');
      const [pine,shrubs,props,inn,...models]=await Promise.all(['flora/pine.glb','flora/shrubs.glb','props/props.glb','tavern/tavern_set.glb',...[file,opt.with].filter(Boolean).map(f=>'../../..'+(f.startsWith('/')?'/abs'+f:'/'+f))].map(loadModels));
      const binder=createBinder({inn,pine,shrubs,props}),set=new Map(models.flatMap(m=>[...m]));binder.bind(set);
      const [W,H]=opt.size.split('x').map(Number),views=opt.views.split(',').map(v=>v.split('/').map(Number)),wanted=(names==='*'?[...set.keys()].filter(k=>!/_cloth$/.test(k)):names.split(',')),per=+opt.per;
      const cv=document.createElement('canvas');cv.width=W;cv.height=H;const r=new THREE.WebGLRenderer({canvas:cv,antialias:true,preserveDrawingBuffer:true});r.setSize(W,H,false);
      r.toneMapping=THREE.ACESFilmicToneMapping;r.shadowMap.enabled=true;r.shadowMap.type=THREE.PCFSoftShadowMap;
      const [sun,power,sky,soil,fill,expo,back]={day:[0xffe2bd,3.2,0xa9bcd6,0x6b5a45,1.7,1,0x8b98a5],dawn:[0xffb98c,2.4,0x8f8fb8,0x4d4038,1.7,1,0x6c6a86],night:[0x9fb4dc,1.1,0x5d6c94,0x2a2624,1.1,1.1,0x232a3c]}[opt.light];
      const scene=new THREE.Scene();scene.background=new THREE.Color(back);scene.add(new THREE.HemisphereLight(sky,soil,fill));
      const key=new THREE.DirectionalLight(sun,power);key.castShadow=true;key.shadow.mapSize.set(2048,2048);scene.add(key,key.target);
      const floor=new THREE.Mesh(new THREE.CircleGeometry(60,40).rotateX(-Math.PI/2),new THREE.MeshStandardMaterial({color:0x5d5140,roughness:1}));floor.receiveShadow=true;scene.add(floor);
      const sheet=document.createElement('canvas'),cols=views.length*per;sheet.width=W*cols;sheet.height=H*Math.ceil(wanted.length/per);const ctx=sheet.getContext('2d');ctx.font='15px sans-serif';
      for(const [i,name] of wanted.entries()){
        const group=new THREE.Group(),levels=set.get(name);if(!levels){console.log('VIEW missing '+name);continue;}
        let tris=0;for(const part of [...levels[+opt.lod]??levels[0],...set.get(name+'_cloth')?.[0]??[]]){
          const m=new THREE.Mesh(part.geometry,part.material);m.castShadow=m.receiveShadow=true;group.add(m);tris+=(part.geometry.index??part.geometry.attributes.position).count/3;}
        group.updateMatrixWorld(true);const box=new THREE.Box3().setFromObject(group,true),s=box.getSize(new THREE.Vector3()),c=box.getCenter(new THREE.Vector3());
        console.log('VIEW '+name+' tris '+tris+' size '+s.toArray().map(v=>v.toFixed(2))+' min '+box.min.toArray().map(v=>v.toFixed(2))+' '+group.children.map(m=>m.material.name).join(' '));
        if(opt.person){const m=new THREE.Mesh(new THREE.CapsuleGeometry(.19,1.34,6,14),new THREE.MeshStandardMaterial({color:0x9a9a9a}));m.position.set(box.max.x+.6,.86,c.z);m.castShadow=true;group.add(m);}
        scene.add(group);const R=s.length()/2;
        key.target.position.copy(c);key.position.copy(c).add(new THREE.Vector3(-1.05,.95,.8).multiplyScalar(R*2.4));key.shadow.bias=-.0004;key.shadow.normalBias=R*.004;Object.assign(key.shadow.camera,{left:-R*1.3,right:R*1.3,top:R*1.3,bottom:-R*1.3,near:.01,far:R*7});key.shadow.camera.updateProjectionMatrix();
        for(const [j,[yaw,pitch,zoom=1,ty=.5]] of views.entries()){
          const a=yaw*Math.PI/180,e=pitch*Math.PI/180,cam=new THREE.PerspectiveCamera(30,W/H,.02,300),t=new THREE.Vector3(c.x,Math.max(0,box.min.y)+s.y*ty,c.z),d=R/Math.sin(15*Math.PI/180)*.86/zoom;
          cam.position.set(t.x+Math.sin(a)*Math.cos(e)*d,t.y+Math.sin(e)*d,t.z+Math.cos(a)*Math.cos(e)*d);cam.lookAt(t);r.render(scene,cam);
          const x=(i%per*views.length+j)*W,y=Math.floor(i/per)*H;ctx.drawImage(cv,x,y);if(!j){ctx.fillStyle='#fff';ctx.fillText(name,x+8,y+18);}
        }
        scene.remove(group);
      }
      return sheet.toDataURL('image/jpeg',.9);
    },{file,names,opt});
    fs.writeFileSync(out,Buffer.from(url.split(',')[1],'base64'));console.log('wrote',out);
  }finally{await b.close();server.close();}
});
