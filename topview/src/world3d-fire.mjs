import {THREE as T} from '../characters/world-api.mjs';
import {uploadInstances} from './world3d-instance-upload.mjs';

// One tapered ribbon of colour per tongue. Different lean and pulse on each
// instance keep a stand of burning trees from breathing in unison.
function tongue(){
  const g=new T.LatheGeometry([[0,0],[.16,.036],[.225,.17],[.22,.31],[.131,.56],[.08,.71],[.046,.89],[0,1]]
    .map(([x,y])=>new T.Vector2(x,y)),6);
  const p=g.attributes.position,colors=[],c=new T.Color();
  for(let i=0;i<p.count;i++){
    const h=p.getY(i);
    p.setX(i,p.getX(i)+.129*Math.sin(h*8)*h);
    c.setHex(h<.2?0xffef99:h<.5?0xffb239:h<.7?0xf26319:0xb72e0b);
    colors.push(c.r,c.g,c.b,(1-h**1.5)*.92);
  }
  // At each pole two vertices of every other lathe triangle coincide.
  const faces=[],index=g.index.array;
  for(let i=0;i<index.length;i+=3){
    const a=index[i],b=index[i+1],d=index[i+2];
    if(p.getY(a)===p.getY(b)&&(p.getY(a)===0||p.getY(a)===1))continue;
    if(p.getY(b)===p.getY(d)&&(p.getY(b)===0||p.getY(b)===1))continue;
    faces.push(a,b,d);
  }
  g.setIndex(faces);
  g.setAttribute('color',new T.Float32BufferAttribute(colors,4));
  return g;
}

export function fireDisplay(group){
  const owned=[],matrix=new T.Matrix4(),q=new T.Quaternion(),size=new T.Vector3(),e=new T.Euler(),color=new T.Color();
  function batch(geometry,material,n){
    const m=new T.InstancedMesh(geometry,material,n);
    m.count=0;m.frustumCulled=false;m.raycast=()=>{};group.add(m);owned.push(m);
    return (x,y,z,w,h,d,yaw,lean,tint,gain=1)=>{
      if(m.count>=n)return;
      q.setFromEuler(e.set(0,yaw,lean,'YXZ'));
      matrix.makeRotationFromQuaternion(q).scale(size.set(w,h,d)).setPosition(x,y,z);
      m.setMatrixAt(m.count,matrix);m.setColorAt(m.count++,color.setHex(tint).multiplyScalar(gain));
    };
  }
  const blaze=batch(tongue(),new T.MeshBasicMaterial({vertexColors:true,toneMapped:false,transparent:true,depthWrite:false}),280);
  const mote=batch(new T.OctahedronGeometry(.5),new T.MeshBasicMaterial({toneMapped:false}),192);
  // Soft edges keep nearby jets of steam from reading as overlapping shells.
  const smoke=batch(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    transparent:true,depthWrite:false,
    vertexShader:`varying vec2 at;
      varying vec3 tint;
      void main(){
        at=position.xy;
        tint=instanceColor;
        vec4 c=modelViewMatrix*instanceMatrix[3];
        vec2 size=vec2(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz));
        c.xy+=vec2(at.x+.17*at.y,at.y)*size*vec2(.74,.52);
        gl_Position=projectionMatrix*c;
      }`,
    fragmentShader:`varying vec2 at;
      varying vec3 tint;
      void main(){
        gl_FragColor=vec4(tint,.174*(1.-smoothstep(.0,1.,length(at))));
        #include <colorspace_fragment>
      }`
  }),96);
  // A small soft skirt around hot cores, with normal depth testing.
  const halo=new T.InstancedMesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
    transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`varying vec2 at;
      void main(){
        at=position.xy;
        vec4 c=modelViewMatrix*vec4(instanceMatrix[3].xyz,1.);
        c.xy+=at*instanceMatrix[0].x;
        gl_Position=projectionMatrix*c;
      }`,
    fragmentShader:`varying vec2 at;
      void main(){gl_FragColor=sRGBTransferEOTF(vec4(.73,.26,.038,.38*pow(max(0.,1.-length(at)),2.8)));
        #include <colorspace_fragment>
      }`
  }),96);
  halo.frustumCulled=false;halo.raycast=()=>{};halo.count=0;group.add(halo);owned.push(halo);
  function begin(){for(const mesh of owned)mesh.count=0;}
  function end(){
    for(const m of owned){
      m.visible=!!m.count;
      if(m.count)uploadInstances(m);
    }
  }

  function flame(at,h,t,phase,level=0){
    const {x,y,z}=at;
    const clock=t*(level?8:4)+phase;
    if(halo.count<96){
      const radius=h*(level?.95:2.9)*(1+.085*Math.sin(clock));
      halo.setMatrixAt(halo.count++,matrix.makeScale(radius,radius,radius).setPosition(x,y+h*.31,z));
    }
    for(let i=0;i<(level?level+3:1);i++){
      const a=phase+i*2.41,d=i===0?0:h*.19;
      const r=clock+i*3.7;
      const k=h*(i?.35+.24*Math.cos(i):.91)*(.96+.21*Math.sin(r)+.12*Math.cos(r*1.79));
      blaze(x+Math.cos(a)*d,y,z+Math.sin(a)*d,k*.76,k,k*.76,a,.29*Math.sin(r*.64)-.12,0xfff1cc,1.45);
    }
    if(!level)return;
    for(let i=0;i<level+1;i++){
      const u=(phase+i/(level+1)+t*.58)%1;
      const d=h*(.25+.67*u)*Math.sin(u*Math.PI);
      smoke(x+h*(u*.36+.13*Math.sin(clock*.28+i)),y+h*(.53+u*1.46),z+h*.18*Math.sin(i*2.5+u),
        d,d*1.4,d*.82,u+i,u,0x514740);
      const v=(phase+t*(.86+.11*i)+i*.29)%1;
      mote(x+h*.22*Math.sin(i*4+v*5),y+h*(.45+v*1.14),z+h*.27*Math.cos(i+v*3),
        .032*(1-v),.089*(1-v),.032,v,.32,0xff9236,Math.min(1.5,h*5));
    }
  }
  function wisp({x,y,z},u,phase,wet){
    const d=Math.sqrt(Math.sin(Math.PI*u))*(wet?.46:.21);
    for(let i=0;i<3;i++){
      const s=d*(1-i*.21);
      smoke(x+.28*u+.12*Math.sin(phase+i+u*4),y+.19+i*.21+u*1.29,z+.12*Math.cos(phase+i),
        s,2.35*s,s,phase+i,.23,wet?0xeeeae1:0x9b938a,wet?1.38:1);
    }
  }
  function coals({at:{x,y,z},age,phase,land}){
    const u=age/1.18,k=1-u;
    if(!land&&halo.count<96){
      const d=k*.53;
      halo.setMatrixAt(halo.count++,matrix.makeScale(d,d,d).setPosition(x,y,z));
    }
    for(let i=0;i<5;i++){
      const a=phase+i*2.4,r=land?.15+u*.67:.25;
      const h=land?u*(1+i*.16)*(1-u)*2.08:.043*Math.sin(a);
      const d=k*(land?.079:.132);
      mote(x+r*Math.cos(a),y+h,z+r*Math.sin(a),d,d*(land?1.84:.55),d*.76,a,.1,
        land?0xffae52:0xff3712,k*(1.37+.23*Math.sin(17*age+a)));
    }
  }
  function patch(p,t,[dx,dy]=[0,0]){
    for(let i=0;i<9;i++){
      const a=i*2.4,d=.14*Math.sqrt(i);
      const x=p.x+d*Math.cos(a),z=p.y+d*Math.sin(a);
      const bed=p.z+dx*(x-p.x)+dy*(z-p.y);
      mote(x,bed+.024,z,.24,.037,.106,a,.05,i%3?0x3c2219:0xeb561d,.68+Math.sin(a+4*t)*.28);
      if(i%3===0)blaze(x,bed+.022,z,.096,.09+.04*Math.sin(t*9+i),.09,a,.12,0xff8e49);
    }
  }
  return {begin,end,flame,patch,wisp,coals,prepareFixtures(draws){
    // Authored lamps use the level-zero tongue and halo. Leave embers and
    // smoke on their existing demand path.
    const tongue=owned[0];
    if(!tongue.instanceColor)tongue.setColorAt(0,color.setHex(0xffffff));
    draws.push(tongue,halo);
  },get motes(){return owned[1].count;},get smoke(){return owned[2].count;},get count(){return owned[0].count;},dispose(){
    for(const m of owned){m.removeFromParent();m.dispose();m.geometry.dispose();m.material.dispose();}
  }};
}
