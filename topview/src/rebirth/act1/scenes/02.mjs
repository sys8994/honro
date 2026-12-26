// The bier on the far bank is heard before it is seen: a hand bell, rung by the
// man who walks in front of it for as long as it walks.
// Under the cliff he looks down from, past the ford, a rope leads round a stone
// to a boat that is not on any road.
import {createPackBell} from '../../m1/pack-bell.mjs';
import {Model} from '../../m1/hero-mesh.mjs';
import {hat,oar,roots,rope,stake} from '../finds.mjs';
import {raise} from '../spans.mjs';

const STEP=1.32;
const ARCH=[
  {line:[[29.6,71.6,9.4],[30.9,71.1,7.8],[32.0,71.2,6.2],[33.1,71.7,5.2],[34.3,72.4,4.9],[35.3,72.9,4.4],[36.1,73.2,3.6],[36.7,72.8,2.4],[36.9,72.4,1.0]],thick:.34,thin:.08,hair:9,fork:4},
  {line:[[30.2,72.0,8.6],[31.3,72.1,6.8],[32.4,72.4,5.6],[33.7,73.0,5.2],[35.0,73.7,4.6],[35.8,74.4,3.6],[35.6,75.2,2.0],[35.8,75.6,.4]],thick:.24,thin:.05,hair:8,fork:3},
  {line:[[29.8,71.0,8.8],[31.2,70.6,7.0],[32.4,70.4,5.4],[33.2,70.5,3.8],[33.7,70.4,2.4],[34.3,70.3,1.3]],thick:.20,thin:.06,hair:3,fork:2},
  {line:[[30.4,72.4,8.0],[31.5,72.9,6.0],[31.9,73.4,4.2],[31.9,73.9,2.6],[32.3,74.2,1.3]],thick:.16,thin:.04,hair:3,fork:2},
  {line:[[31.6,71.2,6.6],[32.8,71.2,6.0],[33.7,71.4,5.9],[34.8,72.2,5.5],[35.9,73.0,4.4]],thick:.10,thin:.02,hair:7,fork:2},
];
export function createScene({kit,ground}){
  const bell=createPackBell();
  let last=null,walked=0,wait=0,listening=null;
  const ring=(app,camera,at,extra)=>bell.ring(app,'bier',{x:at.x,y:at.z+1.3,z:at.y},camera.position,camera,extra);
  let cove=null;
  return {
    mount(world){
      cove?.dispose();cove=null;if(!kit)return;
      const m=roots(new Model(),ARCH,2),g=(x,y,up=0)=>[x,y,ground.height(x,y)+up];
      stake(m,g(38.3,67.7),{height:.62,lean:[.05,-.04],seed:3});
      rope(m,[g(38.3,67.7,.34),g(38.0,67.95,.08),g(37.2,68.8,.02),g(36.3,69.5,.02),g(35.3,70.6,.02),g(34.6,71.6,.02),g(34.1,72.8,.02),g(33.9,74.2,.02),[34.05,75.0,1.52]]);
      hat(m,[34.36,77.3,1.66],{turn:.7,dip:.12});
      oar(m,[34.05,76.2,1.70],[34.9,79.9,1.84]);
      cove=raise(m,kit.binder,'cove');world.add(cove.group);
    },
    update(b,dt,camera,app,paused){
      const engine=app?.engine;
      if(!engine||engine.b!==b||paused)return;
      bell.prepare(app);
      const bier=engine.unit('objective'),at=bier&&!bier.dead&&engine.actorWorld(bier);
      if(!at){last=null;return;}
      wait=Math.max(0,wait-dt);
      // Under the opening cards it comes out of the mist by itself.
      const cut=app.scene?.cutscene;
      if(cut?.card.id==='02-1'){
        if(listening!==cut){listening=cut;wait=.9;}
        if(cut.index<2&&wait<=0&&dt>0){ring(app,camera,at,cut.index?1.15:1);wait=2.3;}
        last={...at};return;
      }
      const moved=last?Math.hypot(at.x-last.x,at.y-last.y):0;last={...at};
      if(moved>2)return;
      walked=dt>0&&moved/dt>.12?walked+dt:0;
      if(walked>.15&&wait<=0){ring(app,camera,at,1);wait=STEP;}
    },
    hush(){bell.still();last=null;walked=0;},
    dispose(){bell.dispose();cove?.dispose();},
  };
}
