// Water let down through the arches of a gate: a lip, a curve, and the white at its foot.
import {THREE} from '../../../characters/world-api.mjs';
import {wind} from '../foliage.mjs';

/** rows: {x, half, from: where the level run to the lip begins, y:[lip, foot], z:[lip, foot]} in map metres, falling towards +y. */
export function createFalls(ctx,rows,{lit=0xc8d6dc,deep=0x1d2c33}={}){
  const p=[],uv=[],index=[],cols=5,steps=14;
  rows.forEach((r,n)=>{const first=p.length/3;for(let j=0;j<=steps;j++)for(let i=0;i<=cols;i++){const t=j/steps,u=i/cols*2-1,k=Math.max(0,(t-.14)/.86);p.push(r.x+u*r.half*(1+.10*k),r.z[0]+(r.z[1]-r.z[0])*k*k*(1.35-.35*k)+.04*Math.cos(u*4+n),r.y[0]+(r.y[1]-r.y[0])*(t<.14?t*.9:.126+.874*Math.pow(k,.72))+.12*(1-u*u));uv.push(u*r.half+n*7.3,t);if(i&&j){const q=first+j*(cols+1)+i;index.push(q,q-cols-1,q-1,q-1,q-cols-1,q-cols-2);}}});
  rows.forEach((r,n)=>{if(r.from===undefined)return;const q=p.length/3;for(const [y,t] of [[r.from,-.5],[r.y[0]+.05,.02]])for(const u of [-1,1]){p.push(r.x+u*r.half,r.z[0]+.02,y);uv.push(u*r.half+n*7.3,t);}index.push(q,q+2,q+1,q+1,q+2,q+3);});
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));g.setIndex(index);g.computeVertexNormals();
  const uniforms={...wind,tone:{value:new THREE.Color(lit)},deep:{value:new THREE.Color(deep)}};
  const m=ctx.own(new THREE.ShaderMaterial({uniforms,transparent:true,depthWrite:false,side:THREE.DoubleSide,
    vertexShader:'varying vec2 vU;varying float vF;void main(){vU=uv;vec4 v=modelViewMatrix*vec4(position,1.);vF=-v.z;gl_Position=projectionMatrix*v;}',
    fragmentShader:`uniform vec4 rbWind;uniform vec3 tone,deep;varying vec2 vU;varying float vF;
      float h(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
      void main(){float s=vU.y*5.2-rbWind.z*2.7*(.45+.55*sqrt(max(0.,vU.y)+.02)),a=n(vec2(vU.x*5.2,s*.9))*.55+n(vec2(vU.x*13.,s*2.1))*.45,foot=smoothstep(.72,1.,vU.y),w=smoothstep(.34,.80,a+foot*.34);
        gl_FragColor=vec4(mix(deep,tone,w)*.62,(.42+.5*w)*(1.-smoothstep(.88,1.,vU.y+.08*a)));}`}));
  const o=ctx.mesh(g,m,{role:'none'});o.name='falls';o.renderOrder=4;o.raycast=()=>{};return o;
}
