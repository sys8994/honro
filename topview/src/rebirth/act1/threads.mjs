import {THREE} from '../../../characters/world-api.mjs';
import {wind} from '../foliage.mjs';

// The red cord someone has tied from eave to eave and from tree to tree. It
// hangs in its own weight, shivers without any wind, and from far away it still
// reads as one line. Map metres: [east, south, height].
// row: {a, b, sag, group, knots:[0..1], bells:[0..1]}
// `pull(group,{slack,shiver,length,drift,from})`: metres let out, metres of
// trembling, how much of the cord is still there (counted from `a`), and how far
// what it is tied to has moved: `drift` (a Vector3) carries end `b`, or `a`.
const SIDES=5,GROUPS=8,RED=[.46,.013,.014],BRONZE=[.27,.17,.062];
export function createThreads(rows,{radius=.0058}={}){
  const at=[],out=[],cord=[],tint=[],index=[];
  const vertex=(p,n,t,run,r,group,c)=>{at.push(...p);out.push(...n);cord.push(t,run,r,group);tint.push(...c);return at.length/3-1;};
  const v=new THREE.Vector3(),u=new THREE.Vector3(),w=new THREE.Vector3(),up=new THREE.Vector3(0,1,0);
  function tube(path,tOf,r,group,c){
    let run=0,last=null;
    path.forEach((p,i)=>{
      const q=path[Math.min(path.length-1,i+1)],o=path[Math.max(0,i-1)];
      v.set(q[0]-o[0],q[1]-o[1],q[2]-o[2]).normalize();u.crossVectors(v,Math.abs(v.y)>.9?w.set(1,0,0):up).normalize();w.crossVectors(u,v);
      if(i)run+=Math.hypot(...p.map((k,j)=>k-path[i-1][j]));
      const ring=Array.from({length:SIDES},(_,k)=>{const a=k/SIDES*Math.PI*2,x=Math.cos(a),y=Math.sin(a);return vertex(p,[u.x*x+w.x*y,u.y*x+w.y*y,u.z*x+w.z*y],tOf(i/(path.length-1)),run,r,group,c);});
      if(last)for(let k=0;k<SIDES;k++){const m=(k+1)%SIDES;index.push(last[k],ring[k],ring[m],last[k],ring[m],last[m]);}
      last=ring;
    });
  }
  const ball=new THREE.IcosahedronGeometry(1,1),bp=ball.getAttribute('position');
  function lump(p,t,r,group,c){const from=at.length/3;for(let i=0;i<bp.count;i++){v.fromBufferAttribute(bp,i).normalize();vertex(p,[v.x,v.y,v.z],t,i*.01,r,group,c);}for(let i=0;i<bp.count;i++)index.push(from+i);}
  rows.forEach(({a,b,sag=.1,group=0,knots=[],bells=[]},n)=>{
    const A=[a[0],a[2],a[1]],B=[b[0],b[2],b[1]],long=Math.hypot(...A.map((k,i)=>k-B[i])),steps=Math.max(4,Math.min(40,Math.ceil(long/.4)));
    const point=t=>A.map((k,i)=>k+(B[i]-k)*t-(i===1?4*t*(1-t)*sag:0));
    tube(Array.from({length:steps+1},(_,i)=>point(i/steps)),t=>t,radius,group,RED);
    for(const [k,t] of knots.entries()){
      const p=point(t);lump(p,t,radius*2.3,group,RED);
      for(const s of [-1,1]){const l=.10+.07*((n*5+k*3+s)%4+4)%4*.5+.02,x=s*.018;tube([p,[p[0]+x,p[1]-l*.5,p[2]+x*.6],[p[0]+x*1.5,p[1]-l,p[2]+x*.4]],()=>t,radius*.8,group,RED);}
    }
    for(const t of bells){const p=point(t),q=[p[0],p[1]-.045,p[2]];tube([p,q],()=>t,radius*.8,group,RED);lump([q[0],q[1]-.016,q[2]],t,.019,group,BRONZE);}
  });
  ball.dispose();
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(at,3));geometry.setAttribute('normal',new THREE.Float32BufferAttribute(out,3));
  geometry.setAttribute('_cord',new THREE.Float32BufferAttribute(cord,4));geometry.setAttribute('color',new THREE.Float32BufferAttribute(tint,3));geometry.setIndex(index);
  const {material,pulls,moved,line}=cordSkin();
  const mesh=new THREE.Mesh(geometry,material);
  mesh.name='REBIRTH red cord';mesh.frustumCulled=false;mesh.raycast=()=>{};mesh.matrixAutoUpdate=false;mesh.receiveShadow=true;
  return {
    mesh,
    pull(group,change={}){draw(pulls[group],moved[group],change);},
    // Never thinner than about a pixel and a half on this screen.
    update(camera,pixels){line.value=thinnest(camera,pixels);},
    dispose(){geometry.dispose();material.dispose();},
  };
}
const thinnest=(camera,pixels)=>.72*2*Math.tan(camera.fov*Math.PI/360)/Math.max(1,pixels);
function draw(p,to,{slack,shiver,length,drift,from='b'}){
  if(drift)to.set(drift.x,drift.y,drift.z,from==='a'?1:0);
  if(slack!==undefined)p.x=slack;if(shiver!==undefined)p.y=shiver;if(length!==undefined)p.z=length;
}
function cordSkin(){
  const pulls=Array.from({length:GROUPS},()=>new THREE.Vector4(0,.0035,1,0)),moved=Array.from({length:GROUPS},()=>new THREE.Vector4()),line={value:.0006};
  const material=new THREE.MeshStandardMaterial({name:'RB_red_cord',vertexColors:true,roughness:.86,metalness:0});
  material.userData.rbDressed=true;material.customProgramCacheKey=()=>'rebirth-red-cord';
  material.onBeforeCompile=shader=>{
    Object.assign(shader.uniforms,wind,{rbPull:{value:pulls},rbMoved:{value:moved},rbLine:line});
    shader.vertexShader=`attribute vec4 _cord;uniform vec4 rbPull[${GROUPS}],rbMoved[${GROUPS}];uniform float rbLine;uniform vec4 rbWind;varying vec3 vCord;\n`+shader.vertexShader.replace('#include <begin_vertex>',`#include <begin_vertex>
      {
        vec4 pull=rbPull[int(_cord.w+.5)];
        float bow=4.*_cord.x*(1.-_cord.x),t=rbWind.z,beat=.5+.5*sin(t*.83+_cord.w*2.1+_cord.x*3.);
        vec4 moved=rbMoved[int(_cord.w+.5)];
        transformed.y-=pull.x*bow;transformed+=moved.xyz*mix(_cord.x,1.-_cord.x,moved.w);
        transformed+=vec3(sin(t*31.+_cord.y*9.),cos(t*27.+_cord.y*7.3),sin(t*23.+_cord.y*8.1))*pull.y*(.25+bow)*beat*step(.002,_cord.x*(1.-_cord.x));
        transformed.xz+=rbWind.xy*rbWind.w*bow*.03*sin(t*1.7+_cord.y*.6);
        float away=length((modelViewMatrix*vec4(transformed,1.)).xyz),wide=clamp(rbLine*away/_cord.z,1.,3.8);
        transformed+=normal*_cord.z*wide*step(_cord.x,pull.z);
        // The lay of the strands goes by the thickness of the cord, and leans across it.
        vCord=vec3(_cord.y*1.785/_cord.z+normal.y*1.3,_cord.z,wide);
      }`);
    shader.fragmentShader='varying vec3 vCord;\n'+shader.fragmentShader
      .replace('#include <color_fragment>','#include <color_fragment>\ndiffuseColor.rgb*=mix(.5+.68*abs(sin(vCord.x)),.9,clamp((vCord.z-1.)*1.5,0.,1.));')
      .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance+=vColor*.15;');
  };
  return {material,pulls,moved,line};
}

// One cord whose two ends move: it is laid anew along any row of points. What
// lies between them, the back of a hill or nothing at all, is the caller's.
export function createTether(most=96,{radius=.0085,color=RED}={}){
  const count=most*SIDES,at=new Float32Array(count*3),out=new Float32Array(count*3),cord=new Float32Array(count*4),tint=new Float32Array(count*3),index=[];
  for(let i=0;i<count;i++){tint.set(color,i*3);cord[i*4+2]=radius;}
  for(let i=1;i<most;i++)for(let k=0;k<SIDES;k++){const m=(k+1)%SIDES,a=(i-1)*SIDES,b=i*SIDES;index.push(a+k,b+k,b+m,a+k,b+m,a+m);}
  const geometry=new THREE.BufferGeometry(),put=(name,data,size)=>{const a=new THREE.BufferAttribute(data,size);a.setUsage(THREE.DynamicDrawUsage);geometry.setAttribute(name,a);return a;};
  const parts=[put('position',at,3),put('normal',out,3),put('_cord',cord,4)];geometry.setAttribute('color',new THREE.BufferAttribute(tint,3));geometry.setIndex(index);
  const {material,pulls,moved,line}=cordSkin(),mesh=new THREE.Mesh(geometry,material),v=new THREE.Vector3(),u=new THREE.Vector3(),w=new THREE.Vector3(),up=new THREE.Vector3(0,1,0);
  mesh.name='REBIRTH tether';mesh.frustumCulled=false;mesh.raycast=()=>{};mesh.matrixAutoUpdate=false;mesh.receiveShadow=true;
  return {
    mesh,
    // `points` in map metres: [east, south, height].
    lay(points){
      const n=Math.min(most,points.length),runs=[0];
      for(let i=1;i<n;i++)runs.push(runs[i-1]+Math.hypot(...points[i].map((k,j)=>k-points[i-1][j])));
      const whole=runs[n-1]||1;
      for(let i=0;i<most;i++){
        const h=Math.min(i,n-1),p=points[h],q=points[Math.min(n-1,h+1)],o=points[Math.max(0,h-1)];
        v.set(q[0]-o[0],q[2]-o[2],q[1]-o[1]).normalize();u.crossVectors(v,Math.abs(v.y)>.9?w.set(1,0,0):up).normalize();w.crossVectors(u,v);
        for(let k=0;k<SIDES;k++){
          const a=k/SIDES*Math.PI*2,x=Math.cos(a),y=Math.sin(a),j=i*SIDES+k;
          at[j*3]=p[0];at[j*3+1]=p[2];at[j*3+2]=p[1];out[j*3]=u.x*x+w.x*y;out[j*3+1]=u.y*x+w.y*y;out[j*3+2]=u.z*x+w.z*y;cord[j*4]=runs[h]/whole;cord[j*4+1]=runs[h];
        }
      }
      for(const part of parts)part.needsUpdate=true;
    },
    pull(change={}){draw(pulls[0],moved[0],change);},
    update(camera,pixels){line.value=thinnest(camera,pixels);},
    dispose(){mesh.removeFromParent();geometry.dispose();material.dispose();},
  };
}

// Where such a cord can be tied, by the names the map gives its things.
export function ties(packet){
  const by=new Map(packet.placements.map(p=>[p.id,p]));
  const local=(id,x,y,z)=>{
    const p=by.get(id);if(!p)throw Error('Nothing to tie the cord to: '+id);
    const s=p.scale??1,c=Math.cos(p.rotation??0),k=Math.sin(p.rotation??0);
    return [p.x+(x*c+z*k)*s,p.y+(-x*k+z*c)*s,p.z+y*s];
  };
  return {local,
    // Under the front (or, with side -1, the rear) edge of a roof; u -1..1 along it.
    eave:(id,u=0,side=1)=>local(id,u*1.62,2.08-.05*u*u,side>0?1.92-.16*u*u:-1.70+.16*u*u)};
}
