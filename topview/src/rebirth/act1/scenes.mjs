import {createHearths} from './hearths.mjs';

// What belongs to one place of the first act and to no other: a bell before a
// bier, birds under a fall, cloths on the great tree. A scene reads the battle
// and draws or sounds; it never decides anything in it.
const files={
  'act1-02':()=>import('./scenes/02.mjs'),
  'act1-03':()=>import('./scenes/03.mjs'),
  'act1-04':()=>import('./scenes/04.mjs'),
  'act1-05':()=>import('./scenes/05.mjs'),
  'act1-06':()=>import('./scenes/06.mjs'),
  'act1-07':()=>import('./scenes/07.mjs'),
  'act1-08':()=>import('./scenes/08.mjs'),
  'act1-09':()=>import('./scenes/09.mjs'),
  'act1-10':()=>import('./scenes/10.mjs'),
  'world':()=>import('../../openworld/scenes.mjs'),
};

// The same hook the pass above the inn uses (m1/pass-art.mjs).
// `prepare` fetches what a scene brings along; `view` follows the lens itself,
// with the spot the player stands on when it looks down from above. `gather`
// hands over whoever draws the actors now, at the camp (`resting`) or in the
// field; `campers` are the bodies the camp must have before it is shown. `stir`
// is how much of wind, leaves and insects there is, 0..1. `glass` is the picture a
// chapter's still water shows (mere.mjs).
const nothing={update(){},view(){},gather(){},campers:()=>[],hush(){},mount(){},dispose(){},air:()=>[],stir:()=>1};
export async function openScene(profile){
  if(!files[profile])return null;
  const own=await files[profile]();
  await own.prepare?.();
  return own.createScene;
}
export function holdScene(create,parts){
  const fires=createHearths(parts.packet,parts.look,parts.wind);
  if(!create&&!fires)return null;
  const own={...nothing,...create?.(parts)};
  // While people talk the battle stands still, but the place does not: there a
  // scene keeps the time of the picture instead of the time of the fight.
  let last=null,owed=0;
  return {...own,
    mount(world,renderer){if(fires)world.add(fires.group);own.mount(world,renderer);},
    update(b,dt,camera,app,paused){
      const talking=!!(app?.dialogue||app?.scene?.cutscene),step=talking?Math.min(.1,owed):dt;owed=0;
      fires?.update(step,app?.scene?.scenery?.field?.broken);own.update(b,step,camera,app,paused&&!talking);
    },
    view(time,camera,above){owed+=Math.max(0,time-(last??time));last=time;own.view(time,camera,above);},
    air:()=>fires?[...own.air(),...fires.air()]:own.air(),
    dispose(){fires?.dispose();own.dispose();},
  };
}
