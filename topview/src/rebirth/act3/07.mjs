import {store} from './palettes.mjs';
import {polar} from '../look.mjs';
import {THREE} from '../../../characters/world-api.mjs';
import {createSkylight} from '../act2/skylight.mjs';
import {createFalls} from '../act1/falls.mjs';
import {overWater} from '../water.mjs';

// 27장. Lamps on three floors round a gulf that gives nothing back, one seam of
// moon in the roof, and for the length of three lines a place with no lamps at all.
const c=(...v)=>v,night=c(0,0,0);
const depot={...store,strength:4.6,direction:polar(-80,80),skySun:polar(-80,80),sun:c(.62,.76,.94),sky:c(.13,.17,.23),ground:c(.13,.115,.10),fill:1.5,environment:1.5,exposure:1.9,
  middle:c(.006,.008,.011),rim:c(.010,.013,.018),glow:c(.05,.06,.07),earth:c(.008,.009,.011),fogColor:c(.008,.010,.014),fogGlow:c(.050,.050,.050),shadowsTint:c(-.003,.000,.006),lightsTint:c(.010,.004,-.007)};
const nowhere={...depot,halo:0,pool:0,strength:0,fill:.10,environment:.05,sky:c(.10,.12,.16),ground:night,zenith:night,middle:night,rim:night,glow:night,earth:night,fogColor:night,fogGlow:night,fogShape:[.42,.02,0,.0]};
let leaps,plain,snow,gloom,flight,near,world,scene;
// For as long as these three lines are read there is no cave.
const away=app=>!!app?.dialogue?.lines?.[app.dialogue.index]?.[2]?.rowId?.startsWith?.('27.beats.dark');

// The map lays running water over the steps of the rock like a cloth. Here the leaps are drawn, so only what lies level stays.
function level(group){
  let root=group;while(root.parent)root=root.parent;let water=null;root.traverse(o=>{if(!water&&o.isMesh&&o.name==='water')water=o;});if(!water)return null;
  const g=water.geometry,p=g.attributes.position,ix=g.index,n=ix?.count??p.count,keep=[];
  for(let i=0;i<n;i+=3){const f=[0,1,2].map(k=>ix?ix.getX(i+k):i+k),y=f.map(v=>p.getY(v));if(Math.max(...y)-Math.min(...y)<.05)keep.push(...f);}
  g.setIndex(keep);return water;
}
// Water that leaves its lip and falls clear of the rock: where it goes over, how high, how far it is thrown, how wide.
const drops=[[29.6,29.8,82.3,5.76,-13,-1.7,1.15,1.8],[84.7,84.9,49.9,9.98,1,1.7,.7,1.2],[85.5,85.7,56.5,.95,-13,1.8,.7,1.5],[83.8,83.9,41.8,15.72,9.95,1.9,.85,1.25]];
function leap([x0,x1,y,lip,foot,speed,h0,h1],n){
  const to=Math.sign(speed),line=[[x0,y-to*.7,lip,h0]],time=Math.sqrt((lip-foot)/4.905),steps=12,curtain=[],uv=[];let v=0;
  for(let i=0;i<=steps;i++){const t=time*i/steps;line.push([x0+(x1-x0)*i/steps,y+speed*t,lip+.02-4.905*t*t,h0+(h1-h0)*i/steps]);}
  for(let i=1;i<line.length;i++){const a=line[i-1],b=line[i],w=v+Math.hypot(b[1]-a[1],b[2]-a[2]),p=(q,s)=>[q[0]+s*q[3],q[2],q[1]],W=h0*2;
    curtain.push(...p(a,-1),...p(a,1),...p(b,-1),...p(a,1),...p(b,1),...p(b,-1));uv.push(0,v,W,v,0,w,W,v,W,w,0,w);v=w;}
  return {id:'leap-'+n,auto:true,curtain,uv,impacts:[{flow:[0,to],width:h1*2}]};
}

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
// What has come down through the hole with the light and has not gone: old snow round the head of the water, thickest under the north step.
function createSnow(ctx,[cx,cy],reach){
  const n=50,p=[],tone=[],index=[],soft=(x,y,k)=>{const i=Math.floor(x),j=Math.floor(y),u=x-i,v=y-j,a=u*u*(3-2*u),b=v*v*(3-2*v),h=(m,l)=>ctx.rng(m,l,k);return (h(i,j)*(1-a)+h(i+1,j)*a)*(1-b)+(h(i,j+1)*(1-a)+h(i+1,j+1)*a)*b;};
  for(let j=0;j<=n;j++)for(let i=0;i<=n;i++){const x=cx+(i/n*2-1)*reach,y=cy+(j/n*2-1)*reach,z=ctx.land(x,y,18),d=Math.hypot((x-cx)/1.15,y-cy)/reach,e=soft(x*.9+40,y*.9,5)*.55+soft(x*2.4,y*2.4+9,6)*.3+soft(x*6,y*6,7)*.15;
    const slope=Math.hypot(ctx.land(x+.3,y,18)-z,ctx.land(x,y+.3,18)-z)/.3,much=THREE.MathUtils.smoothstep(1.22-d*1.25+(e-.5)*2-slope*.8,.18,.7)*THREE.MathUtils.smoothstep(z,15.72,15.92),g=.62+.38*soft(x*1.7+3,y*1.7,8);
    p.push(x,z+.025+much*.07*(.4+e),y);tone.push(g,g,g,much*.86);if(i&&j){const q=j*(n+1)+i;index.push(q,q-n-2,q-1,q,q-n-1,q-n-2);}}
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(p,3));g.setAttribute('color',new THREE.Float32BufferAttribute(tone,4));g.setIndex(index);g.computeVertexNormals();
  const o=ctx.mesh(g,ctx.own(new THREE.MeshStandardMaterial({color:0x7f8994,roughness:.95,metalness:0,vertexColors:true,transparent:true,depthWrite:false,...overWater,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-2})),{role:'none'});o.receiveShadow=true;o.name='old snow';o.raycast=()=>{};return o;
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
    createShaft(ctx,[85.3,35.4],15.7,32);
    snow=createSnow(ctx,[86.6,33.8],4.8);leaps=ctx.own(createFalls(drops.map(leap),ctx.look));ctx.group.add(leaps.group);
    gloom=createGloom(ctx);flight={come:createArrow(ctx),go:createArrow(ctx),line:-1,at:0};
    near=ctx.light({at:new THREE.Vector3(),color:0xb9c6dc,intensity:0,reach:5,halo:0});
  },
  update(ctx,b){
    if(!plain)plain=level(ctx.group);
    const app=ctx.app,gone=away(app),u=b?.units?.find(v=>v.id==='p-archer'),p=u&&app?.engine?.actorWorld?.(u);
    if(near){near.intensity=gone?7:0;if(p)near.at.set(p.x+1.2,p.z+2.5,p.y+1.6);}
    if(world&&world.visible===gone){world.visible=!gone;for(const o of things())o.visible=!gone;gloom.visible=leaps.group.visible=snow.visible=!gone;for(const l of ctx.lights??[])if(l!==near)l.halo=gone?0:1;}
    if(!gone||!p){flight.come.visible=flight.go.visible=false;flight.line=-1;return;}
    const line=app.dialogue?.index??-1;if(line!==flight.line){flight.line=line;flight.at=ctx.time;if(line===1||line===2)globalThis.HonroTopview?.journeyCue?.(app,line===1?'whistle':'string');}
    const t=ctx.time-flight.at,run=(o,from,to,k)=>{o.visible=k>0&&k<1;if(!o.visible)return;o.position.lerpVectors(from,to,k);o.lookAt(from);o.rotateY(Math.PI);o.rotateY(Math.PI);};
    const head=new THREE.Vector3(p.x+.42,p.z+1.5,p.y),far=new THREE.Vector3(p.x+7,p.z+2.1,p.y-6);
    run(flight.come,far,head.clone().addScaledVector(head.clone().sub(far),.6),line===1?(t-.25)/.55:-1);
    run(flight.go,new THREE.Vector3(p.x+.3,p.z+1.42,p.y-.3),far.clone().add(new THREE.Vector3(6,1.2,-5)),line===2?(t-.5)/.6:-1);
  },
  mount(ctx){world=ctx.landscape;scene=ctx.group;},
  dispose(){if(world){world.visible=true;for(const o of things())o.visible=true;}gloom=flight=near=world=scene=leaps=plain=snow=null;},
};
