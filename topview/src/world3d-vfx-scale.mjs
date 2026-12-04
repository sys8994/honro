// Rendering dimensions only. The GLB, physical flight and contact remain in their native units.
export const displayScale=Object.freeze({precision:.80,arc:.80,heavy:.80,arrow:.80,gourd:.70,stake:.75});
// Authored distance from tip (mesh origin) to nock along the shaft.
export const arrowShaftLength=Object.freeze({precision:.910*displayScale.precision,
  arc:.780*displayScale.arc,heavy:.860*displayScale.heavy});
export const gourdMouth=Object.freeze([.028,.27,.035]);
export const stakePivot=Object.freeze([0,.36,0]);
