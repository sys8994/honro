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
};

// The same hook the pass above the inn uses (m1/pass-art.mjs).
const nothing={update(){},hush(){},mount(){},dispose(){},air:()=>[]};
export async function openScene(profile){
  return files[profile]?(await files[profile]()).createScene:null;
}
export function holdScene(create,parts){
  const fires=createHearths(parts.packet,parts.look,parts.wind);
  if(!create&&!fires)return null;
  const own={...nothing,...create?.(parts)};
  if(!fires)return own;
  return {...own,
    mount(world,renderer){world.add(fires.group);own.mount(world,renderer);},
    update(b,dt,camera,app,paused){fires.update(dt,app?.scene?.scenery?.field?.broken);own.update(b,dt,camera,app,paused);},
    air:()=>[...own.air(),...fires.air()],
    dispose(){fires.dispose();own.dispose();},
  };
}
