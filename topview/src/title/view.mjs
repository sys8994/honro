import {THREE} from '../../characters/world-api.mjs';
import {openRenderer,pendingLinks} from '../world3d-renderer.mjs';
import {cameras,cord,day,height,lantern as size,places,ranges,ridge,rough,seeded,stream,trail} from './land.mjs';
import * as glsl from './shaders.mjs';

const {RawShaderMaterial,BufferGeometry,BufferAttribute,InstancedBufferGeometry,InstancedBufferAttribute,Mesh}=THREE;

function openKit(buffer){
  const head=new DataView(buffer);
  if(head.getUint32(0,true)!==0x4b545248)throw Error('Title kit');
  const base=head.getUint32(4,true),{meshes,images}=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,8,base-8)));
  const view=(Type,[at,n])=>new Type(buffer,base+at,n);
  const models=Object.fromEntries(Object.entries(meshes).map(([key,{span,min,size,parts}])=>[key,{size,parts:parts.map(part=>{
    const geometry=new BufferGeometry();
    geometry.setAttribute('position',new BufferAttribute(view(Uint16Array,part.p),4,true));
    geometry.setAttribute('normal',new BufferAttribute(view(Int8Array,part.n),4,true));
    if(part.c)geometry.setAttribute('dye',new BufferAttribute(view(Uint8Array,part.c),4,true));
    if(part.uv)geometry.setAttribute('uv',new BufferAttribute(view(Uint16Array,part.uv),2,true));
    geometry.setIndex(new BufferAttribute(view(Uint16Array,part.index),1));
    return {geometry,name:part.material,frame:[...min,span],cut:[...part.low??[0,0],...part.wide??[1,1]]};
  })}]));
  const picture=async key=>{
    const texture=new THREE.Texture(await createImageBitmap(new Blob([view(Uint8Array,images[key])],{type:'image/webp'}),{premultiplyAlpha:'none',colorSpaceConversion:'none'}));
    texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.flipY=false;texture.anisotropy=4;texture.needsUpdate=true;
    if(key!=='barkNormal')texture.colorSpace=THREE.SRGBColorSpace;
    return texture;
  };
  return {models,pictures:async()=>Object.fromEntries(await Promise.all(Object.keys(images).map(async key=>[key,await picture(key)])))};
}

// Four independent clouds that repeat without a seam.
function makeGrain(){
  const n=256,data=new Uint8Array(n*n*4),random=seeded(71);
  for(let c=0;c<4;c++){
    const sum=new Float32Array(n*n);
    for(let o=0,size=4,gain=.5;o<6;o++,size*=2,gain*=.53){
      const grid=Float32Array.from({length:size*size},random),step=n/size;
      for(let y=0;y<n;y++){
        const j=y/step|0,v=y/step-j,b=v*v*(3-2*v),r0=j*size,r1=(j+1)%size*size;
        for(let x=0;x<n;x++){
          const i=x/step|0,u=x/step-i,a=u*u*(3-2*u),e=(i+1)%size;
          sum[y*n+x]+=gain*((grid[r0+i]*(1-a)+grid[r0+e]*a)*(1-b)+(grid[r1+i]*(1-a)+grid[r1+e]*a)*b);
        }
      }
    }
    let low=9,high=0;for(const v of sum){low=Math.min(low,v);high=Math.max(high,v);}
    for(let i=0;i<sum.length;i++)data[i*4+c]=255*(sum[i]-low)/(high-low);
  }
  const texture=new THREE.DataTexture(data,n,n);
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping;texture.magFilter=THREE.LinearFilter;texture.minFilter=THREE.LinearMipmapLinearFilter;
  texture.generateMipmaps=true;texture.anisotropy=8;texture.needsUpdate=true;return texture;
}
function makeRidges(){
  const w=2048,data=new Uint16Array(w*ranges);
  for(let k=0;k<ranges;k++)for(let x=0;x<w;x++)data[k*w+x]=THREE.DataUtils.toHalfFloat(ridge(k,((x+.5)/w-.5)*3.2));
  const texture=new THREE.DataTexture(data,w,ranges,THREE.RedFormat,THREE.HalfFloatType);
  texture.magFilter=THREE.LinearFilter;texture.minFilter=THREE.LinearFilter;texture.needsUpdate=true;return texture;
}
// Rows close up quickly with distance, so a few thousand points serve the whole valley.
function makeLand(){
  const across=140,along=150,p=[],n=[],bank=[],worn=[],index=[],e=.09;
  for(let j=0;j<=along;j++){
    const z=13.5-116*((j/along)**2.05),spread=17+(13.5-z)*.86;
    for(let i=0;i<=across;i++){
      const t=i/across*2-1,x=1+Math.sign(t)*Math.abs(t)**1.45*spread,s=stream(z);
      p.push(x,height(x,z),z);bank.push(Math.abs(x-s.x)-s.half);worn.push(trail(x,z));
      const r=e*(1+(13.5-z)*.12),nx=height(x-r,z)-height(x+r,z),nz=height(x,z-r)-height(x,z+r),l=Math.hypot(nx,2*r,nz);
      n.push(nx/l,2*r/l,nz/l);
    }
  }
  for(let j=0;j<along;j++)for(let i=0;i<across;i++){const a=j*(across+1)+i,b=a+across+1;index.push(a,a+1,b,b,a+1,b+1);}
  const geometry=new BufferGeometry();
  geometry.setAttribute('position',new BufferAttribute(new Float32Array(p),3));
  geometry.setAttribute('normal',new BufferAttribute(new Float32Array(n),3));
  geometry.setAttribute('bank',new BufferAttribute(new Float32Array(bank),1));geometry.setAttribute('worn',new BufferAttribute(new Float32Array(worn),1));geometry.setIndex(index);
  const river=new BufferGeometry(),rp=[],rb=[],ri=[];
  for(let j=0;j<=along;j++){
    const z=13.5-116*((j/along)**2.05),s=stream(z);
    for(let i=0;i<=14;i++){const t=(i/7-1)*(s.half+.55);rp.push(s.x+t,0,z);rb.push(Math.abs(t)-s.half);}
  }
  for(let j=0;j<along;j++)for(let i=0;i<14;i++){const a=j*15+i,b=a+15;ri.push(a,a+1,b,b,a+1,b+1);}
  river.setAttribute('position',new BufferAttribute(new Float32Array(rp),3));
  river.setAttribute('normal',new BufferAttribute(new Float32Array(rp.length),3));
  river.setAttribute('bank',new BufferAttribute(new Float32Array(rb),1));river.setIndex(ri);
  return {ground:geometry,river};
}
// A few worn planks on posts, out over the water. No boat is in.
function makeJetty(long){
  const p=[],n=[],uv=[],index=[],random=seeded(3),turn=new THREE.Matrix4(),v=new THREE.Vector3();
  const box=(x0,y0,z0,x1,y1,z1,lean=0,along=0)=>{
    const c=[(x0+x1)/2,(y0+y1)/2,(z0+z1)/2],h=[(x1-x0)/2,(y1-y0)/2,(z1-z0)/2],at=random();
    turn.makeRotationFromEuler(new THREE.Euler(lean*.6,lean*.5,lean));
    for(const [axis,sign] of [[0,1],[0,-1],[1,1],[1,-1],[2,1],[2,-1]]){
      const a=(axis+1)%3,b=(axis+2)%3,i=p.length/3;
      for(const [u,w] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
        const q=[0,0,0],m=[0,0,0];q[axis]=sign*h[axis];q[a]=u*h[a];q[b]=w*h[b];m[axis]=sign;
        const grainwise=a===along?[u*h[a],w*h[b]]:[w*h[b],u*h[a]];
        p.push(...v.fromArray(q).applyMatrix4(turn).add({x:c[0],y:c[1],z:c[2]}).toArray());n.push(...v.fromArray(m).transformDirection(turn).toArray());
        uv.push(at+grainwise[1]*.9,at*3+grainwise[0]*.55);
      }
      sign>0?index.push(i,i+1,i+2,i,i+2,i+3):index.push(i,i+2,i+1,i,i+3,i+2);
    }
  };
  const wide=.62;
  for(const z of [-.44,.44])box(-long,.30,z-.055,.25,.40,z+.055,0,0);
  for(let x=.2;x>-long-.05;x-=.215){
    if(Math.abs(x+long*.62)<.1)continue; // One plank has gone.
    const out=random()*.07;box(x-.095,.40,-wide-out,x+.095,.45,wide+random()*.07,(random()-.5)*.035,2);
  }
  for(const x of [-long+.12,-long*.5,-.35])for(const z of [-.52,.52])box(x-.06,-1.1,z-.06,x+.06,x<-long+.2&&z<0?1.02:.38,z+.06,(random()-.5)*.05,1);
  const geometry=new BufferGeometry();
  geometry.setAttribute('position',new BufferAttribute(new Float32Array(p),3));geometry.setAttribute('normal',new BufferAttribute(new Float32Array(n),3));
  geometry.setAttribute('uv',new BufferAttribute(new Float32Array(uv),2));geometry.setIndex(index);return geometry;
}
function crowd(geometry,rows){
  const many=new InstancedBufferGeometry();many.index=geometry.index;
  for(const name of ['position','normal','uv','dye'])if(geometry.attributes[name])many.setAttribute(name,geometry.attributes[name]);
  many.setAttribute('stand',new InstancedBufferAttribute(new Float32Array(rows.flatMap(r=>[r.x,r.y,r.z,r.scale])),4));
  many.setAttribute('turn',new InstancedBufferAttribute(new Float32Array(rows.flatMap(r=>[Math.cos(r.yaw),Math.sin(r.yaw)])),2));
  many.instanceCount=rows.length;return many;
}
// Pines stand apart near the water and close up on the slopes, until only shapes are left in the mist.
function woods(){
  const random=seeded(21),rows=[];
  for(let tries=0;rows.length<96&&tries<6000;tries++){
    const z=-6-random()**.75*46,x=2+(random()*2-1)*(13+(8-z)*.80),s=stream(z),edge=Math.abs(x-s.x)-s.half;
    const slope=Math.min(1,Math.max(0,(edge-5)/12));
    if(edge<4||random()>.10+.9*slope||trail(x,z)<2||Math.hypot(x-places.house.at[0],z-places.house.at[1])<5.2)continue;
    if(z>-19&&x>2&&x<9.5||z>-12&&x<13&&x>-6)continue; // The view past the lantern to the house.
    if(rows.some(r=>Math.hypot(r.x-x,r.z-z)<1.7+1.6*(1-slope)))continue;
    rows.push({x,z,y:height(x,z)-.12,yaw:random()*6.28,scale:.72+random()*.55});
  }
  return rows;
}
const near=(row,rows,gap)=>rows.some(r=>Math.hypot(r.x-row.x,r.z-row.z)<gap);
// What lies on the ground. Each kind gathers where it would: dry grass in tufts
// and along the bank, leaves in hollows and off the path, needles under the pine.
function litter(){
  const random=seeded(12),beds={};
  const sow=(name,count,scale,fit,reach=26)=>{
    const rows=beds[name]=[];
    for(let tries=0;rows.length<count&&tries<count*40;tries++){
      const z=10.8-random()**1.5*reach,x=1.6+(random()*2-1)*(7.5+(10.8-z)*.72),s=stream(z),edge=Math.abs(x-s.x)-s.half;
      if(edge<.05||random()>fit({x,z,edge,path:trail(x,z),tuft:rough(x*.5+3,z*.5,3)}))continue;
      rows.push({x,z,y:height(x,z)-.015,yaw:random()*6.28,scale:scale[0]+random()*(scale[1]-scale[0])});
    }
  };
  const step=(v,a,b)=>Math.min(1,Math.max(0,(v-a)/(b-a))),off=p=>step(p,.7,1.5);
  const tufts=({tuft,path})=>step(tuft,.50,.66)*off(path),shore=({edge})=>edge<1.5?.55:0;
  sow('grass_dry_v1',430,[.8,1.5],q=>Math.max(tufts(q),shore(q)*.8));
  sow('grass_dry_v2',430,[.8,1.6],q=>Math.max(tufts(q),shore(q)*.8));
  sow('grass_mid_v2',260,[.6,1.05],tufts);sow('grass_mid_v4',260,[.6,1.1],tufts);
  sow('grass_short_v2',420,[.7,1.3],q=>step(q.tuft,.42,.6)*off(q.path)*.8);
  sow('leaves_v1',330,[.6,1.1],q=>step(q.tuft,.62,.40)*step(q.edge,.4,1.2)*(q.path<.7?.25:.8));
  sow('leaves_v4',330,[.6,1.1],q=>step(q.tuft,.62,.40)*step(q.edge,.4,1.2)*(q.path<.7?.25:.8));
  sow('fernlet_v2',110,[.8,1.4],q=>step(q.tuft,.55,.7)*step(q.edge,1,2)*off(q.path));
  sow('twigs_v2',70,[.8,1.4],q=>q.edge>.8?.4:0);
  sow('needles_v1',90,[.9,1.5],q=>Math.hypot(q.x-places.pine.at[0],q.z-places.pine.at[1])<4.2?.9:0,14);
  sow('pebbles',190,[.6,1.6],q=>q.edge<.9?.9:q.path<1.1?.30:.03);
  const stones=(name,count,scale,fit,reach)=>{sow(name,count,scale,fit,reach);for(const r of beds[name])r.y-=.22*r.scale;};
  const lone=q=>places.guards.concat(places.waymark,places.stone,places.pine,places.cairn).every(p=>Math.hypot(p.at[0]-q.x,p.at[1]-q.z)>1.3)&&q.path>1&&Math.hypot(q.x-places.jetty.at[0],q.z-places.jetty.at[1])>1.4;
  stones('boulder',22,[.16,.46],q=>lone(q)&&q.edge<1.2?.5:lone(q)&&q.edge>4?.05:0);
  stones('boulder2',22,[.16,.55],q=>lone(q)&&q.edge<1.0?.5:lone(q)&&q.edge>4?.06:0);
  return beds;
}

// Same surface as every scene the title player can show.
export async function createTitleView(kitBuffer,canvas,signal,stop){
  const kit=openKit(kitBuffer),owned=new Set(),own=x=>(owned.add(x),x);
  const world=new THREE.Scene(),shadows=new THREE.Scene();
  world.matrixWorldAutoUpdate=true;
  const skins=await kit.pictures();
  for(const texture of Object.values(skins))own(texture);
  signal.throwIfAborted();
  const uniforms={clock:{value:0},flame:{value:1},dayDir:{value:new THREE.Vector3(...day).normalize()},
    lamp:{value:new THREE.Vector3()},eyeAt:{value:new THREE.Vector3()},grain:{value:own(makeGrain())},ridges:{value:own(makeRidges())},
    shade:{value:null},shadeFrom:{value:new THREE.Matrix4()},unproject:{value:new THREE.Matrix4()}};
  const material=({vertex,fragment},{defines,extra,...options}={})=>own(new RawShaderMaterial({glslVersion:THREE.GLSL3,
    vertexShader:vertex,fragmentShader:fragment,...(defines&&{defines}),uniforms:{...uniforms,...extra},...options}));
  const add=(geometry,mat,parent=world,order=0)=>{const mesh=new Mesh(own(geometry),mat);mesh.frustumCulled=false;mesh.renderOrder=order;parent.add(mesh);return mesh;};
  const colour=hex=>new THREE.Color(hex);

  const land=makeLand();
  add(land.ground,material(glsl.ground,{extra:{litter:{value:skins.litter},gravel:{value:skins.gravel}}}),world,2);
  add(land.river,material(glsl.water),world,3);
  const sheet=new BufferGeometry();sheet.setAttribute('position',new BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));
  add(sheet,material(glsl.sky,{depthWrite:false}),world,5);

  const looks={
    RB_bark_pine:{skin:skins.bark,relief:skins.barkNormal,tint:0x8d8780},RB_bark_pine_upper:{skin:skins.bark,tint:0x8c7d72},
    RB_foliage_pine:{skin:skins.needles,needles:true,tint:0x7f8b7c},
    RB_foliage_cover:{skin:skins.cover,needles:true,faded:true,tint:0xb4b0a2},
    RB_rock_boulder:{skin:skins.rock,world:true,tint:0xb4b2ac},RB_rock_boulder_b:{skin:skins.rock,world:true,tint:0xa9a8a2},RB_rock_outcrop_b:{skin:skins.rock,world:true,tint:0xb0aea6},
    RB_rock_granite:{skin:skins.rock,world:true,tint:0xd6d3ca},RB_metal_brass:{tint:0x4a4640},RB_rock_field:{skin:skins.rock,tint:0xc2bdb2},HR_rock:{skin:skins.rock,tint:0xc9c4b8},
    HR_heart:{skin:skins.timber,tint:0xf2e9dc},HR_wood:{skin:skins.timber,tint:0xf0e6d8},HR_old:{skin:skins.timber,tint:0xa89c8e},HR_log:{skin:skins.timber,tint:0x9a8c7c},RB_wood_old:{skin:skins.timber,tint:0xa89c8e},
    HR_pine:{skin:skins.bark,tint:0x9a9186},HR_twig:{tint:0x5a5148},HR_thatch:{skin:skins.straw,tint:0xa89f8c},HR_fringe:{skin:skins.straw,needles:false,both:true,tint:0x9a917e},HR_weave:{skin:skins.weave,tint:0xb0a690},
    HR_mud:{tint:0x8a7a66},HR_onggi:{tint:0x4a3a30},HR_hemp:{tint:0xb0a68e},HR_iron:{tint:0x3a3836},HR_char:{tint:0x1c1a18},HR_relic:{tint:0x6a6250},
    RB_cloth_rust:{tint:0x9c4a34,both:true},RB_cloth_wine:{tint:0x7c2c34,both:true},RB_cloth_hemp:{tint:0xb8ae98,both:true},rope:{tint:0xa08f6c},paper:{tint:0xb9b6aa,both:true},window:{tint:0xff8a3c,glow:.42},
    RB_wood_lantern:{skin:skins.wood,tint:0xffffff},'Warm hanji paper':{skin:skins.lantern,tint:0xffb468,glow:.95},
  };
  const dress=(part,look,options={})=>material(glsl.thing,{
    side:look.needles||look.both?THREE.DoubleSide:THREE.FrontSide,alphaToCoverage:!!look.needles,
    defines:{...(look.skin&&{SKIN:1}),...(look.world&&{WORLD:1}),...(look.faded&&{FADED:1}),...(part.geometry?.attributes.dye&&{DYED:1}),...(look.relief&&{RELIEF:1}),...(look.needles&&{NEEDLES:1}),...options.defines},
    extra:{skin:{value:look.skin??null},relief:{value:look.relief??null},tint:{value:colour(look.tint)},glow:{value:look.glow??0},
      frame:{value:new THREE.Vector4(...part.frame)},cut:{value:new THREE.Vector4(...part.cut)},limber:{value:options.limber??0}},
  });
  function stand(model,place,{limber=0}={}){
    const group=new THREE.Group(),[x,z]=place.at;
    group.position.set(x,height(x,z)-(place.sink??.08),z);group.rotation.set(0,place.yaw,place.lean??0);group.scale.setScalar(place.scale??1);
    for(const part of model.parts){
      const look=looks[part.name];if(!look)throw Error('Title kit material: '+part.name);
      add(part.geometry,dress(part,look,{limber}),group,look.needles?1:0);
      const dark=material(glsl.cast,{side:THREE.DoubleSide,extra:{skin:{value:look.skin??null},leafy:{value:look.needles?1:0},frame:{value:new THREE.Vector4(...part.frame)},cut:{value:new THREE.Vector4(...part.cut)}}});
      const mesh=new Mesh(part.geometry,dark);mesh.frustumCulled=false;mesh.position.copy(group.position);mesh.rotation.copy(group.rotation);mesh.scale.copy(group.scale);shadows.add(mesh);
    }
    world.add(group);return group;
  }
  const {models}=kit;
  const pine=stand(models.pine,places.pine,{limber:1});
  looks.jetty={skin:skins.wood,tint:0x8f8a82};
  const jetty=stand({parts:[{frame:[0,0,0,1],cut:[0,0,1,1],name:'jetty',geometry:makeJetty(places.jetty.long)}]},places.jetty);jetty.position.y=0;
  const guards=places.guards.map((place,i)=>stand(models[i?'guard2':'guard'],{...place,sink:.18}));
  stand(models.guard,{...places.waymark,sink:.2});
  const stone=stand(models.stone,{...places.stone,sink:.05});
  stand(models.cairn,places.cairn);
  stand(models.house,{...places.house,sink:.15});
  for(const [at,yaw,scale] of [[[13.4,-6.6],.4,.92],[[-9.6,-7.5],2.1,.9],[[15.6,2.2],1.2,.7]])stand(models.crag,{at,yaw,scale,sink:.9});
  const plain=(geometry,name)=>({frame:[0,0,0,1],cut:[0,0,1,1],name,geometry});
  const hang=(part,parent,order=0)=>add(part.geometry,dress(part,looks[part.name]),parent,order);
  const tie=(model,at,scale,yaw=0)=>{
    const group=new THREE.Group();group.position.copy(at);group.rotation.y=yaw;group.scale.setScalar(scale);
    for(const part of model.parts){const mesh=hang(part,group);mesh.position.y=-(part.frame[1]+model.size[1]);}
    world.add(group);swing.push(group);
  };
  const swing=[],rope=(points,thick)=>hang(plain(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points),points.length*3,thick,6),'rope'),world);
  // A straw rope from post to post across the path, and what is tied to it.
  {
    const [a,b]=guards.map((g,i)=>new THREE.Vector3(0,models[i?'guard2':'guard'].size[1]*.56,.10).applyMatrix4((g.updateMatrixWorld(),g.matrixWorld)));
    const line=t=>a.clone().lerp(b,t).add({x:0,y:-1.5*t*(1-t),z:0});
    rope(Array.from({length:13},(_,i)=>line(i/12)),.024);
    for(const [i,t] of [.22,.5,.78].entries())tie(models[i&1?'knot2':'knot'],line(t),1.75,-.75+i*.15);
    for(const t of [.36,.64]){const strip=new THREE.PlaneGeometry(.055,.30,1,3);strip.translate(0,-.15,0);const mesh=hang(plain(strip,'paper'),world);mesh.position.copy(line(t));mesh.rotation.y=-.5;swing.push(mesh);}
  }
  // And one round the old tree, over the lantern's path.
  {
    pine.updateMatrixWorld();
    const ring=[],v=new THREE.Vector3(),bark=models.pine.parts.find(p=>p.name==='RB_bark_pine'),p=bark.geometry.attributes.position,[fx,fy,fz,fw]=bark.frame,base=pine.position.y;
    const girth=high=>{const slice=[];for(let i=0;i<p.count;i++){v.set(p.getX(i)*fw+fx,p.getY(i)*fw+fy,p.getZ(i)*fw+fz).applyMatrix4(pine.matrixWorld);if(Math.abs(v.y-base-high)<.42)slice.push(v.clone());}return slice;};
    for(let i=0;i<=20;i++){
      const angle=i/20*Math.PI*2,high=1.62+.08*Math.sin(angle+1),slice=girth(high),mid=slice.reduce((s,q)=>s.add(q),new THREE.Vector3()).divideScalar(slice.length||1);
      const out=Math.max(.12,...slice.map(q=>(q.x-mid.x)*Math.cos(angle)+(q.z-mid.z)*Math.sin(angle)));
      ring.push(new THREE.Vector3(mid.x+Math.cos(angle)*(out+.015),base+high,mid.z+Math.sin(angle)*(out+.015)));
    }
    rope(ring,.030);
    tie(models.knot,ring[7],1.9,-.45);
  }
  {const core=hang(plain(new THREE.BoxGeometry(.13,.15,.13),'window'),stone);core.position.y=models.stone.size[1]*.665;}
  // Someone is in: one window up the path.
  {const pane=hang(plain(new THREE.PlaneGeometry(.42,.50),'window'),world),h=places.house;pane.position.set(h.at[0]-.75,height(...h.at)+1.2,h.at[1]+2.55);pane.rotation.y=h.yaw;}

  const rows=woods();
  for(const [i,name] of ['far','far2'].entries())for(const part of models[name].parts)add(crowd(part.geometry,rows.filter((_,k)=>k%2===i)),dress(part,looks[part.name],{limber:1,defines:{MANY:1}}),world,1);

  for(const [name,bed] of Object.entries(litter()))for(const part of models[name].parts)
    add(crowd(part.geometry,bed),dress(part,looks[part.name],{defines:{MANY:1,...(/grass|fern/.test(name)&&{BLADES:1})}}),world,looks[part.name].needles?1:0);

  // The lantern hangs from the bough on a cord, and turns about its knot.
  const lantern=new THREE.Group(),hook=new THREE.Vector3(...places.hook);
  lantern.position.copy(hook);world.add(lantern);
  const drop=cord,box=models.lantern.size;
  for(const part of models.lantern.parts){
    const mesh=add(part.geometry,dress(part,looks[part.name]),lantern);
    mesh.scale.setScalar(size);mesh.position.y=-drop-(part.frame[1]+box[1])*size;
  }
  const line=own(new THREE.CylinderGeometry(.008,.008,drop+.1,5));line.translate(0,-drop/2,0);
  const cordPart={frame:[0,0,0,1],cut:[0,0,1,1]};add(line,dress(cordPart,{tint:0x4a3a2a}),lantern);

  let slot,renderer,target,warm=false,disposed=false;
  function dispose(){
    if(disposed)return;disposed=true;
    for(const item of owned)item.dispose();
    target?.dispose();target?.depthTexture?.dispose();for(const texture of Object.values(skins))texture.image?.close?.();
    world.clear();shadows.clear();slot?.release();
  }
  try{
    slot=openRenderer(canvas,'title',{dispose:stop??dispose,resources:()=>({geometries:renderer?.info.memory.geometries,textures:renderer?.info.memory.textures})});
    renderer=slot.renderer;const gl=slot.gl;
    canvas.dataset.renderer=gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL??gl.RENDERER);
  }catch(error){dispose();throw error;}
  renderer.sortObjects=true;renderer.autoClear=true;

  // The day does not move, so its shade is drawn once.
  function drawShade(){
    const size=1024;target=new THREE.WebGLRenderTarget(size,size,{depthTexture:new THREE.DepthTexture(size,size,THREE.UnsignedIntType)});
    const from=new THREE.OrthographicCamera(-13,13,13,-13,1,60),centre=new THREE.Vector3(5,1.5,0);
    from.position.copy(uniforms.dayDir.value).multiplyScalar(30).add(centre);from.lookAt(centre);from.updateMatrixWorld();
    renderer.setRenderTarget(target);renderer.render(shadows,from);renderer.setRenderTarget(null);
    uniforms.shade.value=target.depthTexture;
    uniforms.shadeFrom.value.multiplyMatrices(from.projectionMatrix,from.matrixWorldInverse);
  }
  const camera=new THREE.PerspectiveCamera(45,1,.1,400),eye=new THREE.Vector3(),look=new THREE.Vector3(),aim=new THREE.Vector3(),lean=[0,0,0,0];
  const calm=matchMedia('(prefers-reduced-motion: reduce)');
  addEventListener('pointermove',event=>{if(event.pointerType==='mouse'){lean[2]=event.clientX/innerWidth*2-1;lean[3]=event.clientY/innerHeight*2-1;}},{signal,passive:true});
  let before=0,shape=cameras.landscape;
  function pose(seconds,departure){
    const step=Math.min(1,Math.max(0,seconds-before)*1.6);before=seconds;
    if(!calm.matches)for(const k of [0,1])lean[k]+=(lean[k+2]-lean[k])*step;
    const go=departure*departure*(3-2*departure),breath=calm.matches?0:1;
    eye.fromArray(shape.eye);aim.fromArray(shape.target);
    eye.x+=lean[0]*.22+Math.sin(seconds*.11)*.10*breath;eye.y+=-lean[1]*.09+Math.sin(seconds*.17)*.035*breath;
    // Leaving, the view goes out past the lantern, along the water and into the mist.
    const s=stream(eye.z-9*go);eye.x+=(s.x+.6-eye.x)*go*.8;eye.z-=9*go;eye.y+=.35*go;
    aim.x+=(2.6-aim.x)*go*.7;aim.y+=.9*go;aim.z-=9*go;
    camera.position.copy(eye);camera.lookAt(look.copy(aim));camera.fov=shape.fov-3*go;camera.updateProjectionMatrix();camera.updateMatrixWorld();
    uniforms.eyeAt.value.copy(eye);uniforms.unproject.value.multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse);
  }
  function render(seconds,departure){
    uniforms.clock.value=seconds;
    uniforms.flame.value=.93+.06*Math.sin(seconds*2.13)+.035*Math.sin(seconds*5.3+1);
    lantern.rotation.set(.022*Math.sin(seconds*.71),.14*Math.sin(seconds*.17),.028*Math.sin(seconds*.92+.6)+.01);
    for(const [i,knot] of swing.entries())knot.rotation.z=.05*Math.sin(seconds*(.9+.07*i)+i*1.3)+.03*Math.sin(seconds*2.1+i);
    uniforms.lamp.value.set(0,-drop-box[1]*.5*size,0).applyEuler(lantern.rotation).add(hook);
    pose(seconds,departure);renderer.render(world,camera);slot.present();
  }
  async function firstDraw(seconds,departure){
    // The player can leave while the title shaders are linking. Three's
    // compileAsync timer would still read currentProgram on freed materials.
    renderer.compile(world,camera);
    const pending=pendingLinks(renderer);
    while(!disposed&&!slot.gl.isContextLost()){
      if(!pending?.()){warm=true;render(seconds,departure);return;}
      await new Promise(resolve=>requestAnimationFrame(resolve));
    }
  }
  return {
    resize(width,height,quality=1){
      const scale=quality*Math.min(2,devicePixelRatio,Math.sqrt(2764800/(width*height)));
      renderer.setSize(Math.max(1,Math.round(width*scale)),Math.max(1,Math.round(height*scale)),false);
      camera.aspect=width/height;shape=cameras[width<height?'portrait':'landscape'];
    },
    draw(seconds,departure=0){
      if(warm)return render(seconds,departure);
      drawShade();pose(seconds,0);
      return firstDraw(seconds,departure);
    },
    releaseUploads(){},
    stats:()=>({calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,width:canvas.width,height:canvas.height}),
    dispose,debug:{pine,camera,world,hook},
  };
}
