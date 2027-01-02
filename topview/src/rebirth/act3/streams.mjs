// Water that runs level through the air. The rows are the map's own `veils` that
// carry a `drift`; what is shot through one is carried the way its threads go.
import {THREE} from '../../../characters/world-api.mjs';
import {wind} from '../foliage.mjs';

const noise=`
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}`;

export function createStreams(ctx,{amount=()=>1,lit=0xa9dcdc,shade=0x0c2a30}={}){
  const rows=(ctx.packet.campaign?.manifest?.veils??[]).filter(v=>v.drift);if(!rows.length)return null;
  const group=new THREE.Group(),run={value:1},tone={value:new THREE.Color(lit)},deep={value:new THREE.Color(shade)};group.name='level water';ctx.group.add(group);
  rows.forEach((row,n)=>{
    const [ax,ay]=row.a,dx=row.b[0]-ax,dy=row.b[1]-ay,L=Math.hypot(dx,dy),mid=(row.z[0]+row.z[1])/2,R=(row.z[1]-row.z[0])/2,cols=Math.ceil(L/1.1),sides=14,way=Math.sign(dx*row.drift[0]+dy*row.drift[1])||1;
    for(const layer of [0,1]){
      const p=[],uv=[],index=[],fat=layer?.62:1;
      for(let i=0;i<=cols;i++)for(let j=0;j<=sides;j++){
        const s=i/cols*L,a=j/sides*Math.PI*2,sw=1+.16*Math.sin(s*.31+n*2)+.10*Math.sin(s*.83+n),out=Math.cos(a)*row.half*fat*sw+Math.sin(s*.22+n)*.35,up=Math.sin(a)*R*.72*fat*sw+Math.sin(s*.17+n*3)*.35;
        p.push(ax+dx*s/L-dy/L*out,mid+up,ay+dy*s/L+dx/L*out);uv.push(s,j/sides);
        if(i&&j){const q=i*(sides+1)+j;index.push(q,q-1,q-sides-1,q-1,q-sides-2,q-sides-1);}
      }
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals();
      const m=ctx.own(new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,uniforms:{...wind,run,tone,deep},
        vertexShader:`uniform vec4 rbWind;varying vec2 vUv;varying vec3 vN,vV;varying float vFar;void main(){vUv=uv;vec3 p=position;p.y+=sin(p.x*.5+rbWind.z*2.1)*.09;p.x+=0.;vec4 v=viewMatrix*vec4(p,1.);vN=normalize(mat3(viewMatrix)*normal);vV=normalize(-v.xyz);vFar=-v.z;gl_Position=projectionMatrix*v;}`,
        fragmentShader:`uniform vec4 rbWind;uniform float run;uniform vec3 tone,deep;varying vec2 vUv;varying vec3 vN,vV;varying float vFar;${noise}
          void main(){float s=vUv.x*${way.toFixed(1)}-rbWind.z*${(6.2+layer*1.7).toFixed(1)},a=vUv.y*6.2832;vec2 c=vec2(cos(a),sin(a))*1.6+${(n*5+layer*11).toFixed(1)};
            float thread=vn(vec2(s*.42,c.x*3.1+c.y*1.7))*.6+vn(vec2(s*1.3,c.x*7.+c.y*5.))*.4,edge=1.-abs(dot(normalize(vN),normalize(vV)));
            float body=smoothstep(.36,.82,thread),ends=smoothstep(0.,3.5,vUv.x)*smoothstep(0.,3.5,${L.toFixed(2)}-vUv.x);
            vec3 col=mix(deep,tone*.62,body*body)+tone*pow(edge,3.)*.34;float al=ends*run*smoothstep(1.,3.5,vFar)*(${layer?'.26+.40*body':'.10+.34*body+.30*edge*edge'});
            if(al<.004)discard;gl_FragColor=vec4(col,al);}`}));
      const o=ctx.mesh(g,m,{role:'none',parent:group});o.frustumCulled=false;o.renderOrder=6+layer;o.name='level water';o.raycast=()=>{};
    }
    // Drops that have let go of it, going the same way.
    const count=Math.round(L*3.2),seed=new Float32Array(count*4);for(let i=0;i<seed.length;i++)seed[i]=ctx.rng(i,211+n);
    const g=new THREE.InstancedBufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);g.setAttribute('seed',new THREE.InstancedBufferAttribute(seed,4));g.instanceCount=count;
    const m=ctx.own(new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{...wind,run,tone,a:{value:new THREE.Vector3(way>0?ax:row.b[0],mid,way>0?ay:row.b[1])},b:{value:new THREE.Vector3(way>0?row.b[0]:ax,mid,way>0?row.b[1]:ay)}},
      vertexShader:`uniform vec4 rbWind;uniform vec3 a,b;attribute vec4 seed;varying vec2 vAt;varying float vGain;void main(){float t=fract(seed.x+rbWind.z*(.10+.05*seed.w));vec3 at=mix(a,b,t);float w=seed.y*6.28;at+=vec3(0.,sin(w)*${(R*1.25).toFixed(2)},cos(w)*${(row.half*1.5).toFixed(2)})*(.7+.6*seed.z);
        vec3 f=normalize(mat3(viewMatrix)*normalize(b-a));vec4 v=viewMatrix*vec4(at,1.);vGain=smoothstep(0.,.08,t)*(1.-smoothstep(.92,1.,t))*smoothstep(1.,3.,-v.z);vAt=position.xy;vec2 d=normalize(f.xy+1e-4),e=vec2(-d.y,d.x);v.xy+=d*position.x*(.10+.16*seed.w)+e*position.y*.022;gl_Position=projectionMatrix*v;}`,
      fragmentShader:`uniform float run;uniform vec3 tone;varying vec2 vAt;varying float vGain;void main(){float d=1.-length(vAt);if(d<=0.)discard;gl_FragColor=vec4(tone,d*vGain*.6*run);}`}));
    const o=ctx.mesh(g,m,{role:'none',parent:group});o.frustumCulled=false;o.renderOrder=9;o.name='level drops';o.raycast=()=>{};
  });
  const api={group,update(){run.value=THREE.MathUtils.clamp(amount(ctx),0,1);group.visible=run.value>.004;}};api.update();return api;
}
