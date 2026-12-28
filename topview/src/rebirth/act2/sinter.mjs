import {THREE} from '../../../characters/world-api.mjs';

// What hard water leaves on rock it runs over: a pale skin, whitest along the rims it goes over and at the
// line where it stands, with fine rims of its own all over it. It lies on the ground as the map has it and
// changes nothing but its colour.
//   createSinter(ctx,{box:[x0,y0,x1,y1],runs:[[[x,y,r],…],…],level,step})
// runs: lines of water, r metres to each side. level: a still water whose shore carries the line.
export function createSinter(ctx,{box:[x0,y0,x1,y1],runs=[],level,step=.4,shore=.62,keep=()=>1}){
  const nx=Math.round((x1-x0)/step)+1,ny=Math.round((y1-y0)/step)+1,z=new Float32Array(nx*ny),a=new Float32Array(nx*ny);
  const sm=(v,p,q)=>{const t=Math.max(0,Math.min(1,(v-p)/(q-p)));return t*t*(3-2*t);};
  const off=(x,y)=>{let d=9;for(const line of runs)for(let i=0;i<line.length;i++){const p=line[i],q=line[Math.min(i+1,line.length-1)],u=q[0]-p[0],v=q[1]-p[1],t=Math.max(0,Math.min(1,((x-p[0])*u+(y-p[1])*v)/(u*u+v*v||1)));d=Math.min(d,Math.hypot(x-p[0]-u*t,y-p[1]-v*t)-p[2]-(q[2]-p[2])*t);}return d;};
  for(let j=0,k=0;j<ny;j++)for(let i=0;i<nx;i++,k++){
    const x=x0+i*step,y=y0+j*step,wave=Math.sin(x*1.1+Math.sin(y*.9)*1.4)*.35+Math.sin(y*1.7+x*.4)*.25;
    z[k]=ctx.land(x,y);
    const run=1-sm(off(x,y)+wave,-.6,1.1),line=level===undefined?0:shore*Math.exp(-(((z[k]-level-.05)/.13)**2))*(.75+wave*.5);
    a[k]=Math.max(run,Math.min(1,line))*keep(x,y);
  }
  const id=new Int32Array(nx*ny).fill(-1),at=[],tone=[],index=[];
  const point=k=>{if(id[k]<0){id[k]=at.length/3;at.push(x0+k%nx*step,z[k]+.012,y0+Math.floor(k/nx)*step);tone.push(a[k]);}return id[k];};
  for(let j=0;j<ny-1;j++)for(let i=0;i<nx-1;i++){const k=j*nx+i,q=[k,k+1,k+nx,k+nx+1];
    if(Math.max(...q.map(n=>a[n]))<.03||Math.max(...q.map(n=>z[n]))-Math.min(...q.map(n=>z[n]))>step*4)continue;
    const [p,r,s,t]=q.map(point);index.push(p,s,r,r,s,t);}
  if(!index.length)return null;
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(at,3));g.setAttribute('skin',new THREE.Float32BufferAttribute(tone,1));g.setIndex(index);g.computeVertexNormals();
  const m=ctx.own(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.42,metalness:0,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
  m.customProgramCacheKey=()=>'rebirth-sinter';
  m.onBeforeCompile=s=>{
    s.vertexShader='attribute float skin;varying float vSkin;varying vec3 vSinter;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvSkin=skin;vSinter=position;');
    s.fragmentShader=`varying float vSkin;varying vec3 vSinter;
      float snH(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
      float snN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(snH(i),snH(i+vec2(1,0)),f.x),mix(snH(i+vec2(0,1)),snH(i+vec2(1,1)),f.x),f.y);}
      `+s.fragmentShader.replace('#include <map_fragment>',`
      vec2 q=vSinter.xz;float slow=snN(q*.55),mid=snN(q*1.7+9.),fine=snN(q*7.),up=normalize(cross(dFdx(vSinter),dFdy(vSinter))).y;up=abs(up);
      // Rims a finger high, close together: lines of equal height of a slow swell.
      float w=(slow*1.7+mid*.55+vSinter.y*1.1)*5.2,l=abs(fract(w)-.5)*2.,wide=fwidth(w)*1.4,rim=(1.-smoothstep(.10,.30+wide,l))*(1.-smoothstep(.5,1.3,wide));
      vec3 floor_=mix(vec3(.150,.118,.078),vec3(.265,.235,.180),mid*.7+fine*.3),pale=vec3(.52,.485,.405);
      vec3 stone=mix(floor_,pale,clamp(rim*.72+(1.-smoothstep(.72,.96,up))*.62,0.,1.));stone*=.80+.34*fine;
      diffuseColor.rgb=stone;diffuseColor.a=smoothstep(.12,.72,vSkin+(mid-.5)*.42+(fine-.5)*.16)*.94;`);
  };
  const o=ctx.mesh(g,m,{role:'surface'});o.castShadow=false;o.renderOrder=-1;o.name='sinter';return o;
}
