// What belongs to one place of the first act and to no other: a bell before a
// bier, birds under a fall, cloths on the great tree. A scene reads the battle
// and draws or sounds; it never decides anything in it.
const files={
  'act1-02':()=>import('./scenes/02.mjs'),
  'act1-03':()=>import('./scenes/03.mjs'),
};

// The same hook the pass above the inn uses (m1/pass-art.mjs).
const nothing={update(){},hush(){},mount(){},dispose(){},air:()=>[]};
export async function openScene(profile){
  return files[profile]?(await files[profile]()).createScene:null;
}
export const holdScene=(create,parts)=>create?{...nothing,...create(parts)}:null;
