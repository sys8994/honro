// The gap in the fall. While the rite holds, the water is drawn aside like a
// curtain; it falls shut again when he lets go, and stays open once the peg is broken.
// Two red lines are tied to that peg: one comes up the gorge from the north gate,
// the other leaves over the ledge for the wooden bridge and is not theirs to cut.
// Whoever strung them dried her socks on a warm stone and forgot them there.
// West of all the noise a rill comes down through the wood with red leaves on it.
// Over the lip it comes from there is no sound of the fall any more, and herons.
import {createThreads} from '../threads.mjs';
import {createGlow,flicker} from '../glow.mjs';
import {createLedges} from '../stones.mjs';
import {createKeepsake} from '../keepsakes.mjs';
import {createSeal} from '../seals.mjs';
import {watchPost} from '../snapped.mjs';
import {createHerons} from '../herons.mjs';
import {createLitter,createRill} from '../rills.mjs';
import {sapling} from '../finds.mjs';
import {createPackBell} from '../../m1/pack-bell.mjs';

const REST={x:0,y:0,z:0},OPEN=1.5,SHUT=.75,PEG=[57.62,36.13,7.02],BEND=[97,63.4,6.2];
// The card that tells it waits for the lines to move; without a card they move by themselves.
const TOLD='05-3',WAIT=7,KEPT='05-5',TAKEN=8;
// The rock the cave is broken out of: a rib on the near side, a lintel and a sill.
const MOUTH=[
  {seed:7741,at:[57.28,38.06,5.6],half:[.98,.80,7.4],yaw:8,lean:.02},
  {seed:3307,at:[58.52,35.52,12.3],half:[1.9,.78,1.35],yaw:-53.4,kind:'shelf'},
  {seed:9120,at:[58.44,35.62,4.05],half:[1.75,.62,1.05],yaw:-53.4,kind:'shelf'},
];
const RILL=[[17.8,44.0,.30],[17.9,45.6,.26],[18.0,48.6,.24],[18.4,52.6,.26],[18.7,57.0,.24],[19.4,61.0,.28],[21.0,65.0,.26],[23.6,68.6,.30],[26.6,71.6,.32],[28.4,73.4,.34],[30.2,74.7,.40],[31.8,75.4,.52],[33.4,75.8,.70]];
// And where that water comes from: a pool higher up that nothing below shows, and what it lets down the rock.
const RUNNEL=[[12.3,27.6,.34],[12.3,29.0,.26],[12.5,30.4,.24],[12.9,32.2,.26],[13.3,34.4,.30],[13.8,36.4,.32],[14.2,37.8,.42],[14.6,39.2,.60]];
const HERONS=[{at:[14.4,42.0,6.30],face:.7,away:[.20,1],size:1.12},{at:[17.9,39.0,6.32],face:2.5,away:[.42,1],late:.45},{at:[20.6,41.4,6.34],face:-1.9,away:[.70,.85],late:.95,size:.96}];
// The one red tree there is on this side, and what it lets go.
const MAPLES=[['maple_v1',10.2,44.0,.2,1.45,[.16,0]],['maple_v2',13.0,38.3,2.2,1.2,[.05,.12]]];
const FALLEN=[{at:[13.6,42.2],radius:3.6,count:420,level:6.5},{at:[14.2,39.4],radius:2.6,count:170,level:6.5},{at:[17.9,43.6],radius:1.5,count:60,level:6.5}];
export function createScene({ground,falls,kit}){
  const mouth=createLedges(MOUTH,ground,'cave mouth');
  const cords=createThreads([
    // Over the camp and up the gorge, post to post, and in behind the water.
    {a:[2,108,9.5],b:[21.4,66.6,4.6],sag:1.3,group:1,knots:[.56,.9]},{a:[21.4,66.6,4.6],b:[44.6,62.2,3.9],sag:1.1,group:1,knots:[.3,.72]},{a:[44.6,62.2,3.9],b:[55.6,60.2,3.0],sag:.32,group:1,knots:[.5],bells:[.24]},{a:[55.6,60.2,3.0],b:PEG,sag:.55,group:3,knots:[.12,.6]},
    // Out again over the pool to the post on the ledge, round the stone at the bend and on down.
    {a:[PEG[0]+.06,PEG[1]-.03,PEG[2]+.22],b:[88.0,52.8,7.0],sag:1.5,group:4,knots:[.2,.55,.9],bells:[.7]},{a:[88.0,52.8,7.0],b:[95.2,61.6,6.4],sag:.35,group:2,knots:[.5]},{a:[97.4,63.6,6.2],b:[114,76,3],sag:.9,group:2},
  ]);
  const lamp=createGlow({size:[1.5,1.2],core:.06,power:.6,intensity:14});
  const socks=createKeepsake('socks',{at:[63.52,70.62,1.93],turn:.5}),persimmons=createKeepsake('persimmons',{at:[87.42,53.30,4.62],turn:.9});
  const seal=createSeal({kind:'water',at:[54.0,55.4,1.20],turn:-.29},ground),bell=createPackBell();
  // It folds over to the side the other line pulls it.
  const peg=watchPost(kit,'binding_wood','cliff-cleat',{height:.72,length:1.5,toward:[1,.06]});
  let rill=null,runnel=null,herons=null,litter=null,maples=[];
  let part=0,clock=0,loose=0,since=0,told=false,rung=0;
  return {
    mount(world){world.add(mouth.mesh,cords.mesh,lamp.mesh,seal.mesh,socks.mesh,persimmons.mesh);if(peg)world.add(peg.group);
      rill?.dispose();runnel?.dispose();herons?.dispose();rill=createRill(RILL,ground,{leaves:9});herons=createHerons(HERONS,ground);runnel=createRill(RUNNEL,ground,{leaves:3});world.add(rill.group,runnel.group,herons.group);
      litter?.dispose();litter=createLitter(FALLEN,ground);for(const t of maples)t.removeFromParent();
      maples=MAPLES.map(([name,x,y,turn,scale,lean])=>sapling(kit,name,{at:[x,y,ground.height(x,y)-.06],turn,scale,lean}));world.add(litter.mesh,...maples);},
    update(battle,dt,camera,app,paused){
      const open=!!battle?.honroState?.waterfallSight,post=battle?.units?.find(u=>u.id==='cliff-cleat'),cut=!!post&&!(post.hp>0);
      peg?.update(app,battle,dt);
      clock+=dt;rill?.update(clock);runnel?.update(clock);
      herons?.update(paused?0:dt,clock,battle&&app?.engine?battle.units.filter(u=>u.side===0&&u.hp>0).map(u=>app.engine.actorWorld(u)):[]);
      const scene=app?.scene?.cutscene,card=scene?.card.id;
      if(!cut){since=loose=rung=0;told=false;}
      else{since+=dt;told||=card===TOLD||since>WAIT;}
      if(!paused)part=Math.min(1,Math.max(0,part+(open?dt/OPEN:-dt/SHUT)));
      if(told)loose=Math.min(1,loose+dt/2.2);
      // The harness of the line rings where it is, and then a hand answers from beyond the bend.
      const ring=(kind,[x,y,z],much)=>bell.ring(app,kind,{x,y:z,z:y},camera.position,camera,much);
      if(cut&&rung===0){bell.prepare(app);rung=1;}
      if(rung===1&&loose>.62){rung=2;ring('tug',[78.8,47.8,6.9],1);}
      if(rung===2&&loose>=1){rung=3;ring('shake',BEND,2.2);}
      socks.mesh.visible=!(card===KEPT&&scene.index>=TAKEN);
      const drawn=part*part*(3-2*part);
      falls?.part(drawn);seal.lit(cut?0:drawn,clock);
      lamp.show([57.05,35.35,5.75],(.25+.75*drawn)*flicker(clock,2));
      const drift=peg?.broken?peg.drift(1.15):REST,near=.004+.02*Math.max(0,.3-Math.abs(loose-.3)),far=.005+.012*loose;
      cords.pull(1,{slack:.9*loose,shiver:near});cords.pull(3,{slack:.9*loose,shiver:near,drift});
      cords.pull(2,{slack:-.20*loose,shiver:far});cords.pull(4,{slack:-.75*loose,shiver:far,drift,from:'a'});
      cords.update(camera,app?.scene?.view?.renderer?.domElement?.height??720);
    },
    hush(){bell.still();},
    air:()=>lamp.air(),
    dispose(){rill?.dispose();runnel?.dispose();herons?.dispose();litter?.dispose();for(const t of maples)t.removeFromParent();bell.dispose();seal.dispose();peg?.dispose();socks.dispose();persimmons.dispose();mouth.dispose();cords.mesh.removeFromParent();cords.dispose();lamp.dispose();},
  };
}
