// Rigid monsters: solid parts, one bone each, one atlas, seven short clips.
// Metres, Y up, foot at the origin, front +Z. Shapes come from the pass kit's
// workshop; pictures from sets the repo already ships (see SHEETS).
import {readFileSync,writeFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {createRequire} from 'node:module';
import {Model,TAU,add,bakeAO,clamp,cross,dot,fbm,len,lerp,mul,noise,rng,square,sub,sweep,unit} from '../rebirth/map-m1/hero/kit.mjs';
export * from '../rebirth/map-m1/hero/kit.mjs';

const root=new URL('../../',import.meta.url);
const sharp=createRequire(import.meta.url)('sharp');

// name: file, image kind, crop, metres shown by the crop (across, along).
// The terrain set is Poly Haven rock_face_03 (CC0); the wood is this repo's own bake.
const SHEETS={
  wood:{file:'topview/assets/rebirth/tavern/tavern_set.glb',material:'RB_wood_smoked',crop:[0,0,.75,1],size:[1.1,2.1]},
  stone:{file:'topview/assets/rebirth/terrain/4a.webp',crop:[.02,.02,.9,.9],size:[1.2,1.2]},
  iron:{file:'topview/assets/world3d/props/cave-waterwheel.glb',material:'oxidized_metal',crop:[0,0,1,1],size:[1.0,1.0]},
};
function picture(sheet,normal){
  const bytes=readFileSync(new URL(sheet.file,root));
  if(!sheet.material)return normal?null:bytes;
  const n=bytes.readUInt32LE(12),doc=JSON.parse(bytes.subarray(20,20+n)),base=28+n;
  const m=doc.materials.find(m=>m.name===sheet.material),ref=normal?m.normalTexture:m.pbrMetallicRoughness.baseColorTexture;
  const t=doc.textures[ref.index],v=doc.bufferViews[doc.images[t.source??t.extensions.EXT_texture_webp.source].bufferView];
  return bytes.subarray(base+(v.byteOffset??0),base+(v.byteOffset??0)+v.byteLength);
}
/** One picture for a whole body. rows: [sheet, x, y, w, h, grade?] in atlas pixels. */
export async function atlas(size,rows){
  const cells={},layers=[],bumps=[];
  for(const [name,x,y,w,h,grade={}] of rows){
    const sheet=SHEETS[name],[cx,cy,cw,ch]=sheet.crop;
    cells[name]={x:(x+3)/size,y:(y+3)/size,w:(w-6)/size,h:(h-6)/size,size:grade.size??sheet.size};
    for(const normal of [false,true]){
      const source=picture(sheet,normal);if(!source)continue;
      const {width,height}=await sharp(source).metadata();
      let image=sharp(source).extract({left:Math.round(cx*width),top:Math.round(cy*height),width:Math.floor(cw*width),height:Math.floor(ch*height)}).resize(w,h,{fit:'fill'}).removeAlpha();
      if(!normal){
        if(grade.saturation!==undefined||grade.brightness)image=image.modulate({saturation:grade.saturation??1,brightness:grade.brightness??1});
        if(grade.gain)image=image.linear(grade.gain,grade.lift??[0,0,0]);
      }
      (normal?bumps:layers).push({input:await image.png().toBuffer(),left:x,top:y});
    }
  }
  const sheet=(background,list,quality)=>sharp({create:{width:size,height:size,channels:3,background}}).composite(list).jpeg({quality,chromaSubsampling:'4:2:0'}).toBuffer();
  return {cells,color:await sheet('#777',layers,84),normal:bumps.length?await sheet('rgb(128,128,255)',bumps,78):null};
}

export class Rig{
  constructor(kind,sheet,seed=7){
    Object.assign(this,{kind,sheet,model:new Model(),bones:new Map(),r:rng(seed),glows:new Map()});
  }
  bone(name,parent,at){this.bones.set(name,{parent,at});return this;}
  glow(name,color){this.glows.set(name,color);return this;}
  /** A window of the atlas big enough for `across` x `along` metres of this material. */
  window(mat,across,along){
    const c=this.sheet.cells[mat],k=Math.max(1,across/c.size[0],along/c.size[1]);
    const w=across/k/c.size[0]*c.w,h=along/k/c.size[1]*c.h;
    const x=c.x+this.r()*(c.w-w),y=c.y+this.r()*(c.h-h);
    return (a,b)=>[x+clamp(a/across)*w,y+clamp(b/along)*h];
  }
  key(bone,mat){if(!this.bones.has(bone))throw Error('no bone '+bone);return bone+'|'+mat;}
  /** A squared or round stick along a path. */
  stick(bone,mat,path,size,{tint=[1,1,1],bevel=.16,ring=square(bevel),up=null,ends=[1,1,1],wear=.10,taper=null,roll=0,soft=null}={}){
    const s=Array.isArray(size)?size:[size,size],length=path.slice(1).reduce((t,p,i)=>t+len(sub(p,path[i])),0);
    const around=Math.max(.02,(s[0]+s[1])*4*(ring.length===8?1:.8)),at=this.window(mat,around,Math.max(.02,length)),seed=this.r()*40;
    sweep(this.model,this.key(bone,mat),path,{
      size:t=>{const k=taper?taper(t):1;return [s[0]*k,s[1]*k];},ring,up,roll,soft,
      uv:(a,along)=>at(a*around,along),
      tint:(t,j,p)=>{const k=1+wear*2*(noise(p[0]*7+seed,p[1]*7,p[2]*7+j)-.5);return tint.map(v=>v*k);},
      jitter:(t,j)=>1+wear*.55*(noise(j*3.1+seed,t*5,seed)-.5),
      caps:{cell:[...at(around*.5,length*.5),.004,.004],tint:tint.map((v,i)=>v*ends[i])}});
    return this;
  }
  /** Turned or cut mass. rows: [y, radius]; sides<13 stays faceted. shape(p,j,i) moves a corner. */
  turn(bone,mat,rows,sides,{tint=[1,1,1],faceted=sides<13,phase=0,shape=null,at=[0,0,0],axis='y',capped=[true,true],shade=null}={}){
    const key=this.key(bone,mat),seed=this.r()*40;
    const swing=p=>axis==='x'?[p[1],p[0],-p[2]]:axis==='z'?[p[0],-p[2],p[1]]:p;
    const spot=(j,i)=>{const a=(i+phase)/sides*TAU,[y,r]=rows[j];let p=[Math.sin(a)*r,y,Math.cos(a)*r];if(shape)p=shape(p,j,i%sides);return add(at,swing(p));};
    const paint=(p,j)=>{const k=(shade?shade(j,p):1)*(1+.16*(fbm(p[0]*5+seed,p[1]*5,p[2]*5)-.5));return tint.map(v=>v*k);};
    const grid=rows.map((_,j)=>Array.from({length:sides+1},(_,i)=>spot(j,i%sides)));
    let run=0;
    for(let j=0;j+1<rows.length;j++){
      const tall=Math.max(.01,len(sub(grid[j+1][0],grid[j][0])));
      if(faceted)for(let i=0;i<sides;i++){
        const q=[grid[j][i],grid[j][i+1],grid[j+1][i+1],grid[j+1][i]],wide=Math.max(.01,len(sub(q[1],q[0])),len(sub(q[2],q[3])));
        let n=cross(sub(q[1],q[0]),sub(q[3],q[0]));if(len(n)<1e-7)n=cross(sub(q[2],q[1]),sub(q[3],q[1]));n=unit(n);
        const uv=this.window(mat,wide,tall),e=[[0,tall],[wide,tall],[wide,0],[0,0]];
        this.model.face(key,...q.map((p,k)=>this.model.vertex(key,p,n,uv(...e[k]),paint(p,j+(k>1)))));
      }
      else{
        const wide=TAU*Math.max(rows[j][1],rows[j+1][1]),uv=this.window(mat,wide,tall);
        const normal=(jj,i)=>{const a=grid[jj][(i+sides-1)%sides],b=grid[jj][(i+1)%sides],lo=grid[Math.max(0,jj-1)][i],hi=grid[Math.min(rows.length-1,jj+1)][i];
          const n=cross(sub(b,a),sub(hi,lo));return len(n)>1e-9?unit(n):[0,1,0];};
        const ids=[j,j+1].map((jj,k)=>Array.from({length:sides+1},(_,i)=>this.model.vertex(key,grid[jj][i],normal(jj,i%sides),uv(i/sides*wide,k?0:tall),paint(grid[jj][i],jj))));
        for(let i=0;i<sides;i++)this.model.face(key,ids[0][i],ids[0][i+1],ids[1][i+1],ids[1][i]);
      }
      run+=tall;
    }
    for(const end of [0,rows.length-1])if(capped[end?1:0]&&rows[end][1]>1e-4){
      const loop=grid[end].slice(0,sides),c=mul(loop.reduce((a,b)=>add(a,b)),1/sides),r=Math.max(...loop.map(p=>len(sub(p,c))));
      const n=mul(unit(cross(sub(loop[1],loop[0]),sub(loop[2],loop[1]))),end?1:-1),uv=this.window(mat,r*2,r*2);
      const x=unit(sub(loop[0],c)),y=cross(n,x);
      const ids=loop.map(p=>this.model.vertex(key,p,n,uv(r+dot(sub(p,c),x),r+dot(sub(p,c),y)),paint(p,end)));
      this.model.face(key,...(end?ids:ids.toReversed()));
    }
    return this;
  }
  /** A broken lump: a cut-down cube sphere with flat faces. */
  lump(bone,mat,at,size,{tint=[1,1,1],seed=this.r()*90,rough=.34,detail=2}={}){
    const key=this.key(bone,mat),s=Array.isArray(size)?size:[size,size,size];
    const push=p=>{const u=unit(p);let k=1e9;
      // Flat cleavage planes, not a ball.
      for(let i=0;i<9;i++){const d=unit([noise(i*3.7+seed,1,2)-.5,noise(i*3.7+seed,5,2)-.5,noise(i*3.7+seed,9,2)-.5]),c=dot(u,d);if(c>.05)k=Math.min(k,(.70+rough*noise(i+seed,3,3))/c);}
      k=Math.min(k,1.12);return add(at,[u[0]*k*s[0],u[1]*k*s[1],u[2]*k*s[2]]);};
    for(const [n,a,b] of [[[1,0,0],[0,1,0],[0,0,1]],[[-1,0,0],[0,0,1],[0,1,0]],[[0,1,0],[0,0,1],[1,0,0]],[[0,-1,0],[1,0,0],[0,0,1]],[[0,0,1],[1,0,0],[0,1,0]],[[0,0,-1],[0,1,0],[1,0,0]]]){
      const p=(i,j)=>push(add(add(n,a,i/detail*2-1),b,j/detail*2-1));
      for(let i=0;i<detail;i++)for(let j=0;j<detail;j++)for(const tri of [[p(i,j),p(i+1,j),p(i+1,j+1)],[p(i,j),p(i+1,j+1),p(i,j+1)]]){
        const q=unit(cross(sub(tri[1],tri[0]),sub(tri[2],tri[0]))),w=Math.max(.02,len(sub(tri[1],tri[0]))),h=Math.max(.02,len(sub(tri[2],tri[0]))),uv=this.window(mat,w,h);
        const k=.86+.30*this.r();this.model.face(key,...tri.map((v,m)=>this.model.vertex(key,v,q,uv(m===1?w:m===2?w*.6:0,m===2?h:0),tint.map(c=>c*k))));
      }
    }
    return this;
  }
  /** Dark cord: thin, slack, never shiny. */
  cord(bone,path,r=.016,{tint=[.13,.12,.135],taper=null}={}){
    return this.stick(bone,'wood',path,[r,r],{ring:Array.from({length:5},(_,i)=>[Math.cos(i*TAU/5),Math.sin(i*TAU/5)]),tint,wear:.2,soft:true,taper,ends:[1,1,1]});
  }
  /** Flat light: a sliver seen through a crack. */
  shine(bone,name,points,normal){
    const key=this.key(bone,name);this.model.face(key,...points.map(p=>this.model.vertex(key,p,normal,[0,0],[1,1,1])));return this;
  }
  finish({ao={},grime=null}={}){
    bakeAO(this.model,{rays:32,reach:.55,floor:.16,strength:.92,skip:new RegExp('\\|('+[...this.glows.keys(),'-'].join('|')+')$'),...ao});
    if(grime)for(const [name,p] of this.model.parts){
      if(this.glows.has(name.split('|')[1]))continue;
      for(let i=0;i<p.position.length;i+=3){const k=grime([p.position[i],p.position[i+1],p.position[i+2]],[p.normal[i],p.normal[i+1],p.normal[i+2]],name);
        for(let c=0;c<3;c++)p.color[i+c]=clamp(p.color[i+c]*(Array.isArray(k)?k[c]:k));}
    }
    return this;
  }
  /** clips: {name:seconds}; pose(clip,t)->{bone:{at?:offset,turn?:[x,y,z],size?:scale}}, bind-relative. */
  write(file,clips,pose,{roughness=.88,keys={}}={}){
    const chunks=[],views=[],accessors=[];let offset=0;
    const put=(array,type,component,target,bounds)=>{
      const b=Buffer.from(array.buffer,array.byteOffset,array.byteLength),pad=(4-b.length%4)%4;chunks.push(b,Buffer.alloc(pad));
      views.push({buffer:0,byteOffset:offset,byteLength:b.length,...(target&&{target})});offset+=b.length+pad;
      const width={SCALAR:1,VEC2:2,VEC3:3,VEC4:4,MAT4:16}[type],a={bufferView:views.length-1,componentType:component,count:array.length/width,type};
      if(bounds){a.min=Array(width).fill(Infinity);a.max=Array(width).fill(-Infinity);array.forEach((v,i)=>{a.min[i%width]=Math.min(a.min[i%width],v);a.max[i%width]=Math.max(a.max[i%width],v);});}
      accessors.push(a);return accessors.length-1;
    };
    const image=data=>{chunks.push(data,Buffer.alloc((4-data.length%4)%4));views.push({buffer:0,byteOffset:offset,byteLength:data.length});offset+=data.length+(4-data.length%4)%4;return {bufferView:views.length-1,mimeType:'image/jpeg'};};
    const names=[...this.bones.keys()],groups=new Map();let triangles=0;
    for(const [key,p] of this.model.parts){
      if(!p.index.length)continue;
      const [bone,mat]=key.split('|'),group=this.glows.has(mat)?mat:'body';
      const g=groups.get(group)??groups.set(group,{position:[],normal:[],uv:[],color:[],joint:[],index:[]}).get(group),base=g.position.length/3;
      for(const v of ['position','normal','uv','color'])for(const x of p[v])g[v].push(x);
      for(let i=0;i<p.position.length/3;i++)g.joint.push(names.indexOf(bone));
      for(const i of p.index)g.index.push(i+base);triangles+=p.index.length/3;
    }
    const materials=[],primitives=[],textures=[],images=[image(this.sheet.color)];textures.push({source:0,sampler:0});
    if(this.sheet.normal){images.push(image(this.sheet.normal));textures.push({source:1,sampler:0});}
    for(const [name,g] of groups){
      const n=g.position.length/3;if(n>65535)throw Error('too many vertices');
      const glow=this.glows.get(name);
      materials.push(glow?{name:'Cold light',pbrMetallicRoughness:{baseColorFactor:[.02,.02,.02,1],metallicFactor:0,roughnessFactor:1},emissiveFactor:glow,doubleSided:true}:
        {name:'Weathered body',pbrMetallicRoughness:{baseColorTexture:{index:0},metallicFactor:0,roughnessFactor:roughness},...(this.sheet.normal&&{normalTexture:{index:1,scale:.8}})});
      const normal=Int8Array.from({length:n*4},(_,i)=>i%4===3?0:Math.round(clamp(g.normal[(i>>2)*3+i%4],-1,1)*127));
      const color=Uint8Array.from({length:n*4},(_,i)=>i%4===3?255:Math.round(clamp(g.color[(i>>2)*3+i%4])*255));
      const joints=Uint8Array.from({length:n*4},(_,i)=>i%4?0:g.joint[i>>2]),weights=Uint8Array.from({length:n*4},(_,i)=>i%4?0:255);
      const stride=(a,type,component,normalized)=>{const id=put(a,type,component,34962);views[accessors[id].bufferView].byteStride=4;if(normalized)accessors[id].normalized=true;return id;};
      const nid=stride(normal,'VEC4',5120,true);accessors[nid].type='VEC3';
      primitives.push({material:materials.length-1,indices:put(Uint16Array.from(g.index),'SCALAR',5123,34963),attributes:{
        POSITION:put(Float32Array.from(g.position),'VEC3',5126,34962,true),NORMAL:nid,TEXCOORD_0:put(Float32Array.from(g.uv),'VEC2',5126,34962),
        COLOR_0:stride(color,'VEC4',5121,true),JOINTS_0:stride(joints,'VEC4',5121,false),WEIGHTS_0:stride(weights,'VEC4',5121,true)}});
    }
    const quat=([x,y,z])=>{const [a,b,c]=[x,y,z].map(v=>Math.cos(v/2)),[d,e,f]=[x,y,z].map(v=>Math.sin(v/2));
      // Yaw, then pitch, then roll (three.js order YXZ).
      return [d*b*c+a*e*f,a*e*c-d*b*f,a*b*f-d*e*c,a*b*c+d*e*f];};
    const nodes=names.map(name=>{const {parent,at}=this.bones.get(name),p=parent?this.bones.get(parent).at:[0,0,0];return {name,translation:sub(at,p),children:[]};});
    names.forEach((name,i)=>{const {parent}=this.bones.get(name);if(parent)nodes[names.indexOf(parent)].children.push(i);});
    for(const n of nodes)if(!n.children.length)delete n.children;
    const inverse=new Float32Array(names.flatMap(name=>{const [x,y,z]=this.bones.get(name).at;return [1,0,0,0, 0,1,0,0, 0,0,1,0, -x,-y,-z,1];}));
    const animations=[];
    for(const [clip,seconds] of Object.entries(clips)){
      const count=keys[clip]??(clip==='Death'?29:17),times=Float32Array.from({length:count},(_,i)=>i/(count-1)*seconds),input=put(times,'SCALAR',5126,0,true);
      const rows=Array.from({length:count},(_,i)=>pose(clip,i/(count-1))),channels=[],samplers=[];
      names.forEach((name,node)=>{
        const rest=nodes[node].translation;
        for(const [path,read,type] of [['translation',b=>add(rest,b?.at??[0,0,0]),'VEC3'],['rotation',b=>quat(b?.turn??[0,0,0]),'VEC4'],['scale',b=>b?.size??[1,1,1],'VEC3']]){
          const track=rows.map(row=>read(row[name]));
          if(path==='rotation')for(let i=1;i<track.length;i++)if(track[i].reduce((s,v,k)=>s+v*track[i-1][k],0)<0)track[i]=track[i].map(v=>-v);
          channels.push({name,path,track,type,node});
        }
      });
      animations.push({name:clip,input,channels,samplers});
    }
    // Every clip states what any clip moves: crossing between them never leaves a part behind.
    const moving=new Set();
    for(const a of animations)for(const c of a.channels){const rest=c.path==='translation'?nodes[c.node].translation:c.path==='scale'?[1,1,1]:[0,0,0,1];
      if(c.track.some(v=>v.some((x,i)=>Math.abs(x-rest[i])>1e-6)))moving.add(c.name+c.path);}
    for(const a of animations){
      a.samplers=[];a.channels=a.channels.filter(c=>moving.has(c.name+c.path)).map(c=>{
        a.samplers.push({input:a.input,output:put(Float32Array.from(c.track.flat()),c.type,5126)});
        return {sampler:a.samplers.length-1,target:{node:c.node,path:c.path}};});
      delete a.input;
    }
    const mesh=nodes.length;
    nodes.push({name:this.kind+'_skin',mesh:0,skin:0});
    const roots=names.map((n,i)=>this.bones.get(n).parent?-1:i).filter(i=>i>=0);
    const doc={asset:{version:'2.0',generator:'tools/character-pipeline/rigid-rig.mjs'},scene:0,scenes:[{nodes:[...roots,mesh]}],nodes,
      skins:[{joints:names.map((_,i)=>i),skeleton:roots[0],inverseBindMatrices:put(inverse,'MAT4',5126)}],
      meshes:[{name:this.kind,primitives}],materials,textures,images,samplers:[{magFilter:9729,minFilter:9987,wrapS:10497,wrapT:10497}],animations,accessors,bufferViews:views,buffers:[{byteLength:offset}]};
    const json=Buffer.from(JSON.stringify(doc)),pj=Buffer.concat([json,Buffer.alloc((4-json.length%4)%4,32)]),bin=Buffer.concat(chunks),head=Buffer.alloc(20),mid=Buffer.alloc(8);
    head.write('glTF',0);head.writeUInt32LE(2,4);head.writeUInt32LE(28+pj.length+bin.length,8);head.writeUInt32LE(pj.length,12);head.write('JSON',16);mid.writeUInt32LE(bin.length,0);mid.write('BIN\0',4);
    const bytes=Buffer.concat([head,pj,mid,bin]);writeFileSync(file,bytes);
    return {triangles,bytes:bytes.length,sha256:createHash('sha256').update(bytes).digest('hex')};
  }
}
