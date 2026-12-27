import {THREE} from '../../../characters/world-api.mjs';
import {floors,innerAt,lampStorey,scales,sidesOf} from './pagoda-plan.mjs';

const parents=o=>{let n='';for(let p=o;p;p=p.parent)n+=p.name+' ';return n;};
/** The fire of 망해탑, storey by storey: the paper of each floor is lit on its own, and the hollow behind it.
    update(v): 0 dark, 1 every floor lit. The lamp's own floor comes first, then down and up from it. */
export function towerLight(ctx,{at:[x,y],z,power=.62,inside=true}){
  let panes=[];const on=(v,n)=>THREE.MathUtils.clamp(v*8-Math.abs(n-lampStorey)*1.2,0,1),mats=scales.map(()=>null);
  for(const kind of ['side','wall','gate'])ctx.loadProp(`places/pg-${kind}.glb`,'far').then(root=>root?.traverse(o=>{
    if(!panes||!o.isMesh||!/paper/i.test(o.material.name)||!/lod0/.test(parents(o)))return;
    for(let n=1;n<=9;n++)for(const [q,k] of sidesOf(n).entries()){if(k!==kind)continue;
      const m=mats[n-1]??=ctx.own(Object.assign(o.material.clone(),{side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-2,emissiveIntensity:0}));m.color.setScalar(.10);m.emissive.setRGB(1,.40,.105);
      const g=o.clone();g.material=m;g.castShadow=g.receiveShadow=false;g.position.set(x,z+floors[n-1],y);g.rotation.y=q*Math.PI/2;g.scale.setScalar(scales[n-1]);g.visible=false;ctx.group.add(g);panes.push({g,n});}
  })).catch(()=>{});
  const inner=inside?[1,2,3,4,5].flatMap(n=>[-1,1].map(s=>({n,l:ctx.light({at:[x+s*innerAt(n)*.62,y+(n%2?s:-s)*6,z+floors[n-1]+5.5],color:0xffa04c,intensity:0,reach:24,flicker:.16,halo:0})}))):[];
  return {update(v){const t=ctx.time;
    for(const {g,n} of panes??[])g.visible=on(v,n)>.01;
    for(const [i,m] of mats.entries())if(m)m.emissiveIntensity=power*on(v,i+1)*(.90+.10*Math.sin(t*2.1+i*1.9));
    for(const {n,l} of inner)if(l)l.intensity=15*power*on(v,n);},dispose(){panes=null;}};
}

/** The names, on cords, down the whole hollow: `rows` of [x,y,top z,length]. They turn when the air moves, and nothing touches them. */
export function names(ctx,rows,{gap=.62,tint=[.085,.066,.046]}={}){
  const list=[];for(const [i,[x,y,top,long]] of rows.entries())for(let k=0;k<long/gap;k++)if(ctx.rng(i,k,1)>.16)list.push([x+(ctx.rng(i,k,2)-.5)*.10,top-k*gap,y+(ctx.rng(i,k,3)-.5)*.10,i,k*gap]);
  const g=new THREE.InstancedBufferGeometry(),b=new THREE.BoxGeometry(.17,.42,.022);b.translate(0,-.21,0);g.index=b.index;g.setAttribute('position',b.attributes.position);g.setAttribute('normal',b.attributes.normal);
  const a=new Float32Array(list.length*4),c=new Float32Array(list.length*3);list.forEach(([x,z,y,i,d],n)=>{a.set([x,z,y,d],n*4);const v=.62+.8*ctx.rng(i,n,5);c.set([tint[0]*v,tint[1]*v,tint[2]*v],n*3);});
  g.setAttribute('aAt',new THREE.InstancedBufferAttribute(a,4));g.setAttribute('color',new THREE.InstancedBufferAttribute(c,3));g.instanceCount=list.length;
  const time={value:0},m=ctx.own(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.92}));
  const move=`float s=aAt.x*3.1+aAt.z*1.7,w=nT*.55+s;float turn=s*2.7+.9*sin(w*.8+aAt.y*.35)+.5*sin(w*1.9);mat2 r=mat2(cos(turn),-sin(turn),sin(turn),cos(turn));`;
  m.onBeforeCompile=s=>{s.uniforms.nT=time;s.vertexShader=('attribute vec4 aAt;uniform float nT;\n'+s.vertexShader).replace('#include <beginnormal_vertex>',move+'vec3 objectNormal=normal;objectNormal.xz=r*objectNormal.xz;').replace('#include <begin_vertex>','vec3 transformed=position*smoothstep(7.,11.,distance(cameraPosition,aAt.xyz));transformed.xz=r*transformed.xz;transformed+=aAt.xyz+vec3(sin(w)*.006*aAt.w,0.,cos(w*.83)*.006*aAt.w);');};
  const o=ctx.mesh(g,m,{role:'none'});o.frustumCulled=false;b.dispose?.();
  const cords=new THREE.BufferGeometry(),p=[];for(const [x,y,top,long] of rows)p.push(x,top+3,y,x,top-long,y);cords.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  const line=new THREE.LineSegments(ctx.own(cords),ctx.own(new THREE.LineBasicMaterial({color:0x1d1712})));line.frustumCulled=false;ctx.group.add(line);
  return {count:list.length,update(){time.value=ctx.time;}};
}
