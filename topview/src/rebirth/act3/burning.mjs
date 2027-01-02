// A town on fire, and what comes down out of the sky over it.
import {THREE} from '../../../characters/world-api.mjs';
import {createEmbers,createFlame,createPlume} from '../fire.mjs';
import {wind} from '../foliage.mjs';

/** rows: {at:[x,y,z], size, smoke?, embers?, on?:ctx=>0..1}. Flames, sparks and the smoke of each. */
export function createFires(ctx,rows){
  const own=ctx.own,look=ctx.look,items=rows.map(row=>{
    const group=new THREE.Group();group.name='fire';group.position.set(row.at[0],row.at[2],row.at[1]);group.scale.setScalar(row.size??1);ctx.group.add(group);
    const parts=[];
    if(row.flame!==false)parts.push(createFlame(own,{width:1.5,height:1.9,gain:.62}));
    if(row.embers!==false&&row.flame!==false)parts.push(createEmbers(own,26));
    if(row.smoke)parts.push(createPlume(own,look,{width:row.smoke[0],height:row.smoke[1],strength:row.smoke[2]??.6,speed:.22,lean:row.lean??.7}));
    for(const p of parts)group.add(p.mesh);
    const size=row.size??1,flame=row.flame===false?null:{at:new THREE.Vector3(row.at[0],row.at[2]+size*.8,row.at[1]),size,power:0};if(flame)ctx.flames.push(flame);
    return {group,parts,row,base:size,flame};
  });
  const api={update(){for(const {group,parts,row,base,flame} of items){const on=row.on?THREE.MathUtils.clamp(row.on(ctx),0,1):1;if(flame)flame.power=on;group.visible=on>.02;if(!group.visible)continue;group.scale.setScalar(base*(.35+.65*on));for(const p of parts)p.update(ctx.time);}}};
  api.update();return api;
}

/** Snow or ash: flakes that fill the air round the lens and never run out. */
export function createFalling(ctx,{count=900,color=0xe8eef6,fall=.9,drift=[.5,.2],size=.030,box=[46,24,46],amount=()=>1}={}){
  const seed=new Float32Array(count*4),at=new Float32Array(count*3);for(let i=0;i<seed.length;i++)seed[i]=ctx.rng(i,331);
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(at,3));g.setAttribute('seed',new THREE.BufferAttribute(seed,4));
  const uniforms={...wind,box:{value:new THREE.Vector3(...box)},run:{value:new THREE.Vector3(drift[0],-fall,drift[1])},tone:{value:new THREE.Color(color)},gain:{value:1},px:{value:900},size:{value:size}};
  const m=ctx.own(new THREE.ShaderMaterial({uniforms,transparent:true,depthWrite:false,
    vertexShader:`uniform vec4 rbWind;uniform vec3 box,run;uniform float px,size;attribute vec4 seed;varying float vA;
      void main(){float t=rbWind.z;vec3 p=seed.xyz*box+run*t*(.7+.6*seed.w)+vec3(sin(t*.9+seed.w*30.),0.,cos(t*.7+seed.x*30.))*.35;
        vec3 mid=cameraPosition+vec3(-viewMatrix[0][2],-viewMatrix[1][2],-viewMatrix[2][2])*box.z*.42;p=mid+mod(p-mid+box*.5,box)-box*.5;
        vec4 v=viewMatrix*vec4(p,1.);gl_Position=projectionMatrix*v;float d=-v.z;vec3 e=abs(p-mid)/(box*.5);
        vA=smoothstep(1.2,3.5,d)*(1.-smoothstep(.8,1.,max(e.x,max(e.y,e.z))))*(.5+.5*seed.w);gl_PointSize=clamp(px*size*(.6+.9*seed.w)/max(d,.1),1.4,14.);}`,
    fragmentShader:`uniform vec3 tone;uniform float gain;varying float vA;void main(){float d=length(gl_PointCoord-.5);float a=(1.-smoothstep(.12,.5,d))*vA*gain;if(a<.01)discard;gl_FragColor=vec4(tone,a*.85);}`}));
  const o=new THREE.Points(g,m);o.frustumCulled=false;o.raycast=()=>{};o.renderOrder=8;o.name='falling';ctx.group.add(o);
  const api={update(){uniforms.gain.value=THREE.MathUtils.clamp(amount(ctx),0,1);o.visible=uniforms.gain.value>.01;}};api.update();return api;
}
