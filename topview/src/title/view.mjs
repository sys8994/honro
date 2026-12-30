import {THREE} from '../../characters/world-api.mjs';
import {openRenderer} from '../world3d-renderer.mjs';
import {cameras,height,moon,places,ridge,rough,seeded,stream} from './land.mjs';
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
  const w=2048,data=new Uint16Array(w*5);
  for(let k=0;k<5;k++)for(let x=0;x<w;x++)data[k*w+x]=THREE.DataUtils.toHalfFloat(ridge(k,((x+.5)/w-.5)*3.2));
  const texture=new THREE.DataTexture(data,w,5,THREE.RedFormat,THREE.HalfFloatType);
  texture.magFilter=THREE.LinearFilter;texture.minFilter=THREE.LinearFilter;texture.needsUpdate=true;return texture;
}
// Rows close up quickly with distance, so a few thousand points serve the whole valley.
function makeLand(){
  const across=140,along=150,p=[],n=[],bank=[],index=[],e=.09;
  for(let j=0;j<=along;j++){
    const z=13.5-116*((j/along)**2.05),spread=17+(13.5-z)*.86;
    for(let i=0;i<=across;i++){
      const t=i/across*2-1,x=1+Math.sign(t)*Math.abs(t)**1.45*spread,s=stream(z);
      p.push(x,height(x,z),z);bank.push(Math.abs(x-s.x)-s.half);
      const r=e*(1+(13.5-z)*.12),nx=height(x-r,z)-height(x+r,z),nz=height(x,z-r)-height(x,z+r),l=Math.hypot(nx,2*r,nz);
      n.push(nx/l,2*r/l,nz/l);
    }
  }
  for(let j=0;j<along;j++)for(let i=0;i<across;i++){const a=j*(across+1)+i,b=a+across+1;index.push(a,a+1,b,b,a+1,b+1);}
  const geometry=new BufferGeometry();
  geometry.setAttribute('position',new BufferAttribute(new Float32Array(p),3));
  geometry.setAttribute('normal',new BufferAttribute(new Float32Array(n),3));
  geometry.setAttribute('bank',new BufferAttribute(new Float32Array(bank),1));geometry.setIndex(index);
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
function makeBlades(count,plume){
  const random=seeded(plume?33:12),steps=plume?7:3,p=[],index=[],stand=[],trait=[];
  for(let i=0;i<=steps;i++)for(const x of [-1,1])p.push(x,i/steps,0);
  for(let i=0;i<steps;i++){const a=i*2;index.push(a,a+1,a+2,a+2,a+1,a+3);}
  for(let tries=0;stand.length<count*4&&tries<count*30;tries++){
    const z=9.4-(random()**1.6)*(plume?27:20),x=1.2+(random()*2-1)*(8+(9.4-z)*.75),s=stream(z),edge=Math.abs(x-s.x)-s.half;
    if(edge<.12)continue;
    if(plume){
      if(edge>3.4||rough(x*.42+7,z*.42,2)<.55||Math.hypot(x-places.boat.at[0],z-places.boat.at[1])<2.2)continue;
      // Never between the viewer and the lantern.
      if(z>4.4&&x>-2.2&&x<4.6)continue;
    }else if(random()>smoothTuft(x,z)+Math.max(0,.55-edge)*.5)continue;
    const tall=plume?1.05+random()*.6:(.13+random()*.24)*(.7+smoothTuft(x,z));
    stand.push(x,height(x,z)-.03,z,tall);trait.push(random()*6.283,.18+random()*.62,(plume?.011:.0095)*(.8+random()*.7),random());
  }
  const geometry=new InstancedBufferGeometry();
  geometry.setAttribute('position',new BufferAttribute(new Float32Array(p),3));geometry.setIndex(index);
  geometry.setAttribute('stand',new InstancedBufferAttribute(new Float32Array(stand),4));
  geometry.setAttribute('trait',new InstancedBufferAttribute(new Float32Array(trait),4));
  geometry.instanceCount=stand.length/4;return geometry;
}
const smoothTuft=(x,z)=>Math.min(1,Math.max(0,(rough(x*.55+3,z*.55,3)-.36)*3.2));

// A flat-bottomed ferry with a raised prow, drawn up on the shingle.
function makeBoat(){
  const p=[],n=[],uv=[],index=[];
  const quad=(a,b,c,d,u=1,v=.2,at=0)=>{
    const i=p.length/3,A=new THREE.Vector3(...a),ab=new THREE.Vector3(...b).sub(A),ad=new THREE.Vector3(...d).sub(A),m=ab.cross(ad).normalize();
    p.push(...a,...b,...c,...d);for(let k=0;k<4;k++)n.push(...m.toArray());uv.push(0,at,u,at,u,at+v,0,at+v);index.push(i,i+1,i+2,i,i+2,i+3);
  };
  const box=(x0,y0,z0,x1,y1,z1)=>{
    quad([x0,y1,z1],[x1,y1,z1],[x1,y1,z0],[x0,y1,z0]);quad([x0,y0,z1],[x1,y0,z1],[x1,y1,z1],[x0,y1,z1]);quad([x1,y0,z0],[x0,y0,z0],[x0,y1,z0],[x1,y1,z0]);
    quad([x1,y0,z1],[x1,y0,z0],[x1,y1,z0],[x1,y1,z1]);quad([x0,y0,z0],[x0,y0,z1],[x0,y1,z1],[x0,y1,z0]);
  };
  const N=16,at=i=>{
    const s=i/N*2-1,e=Math.abs(s)**2.5,bow=s<0?1:.62;
    return {z:s*2.45,b:.66*(1-.46*e),low:.02+.40*e*bow,high:.44+.44*Math.abs(s)**2.1*bow};
  };
  for(let i=0;i<N;i++){
    const a=at(i),c=at(i+1);
    for(const side of [-1,1]){
      const x=(row,t)=>side*row.b*(.74+.26*t),y=(row,t)=>row.low+(row.high-row.low)*t;
      for(let k=0;k<3;k++){ // Three lapped strakes.
        const t=k/3,u=(k+1)/3,o=.018*(k&1);
        const q=[[x(a,t)+side*o,y(a,t),a.z],[x(c,t)+side*o,y(c,t),c.z],[x(c,u)+side*o,y(c,u),c.z],[x(a,u)+side*o,y(a,u),a.z]];
        side>0?quad(q[1],q[0],q[3],q[2],.4,.12,k*.21+i*.05):quad(...q,.4,.12,k*.21+i*.05);
        const w=q.map(([X,Y,Z])=>[X-side*.05,Y,Z]);side>0?quad(...w,.4,.12,k*.17):quad(w[1],w[0],w[3],w[2],.4,.12,k*.17);
      }
      const r0=[side*(a.b+.035),a.high,a.z],r1=[side*(c.b+.035),c.high,c.z],r2=[side*(c.b-.06),c.high,c.z],r3=[side*(a.b-.06),a.high,a.z];
      side>0?quad(r0,r1,r2,r3,.4,.05):quad(r3,r2,r1,r0,.4,.05);
    }
    quad([-a.b*.74,a.low+.03,a.z],[-c.b*.74,c.low+.03,c.z],[c.b*.74,c.low+.03,c.z],[a.b*.74,a.low+.03,a.z],.4,.5,i*.03);
  }
  for(const s of [0,N]){const a=at(s),z=a.z;quad([-a.b*.74,a.low,z],[a.b*.74,a.low,z],[a.b,a.high+.05,z],[-a.b,a.high+.05,z],.5,.2);}
  for(const z of [-1.15,.25,1.35])box(-.60,.36,z-.11,.60,.40,z+.11);
  const m=new THREE.Matrix4().makeRotationY(.12).multiply(new THREE.Matrix4().makeRotationX(-.075)).setPosition(.30,.50,.2),start=p.length/3;
  box(-.022,-.022,-2.5,.022,.022,2.1);box(-.075,-.014,2.0,.075,.014,2.9); // The scull lies across the thwarts.
  const v=new THREE.Vector3();for(let i=start;i<p.length/3;i++)v.fromArray(p,i*3).applyMatrix4(m).toArray(p,i*3);
  const geometry=new BufferGeometry();
  geometry.setAttribute('position',new BufferAttribute(new Float32Array(p),3));geometry.setAttribute('normal',new BufferAttribute(new Float32Array(n),3));
  geometry.setAttribute('uv',new BufferAttribute(new Float32Array(uv),2));geometry.setIndex(index);return geometry;
}
function crowd(geometry,rows){
  const many=new InstancedBufferGeometry();many.index=geometry.index;
  for(const name of ['position','normal','uv'])many.setAttribute(name,geometry.attributes[name]);
  many.setAttribute('stand',new InstancedBufferAttribute(new Float32Array(rows.flatMap(r=>[r.x,r.y,r.z,r.scale])),4));
  many.setAttribute('turn',new InstancedBufferAttribute(new Float32Array(rows.flatMap(r=>[Math.cos(r.yaw),Math.sin(r.yaw)])),2));
  many.instanceCount=rows.length;return many;
}
function woods(){
  const random=seeded(5),rows=[];
  for(let tries=0;rows.length<64&&tries<900;tries++){
    const z=-7-random()**.8*62,x=1+(random()*2-1)*(12+(8-z)*.62),s=stream(z),edge=Math.abs(x-s.x)-s.half;
    if(edge<(z>-16?4.6:2.6)||rough(x*.09+2,z*.09,2)<.42||(z>-12&&x<9&&x>-7))continue;
    if(rows.some(r=>Math.hypot(r.x-x,r.z-z)<2.6))continue;
    rows.push({x,z,y:height(x,z)-.12,yaw:random()*6.28,scale:.72+random()*.42,tall:random()>.45});
  }
  return rows;
}

// Same surface as every scene the title player can show.
export async function createTitleView(kitBuffer,canvas,signal,stop){
  const kit=openKit(kitBuffer),owned=new Set(),own=x=>(owned.add(x),x);
  const world=new THREE.Scene(),shadows=new THREE.Scene();
  world.matrixWorldAutoUpdate=true;
  const skins=await kit.pictures();
  for(const texture of Object.values(skins))own(texture);
  signal.throwIfAborted();
  const uniforms={clock:{value:0},surge:{value:0},flame:{value:1},pixel:{value:.001},moonDir:{value:new THREE.Vector3(...moon).normalize()},
    lamp:{value:new THREE.Vector3()},eyeAt:{value:new THREE.Vector3()},grain:{value:own(makeGrain())},ridges:{value:own(makeRidges())},
    shade:{value:null},shadeFrom:{value:new THREE.Matrix4()},unproject:{value:new THREE.Matrix4()}};
  const material=({vertex,fragment},{defines,extra,...options}={})=>own(new RawShaderMaterial({glslVersion:THREE.GLSL3,
    vertexShader:vertex,fragmentShader:fragment,...(defines&&{defines}),uniforms:{...uniforms,...extra},...options}));
  const add=(geometry,mat,parent=world,order=0)=>{const mesh=new Mesh(own(geometry),mat);mesh.frustumCulled=false;mesh.renderOrder=order;parent.add(mesh);return mesh;};
  const colour=hex=>new THREE.Color(hex);

  const land=makeLand();
  add(land.ground,material(glsl.ground),world,2);
  add(land.river,material(glsl.water),world,3);
  const sheet=new BufferGeometry();sheet.setAttribute('position',new BufferAttribute(new Float32Array([-1,-1,0,3,-1,0,-1,3,0]),3));
  add(sheet,material(glsl.sky,{depthWrite:false}),world,5);
  add(makeBlades(5200,false),material(glsl.grass,{side:THREE.DoubleSide,extra:{root:{value:colour(0x23271a)},tip:{value:colour(0x8f8a5c)}}}),world,1);
  add(makeBlades(230,true),material(glsl.grass,{side:THREE.DoubleSide,defines:{PLUME:1},extra:{root:{value:colour(0x34301f)},tip:{value:colour(0x8d8062)}}}),world,1);

  const looks={
    RB_bark_pine:{skin:skins.bark,relief:skins.barkNormal,tint:0xab9a8e},RB_bark_pine_upper:{skin:skins.bark,tint:0xc98f72},
    RB_foliage_pine:{skin:skins.needles,needles:true,tint:0x9fb08e},HR_rock:{tint:0x837f76},
    RB_wood_lantern:{skin:skins.wood,tint:0xffffff},'Warm hanji paper':{skin:skins.lantern,tint:0xffd9a4,glow:2.4},
  };
  const dress=(part,look,options={})=>material(glsl.thing,{
    side:look.needles||look.both?THREE.DoubleSide:THREE.FrontSide,alphaToCoverage:!!look.needles,
    defines:{...(look.skin&&{SKIN:1}),...(look.relief&&{RELIEF:1}),...(look.needles&&{NEEDLES:1}),...options.defines},
    extra:{skin:{value:look.skin??null},relief:{value:look.relief??null},tint:{value:colour(look.tint)},glow:{value:look.glow??0},
      frame:{value:new THREE.Vector4(...part.frame)},cut:{value:new THREE.Vector4(...part.cut)},limber:{value:options.limber??0}},
  });
  function stand(model,place,{limber=0}={}){
    const group=new THREE.Group(),[x,z]=place.at;
    group.position.set(x,height(x,z)-(place.sink??.08),z);group.rotation.y=place.yaw;group.scale.setScalar(place.scale??1);
    for(const part of model.parts){
      const look=looks[part.name];if(!look)throw Error('Title kit material: '+part.name);
      add(part.geometry,dress(part,look,{limber}),group,look.needles?1:0);
      const dark=material(glsl.cast,{side:THREE.DoubleSide,extra:{skin:{value:look.skin??null},leafy:{value:look.needles?1:0},frame:{value:new THREE.Vector4(...part.frame)},cut:{value:new THREE.Vector4(...part.cut)}}});
      const mesh=new Mesh(part.geometry,dark);mesh.frustumCulled=false;mesh.position.copy(group.position);mesh.rotation.y=place.yaw;mesh.scale.copy(group.scale);shadows.add(mesh);
    }
    world.add(group);return group;
  }
  const {models}=kit;
  const pine=stand(models.pine,places.pine,{limber:1});
  stand(models.cairn,places.cairn);
  const boatPart={frame:[0,0,0,1],cut:[0,0,1,1],name:'RB_wood_lantern',geometry:makeBoat()};
  looks.boat={skin:skins.wood,tint:0xa89a88,both:true};boatPart.name='boat';
  const boat=stand({parts:[boatPart]},{...places.boat,sink:0});boat.position.y=.02;
  const rows=woods();
  for(const [key,want] of [['far',false],['tall',true]])for(const part of models[key].parts)
    add(crowd(part.geometry,rows.filter(r=>r.tall===want)),dress(part,looks[part.name],{limber:1,defines:{MANY:1}}),world,1);

  // The lantern hangs from the bough on a cord, and turns about its knot.
  const lantern=new THREE.Group(),hook=new THREE.Vector3(...places.hook);
  lantern.position.copy(hook);world.add(lantern);
  const drop=1.3,box=models.lantern.size;
  for(const part of models.lantern.parts){
    const mesh=add(part.geometry,dress(part,looks[part.name]),lantern);
    mesh.scale.setScalar(1.12);mesh.position.y=-drop-(part.frame[1]+box[1])*1.12;
  }
  const cord=own(new THREE.CylinderGeometry(.008,.008,drop+.1,5));cord.translate(0,-drop/2,0);
  const cordPart={frame:[0,0,0,1],cut:[0,0,1,1]};add(cord,dress(cordPart,{tint:0x4a3a2a}),lantern);
  const ribbons=[];
  for(const [i,row] of places.cloths.entries()){
    const geometry=new THREE.PlaneGeometry(row.wide??.13,row.long,2,14);geometry.translate(0,-row.long/2,0);
    const mesh=add(geometry,material(glsl.strip,{side:THREE.DoubleSide,extra:{phase:{value:i*1.7},tint:{value:colour(row.colour)}}}));
    mesh.position.fromArray(row.at);mesh.rotation.y=row.yaw??0;ribbons.push(mesh);
  }

  const card=new Float32Array([-1,-1,0,1,-1,0,1,1,0,-1,1,0]),random=seeded(9),count=190;
  const flock=new InstancedBufferGeometry();flock.setAttribute('position',new BufferAttribute(card,3));flock.setIndex([0,1,2,0,2,3]);
  flock.setAttribute('seed',new InstancedBufferAttribute(Float32Array.from({length:count*4},random),4));flock.instanceCount=count;
  const light={transparent:true,depthWrite:false,blending:THREE.CustomBlending,blendSrc:THREE.OneFactor,blendDst:THREE.OneFactor};
  add(flock,material(glsl.glints,light),world,8);add(flock,material(glsl.souls,light),world,9);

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

  // The moon does not move, so its shadow is drawn once.
  function drawShade(){
    const size=1024;target=new THREE.WebGLRenderTarget(size,size,{depthTexture:new THREE.DepthTexture(size,size,THREE.UnsignedIntType)});
    const from=new THREE.OrthographicCamera(-11,11,11,-11,1,60),centre=new THREE.Vector3(3,1.5,1);
    from.position.copy(uniforms.moonDir.value).multiplyScalar(30).add(centre);from.lookAt(centre);from.updateMatrixWorld();
    renderer.setRenderTarget(target);renderer.render(shadows,from);renderer.setRenderTarget(null);
    uniforms.shade.value=target.depthTexture;
    uniforms.shadeFrom.value.multiplyMatrices(from.projectionMatrix,from.matrixWorldInverse);
  }
  const camera=new THREE.PerspectiveCamera(45,1,.1,400),eye=new THREE.Vector3(),look=new THREE.Vector3(),aim=new THREE.Vector3(),lean=[0,0,0,0];
  const calm=matchMedia('(prefers-reduced-motion: reduce)');
  addEventListener('pointermove',event=>{if(event.pointerType==='mouse'){lean[2]=event.clientX/innerWidth*2-1;lean[3]=event.clientY/innerHeight*2-1;}},{signal,passive:true});
  let before=0,shape=cameras.landscape,tall=1;
  function pose(seconds,departure){
    const step=Math.min(1,Math.max(0,seconds-before)*1.6);before=seconds;
    if(!calm.matches)for(const k of [0,1])lean[k]+=(lean[k+2]-lean[k])*step;
    const go=departure*departure*(3-2*departure),breath=calm.matches?0:1;
    eye.fromArray(shape.eye);aim.fromArray(shape.target);
    eye.x+=lean[0]*.22+Math.sin(seconds*.11)*.10*breath;eye.y+=-lean[1]*.09+Math.sin(seconds*.17)*.035*breath;
    // Leaving, the view goes out over the water after the lights.
    const s=stream(eye.z-9*go);eye.x+=(s.x+.6-eye.x)*go*.8;eye.z-=9*go;eye.y+=.35*go;
    aim.x+=(2.6-aim.x)*go*.7;aim.y+=.9*go;aim.z-=9*go;
    camera.position.copy(eye);camera.lookAt(look.copy(aim));camera.fov=shape.fov-3*go;camera.updateProjectionMatrix();camera.updateMatrixWorld();
    uniforms.eyeAt.value.copy(eye);uniforms.unproject.value.multiplyMatrices(camera.matrixWorld,camera.projectionMatrixInverse);
    uniforms.pixel.value=2*Math.tan(THREE.MathUtils.degToRad(camera.fov/2))/tall;
  }
  function render(seconds,departure){
    uniforms.clock.value=seconds;uniforms.surge.value=departure*departure;
    uniforms.flame.value=.93+.06*Math.sin(seconds*2.13)+.035*Math.sin(seconds*5.3+1);
    lantern.rotation.set(.045*Math.sin(seconds*.83),.2*Math.sin(seconds*.21),.06*Math.sin(seconds*1.05+.6)+.02);
    uniforms.lamp.value.set(0,-drop-box[1]*.6,0).applyEuler(lantern.rotation).add(hook);
    pose(seconds,departure);renderer.render(world,camera);slot.present();
  }
  return {
    resize(width,height,quality=1){
      const scale=quality*Math.min(2,devicePixelRatio,Math.sqrt(2764800/(width*height)));
      renderer.setSize(Math.max(1,Math.round(width*scale)),Math.max(1,Math.round(height*scale)),false);
      tall=height;camera.aspect=width/height;shape=cameras[width<height?'portrait':'landscape'];
    },
    draw(seconds,departure=0){
      if(warm)return render(seconds,departure);
      drawShade();pose(seconds,0);
      return renderer.compileAsync(world,camera).then(()=>{if(disposed)return;warm=true;render(seconds,departure);});
    },
    releaseUploads(){},
    stats:()=>({calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,width:canvas.width,height:canvas.height}),
    dispose,debug:{pine,camera,world,hook},
  };
}
