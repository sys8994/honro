import {store} from './palettes.mjs';
import {THREE} from '../../../characters/world-api.mjs';
import {wind} from '../foliage.mjs';
import {createStreams} from './streams.mjs';
import {createSkylight} from '../act2/skylight.mjs';
import {polar} from '../look.mjs';

// 25장. Black water under the town, lamps on its shores, and one lamp far down in it.
const c=(...v)=>v;
let streams;
// The lamp in the drowned house, as the water lets it through.
function under(ctx,at,[w,d]=[9,6]){
  const m=ctx.own(new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{...wind},
    vertexShader:'varying vec2 vAt;void main(){vAt=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'uniform vec4 rbWind;varying vec2 vAt;void main(){float t=rbWind.z;vec2 p=vAt+vec2(sin(vAt.y*9.+t*1.1),cos(vAt.x*8.-t*.9))*.045;float d=length(p*vec2(1.,1.25));float a=exp(-d*d*5.)*(.82+.18*sin(t*.7+d*7.))*(1.-smoothstep(.6,1.,d));gl_FragColor=vec4(vec3(1.,.56,.22)*a*.15,1.);}'}));
  const o=ctx.mesh(new THREE.PlaneGeometry(w,d).rotateX(-Math.PI/2),m,{role:'none'});o.position.set(at[0],.05,at[1]);o.name='drowned lamp';o.renderOrder=5;o.raycast=()=>{};
}
// The day let in by the fallen crown, thick enough with damp to be seen from every shore.
function shaft(ctx,[x,y],[tx,ty],z,top){
  const m=ctx.own(new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,
    vertexShader:'varying vec2 vU;varying float vF;void main(){vU=uv;vec3 n=normalize(normalMatrix*normal);vec4 v=modelViewMatrix*vec4(position,1.);vF=abs(dot(n,normalize(-v.xyz)));gl_Position=projectionMatrix*v;}',
    fragmentShader:'varying vec2 vU;varying float vF;void main(){float a=pow(vF,2.4)*smoothstep(0.,.22,vU.y)*mix(.30,.95,vU.y)*.085;gl_FragColor=vec4(vec3(1.,.93,.76)*a,1.);}'}));
  const g=new THREE.CylinderGeometry(1.9,3.1,top-z,32,1,true),p=g.attributes.position;for(let i=0;i<p.count;i++)if(p.getY(i)>0)p.setXYZ(i,p.getX(i)+tx-x,p.getY(i),p.getZ(i)+ty-y);
  const o=ctx.mesh(g,m,{role:'none'});o.position.set(x,(top+z)/2,y);o.renderOrder=6;o.raycast=()=>{};o.name='shaft';
}
export default {
  profile:'act3-05',
  palette:[{...store,sun:c(.96,.92,.78),strength:4.2,direction:polar(-80,78),skySun:polar(-80,78),sky:c(.15,.25,.30),ground:c(.13,.135,.13),fill:1.2,environment:1.35,exposure:1.92,
    middle:c(.009,.018,.022),rim:c(.018,.040,.046),glow:c(.09,.16,.17),earth:c(.012,.026,.030),fogColor:c(.012,.030,.036),fogGlow:c(.060,.066,.056),shadowsTint:c(-.004,.003,.008),lightsTint:c(.010,.004,-.007),outline:c(1.3,1.7,1.75)}],
  traits:{underground:true,laid:true,rock:{from:'wet'},lamp:{power:3,reach:2.3},cover:false,water:{shallow:[.010,.034,.038],deep:[.003,.013,.018],clear:12}},
  dress(ctx){under(ctx,[36.4,73.4]);under(ctx,[26.6,83],[5,4]);under(ctx,[26.2,76],[6,4.4]);createSkylight(ctx,{at:'skylight',color:0xf4ead2,fringe:1.4,motes:90});shaft(ctx,[62.8,60],[63.4,56.4],3.4,25);
    ctx.light({at:new THREE.Vector3(63,7.2,60.4),color:0xf0dfba,intensity:11,reach:10,flicker:0,halo:0});ctx.light({at:new THREE.Vector3(106.4,10.2,18.8),color:0x86cfd6,intensity:9,reach:9,flicker:0,halo:0});
    ctx.light({at:new THREE.Vector3(56,10.2,3.2),color:0xe6dcc2,intensity:16,reach:9,flicker:0,halo:0});ctx.light({at:new THREE.Vector3(98.4,10,28.4),color:0x86cfd6,intensity:7,reach:8,flicker:0,halo:0});streams=createStreams(ctx,{amount:c=>1-c.follow('run',c.flag('turned'),5)});},
  update(){streams?.update();},
  dispose(){streams=null;},
};
