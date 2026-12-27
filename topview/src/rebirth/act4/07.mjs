import {THREE} from '../../../characters/world-api.mjs';
import {moonsea} from './palettes.mjs';
import {createSea} from './sea.mjs';
import {farTower,gulls,spray} from './coast.mjs';

// 37장. The tower is the darkest thing in the view until someone puts fire in it. Then a beam goes round
// over the water, and from a rock where nothing was a small light answers, twice, and once more.
let white,panes,beams,lantern,answer,torch;
function beam(ctx,at){
  const g=new THREE.CylinderGeometry(.5,9,86,28,1,true);g.translate(0,-43,0);g.rotateZ(Math.PI/2);
  const m=ctx.own(new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{power:{value:0}},
    vertexShader:'varying float d;varying vec3 n,e;void main(){d=clamp(abs(position.x)/86.,0.,1.);vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);e=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
    fragmentShader:'uniform float power;varying float d;varying vec3 n,e;void main(){float rim=pow(abs(dot(normalize(n),normalize(e))),1.6);gl_FragColor=vec4(vec3(1.,.70,.38)*power*rim*pow(1.-d,1.7),1.);}'}));
  const o=ctx.mesh(g,m,{role:'none'});o.position.set(...at);o.frustumCulled=false;return {o,m};
}
export default {
  profile:'act4-07',land:()=>import('./lands/07.mjs').then(m=>m.default),palette:[{...moonsea}],
  traits:{village:true,ring:true,woods:true,cover:true,leaves:false,sun:true,lamp:{power:1.4,reach:1.2}},
  dress(ctx){
    createSea(ctx,{deep:[.006,.020,.036],shallow:[.018,.062,.078],sun:[.75,1.0,1.4],swell:.20,chop:.10,clear:1.6,surf:.9,mud:0,sand:[.17,.175,.18],seconds:11,slate:{shelf:3.4,pools:.85,moss:.5,face:[.070,.080,.096]}});
    white=spray(ctx,{tint:[.42,.52,.62],points:[[150,103,2],[106,104.4,2.2],[84,101,2],[56,100.6,2],[33,98,2],[10,88,2.4],[52,86,2.2]]});
    const t=ctx.placement('tower/body')??ctx.placement('tower'),at=[t.x,t.z+17.2+1.5,t.y-3.6];
    beams=[0,Math.PI].map(turn=>({...beam(ctx,at),turn}));
    panes=null;
    lantern=ctx.light({at:[at[0],at[2],at[1]],color:0xffb066,intensity:0,reach:24,flicker:.25,halo:1.4});
    const f=ctx.anchor('far-rock');torch={x:f.x,y:f.y,z:f.z};
    answer=ctx.light({at:[f.x+.4,f.y,f.z+2],color:0xffa850,intensity:0,reach:13,flicker:.9,halo:2.2});
  },
  update(ctx){
    ctx.sea?.update();white?.update();
    const lit=ctx.follow('beacon',ctx.flag('beacon'),2.6),t=ctx.time;
    for(const b of beams??[]){b.o.visible=lit>.01;b.m.uniforms.power.value=.34*lit;b.o.rotation.y=t*.34+b.turn;}
    if(lantern)lantern.intensity=26*lit;
    panes??=ctx.materials.library('A2_paper_beacon');if(panes)panes.emissiveIntensity=2.1*lit;
    // He raises it, and lowers it: two short, one long.
    const seen=ctx.follow('answer',ctx.flag('answered'),1.4),c=t%7.5,wave=c<.9?1:c<1.6?0:c<2.5?1:c<3.2?0:c<5.4?1:0;
    if(answer){answer.intensity=17*seen*(.12+.88*wave);answer.at.set(torch.x+.4+Math.sin(t*2.2)*.3*wave,torch.z+1.5+.7*wave,torch.y);}
  },
  dispose(){white=panes=beams=lantern=answer=torch=null;},
};
