// Falling water. Sheets stand where the map's manifest says they do
// (`veils`), and the same rows bend what is shot through them. A sheet whose
// pull is negative climbs instead, and thins out where it lets go.
import {THREE} from '../../../characters/world-api.mjs';
import {wind} from '../foliage.mjs';

const noise=`
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}`;

/** rows: [{a:[x,y],b:[x,y],z:[foot,top]}], amount(ctx) 1 while it runs. */
export function createVeils(ctx,{rows=(ctx.packet.campaign?.manifest?.veils??[]).filter(v=>!v.drift),amount=()=>1,lit=0xbfe6e6,shade=0x1d4a50,glow=1,body:thick=1}={}){
  if(!rows.length)return null;
  const group=new THREE.Group();group.name='falling water';ctx.group.add(group);
  const run={value:1},tone={value:new THREE.Color(lit).multiplyScalar(.55*glow)},deep={value:new THREE.Color(shade)};
  const own=(vertexShader,fragmentShader,extra)=>ctx.own(new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,
    uniforms:{...wind,run,tone,deep,...extra},vertexShader,fragmentShader}));
  rows.forEach((row,n)=>{
    const up=row.pull<0,[ax,ay]=row.a,[bx,by]=row.b,[foot,top]=row.z,length=Math.hypot(bx-ax,by-ay),tall=top-foot,dx=(bx-ax)/length,dy=(by-ay)/length;
    // Three sheets a hand apart: threads in front of a body of water.
    for(const [layer,off] of [[0,-.34],[1,0],[2,.38]]){
      const cols=Math.max(8,Math.ceil(length/.8)),steps=18,p=[],uv=[],index=[];
      for(let j=0;j<=steps;j++)for(let i=0;i<=cols;i++){
        const u=i/cols,v=j/steps,s=u*length,bow=Math.sin(s*.55+n*2+layer)*.35+Math.sin(s*1.3+layer*3)*.13,out=off+bow+(1-Math.pow(1-v,1.6))*0;
        p.push(ax+dx*s-dy*out,top-tall*v,ay+dy*s+dx*out);uv.push(s,v*tall);
        if(i&&j){const k=j*(cols+1)+i;index.push(k,k-1,k-cols-1,k-1,k-cols-2,k-cols-1);}
      }
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(index);
      const o=ctx.mesh(g,own(`varying vec2 vUv;varying float vFar;uniform vec4 rbWind;uniform float run;
        void main(){vUv=uv;vec3 p=position;p.xz+=vec2(sin(rbWind.z*1.7+uv.x*.9+uv.y*.35),cos(rbWind.z*1.3+uv.x*.7-uv.y*.3))*.05*min(1.,uv.y*.2);
          vec4 v=viewMatrix*vec4(p,1.);vFar=-v.z;gl_Position=projectionMatrix*v;}`,`
        uniform vec4 rbWind;uniform float run;uniform vec3 tone,deep,sheet;uniform vec4 strand;varying vec2 vUv;varying float vFar;${noise}
        void main(){
          float t=rbWind.z,s=vUv.x+sheet.z,L=sheet.x,H=sheet.y,d=${up?'H-vUv.y':'vUv.y'};
          // Water falls faster the further it has fallen, so its threads stretch.
          float fall=sqrt(d*.9+.4)*6.-t*strand.x;
          float thread=vn(vec2(s*strand.y,fall*.32))*.62+vn(vec2(s*strand.z,fall*.7))*.38;
          float band=vn(vec2(s*.55,3.+d*.03)),open=smoothstep(.16,.52,band+.18*sin(s*.31));
          float edge=smoothstep(0.,1.3,vUv.x)*smoothstep(0.,1.3,L-vUv.x)*smoothstep(0.,.8,d)${up?'*(1.-smoothstep(H*.45,H,d))':''};
          float body=smoothstep(.34,.86,thread);
          float a=edge*open*mix(.10,.62,body)*strand.w*run*smoothstep(.8,3.2,vFar);
          // When it stops, it stops from the top.
          a*=smoothstep(0.,.25,run-(1.-d/H)*.72);
          vec3 c=mix(deep,tone,body*body)+tone*.8*${up?'(1.-smoothstep(0.,1.6,d))':'smoothstep(H-1.6,H,d)'}*vn(vec2(s*4.,t*3.));
          gl_FragColor=vec4(c,min(1.,a));
          if(a<.004)discard;
        }`,{
        // Keep the painted strands, but share one program per flow direction.
        sheet:{value:new THREE.Vector3(+length.toFixed(2),+tall.toFixed(2),layer*7.3+n*13.1)},
        strand:{value:new THREE.Vector4(7.4+layer*.8,3.1+layer*1.7,9.5+layer*3,+([.62,.85,.62][layer]*thick).toFixed(2))}
      }),{role:'none',parent:group});
      g.computeBoundingSphere();g.boundingSphere.radius+=.08; // two axes of .05 m sway
      o.renderOrder=6+layer;o.name='falling water';o.raycast=()=>{};
    }
    // Spray at the foot.
    const count=Math.round(length*9),seed=new Float32Array(count*4);for(let i=0;i<seed.length;i++)seed[i]=ctx.rng(i,61+n);
    const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);
    g.setAttribute('seed',new THREE.InstancedBufferAttribute(seed,4));g.instanceCount=count;
    const m=own(`uniform vec4 rbWind;uniform vec3 a,b;attribute vec4 seed;varying vec2 vAt;varying float vGain;
      void main(){float t=fract(seed.x+rbWind.z*(.28+.22*seed.w));vec3 at=mix(a,b,seed.y);float r=(seed.z-.5)*3.6;vec3 side=normalize(vec3(-(b-a).z,0.,(b-a).x));
        at+=side*r*(.35+t)+vec3(0.,.15+t*(1.-t)*(2.+3.*seed.w),0.);vec4 v=viewMatrix*vec4(at,1.);
        vGain=(1.-t)*smoothstep(0.,.15,t)*smoothstep(1.,3.5,-v.z);vAt=position.xy;v.xy+=position.xy*(.35+1.1*t)*(.6+.7*seed.w);gl_Position=projectionMatrix*v;}`,
      `uniform float run;uniform vec3 tone;varying vec2 vAt;varying float vGain;void main(){float d=1.-length(vAt);if(d<=0.)discard;gl_FragColor=vec4(tone*.85,d*d*vGain*.20*run);}`,
      {a:{value:new THREE.Vector3(ax,foot,ay)},b:{value:new THREE.Vector3(bx,foot,by)}});
    // Include the full arc, side drift and camera-facing quad of every drop.
    g.boundingSphere=new THREE.Sphere(new THREE.Vector3((ax+bx)/2,foot+1,(ay+by)/2),length*.5+5.6);
    const o=ctx.mesh(g,m,{role:'none',parent:group});o.renderOrder=9;o.name='spray';o.raycast=()=>{};
  });
  const api={group,update(){run.value=THREE.MathUtils.clamp(amount(ctx),0,1);group.visible=run.value>.004;}};
  api.update();return api;
}
