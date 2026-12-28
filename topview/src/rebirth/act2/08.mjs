import {THREE} from '../../../characters/world-api.mjs';
import {cavern,polar} from './palettes.mjs';
import {createSinter} from './sinter.mjs';
import {createSkylight} from './skylight.mjs';
const c=(...v)=>v;

// The bell, the drum over it and the ropes between are one motion: a turn of the
// drum is a rope's length, and a rope's length is how far the bell is off its seat.
const axle=14.55,drum=1.035,rise=3,hook=11.55;
let play,sinter;
const broken=(b,id)=>!!b?.sceneryDamage?.some(d=>d.id===id);
// Let down again only when the story has said so: the line after the stone is out.
function height(ctx,b,app){
  if(ctx.flag('bell')!=='raised')return 0;
  if(!b?.honroJourney?.steps?.done?.chock&&!ctx.flag('chock'))return 1;
  const talk=app?.dialogue;return talk&&talk.index<6?1:0;
}
function createBell(ctx){
  const bell=ctx.moving('bell'),wheel=ctx.moving('frame-axle'),ropes=ctx.moving('frame-ropes'),at=ctx.placement('frame-axle');
  const pivot=new THREE.Group();pivot.position.y=axle;while(wheel?.children.length){const m=wheel.children[0];m.position.y-=axle;pivot.add(m);}wheel?.add(pivot);
  // Ropes are modelled hanging at their longest. They shorten from the drum.
  const falls=new THREE.Group();falls.position.y=axle;while(ropes?.children.length){const m=ropes.children[0];m.position.y-=axle;falls.add(m);}ropes?.add(falls);
  const base=bell?.position.y??0;
  // Black cord, drawn tight from each stake to the bell's loop.
  const black=ctx.own(new THREE.MeshStandardMaterial({color:0x1a171b,roughness:.38,metalness:.1})),cords=[];
  const loop=new THREE.Vector3(at.x,at.z+1.15+9.3,at.y);
  for(const id of ['cord-west','cord-east','cord-north']){
    const p=ctx.placement(id);if(!p)continue;
    const foot=new THREE.Vector3(p.x,p.z+1.05,p.y),mesh=ctx.mesh(new THREE.CylinderGeometry(.095,.095,1,7,1).translate(0,.5,0),black,{role:'surface'});
    mesh.name=id;cords.push({id,foot,mesh});mesh.frustumCulled=false;
  }
  const up=new THREE.Vector3(0,1,0),way=new THREE.Vector3(),top=new THREE.Vector3();
  return b=>{
    const h=ctx.follow('bell',height(ctx,b,ctx.app),3.4),lift=h*h*(3-2*h)*rise,ring=ctx.flag('ringing')?1:0,sway=ctx.follow('ring',ring,2)*Math.sin(ctx.time*2.1)*.012*h;
    if(bell){bell.position.y=base+lift;bell.rotation.x=sway;}
    pivot.rotation.x=-lift/drum;falls.scale.y=(axle-hook-lift)/(axle-hook);
    top.copy(loop);top.y+=lift;
    for(const {id,foot,mesh} of cords){
      mesh.visible=!broken(b,id)&&!lift;if(!mesh.visible)continue;
      way.copy(top).sub(foot);mesh.position.copy(foot);mesh.scale.set(1,way.length(),1);mesh.quaternion.setFromUnitVectors(up,way.normalize());
    }
  };
}

// 18장. 묵종. Green bronze in a half-spiral of dark; when the bell has risen the
// hall stops holding its breath.
const hung={...cavern,
  sun:c(.56,.86,.80),strength:2.6,direction:polar(-128,58),skySun:polar(-128,58),
  sky:c(.22,.34,.345),ground:c(.15,.145,.125),fill:1.7,environment:1.6,
  zenith:c(.002,.004,.004),middle:c(.005,.010,.010),rim:c(.008,.016,.016),glow:c(.012,.022,.021),ember:c(.020,.018,.009),earth:c(.018,.026,.022),
  fogColor:c(.008,.018,.018),fogGlow:c(.045,.080,.060),fogShape:[.0075,.07,0,.0024],hollow:[-6,9,.04,2],
  shadowsTint:c(-.006,.006,.004),outline:c(1.4,2.0,1.7)};
export default {
  profile:'act2-08',
  palette:[hung,{...hung,
    sun:c(.94,.92,.80),strength:4.4,sky:c(.36,.44,.42),ground:c(.25,.21,.15),fill:1.5,environment:1.8,
    fogColor:c(.018,.026,.023),fogGlow:c(.13,.11,.075),
    exposure:1.66,shadowsTint:c(-.003,.004,.004),lightsTint:c(.012,.004,-.008)}],
  blend:(b,app,ctx)=>ctx.flag('bell',b)==='raised'?1:0,
  traits:{underground:true,laid:true,rock:{from:'verdigris',pale:[.222,.226,.196],silt:[.172,.153,.118],mass:.8},damp:[0,5],
    day:{at:[87,48.6],radius:8,soft:7,pale:[.40,.39,.33],deep:[.12,.115,.09],silt:[.085,.078,.058]},sun:true,lamp:{power:2.2,reach:1.8},moving:['bell','frame-axle','frame-ropes']},
  dress(ctx){play=createBell(ctx);
    // What the spring laid down in its time, and has not wetted since.
    sinter=createSinter(ctx,{runs:[[[88.6,42.4,2.6],[84.4,42.8,2.6],[81,46,2.2],[81.2,51,2.4],[83,56.6,2.6],[88,56,2.6],[90,52,2.4],[90.4,47,2.4],[86,47.6,2.6],[86,52,2.4]],[[104.8,24,3.4],[102.6,33.6,1.8],[99.6,36.6,1.8],[95.6,39.8,2.4]],[[24.6,60.4,2.4],[28,59.2,3.6],[33,58.4,3.2]],[[34,74.4,1.8],[38.8,69.4,2.4]]]});
    createSkylight(ctx,{at:'skylight'});createSkylight(ctx,{at:'skylight-2',motes:50});
    // Day comes in over the ledge and finds the shoulder of the bronze; behind it, what the wet wall gives back.
    ctx.light({at:ctx.at(48.6,73.4,10.4),color:0xb9d8cb,intensity:380,reach:34,flicker:0,halo:0});
    ctx.light({at:ctx.at(71,49.6,11.6),color:0x7fa79c,intensity:120,reach:24,flicker:0,halo:0});
    // A thread of it more in the north east, on what the water left; and a breath over the benches, so that the posts stand before something.
    ctx.light({at:ctx.at(98.6,31.4,9.4),color:0xb9d8cb,intensity:75,reach:20,flicker:0,halo:0});
    ctx.light({at:ctx.at(60.4,30.4,12.6),color:0x7fa79c,intensity:130,reach:19,flicker:0,halo:0});
    // Bronze that ran over has bled into the bottom of the pit.
    ctx.light({at:ctx.at(66.6,90.6,3.4),color:0x93bdaa,intensity:38,reach:11,flicker:0,halo:0});},
  update(ctx,b){play?.(b);if(sinter?.())sinter=null;},
  dispose(){play=sinter=null;},
};
