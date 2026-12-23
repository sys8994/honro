// The beasts of the pass: which files draw them and how a map names their lord.
// Plain data, so the loader, the campaign and the tests can read it alike.
export const beastFiles={hound:'beasts/hound.glb',stag:'beasts/stag.glb',boar:'beasts/boar.glb',crow:'beasts/crow.glb',
  stag_lord:'beasts/stag-lord.glb'};

// A look of its own on the rules of its species: clips, stride, body, hit
// shapes, sounds and stats all stay the stag's.
const species={stag_lord:'stag'};
export const beastSpecies=kind=>species[kind]??kind;
export function beastManifest(manifest){
  for(const [kind,base] of Object.entries(species))if(manifest[base])manifest[kind]??={...manifest[base]};
}

// 산군 사슴. The site is called `foe-lord` (`eco-foe-lord`), or `<wave>/foe-lord` when it is spawned.
const lord=/(?:^|[-/:])foe-lord(?::|$)/;
export const isLord=unit=>lord.test(unit?.id??'')||lord.test(unit?.honroContributionId??'');
export const beastModel=(unit,model,stage)=>+stage===1&&model==='stag'&&isLord(unit)?'stag_lord':model;
