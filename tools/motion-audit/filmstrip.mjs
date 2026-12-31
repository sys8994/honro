// Time-ordered filmstrips of shipped clips, as the game plays them after
// motion pack, for looking at motion directly. One PNG per clip:
// columns are evenly spaced times, rows are camera angles (front three
// quarter, side, back). Optional bone overlay shows arms and legs through
// sleeves and skirts.
//
//   node tools/motion-audit/filmstrip.mjs <out-dir> <kind> [Clip ...] [--frames=8] [--views=35,90,180]
//        [--bones] [--raw] [--before] [--solve] [--glb=path] [--from=.2 --to=.6] [--cell=200x290] [--span=2.1 --focus=bone] [--video]
//
// --from/--to are shares of the clip (0..1).
//
// --raw shows the GLB's own animations (the source of the motion pack);
// --before shows what the game played before the pack (GLB clips with the
// recorded load-time repairs: the bake's input); --solve previews the bake (source → recorded repairs → scores and re-solve)
// without writing the pack; --glb renders another build of the model;
// --video writes every 60 Hz frame of the first view as PNGs for ffmpeg.
import {readFile,mkdir,writeFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import path from 'node:path';

const root=path.resolve(path.dirname(new URL(import.meta.url).pathname),'../..');
const require=createRequire('/opt/node-tools/node_modules/');
const types={'.mjs':'text/javascript','.js':'text/javascript','.json':'application/json','.glb':'model/gltf-binary',
  '.png':'image/png','.webp':'image/webp','.html':'text/html','.wasm':'application/wasm'};

export async function openStage({glb={}}={}){
  const {chromium}=require('playwright');
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN??'/usr/bin/google-chrome',
    args:['--no-sandbox','--enable-unsafe-swiftshader','--use-angle=swiftshader','--ignore-gpu-blocklist']});
  const context=await browser.newContext({viewport:{width:800,height:600}});
  await context.route('https://stage.invalid/**',async route=>{
    const url=new URL(route.request().url());
    if(url.pathname==='/')return route.fulfill({contentType:'text/html',body:'<!doctype html><body style="margin:0;background:#333"></body>'});
    const override=glb[url.pathname];
    try{
      const file=override??path.join(root,decodeURIComponent(url.pathname));
      return route.fulfill({contentType:types[path.extname(file)]??'application/octet-stream',body:await readFile(file)});
    }catch{return route.fulfill({status:404,body:''});}
  });
  const page=await context.newPage();
  page.on('pageerror',error=>console.error('page error:',error.message));
  page.on('console',message=>{if(message.type()==='error')console.error('console:',message.text());});
  await page.goto('https://stage.invalid/');
  await page.evaluate(async()=>{
    const {THREE:T,GLTFLoader,MeshoptDecoder}=await import('/topview/characters/world-api.mjs');
    const manifest=await (await fetch('/topview/assets/characters3d/manifest.json')).json();
    const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
    renderer.setClearColor(0x4a5160);renderer.autoClear=false;
    document.body.appendChild(renderer.domElement);
    const scene=new T.Scene();
    scene.add(new T.HemisphereLight(0xfff9f3,0xcfc6c4,1.5));
    for(const [x,y,z,n,c] of [[-4,6,5,2.05,0xffefe0],[3,2,-4,2.5,0xcde2ff],[4,0,4,.54,0xd7eaff]]){
      const light=new T.DirectionalLight(c,n);light.position.set(x,y,z);scene.add(light);
    }
    const grid=new T.GridHelper(4,16,0x8a93a3,0x626a79);scene.add(grid);
    const models=new Map();
    const limbs=[['upperarm_l','lowerarm_l',0xff5a4a],['lowerarm_l','hand_l',0xffb14a],['hand_l','middle_01_l',0xffe24a],
      ['upperarm_r','lowerarm_r',0x4aa3ff],['lowerarm_r','hand_r',0x4ae0ff],['hand_r','middle_01_r',0xb0ffea],
      ['thigh_l','calf_l',0xff5a4a],['calf_l','foot_l',0xffb14a],['foot_l','ball_l',0xffe24a],
      ['thigh_r','calf_r',0x4aa3ff],['calf_r','foot_r',0x4ae0ff],['foot_r','ball_r',0xb0ffea],
      ['pelvis','spine_03',0xffffff],['spine_03','neck_01',0xffffff],['neck_01','head',0xffffff],
      ['clavicle_l','upperarm_l',0xff9a8a],['clavicle_r','upperarm_r',0x9ac8ff]];
    async function load(kind,url,repair,solve){
      const key=kind+url+repair+solve;
      if(models.has(key))return models.get(key);
      const model=await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url);
      model.clips=new Map(model.animations.map(clip=>[clip.name,clip]));
      const sockets=manifest[kind]?.geometry?.sockets;
      if(solve){
        // Authoring preview: the bake's own stages on the source clips.
        const {repairActorClips}=await import('/tools/character-pipeline/motion-p0/legacy-repairs.mjs');
        const {produce}=await import('/tools/character-pipeline/motion-p0/produce.mjs');
        repairActorClips(kind,model,sockets?.casts??sockets?.markers);
        const {phrase}=await import('/tools/character-pipeline/motion-p0/phrases.mjs');
        phrase(kind,model);for(const clip of model.animations)model.clips.set(clip.name,clip);
        if(solve!=='before')produce(kind,model,solve===true?null:solve,sockets?.casts??{},sockets?.markers??{});
      }else if(repair&&manifest[kind]?.motion){
        const {applyMotionPack,readMotionPack}=await import('/topview/src/motion-pack.mjs');
        applyMotionPack(model,readMotionPack(await (await fetch('/topview/assets/characters3d/'+manifest[kind].motion.pack)).arrayBuffer()));
      }
      model.scene.traverse(node=>{if(node.isMesh)node.frustumCulled=false;});
      const overlay=new T.Group();
      const lines=limbs.filter(([a,b])=>model.scene.getObjectByName(a)&&model.scene.getObjectByName(b)).map(([a,b,color])=>{
        const geometry=new T.BufferGeometry().setAttribute('position',new T.BufferAttribute(new Float32Array(6),3));
        const line=new T.Line(geometry,new T.LineBasicMaterial({color,depthTest:false,transparent:true}));
        line.renderOrder=999;line.frustumCulled=false;overlay.add(line);
        return {line,a:model.scene.getObjectByName(a),b:model.scene.getObjectByName(b)};
      });
      model.overlay=overlay;model.lines=lines;model.mixer=new T.AnimationMixer(model.scene);
      models.set(key,model);
      return model;
    }
    window.clipList=async(kind,url,repair,solve=false)=>{
      const model=await load(kind,url,repair,solve);
      return [...model.clips.values()].filter(clip=>clip.tracks.length).map(clip=>({name:clip.name,duration:clip.duration}));
    };
    // times: seconds into the clip. Returns a PNG data URL of the sheet.
    window.sheet=async({kind,url,repair,solve=false,clip:name,times,views,cell:[w,h],bones,span=2.1,focus=null})=>{
      const model=await load(kind,url,repair,solve),clip=model.clips.get(name);
      renderer.setSize(w*times.length,h*views.length);
      renderer.setScissorTest(true);
      scene.add(model.scene);
      if(bones)scene.add(model.overlay);
      model.mixer.stopAllAction();
      const action=model.mixer.clipAction(clip);action.play();
      const pelvis=model.scene.getObjectByName(focus??'pelvis'),at=new T.Vector3(),p=new T.Vector3();
      const aspect=w/h,cam=new T.OrthographicCamera(-span*aspect/2,span*aspect/2,span/2,-span/2,.01,30);
      renderer.setViewport(0,0,w*times.length,h*views.length);renderer.setScissor(0,0,w*times.length,h*views.length);renderer.clear();
      times.forEach((time,column)=>{
        model.mixer.setTime(Math.min(time,clip.duration*.99999));
        model.scene.updateWorldMatrix(true,true);
        for(const {line,a,b} of model.lines){
          const array=line.geometry.attributes.position.array;
          a.getWorldPosition(p).toArray(array,0);b.getWorldPosition(p).toArray(array,3);
          line.geometry.attributes.position.needsUpdate=true;
        }
        pelvis.getWorldPosition(at);
        grid.position.set(0,0,0);
        views.forEach((view,row)=>{
          const t=view*Math.PI/180;
          const y0=focus?at.y:span/2-.12;
          cam.position.set(at.x+6*Math.sin(t),y0+1.2,at.z+6*Math.cos(t));
          cam.lookAt(at.x,y0,at.z);
          const y=h*(views.length-1-row);
          renderer.setViewport(w*column,y,w,h);renderer.setScissor(w*column,y,w,h);
          renderer.render(scene,cam);
        });
      });
      action.stop();scene.remove(model.scene);scene.remove(model.overlay);
      return renderer.domElement.toDataURL('image/png');
    };
  });
  const label=async(dataUrl,{title,times,views,cell:[w,h]})=>page.evaluate(async({dataUrl,title,times,views,w,h})=>{
    const image=new Image();image.src=dataUrl;await image.decode();
    const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height+22;
    const g=canvas.getContext('2d');g.fillStyle='#1d2026';g.fillRect(0,0,canvas.width,22);g.drawImage(image,0,22);
    g.font='13px sans-serif';g.fillStyle='#fff';g.fillText(title,6,15);
    g.font='12px sans-serif';
    times.forEach((time,i)=>{g.fillStyle='#ffe9a8';g.fillText(time,i*w+5,22+14);});
    views.forEach((view,i)=>{g.fillStyle='#a8d8ff';g.fillText(view,5,22+i*h+h-6);});
    return canvas.toDataURL('image/png');
  },{dataUrl,title,times,views,w,h});
  const save=async(file,dataUrl)=>writeFile(file,Buffer.from(dataUrl.split(',')[1],'base64'));
  return {browser,page,label,save};
}

const viewName=view=>({0:'front',35:'front 3/4',90:'left side',180:'back',270:'right side','-90':'right side'}[view]??`${view}°`);

if(import.meta.url===`file://${process.argv[1]}`){
  const args=process.argv.slice(2),flag=name=>args.find(arg=>arg.startsWith(`--${name}`))?.split('=')[1];
  const has=name=>args.includes(`--${name}`);
  const [out,kind,...clips]=args.filter(arg=>!arg.startsWith('--'));
  const frames=Number(flag('frames')??8),views=(flag('views')??'35,90,180').split(',').map(Number);
  const cell=(flag('cell')??'200x290').split('x').map(Number),repair=!has('raw');
  const span=Number(flag('span')??2.1),focus=flag('focus')??null;
  const glb=flag('glb'),url=glb?'/override.glb':`/topview/assets/characters3d/${kind}.glb`;
  const stage=await openStage({glb:glb?{'/override.glb':path.resolve(glb)}:{}});
  await mkdir(out,{recursive:true});
  const list=await stage.page.evaluate(([kind,url,repair,solve])=>window.clipList(kind,url,repair,solve),[kind,url,repair,has('solve')]);
  for(const clip of list.filter(clip=>!clips.length||clips.includes(clip.name))){
    const from=Number(flag('from')??0)*clip.duration,to=Number(flag('to')??1)*clip.duration;
    if(has('video')){
      const count=Math.round((to-from)*60),dir=path.join(out,`${kind}-${clip.name}`);
      await mkdir(dir,{recursive:true});
      for(let i=0;i<=count;i++){
        const png=await stage.page.evaluate(options=>window.sheet(options),{kind,url,repair,clip:clip.name,times:[from+i/60],views,cell,bones:has('bones'),span,focus,solve:has('before')?'before':has('solve')?[clip.name]:false});
        await stage.save(path.join(dir,`${String(i).padStart(4,'0')}.png`),png);
      }
      continue;
    }
    const times=Array.from({length:frames},(_,i)=>from+(to-from)*i/(frames-1));
    const png=await stage.page.evaluate(options=>window.sheet(options),{kind,url,repair,clip:clip.name,times,views,cell,bones:has('bones'),span,focus,solve:has('before')?'before':has('solve')?[clip.name]:false});
    const labelled=await stage.label(png,{title:`${kind} · ${clip.name} · ${clip.duration.toFixed(2)} s${has('before')?' · before (GLB + load-time repairs)':has('solve')?' · bake preview':repair?'':' · source'}`,
      times:times.map(time=>`${time.toFixed(2)}s`),views:views.map(viewName),cell});
    await stage.save(path.join(out,`${kind}-${clip.name}.png`),labelled);
    console.log(`${kind}-${clip.name}.png`);
  }
  await stage.browser.close();
}
