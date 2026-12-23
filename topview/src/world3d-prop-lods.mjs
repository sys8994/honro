// PERF-VEG LODs use the source asset's local root, +Y up, and world-size units.
const tiers = family => Object.freeze([0, 1, 2, 3].map(tier => `${family}-veg-lod${tier}.glb`));
const pine = tiers('pine');
const rock = tiers('rock');

// Pine and granite variants keep their authored placement scales and angles.
export const propLods = Object.freeze({
  'sacred-zelkova': Object.freeze(['sacred-zelkova.glb','sacred-zelkova-far.glb']),
  pine_a: pine,
  pine_b: pine,
  rock_small: rock,
  rock_large: rock,
  shrub: tiers('shrub'),
});
