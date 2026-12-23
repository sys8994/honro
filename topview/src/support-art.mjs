// The chapter packet already owns actor identity. Include speakers hidden until
// a story event so revealing one never blocks a turn on an image request.
const actorsByChapter = {
  1: ['npc-woodcutter'],
  2: ['ally-bokman', 'ally-baeksan', 'npc-yeonsil'],
  4: ['npc-chunrye'],
  6: ['ally-ropeguard'],
  7: ['resident-1', 'resident-2', 'resident-3']
};
export const supportArtById = Object.fromEntries(
  Object.values(actorsByChapter).flat().map(id => [id, 'support-' + id])
);
export const supportArtByChapter = Object.fromEntries(
  Object.entries(actorsByChapter).map(([id, actors]) => [id, actors.map(actor => supportArtById[actor])])
);
