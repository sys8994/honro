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
function under(ctx,at){
  const m=ctx.own(new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,uniforms:{...wind},
    vertexShader:'varying vec2 vAt;void main(){vAt=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'uniform vec4 rbWind;varying vec2 vAt;void main(){float t=rbWind.z;vec2 p=vAt+vec2(sin(vAt.y*9.+t*1.1),cos(vAt.x*8.-t*.9))*.045;float d=length(p*vec2(1.,1.25));float a=exp(-d*d*5.)*(.82+.18*sin(t*.7+d*7.))*smoothstep(1.,.6,d);gl_FragColor=vec4(vec3(1.,.56,.22)*a*.34,1.);}'}));
  const o=ctx.mesh(new THREE.PlaneGeometry(13,10).rotateX(-Math.PI/2),m,{role:'none'});o.position.set(at[0],.05,at[1]);o.name='drowned lamp';o.renderOrder=5;o.raycast=()=>{};
}
export default {
  profile:'act3-05',
  palette:[{...store,sun:c(.55,.74,.92),strength:4.2,direction:polar(-80,78),skySun:polar(-80,78),sky:c(.15,.25,.30),ground:c(.13,.135,.13),fill:1.2,environment:1.35,exposure:1.92,
    middle:c(.009,.018,.022),rim:c(.018,.040,.046),glow:c(.09,.16,.17),earth:c(.012,.026,.030),fogColor:c(.012,.030,.036),fogGlow:c(.060,.066,.056),shadowsTint:c(-.004,.003,.008),lightsTint:c(.010,.004,-.007),outline:c(1.3,1.7,1.75)}],
  traits:{underground:true,laid:true,rock:{from:'wet'},lamp:{power:3,reach:2.3},cover:false,water:{shallow:[.010,.034,.038],deep:[.003,.013,.018],clear:12}},
  dress(ctx){under(ctx,[36.4,73.4]);createSkylight(ctx,{at:'skylight',color:0xb4cdf4,fringe:1.4,motes:90});streams=createStreams(ctx,{amount:c=>1-c.follow('run',c.flag('turned'),5)});},
  update(){streams?.update();},
  dispose(){streams=null;},
};
