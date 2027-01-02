import {THREE} from '../../../characters/world-api.mjs';
import {moonsea,polar} from './palettes.mjs';
import {createSea} from './sea.mjs';
import {spray} from './coast.mjs';
import {floors,innerAt,lampStorey} from './pagoda-plan.mjs';
import {names,towerLight} from './lantern.mjs';

// 37장. The tower is the darkest thing in the view until someone puts fire in it. Then the fire goes from floor to
// floor, down the whole hollow and every name in it; a beam goes round over the water, and from a rock where nothing was a small light answers, twice, and once more.
const c=(...v)=>v;
const TOWER=[90,50],BASE=44;
let white,storeys,beams,lantern,answer,torch,cords,shafts;
function beam(ctx,at){
  const g=new THREE.CylinderGeometry(.8,13,120,28,1,true);g.translate(0,-60,0);g.rotateZ(Math.PI/2);
  const m=ctx.own(new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{power:{value:0}},
    vertexShader:'varying float d;varying vec3 n,e;void main(){d=clamp(abs(position.x)/120.,0.,1.);vec4 p=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);e=normalize(-p.xyz);gl_Position=projectionMatrix*p;}',
    fragmentShader:'uniform float power;varying float d;varying vec3 n,e;void main(){float rim=pow(abs(dot(normalize(n),normalize(e))),1.6);gl_FragColor=vec4(vec3(1.,.70,.38)*power*rim*pow(1.-d,1.7),1.);}'}));
  const o=ctx.mesh(g,m,{role:'none'});o.position.set(...at);o.frustumCulled=false;return {o,m};
}
/** Moonlight through the paper of the south and east walls, lying across the hollow. */
function moonlight(ctx){
  const p=[],q=[],[X,Y]=TOWER;for(let n=2;n<=5;n++)for(let i=-3;i<=3;i++){const x=X+i*7.4,z=BASE+floors[n-1],y=Y+29*(1-(n-1)*.06),w=2.1,l=20,dz=-9,dx=6;
    const A=[x-w,z+10.5,y],B=[x+w,z+10.5,y],C=[x+w+dx,z+10.5+dz,y-l],D=[x-w+dx,z+10.5+dz,y-l],k=.5+.5*ctx.rng(n,i+9);for(const [v,a] of [[A,k],[B,k],[C,0],[A,k],[C,0],[D,0]]){p.push(...v);q.push(a);}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('aA',new THREE.Float32BufferAttribute(q,1));
  const m=ctx.own(new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{power:{value:.035}},vertexShader:'attribute float aA;varying float a;void main(){a=aA;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'uniform float power;varying float a;void main(){gl_FragColor=vec4(vec3(.42,.58,.82)*power*a,1.);}'}));
  const o=ctx.mesh(g,m,{role:'none'});o.frustumCulled=false;return m;
}
export default {
  profile:'act4-07',sight:300,land:()=>import('./lands/07.mjs').then(m=>m.default),palette:[{...moonsea},{...moonsea,
    // Indoors, once the fire has come down the hollow: lamp-coloured air, and the night only in the windows.
    sun:c(1.0,.62,.30),strength:4.2,direction:polar(118,52),sky:c(.62,.40,.22),ground:c(.42,.23,.10),fill:2.9,environment:1.5,
    fogColor:c(.060,.032,.014),fogGlow:c(.34,.17,.06),exposure:1.62,shadowsTint:c(.004,.000,-.004),lightsTint:c(.010,.003,-.006),aoTint:c(.58,.42,.32),vignette:.32}],
  blend:(b,app,ctx)=>ctx.follow('indoors',ctx.flag('beacon',b),5)*ctx.near(ctx.eye(b,app),[TOWER[0],TOWER[1],23,7]),
  traits:{village:true,ring:true,woods:true,cover:true,leaves:false,sun:true,lamp:{power:1.7,reach:1.5}},
  dress(ctx){
    createSea(ctx,{deep:[.006,.020,.036],shallow:[.018,.062,.078],sun:[.75,1.0,1.4],swell:.24,chop:.12,clear:1.6,surf:.9,mud:0,sand:[.10,.105,.11],seconds:11,bank:{top:13,ragged:.75,dense:.038,reach:26,tone:[1.15,1.15,1.12],lift:.70}});
    white=spray(ctx,{tint:[.42,.52,.62],points:[[62,138,2.4],[82,138,3],[97,133,2.4],[109,136,3],[143,129,3.2],[163,113,3],[8,136,2.6],[3,112,2.4]]});
    // Six hundred years of names. They hang clear of the stairs and of the crossing on the third floor.
    const rows=[],[X,Y]=TOWER,top=BASE+floors[lampStorey-1]-3.4;
    for(let i=0;i<150;i++){const x=(ctx.rng(i,1,7)-.5)*25,y=(ctx.rng(i,2,7)-.5)*31;if(Math.hypot(x,y)<4||Math.abs(x)<9&&Math.abs(y)<9||Math.abs(y)<2.4)continue;rows.push([X+x,Y+y,top-ctx.rng(i,3,7)*26,9+ctx.rng(i,4,7)*24]);}
    cords=names(ctx,rows);shafts=moonlight(ctx);
    const at=[TOWER[0],BASE+floors[lampStorey-1]+3.4,TOWER[1]];
    beams=[0,Math.PI].map(turn=>({...beam(ctx,at),turn}));
    storeys=towerLight(ctx,{at:TOWER,z:BASE});
    lantern=ctx.light({at:[at[0],at[2],at[1]],color:0xffb066,intensity:0,reach:34,flicker:.25,halo:1.8});
    const f=ctx.anchor('far-rock');torch={x:f.x,y:f.y,z:Math.max(f.z,1)};
    answer=ctx.light({at:[torch.x,torch.y,torch.z+2],color:0xffa850,intensity:0,reach:13,flicker:.9,halo:3});
  },
  update(ctx){
    ctx.sea?.update();white?.update();cords?.update();
    const lit=ctx.follow('beacon',ctx.flag('beacon'),5),t=ctx.time;
    for(const b of beams??[]){b.o.visible=lit>.01;b.m.uniforms.power.value=.34*lit;b.o.rotation.y=t*.34+b.turn;}
    if(lantern)lantern.intensity=44*lit;if(shafts)shafts.uniforms.power.value=.035*(1-.7*lit);
    storeys?.update(lit);
    // He raises it, and lowers it: two short, one long.
    const seen=ctx.follow('answer',ctx.flag('answered'),1.4),c=t%7.5,wave=c<.9?1:c<1.6?0:c<2.5?1:c<3.2?0:c<5.4?1:0;
    if(answer){answer.intensity=17*seen*(.12+.88*wave);answer.at.set(torch.x+.4+Math.sin(t*2.2)*.3*wave,torch.z+1.5+.7*wave,torch.y);}
  },
  dispose(){storeys?.dispose();white=storeys=beams=lantern=answer=torch=cords=shafts=null;},
};
