// Water that has lost its way down (15장). Three things, all read from the finished ground:
//   createRunnels  a film of water climbing along a ledge, thinner the higher it gets
//   createBeads    drops that let go of a pool and rise
//   createTidelines the level lines where the water of this cave has stood
import {THREE} from '../../../characters/world-api.mjs';
import {wind} from '../foliage.mjs';

const noise=`
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}`;
const groundOf=ctx=>{const c=ctx.spatial?.collision,own=f=>f.surfaceId==='ground';return (x,y)=>c?.support(x,y,Infinity,own)?.z??ctx.stone?.field.height(x,y)??0;};
const film=(ctx,uniforms,vertexShader,fragmentShader)=>ctx.own(new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2,uniforms:{...wind,...uniforms},vertexShader,fragmentShader}));

/** lines: [[x,y,half width]...] from the pool upward. amount(ctx): 1 while it runs. */
export function createRunnels(ctx,{lines,amount=()=>1,lit=0xbfe6e6,shade=0x123238}={}){
  const height=groundOf(ctx),run={value:1},p=[],uv=[],long=[],index=[],across=5;
  lines.forEach((points,n)=>{
    const curve=new THREE.CatmullRomCurve3(points.map(([x,y,w=.5])=>new THREE.Vector3(x,w,y)),false,'centripetal'),length=curve.getLength(),steps=Math.max(4,Math.ceil(length/.32)),from=p.length/3;
    for(let i=0;i<=steps;i++){const t=i/steps,q=curve.getPointAt(t),d=curve.getTangentAt(t),l=Math.hypot(d.x,d.z)||1,wide=q.y*(.72+.28*Math.sin(i*.41+n*2))*(1-.35*t);
      for(let j=0;j<across;j++){const s=j/(across-1)*2-1,x=q.x-d.z/l*s*wide,y=q.z+d.x/l*s*wide;p.push(x,height(x,y)+.035,y);uv.push(s,t*length);long.push(t,n*7.3);
        if(i&&j){const k=from+i*across+j;index.push(k,k-1,k-across,k-1,k-across-1,k-across);}}}
  });
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setAttribute('along',new THREE.Float32BufferAttribute(long,2));g.setIndex(index);
  const o=ctx.mesh(g,film(ctx,{run,tone:{value:new THREE.Color(lit).multiplyScalar(.40)},deep:{value:new THREE.Color(shade)}},`attribute vec2 along;varying vec2 vUv,vAlong;varying float vFar;
    void main(){vUv=uv;vAlong=along;vec4 v=viewMatrix*vec4(position,1.);vFar=-v.z;gl_Position=projectionMatrix*v;}`,`uniform vec4 rbWind;uniform float run;uniform vec3 tone,deep;varying vec2 vUv,vAlong;varying float vFar;${noise}
    void main(){float t=rbWind.z,s=vUv.x*2.2+vAlong.y,m=vUv.y;
      float wander=(vn(vec2(m*.9,vAlong.y))-.5)*.9,side=abs(vUv.x+wander*.35);
      float thread=vn(vec2(s*3.1+wander,m*1.1-t*2.1))*.6+vn(vec2(s*7.3,m*2.7-t*3.4))*.4,pulse=vn(vec2(m*.55-t*.75,3.+vAlong.y));
      float edge=1.-smoothstep(.45,.95,side+(thread-.5)*.5),ends=smoothstep(0.,.03,vAlong.x)*(1.-smoothstep(.82,1.,vAlong.x+(thread-.5)*.2));
      float glint=smoothstep(.54,.86,thread+(pulse-.5)*.34),a=edge*ends*mix(.34,.80,glint)*smoothstep(.5,2.,vFar)*smoothstep(0.,.3,run*1.3-vAlong.x*.3);
      if(a<.004)discard;gl_FragColor=vec4(mix(deep*.5,tone,glint*glint*(.55+.7*pulse)),a);}`),{role:'none'});
  o.name='climbing water';o.renderOrder=5;o.frustumCulled=false;o.raycast=()=>{};
  const api={update(){run.value=THREE.MathUtils.clamp(amount(ctx),0,1);o.visible=run.value>.004;}};api.update();return api;
}

/** spots: [x,y,radius,level,how high,count]. */
export function createBeads(ctx,{spots,amount=()=>1,color=0xcfeeee}={}){
  const seed=[],at=[],run={value:1};spots.forEach(([x,y,r,level,tall,count],n)=>{for(let i=0;i<count;i++){const a=ctx.rng(i,1,n+40)*6.2832,d=Math.sqrt(ctx.rng(i,2,n+40))*r;at.push(x+Math.cos(a)*d,level,y+Math.sin(a)*d,tall*(.45+.55*ctx.rng(i,3,n+40)));seed.push(ctx.rng(i,4,n+40),ctx.rng(i,5,n+40));}});
  const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);
  g.setAttribute('at',new THREE.InstancedBufferAttribute(new Float32Array(at),4));g.setAttribute('seed',new THREE.InstancedBufferAttribute(new Float32Array(seed),2));g.instanceCount=seed.length/2;
  const o=ctx.mesh(g,film(ctx,{run,tone:{value:new THREE.Color(color)}},`uniform vec4 rbWind;attribute vec4 at;attribute vec2 seed;varying vec2 vAt;varying float vGain;
    void main(){float t=fract(seed.x+rbWind.z*(.055+.05*seed.y)),rise=t*t*(1.6-.6*t);vec3 p=at.xyz+vec3(sin(t*7.+seed.x*30.)*.10,rise*at.w,cos(t*6.+seed.y*30.)*.10);vec4 v=viewMatrix*vec4(p,1.);
      vGain=smoothstep(0.,.06,t)*(1.-smoothstep(.72,1.,t))*smoothstep(1.,3.,-v.z);vAt=position.xy;float r=(.022+.024*seed.y)*clamp(-v.z/9.,.22,1.);v.xy+=position.xy*vec2(r,r*(1.2+2.6*t));gl_Position=projectionMatrix*v;}`,
    `uniform float run;uniform vec3 tone;varying vec2 vAt;varying float vGain;void main(){float d=length(vAt);if(d>1.)discard;gl_FragColor=vec4(tone*mix(.22,.9,(1.-smoothstep(.0,.55,length(vAt-vec2(-.25,.3))))),(1.-d*d*.6)*vGain*run*.8);}`),{role:'none'});
  o.name='rising drops';o.renderOrder=8;o.frustumCulled=false;o.raycast=()=>{};
  const api={update(){run.value=THREE.MathUtils.clamp(amount(ctx),0,1);o.visible=run.value>.004;}};api.update();return api;
}

/** Lime left in level lines: box [x0,y0,x1,y1], levels, where(x,y) false to leave a place out. */
export function createTidelines(ctx,{box:[x0,y0,x1,y1],levels,where=()=>true,step=.4,color=[.19,.20,.17],wide=.17}){
  const height=groundOf(ctx),nx=Math.round((x1-x0)/step)+1,ny=Math.round((y1-y0)/step)+1,h=new Float32Array(nx*ny),p=[],n=[],tone=[],index=[];
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++)h[j*nx+i]=height(x0+i*step,y0+j*step);
  const at=(x,y)=>{const u=THREE.MathUtils.clamp((x-x0)/step,0,nx-1.001),v=THREE.MathUtils.clamp((y-y0)/step,0,ny-1.001),i=u|0,j=v|0,a=u-i,b=v-j,q=j*nx+i;return (h[q]*(1-a)+h[q+1]*a)*(1-b)+(h[q+nx]*(1-a)+h[q+nx+1]*a)*b;};
  const put=(a,b,level,k)=>{
    // The strip follows the face: from a hand above the line to a hand below it.
    for(const [x,y] of [a,b]){const gx=(at(x+.5,y)-at(x-.5,y)),gy=(at(x,y+.5)-at(x,y-.5)),l=Math.max(.3,Math.hypot(gx,gy)),dx=-gx/l,dy=-gy/l,s=Math.min(Math.max(l,.8),6),steep=THREE.MathUtils.smoothstep(l,.8,1.8),up=new THREE.Vector3(dx*s,1,dy*s).normalize();const run=Math.sin(x*.21+y*.13+level*4.1)+Math.sin(x*.09-y*.27+level*7.3)*.8+Math.sin(x*.9+y*.7+level)*.25,here=THREE.MathUtils.smoothstep(run,.15,.95),fat=.45+1.3*Math.abs(Math.sin(x*.33-y*.29+level*2.2))**2;for(const e of [.10*fat,0,-1.15*fat]){const v=wide*k*e,off=.03;p.push(x-dx*v/s+up.x*off,level+v+up.y*off,y-dy*v/s+up.z*off);n.push(up.x,up.y,up.z);
      const r=Math.sin(x*.41+y*.23+level*5)*.5+Math.sin(x*.19-y*.47+level*3)*.35+Math.sin(x*2.3+y*1.9+level)*.22+Math.sin(x*5.1-y*4.3)*.12;tone.push(...color,e?0:THREE.MathUtils.clamp(.34+r*.4,0,.55)*steep*here);}}
    const q=p.length/3-6;for(const o of [0,1])index.push(q+o,q+o+1,q+o+3,q+o+1,q+o+4,q+o+3);};
  for(let j=1;j<ny-2;j++)for(let i=1;i<nx-2;i++){
    const q=j*nx+i,a=h[q],b=h[q+1],c=h[q+nx+1],d=h[q+nx],lo=Math.min(a,b,c,d),hi=Math.max(a,b,c,d),x=x0+i*step,y=y0+j*step;
    if(hi-lo<step*.42)continue; // a level floor carries no line
    levels.forEach(([level,k=1])=>{if(level<=lo||level>=hi||!where(x,y))return;const gx=(b+c-a-d)/(2*step),gy=(c+d-a-b)/(2*step),s=Math.hypot(gx,gy);if(s<.8)return;
      const cut=[],side=(u,v,ax,ay,bx,by)=>{if((u<level)!==(v<level)){const t=(level-u)/(v-u);cut.push([x+(ax+(bx-ax)*t)*step,y+(ay+(by-ay)*t)*step]);}};
      side(a,b,0,0,1,0);side(b,c,1,0,1,1);side(c,d,1,1,0,1);side(d,a,0,1,0,0);if(cut.length===2)put(cut[0],cut[1],level,k);});}
  if(!index.length)return null;
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(n,3));g.setAttribute('color',new THREE.Float32BufferAttribute(tone,4));g.setIndex(index);
  const m=ctx.own(new THREE.MeshStandardMaterial({vertexColors:true,transparent:true,depthWrite:false,roughness:.8,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
  const o=ctx.mesh(g,m,{role:'none',parent:ctx.still});o.name='old water lines';o.receiveShadow=true;o.renderOrder=1;o.raycast=()=>{};return o;
}
