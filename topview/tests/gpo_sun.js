async ({angles,quality})=>{
  const {a}=g1,{scene:view}=a,{renderer:r,attached:{pipeline:f,parts:{sun}},THREE:T}=__rb;
  const {setGraphics}=await import('./topview/src/graphics-settings.mjs');
  const {shadow}=sun,canvas=r.domElement,gl=r.getContext(),w=canvas.width,h=canvas.height;
  const native=a.frame,update=view.updateArtilleryCamera,seed=f.finish.seed,render=f.render;
  let lens;
  const g=new T.PlaneGeometry(2,2),target=new T.WebGLRenderTarget(w,h,{depthBuffer:false});
  const s=new T.Scene(),c=new T.Camera(),m=new T.ShaderMaterial({
    uniforms:{map:{value:f.half.depthMap.value}},depthTest:false,depthWrite:false,
    vertexShader:'void main(){gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:'uniform highp sampler2D map;void main(){float z=texelFetch(map,ivec2(gl_FragCoord.xy),0).r;gl_FragColor=vec4(floor(fract(z*vec3(1.,256.,65536.))*256.)/255.,1.);}'});
  s.add(new T.Mesh(g,m));
  const pose=view.artilleryPose,origin=pose.position.clone(),look=pose.look.clone(),length=origin.distanceTo(look),fov=pose.fov;
  const paint=angle=>{
    pose.look.set(Math.cos(angle),-.14,Math.sin(angle)).normalize().multiplyScalar(length).add(pose.position);
    a.renderBattleFrame(a.engine,0,0,false);
    return shadow.matrix.clone();
  };
  const depth=(d,i)=>(d[i]+d[i+1]/256+d[i+2]/65536)/256;
  const frames=[];
  function grab(angle,save){
    const matrix=paint(angle),camera=lens.clone();
    const d=new Uint8Array(w*h*4),color=new Uint8Array(d.length);
    gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,color);
    if(save)frames.push(canvas.toDataURL().split(',')[1]);
    r.setRenderTarget(target);r.render(s,c);r.readRenderTargetPixels(target,0,0,w,h,d);r.setRenderTarget(null);
    const {width,height}=shadow.map,raw=new Uint8Array(width*height*4);
    r.readRenderTargetPixels(shadow.map,0,0,width,height,raw);
    const u=T.ShaderLib.standard.uniforms,t=u.hrTiles?.value,b=u.hrBlend?.value;
    const test=(x,y,z)=>{
      const i=4*(Math.floor(x*width)+width*Math.floor(y*height));
      // r179 packDepthToRGBA uses its fourth channel for the residual.
      return z>depth(raw,i)+raw[i+3]/(255*16777216);
    };
    const p=new T.Vector3();
    function occluded(point){
      const {x,y,z}=p.copy(point).applyMatrix4(matrix);
      // Compare one central light tap on the dominant tile. This isolates
      // camera-dependent projection changes from PCF / normal filtering.
      if(t?.x&&Math.max(Math.abs(x-b.x),Math.abs(y-b.y))>.37){
        const X=(x-.5)*t.x+t.z,Y=(y-.5)*t.y+t.w;
        return X>=0&&Y>=0&&X<1&&Y<1&&test(.5+.5*X,Y,z+shadow.bias*1.5);
      }
      return x>=0&&y>=0&&x<1&&y<1&&test(t?.x ? .5*x : x,y,z+shadow.bias);
    }
    return {d,color,camera,occluded,matrix};
  }
  // Evaluate identical light-space comparisons, not differences between two
  // screen pixels. Discard disoccluded surfaces by reprojection into B.
  function compare(A,B){
    const point=new T.Vector3(),q=new T.Vector3(),cells={};
    let total=0,changed=0,strong=0,delta=0,peak=0,location;
    for(let y=2;y<h;y+=4)for(let x=2;x<w;x+=4){
      const i=4*(x+w*y),z=depth(A.d,i);
      if(z<=0||z>=1)continue;
      point.set((x+.5)*2/w-1,(y+.5)*2/h-1,z*2-1).unproject(A.camera);
      q.copy(point).project(B.camera);
      const X=Math.floor((q.x+1)*w*.5),Y=Math.floor((q.y+1)*h*.5),j=4*(X+w*Y);
      if(X<0||Y<0||X>=w||Y>=h||Math.abs(depth(B.d,j)-(q.z+1)*.5)>5e-6)continue;
      total++;
      if(A.occluded(point)===B.occluded(point))continue;
      changed++;
      const diff=Math.abs(A.color[i+1]-B.color[j+1]);
      delta+=diff;
      if(diff<9)continue;
      strong++;
      const key=(x>>7)+','+((h-y)>>7);
      if((cells[key]=(cells[key]||0)+1)>peak){
        peak=cells[key];location={x,y:h-1-y,world:point.toArray()};
      }
    }
    return {total,changed,strong,delta,peak,location};
  }
  try{
    setGraphics('quality',quality);
    a.frame=()=>{};
    view.updateArtilleryCamera=()=>{view.lens=null;};
    f.render=function(...args){lens=args[1];return render.apply(this,args);};
    Object.defineProperty(seed,'value',{get:()=>0,set:()=>{},configurable:true});
    paint(0);let last=paint(0),moved=0;
    const bakes=view.worldStats.staticBakes,steps=72,candidates=[];
    const first=lens.quaternion.clone();
    for(let i=1;i<=steps;i++){
      const hi=i*2*Math.PI/steps,lo=(i-1)*2*Math.PI/steps,now=paint(hi);
      if(i===steps/2&&first.angleTo(lens.quaternion)<3)throw Error('Camera sweep was not applied');
      if(!now.equals(last)){moved++;candidates.push([lo,hi,last]);}
      last=now;
    }
    const sweep={steps,moved,bakes:view.worldStats.staticBakes-bakes};
    // Keep the actor, simulation, sun and yaw fixed across a vertical trip
    // and a full lens cycle. Include upper floors and the old depth switch.
    let shifted=0;
    const start=paint(0),eye=lens.position.clone(),angle=lens.fov;
    for(let i=1;i<=36;i++){
      const t=Math.sin(i*Math.PI/36);
      pose.position.y=origin.y+22*t;
      pose.fov=fov*(1+.4*t);
      if(!paint(0).equals(start))shifted++;
      if(i===18&&(lens.position.distanceTo(eye)<20||Math.abs(lens.fov-angle)<1))
        throw Error('Height / zoom sweep was not applied');
    }
    pose.position.copy(origin);pose.fov=fov;
    sweep.lift=shifted;
    sweep.liftBakes=view.worldStats.staticBakes-bakes-sweep.bakes;
    if(!angles){
      let best=-1;
      for(let [lo,hi,base] of candidates){
        for(let i=0;i<9;i++){
          const mid=(lo+hi)*.5;
          if(paint(mid).equals(base))lo=mid;else hi=mid;
        }
        const {strong}=compare(grab(lo),grab(hi));
        if(strong>best){best=strong;angles=[lo,hi];}
      }
      angles??=[0,.00017];
    }
    const [lo,hi]=angles,step=hi-lo;
    paint(lo-step);
    frames.push(canvas.toDataURL().split(',')[1]);
    const A=grab(lo,true),B=grab(hi,true),pair=compare(A,B);
    paint(hi+step);
    frames.push(canvas.toDataURL().split(',')[1]);
    if(!pair.total||!shadow.map||!sun.castShadow)throw Error('No valid receiver samples');
    return {angles,origin:origin.toArray(),sweep,pair,map:[shadow.map.width,shadow.map.height],
      matrices:[A.matrix.elements,B.matrix.elements],frames,error:gl.getError()};
  }finally{
    pose.look.copy(look);pose.position.copy(origin);pose.fov=fov;
    view.updateArtilleryCamera=update;f.render=render;
    target.dispose();g.dispose();m.dispose();
    delete seed.value;seed.value=0;a.frame=native;a.prev=performance.now();
    requestAnimationFrame(t=>a.frame(t));
  }
}
