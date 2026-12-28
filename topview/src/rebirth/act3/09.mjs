import {goldCrack} from './palettes.mjs';
import {createFalls} from './falls.mjs';
import {THREE} from '../../../characters/world-api.mjs';

// 29장. The gate lets the river down, the camp stands in its smoke, and the sun is
// a line on the hills. On the post up on the dam, for one line, the print of a hand.
let hand;
const saying=app=>app?.dialogue?.lines?.[app.dialogue.index]?.[2]?.rowId?.startsWith?.('29.beats.mark')&&app.dialogue.index===1;
// Skin leaves its pads, not its outline: three to a finger, two to a thumb, and the
// heel and mounts of the palm, broken by the grain of the wood.
const print=/* glsl */`varying vec2 vU;uniform float uT;
float hash(vec2 p){return fract(sin(dot(p,vec2(12.99,78.23)))*43758.55);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float pad(vec2 p,vec2 c,vec2 r,float a){p-=c;p=mat2(cos(a),-sin(a),sin(a),cos(a))*p;return 1.-smoothstep(.62,1.05,length(p/r));}
float finger(vec2 p,vec2 root,float a,float l,float w){vec2 d=vec2(sin(a),cos(a));
  return max(max(pad(p,root+d*l*.92,vec2(w,l*.20),a),pad(p,root+d*l*.56,vec2(w*.92,l*.20),a)),pad(p,root+d*l*.2,vec2(w*.95,l*.20),a));}
float show(float i){return smoothstep(.5+i*.24,1.1+i*.24,uT)*(1.-smoothstep(4.4+i*.3,5.4+i*.3,uT));}
void main(){vec2 p=(vU-.5)*vec2(.26,.30)+vec2(.0,.012);
  float m=finger(p,vec2(-.044,.030),-.24,.070,.0092)*show(0.);
  m=max(m,finger(p,vec2(-.017,.040),-.07,.088,.0100)*show(1.));
  m=max(m,finger(p,vec2(.011,.041),.05,.096,.0102)*show(2.));
  m=max(m,finger(p,vec2(.038,.034),.19,.084,.0100)*show(3.));
  m=max(m,max(pad(p,vec2(.088,-.016),vec2(.0125,.018),.72),pad(p,vec2(.068,-.040),vec2(.013,.017),.66))*show(4.));
  float palm=max(max(pad(p,vec2(-.030,.012),vec2(.036,.022),.10),pad(p,vec2(.020,.016),vec2(.038,.022),-.06)),max(pad(p,vec2(.034,-.044),vec2(.030,.046),.42),pad(p,vec2(-.030,-.046),vec2(.027,.048),-.08)));
  m=max(m,palm*.86*show(5.));
  float grain=.42+.58*noise(vec2(p.x*330.,p.y*46.));grain*=.62+.38*noise(p*120.);
  gl_FragColor=vec4(vec3(.60,.72,.70)*.52,m*grain*.74);
}`;
function createHand(ctx,[x,y,z]){
  const m=ctx.own(new THREE.ShaderMaterial({uniforms:{uT:{value:0}},transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4,
    vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:print}));
  const o=ctx.mesh(new THREE.PlaneGeometry(.34,.392),m,{role:'none'});o.position.set(x,z,y);o.name='hand';o.renderOrder=9;o.raycast=()=>{};o.visible=false;
  return {o,m,at:-1};
}
export default {
  profile:'act3-09',land:()=>import('./lands/09.mjs').then(m=>m.default),palette:[{...goldCrack}],
  traits:{rock:{from:'granite',moss:.25},ring:true,woods:true,cover:true,leaves:false,sun:true,lamp:{power:1.7,reach:1.5},water:{open:.5,plunges:[-8,-4,0,4,8].map(x=>[66+x,50.2,.5,1.5])}},
  dress(ctx){
    createFalls(ctx,[-8,-4,0,4,8].map(x=>({x:66+x,half:1.36,from:39.4,y:[45.6,50.4],z:[8.42,2.95]})));
    const p=ctx.placement?.('stake-mark')??{x:95.6,y:41.2,z:12.6};hand=createHand(ctx,[p.x,p.y+.26,(p.z??12.6)+1.27]);
  },
  update(ctx){
    if(!hand)return;const on=saying(ctx.app);if(!on){hand.at=-1;hand.o.visible=false;return;}
    if(hand.at<0)hand.at=ctx.time;hand.o.visible=true;const t=ctx.time-hand.at;
    // Finger by finger down, the palm last; then lifted the same way.
    hand.m.uniforms.uT.value=t;
  },
  dispose(){hand=null;},
};
