import {THREE as T} from '../characters/world-api.mjs';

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
  g.setAttribute('color',new T.Float32BufferAttribute(colors,4));
  return g;
}

export function fireDisplay(group){
  const owned=[],matrix=new T.Matrix4(),q=new T.Quaternion(),size=new T.Vector3(),e=new T.Euler(),color=new T.Color();
  function batch(geometry,props,n){
    const m=new T.InstancedMesh(geometry,new T.MeshBasicMaterial(props),n);
    m.count=0;m.frustumCulled=false;m.raycast=()=>{};group.add(m);owned.push(m);
    return (x,y,z,w,h,d,yaw,lean,tint,gain=1)=>{
      if(m.count>=n)return;
      q.setFromEuler(e.set(0,yaw,lean,'YXZ'));
      matrix.makeRotationFromQuaternion(q).scale(size.set(w,h,d)).setPosition(x,y,z);
      m.setMatrixAt(m.count,matrix);m.setColorAt(m.count++,color.setHex(tint).multiplyScalar(gain));
    };
  }
  const blaze=batch(tongue(),{vertexColors:true,toneMapped:false,transparent:true,depthWrite:false},280);
  const mote=batch(new T.OctahedronGeometry(.5),{toneMapped:false},192);
  const smoke=batch(new T.IcosahedronGeometry(.5,1),{transparent:true,opacity:.106,depthWrite:false},96);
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
      void main(){gl_FragColor=vec4(.73,.26,.038,.38*pow(max(0.,1.-length(at)),2.8));}`
  }),96);
  halo.frustumCulled=false;halo.raycast=()=>{};halo.count=0;group.add(halo);owned.push(halo);
  function begin(){for(const mesh of owned)mesh.count=0;}
  function end(){
    for(const m of owned){
      m.visible=!!m.count;
      if(m.count){m.instanceMatrix.needsUpdate=true;if(m.instanceColor)m.instanceColor.needsUpdate=true;}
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
        .032*(1-v),.089*(1-v),.032,v,.32,0xff9236,1.5);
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
  return {begin,end,flame,patch,get count(){return owned[0].count;},dispose(){
    for(const m of owned){m.removeFromParent();m.dispose();m.geometry.dispose();m.material.dispose();}
  }};
}
