import {THREE} from '../../../characters/world-api.mjs';

// What hard water leaves on rock it runs over: a pale skin, whitest along the rims it goes over and at the
// line where it stands, with fine rims of its own all over it. It lies on the ground as the map has it and
// changes nothing but its colour.
//   sinter=createSinter(ctx,{runs:[[[x,y,r],…],…],level}); then sinter(ctx) once a frame until it answers true
// runs: lines of water, r metres to each side. level: a still water whose shore carries the line.
// soft: metres over which the skin thins out at the edge of a run, breaking up in runnels down steep rock and turning to
// wet ochre before it stops. Left out: an even, narrow edge.
// It is drawn on the triangles of the ground itself, so it can neither float over them nor sink in.
const sm=(v,p,q)=>{const t=Math.max(0,Math.min(1,(v-p)/(q-p)));return t*t*(3-2*t);};
export function createSinter(ctx,{runs=[],level,shore=.62,keep=()=>1,soft=0}){
  const box=[1e9,1e9,-1e9,-1e9];for(const [x,y,r] of runs.flat()){box[0]=Math.min(box[0],x-r-2);box[1]=Math.min(box[1],y-r-2);box[2]=Math.max(box[2],x+r+2);box[3]=Math.max(box[3],y+r+2);}
  const off=(x,y)=>{let d=9;for(const line of runs)for(let i=0;i<line.length;i++){const p=line[i],q=line[Math.min(i+1,line.length-1)],u=q[0]-p[0],v=q[1]-p[1],t=Math.max(0,Math.min(1,((x-p[0])*u+(y-p[1])*v)/(u*u+v*v||1)));d=Math.min(d,Math.hypot(x-p[0]-u*t,y-p[1]-v*t)-p[2]-(q[2]-p[2])*t);}return d;};
  const skinAt=(x,z,y)=>{if(x<box[0]||y<box[1]||x>box[2]||y>box[3])return 0;
    const wave=Math.sin(x*1.1+Math.sin(y*.9)*1.4)*.35+Math.sin(y*1.7+x*.4)*.25,run=1-sm(off(x,y)+wave,-.6-soft*.5,1.1+soft*.5),line=level===undefined?0:shore*Math.exp(-(((z-level-.03)/.06)**2))*(.75+wave*.5);
    return Math.max(run,Math.min(1,line))*keep(x,y);};
  const m=material(ctx,soft>0),v=new THREE.Vector3(),group=new THREE.Group();group.name='sinter';let done=false;
  return ()=>{
    if(done)return true;const found=[];let root=ctx.group;while(root.parent)root=root.parent;
    root.traverse(o=>{if(o.isMesh&&o.material===ctx.stone?.shared&&o.geometry?.attributes.position)found.push(o);});if(!found.length)return false;
    for(const o of found){
      o.updateWorldMatrix(true,false);const p=o.geometry.attributes.position,n=o.geometry.index,skin=new Float32Array(p.count),index=[];
      for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld);skin[i]=skinAt(v.x,v.y,v.z);}
      for(let i=0,c=n?n.count:p.count;i<c;i+=3){const q=n?[n.getX(i),n.getX(i+1),n.getX(i+2)]:[i,i+1,i+2];if(skin[q[0]]+skin[q[1]]+skin[q[2]]>.06)index.push(...q);}
      if(!index.length)continue;
      const g=new THREE.BufferGeometry();g.setAttribute('position',p);if(o.geometry.attributes.normal)g.setAttribute('normal',o.geometry.attributes.normal);else g.computeVertexNormals();
      g.setAttribute('skin',new THREE.BufferAttribute(skin,1));g.setIndex(index);
      const mesh=ctx.mesh(g,ctx.over(m,o.material),{role:'surface',parent:group});mesh.matrixAutoUpdate=false;mesh.matrix.copy(o.matrixWorld);mesh.castShadow=false;mesh.renderOrder=-1;
    }
    ctx.group.add(group);return done=true;
  };
}
function material(ctx,soft){
  const m=ctx.own(new THREE.MeshStandardMaterial({color:0xffffff,roughness:.42,metalness:0,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2}));
  m.customProgramCacheKey=()=>'rebirth-sinter'+(soft?'-soft':'');
  m.onBeforeCompile=s=>{
    s.vertexShader='attribute float skin;varying float vSkin;varying vec3 vSinter;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nvSkin=skin;vSinter=(modelMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader=`varying float vSkin;varying vec3 vSinter;
      float snH(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
      float snN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(snH(i),snH(i+vec2(1,0)),f.x),mix(snH(i+vec2(0,1)),snH(i+vec2(1,1)),f.x),f.y);}
      `+s.fragmentShader.replace('#include <map_fragment>',`
      vec2 q=vSinter.xz;float slow=snN(q*.55),mid=snN(q*1.7+9.),fine=snN(q*7.),up=normalize(cross(dFdx(vSinter),dFdy(vSinter))).y;up=abs(up);
      // Rims a finger high, broken off and begun again: lines of equal height of a slow swell.
      float w=(slow*1.9+mid*.9+vSinter.y*.9)*2.6,l=abs(fract(w)-.5)*2.,wide=fwidth(w)*1.5,rim=(1.-smoothstep(.05,.22+wide,l))*(1.-smoothstep(.4,1.1,wide))*smoothstep(.34,.62,snN(q*1.1+31.));
      vec3 floor_=mix(vec3(.150,.108,.064),vec3(.335,.285,.205),clamp(slow*.55+mid*.45+(fine-.5)*.3,0.,1.)),pale=vec3(.50,.45,.35);
      vec3 stone=mix(floor_,pale,clamp(rim*.20+(1.-smoothstep(.70,.97,up))*.55,0.,1.));stone*=.74+.30*fine+.16*snN(q*23.);
      diffuseColor.rgb=stone;diffuseColor.a=smoothstep(.12,.72,vSkin+(mid-.5)*.42+(fine-.5)*.16)*.94;${soft?`
      // Down a wall it runs in strings, over a floor it lies in tongues. Its edge is a crust: broken small, and gone before the last of the triangles it is drawn on.
      float grain=(fine-.5)*.34+(snN(q*19.+3.)-.5)*.26*(1.-smoothstep(.02,.07,fwidth(q.x)+fwidth(q.y)));
      float runs=snN(vec2((q.x+q.y*.6)*3.1,vSinter.y*.35+q.x*.2))*.6+snN(vec2((q.x-q.y*.5)*7.3,vSinter.y*.6))*.4,cover=vSkin+(mix(slow*.55+mid*.45,runs,1.-smoothstep(.45,.85,up))-.5)*1.05+grain;
      float white=smoothstep(.60,.80,cover);diffuseColor.rgb=mix(vec3(.105,.062,.030)*(.7+.6*fine),stone,white);diffuseColor.a=smoothstep(.28,.52,cover)*mix(.62,.95,white)*smoothstep(.02,.22,vSkin);`:''}`);
  };
  return m;
}
