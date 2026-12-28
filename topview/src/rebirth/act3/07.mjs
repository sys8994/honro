import {store} from './palettes.mjs';
import {polar} from '../look.mjs';
import {THREE} from '../../../characters/world-api.mjs';
import {createSkylight} from '../act2/skylight.mjs';

// 27장. Lamps on three floors round a gulf that gives nothing back, one seam of
// moon in the roof, and for the length of three lines a place with no lamps at all.
const c=(...v)=>v,night=c(0,0,0);
const depot={...store,strength:4.6,direction:polar(-80,80),skySun:polar(-80,80),sun:c(.62,.76,.94),sky:c(.13,.17,.23),ground:c(.13,.115,.10),fill:1.5,environment:1.5,exposure:1.9,
  middle:c(.006,.008,.011),rim:c(.010,.013,.018),glow:c(.05,.06,.07),earth:c(.008,.009,.011),fogColor:c(.008,.010,.014),fogGlow:c(.050,.050,.050),shadowsTint:c(-.003,.000,.006),lightsTint:c(.010,.004,-.007)};
const nowhere={...depot,halo:0,pool:0,strength:0,fill:.10,environment:.05,sky:c(.10,.12,.16),ground:night,zenith:night,middle:night,rim:night,glow:night,earth:night,fogColor:night,fogGlow:night,fogShape:[.42,.02,0,.0]};
let gloom,flight,near,world,scene;
// For as long as these three lines are read there is no cave.
const away=app=>!!app?.dialogue?.lines?.[app.dialogue.index]?.[2]?.rowId?.startsWith?.('27.beats.dark');

// Everything standing in the hall: the view keeps the props in the two groups after
// the landscape, and the moon's shaft is this chapter's own.
const things=()=>{const row=world?.parent?.children??[],i=row.indexOf(world);return [row[i+1],row[i+2],scene?.getObjectByName('shaft')].filter(o=>i>=0&&o);};

// Dark that thickens downward: sheets of nothing across the gulf.
function createGloom(ctx){
  const m=ctx.own(new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,vertexShader:'void main(){gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'void main(){gl_FragColor=vec4(.002,.0025,.004,.34);}'}));
  const group=new THREE.Group();for(let i=0;i<7;i++){const o=ctx.mesh(new THREE.PlaneGeometry(108,46).rotateX(-Math.PI/2),m,{role:'none',parent:group});o.position.set(66,-1.6-i*1.7,67);o.renderOrder=2;o.raycast=()=>{};}
  group.name='gulf';ctx.group.add(group);return group;
}
// The seam of moon over the tree, thick enough with dust to be seen from across the gulf.
function createShaft(ctx,[x,y],z,top){
  const m=ctx.own(new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,
    vertexShader:'varying vec2 vU;varying float vF;void main(){vU=uv;vec3 n=normalize(normalMatrix*normal);vec4 v=modelViewMatrix*vec4(position,1.);vF=abs(dot(n,normalize(-v.xyz)));gl_Position=projectionMatrix*v;}',
    fragmentShader:'varying vec2 vU;varying float vF;void main(){float a=pow(vF,2.6)*smoothstep(0.,.16,vU.y)*mix(.34,.95,vU.y)*.105;gl_FragColor=vec4(vec3(.66,.80,1.)*a,1.);}'}));
  const o=ctx.mesh(new THREE.CylinderGeometry(.75,1.75,top-z,28,1,true),m,{role:'none'});o.position.set(x,(top+z)/2,y);o.renderOrder=6;o.raycast=()=>{};o.name='shaft';
  ctx.light({at:new THREE.Vector3(x-.3,z+3.4,y+.5),color:0xa9c4f2,intensity:9,reach:8,flicker:0,halo:0});
}
// A shaft and three feathers, seen for as long as it takes to pass.
function createArrow(ctx){
  const group=new THREE.Group(),wood=ctx.own(new THREE.MeshBasicMaterial({color:0x6d6255})),quill=ctx.own(new THREE.MeshBasicMaterial({color:0xd8d6cf,side:THREE.DoubleSide}));
  ctx.mesh(new THREE.CylinderGeometry(.006,.006,.86,6).rotateX(Math.PI/2),wood,{role:'none',parent:group});
  for(let i=0;i<3;i++){const f=ctx.mesh(new THREE.PlaneGeometry(.045,.19).rotateX(-Math.PI/2).translate(.028,0,.32),quill,{role:'none',parent:group});f.rotation.z=i*Math.PI*2/3;}
  group.visible=false;group.name='arrow';ctx.group.add(group);return group;
}
export default {
  profile:'act3-07',palette:[depot,nowhere],
  traits:{underground:true,laid:true,rock:{from:'granite'},sun:true,lamp:{power:3.2,reach:2.4},cover:false,water:{open:.3}},
  blend:(b,app)=>away(app)?1:0,
  dress(ctx){
    createSkylight(ctx,{at:[84.9,35.8],fringe:.5,bounce:1.1,motes:90,color:0xcfdcf0});
    createShaft(ctx,[84.5,38.2],16,32);
    gloom=createGloom(ctx);flight={come:createArrow(ctx),go:createArrow(ctx),line:-1,at:0};
    near=ctx.light({at:new THREE.Vector3(),color:0xb9c6dc,intensity:0,reach:5,halo:0});
  },
  update(ctx,b){
    const app=ctx.app,gone=away(app),u=b?.units?.find(v=>v.id==='p-archer'),p=u&&app?.engine?.actorWorld?.(u);
    if(near){near.intensity=gone?7:0;if(p)near.at.set(p.x+1.2,p.z+2.5,p.y+1.6);}
    if(world&&world.visible===gone){world.visible=!gone;for(const o of things())o.visible=!gone;gloom.visible=!gone;for(const l of ctx.lights??[])if(l!==near)l.halo=gone?0:1;}
    if(!gone||!p){flight.come.visible=flight.go.visible=false;flight.line=-1;return;}
    const line=app.dialogue?.index??-1;if(line!==flight.line){flight.line=line;flight.at=ctx.time;if(line===1||line===2)globalThis.HonroTopview?.journeyCue?.(app,line===1?'whistle':'string');}
    const t=ctx.time-flight.at,run=(o,from,to,k)=>{o.visible=k>0&&k<1;if(!o.visible)return;o.position.lerpVectors(from,to,k);o.lookAt(from);o.rotateY(Math.PI);o.rotateY(Math.PI);};
    const head=new THREE.Vector3(p.x+.42,p.z+1.5,p.y),far=new THREE.Vector3(p.x+7,p.z+2.1,p.y-6);
    run(flight.come,far,head.clone().addScaledVector(head.clone().sub(far),.6),line===1?(t-.25)/.55:-1);
    run(flight.go,new THREE.Vector3(p.x+.3,p.z+1.42,p.y-.3),far.clone().add(new THREE.Vector3(6,1.2,-5)),line===2?(t-.5)/.6:-1);
  },
  mount(ctx){world=ctx.landscape;scene=ctx.group;},
  dispose(){if(world){world.visible=true;for(const o of things())o.visible=true;}gloom=flight=near=world=scene=null;},
};
