// The bier on the far bank is heard before it is seen: a hand bell, rung by the
// man who walks in front of it for as long as it walks.
import {createPackBell} from '../../m1/pack-bell.mjs';

const STEP=1.32;
export function createScene(){
  const bell=createPackBell();
  let last=null,walked=0,wait=0,listening=null;
  const ring=(app,camera,at,extra)=>bell.ring(app,'bier',{x:at.x,y:at.z+1.3,z:at.y},camera.position,camera,extra);
  return {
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
    dispose(){bell.dispose();},
  };
}
