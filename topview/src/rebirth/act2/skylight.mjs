import {THREE} from '../../../characters/world-api.mjs';
import {addLight} from '../water.mjs';
import {wind} from '../foliage.mjs';
import {beam} from './beam.mjs';

// The edge of the real hole over a point: how far the open air goes, per bearing.
function holeOf(ctx,x,y,reach=18){
  const cover=(px,py)=>ctx.spatial.collision.support(px,py,Infinity,()=>true)?.z??-Infinity;
  const floor=ctx.land(x,y),n=64,far=[];let z=0,hits=0,sum=0;
  if(cover(x,y)>floor+5)return null;
  for(let i=0;i<n;i++){
    const a=i/n*Math.PI*2;let r=.25,h=-Infinity;
    for(;r<reach;r+=.25){h=cover(x+Math.cos(a)*r,y+Math.sin(a)*r);if(h>floor+7)break;}
    if(h>floor+7){hits++;z+=h;}
    far.push(r);sum+=r;
  }
  if(hits<n*.75)return null;
  return {z:z/hits,size:sum/n,edge(a){const t=((a/(Math.PI*2)%1+1)%1)*n,i=Math.floor(t);return far[i%n]+(far[(i+1)%n]-far[i%n])*(t-i);}};
}

// Day through a hole in the mountain. The sun itself is the key light of the
// chapter's palette; this gives it an edge, a floor to bounce from and dust to
// fall through.
//   createSkylight(ctx,{at:'skylight'})        anchor (or [x,y]) anywhere under the hole
// The hole itself is read from the roof of the map. A hall without a modelled
// roof gives `radius` and `height`, and borrows an unseen roof `lid` metres wide.
// `aim` [x,y,z] instead of `at`: the hole goes wherever its light must come from to
// fall there, on a wall as well as on a floor. It stays in the look (`endBeam`).
export function createSkylight(ctx,{at='skylight',radius,height,lid=60,fringe=1,bounce=1,motes=110,color=0xffe9c8,aim}={}){
  const {look,rng}=ctx,key=look.key(0),spot=aim?{x:aim[0]+key.x/key.y*(height-aim[2]),y:aim[1]+key.z/key.y*(height-aim[2])}:Array.isArray(at)?{x:at[0],y:at[1]}:typeof at==='string'?ctx.anchor(at):at;
  if(!spot)return null;
  const {x,y}=spot,sun=look.key(0),hole=radius?null:holeOf(ctx,x,y);
  if(!radius&&!hole)return null;
  const z=hole?.z??height,base=aim?aim[2]:ctx.land(x,y,z-3),fall=z-base,size=hole?.size??radius;
  if(aim){beam.at.set(aim[0],aim[2],aim[1]);beam.radius=radius;}
  const edge=hole?.edge??(aim?()=>radius:a=>radius*(1+.20*Math.sin(a*2+1.3)+.10*Math.sin(a*5+.4)+.06*Math.sin(a*9+2.1)));
  // Where the middle of the column lands.
  const foot=new THREE.Vector3(x-sun.x/sun.y*fall,base,y-sun.z/sun.y*fall),top=new THREE.Vector3(x,z,y);
  const group=new THREE.Group();group.name='skylight';ctx.still.add(group);
  if(!hole){
    const n=72,p=[],index=[];
    for(let i=0;i<=n;i++){const a=i/n*Math.PI*2,r=edge(a);p.push(Math.cos(a)*r,0,Math.sin(a)*r,Math.cos(a)*lid,0,Math.sin(a)*lid);if(i){const k=i*2;index.push(k-2,k-1,k,k,k-1,k+1);}}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setIndex(index);g.computeVertexNormals();
    const m=ctx.own(new THREE.MeshBasicMaterial({side:THREE.DoubleSide,colorWrite:false,depthWrite:false}));
    const o=ctx.mesh(g,m,{parent:group});o.position.copy(top);o.receiveShadow=false;o.frustumCulled=false;o.name='skylight lid';
    // A roof far above the box the shadow map looks through still shuts the light out.
    const deep=ctx.own(new THREE.MeshDepthMaterial({depthPacking:THREE.RGBADepthPacking,side:THREE.DoubleSide}));
    deep.onBeforeCompile=shader=>{shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>','#include <project_vertex>\n\tgl_Position.z=max(gl_Position.z,-.9995*gl_Position.w);');};
    o.customDepthMaterial=deep;
  }
  if(fringe){
    // Roots, vine and hanging leaves round the lip: their shadows break the
    // edge of the light on the floor.
    const at=[],index=[],tone=[],quad=(a,b,c,d,t)=>{const k=at.length/3;for(const v of [a,b,c,d])at.push(v.x,v.y,v.z);for(let i=0;i<4;i++)tone.push(t);index.push(k,k+1,k+2,k,k+2,k+3);};
    const count=Math.round(size*20*fringe),V=THREE.Vector3;
    for(let i=0;i<count;i++){
      const a=(i+rng(i,1))/count*Math.PI*2,r=edge(a)*(1.02-.22*rng(i,2)**2),long=.5+2.6*rng(i,3)**2.4,wide=.05+.09*rng(i,4);
      let p=new V(x+Math.cos(a)*r,z+.35,y+Math.sin(a)*r),turn=rng(i,5)*6.28;
      const steps=2+Math.round(long*2);
      for(let s=0;s<steps;s++){
        const q=p.clone().add(new V((rng(i,s,6)-.5)*.34-Math.cos(a)*.06,-long/steps,(rng(i,s,7)-.5)*.34-Math.sin(a)*.06)),side=new V(Math.cos(turn),0,Math.sin(turn)).multiplyScalar(wide*(1-s/steps*.6));
        quad(p.clone().sub(side),p.clone().add(side),q.clone().add(side.clone().multiplyScalar(.8)),q.clone().sub(side.clone().multiplyScalar(.8)),.25);
        for(let l=0;l<3;l++){
          const b=rng(i*7+s,l,8)*6.28,size=.10+.20*rng(i*7+s,l,9),out=new V(Math.cos(b),-.5,Math.sin(b)).multiplyScalar(size),up=new V(-Math.sin(b),.2,Math.cos(b)).multiplyScalar(size*.52),c=p.clone().lerp(q,rng(i*7+s,l,10));
          quad(c,c.clone().add(out).add(up),c.clone().add(out.clone().multiplyScalar(1.9)),c.clone().add(out).sub(up),.4+.6*rng(i+s,l,11));
        }
        p=q;
      }
    }
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(at,3));g.setAttribute('color',new THREE.Float32BufferAttribute(tone.flatMap(t=>[.050*t+.012,.075*t+.014,.026*t+.008]),3));g.setIndex(index);g.computeVertexNormals();
    const m=ctx.own(new THREE.MeshStandardMaterial({vertexColors:true,side:THREE.DoubleSide,roughness:.9}));
    ctx.mesh(g,m,{parent:group}).name='skylight fringe';
  }
  if(motes){
    // Dust that is only there where the light is.
    const g=new THREE.InstancedBufferGeometry(),seed=new Float32Array(motes*4);
    for(let i=0;i<seed.length;i++)seed[i]=rng(i,21);
    g.setAttribute('position',new THREE.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3));g.setIndex([0,1,2,0,2,3]);
    g.setAttribute('seed',new THREE.InstancedBufferAttribute(seed,4));g.instanceCount=motes;
    const m=ctx.own(new THREE.ShaderMaterial({transparent:true,depthWrite:false,...addLight,
      uniforms:{...wind,top:{value:top},foot:{value:foot},wide:{value:size*.86},tone:{value:new THREE.Color(color)}},vertexShader:`
      uniform vec4 rbWind;uniform vec3 top,foot;uniform float wide;attribute vec4 seed;varying vec2 vAt;varying float vGain;
      void main(){
        float t=rbWind.z,h=fract(seed.x-t*(.006+.010*seed.w)),a=seed.y*6.2832+t*.05*(seed.w-.5),r=sqrt(seed.z)*wide;
        vec3 at=mix(foot,top,h)+vec3(cos(a)*r,0.,sin(a)*r)+vec3(sin(t*.3+seed.w*40.),sin(t*.23+seed.x*30.),cos(t*.27+seed.y*50.))*.35;
        vec4 v=viewMatrix*vec4(at,1.);float d=-v.z;
        vGain=smoothstep(.6,2.5,d)*(.35+.65*sin(t*(.7+seed.w)+seed.z*40.))*smoothstep(0.,.06,h)*(1.-smoothstep(.55,1.,h));
        vAt=position.xy;v.xy+=position.xy*max(.010+.014*seed.w,d*.0011);gl_Position=projectionMatrix*v;
      }`,fragmentShader:'varying vec2 vAt;varying float vGain;uniform vec3 tone;void main(){float a=(1.-smoothstep(.0,1.,length(vAt)));gl_FragColor=vec4(tone*a*a*max(0.,vGain)*1.1,1.);}'}));
    const o=ctx.mesh(g,m,{role:'none',parent:group});o.frustumCulled=false;o.renderOrder=5;o.name='skylight dust';
  }
  // What the lit floor gives back to the hall.
  const back=bounce?ctx.light({at:foot.clone().add(new THREE.Vector3(0,2.6+size*.35,0)),color,intensity:bounce*size*4.2,reach:size*2.6+9,flicker:0,halo:0}):null;
  return {group,foot,top,back,size};
}

/** A look that aimed its day at a wall lets it go when it leaves. */
export const endBeam=()=>{beam.radius=0;};
