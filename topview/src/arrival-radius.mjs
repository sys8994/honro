// A reach goal accepts a comfortable walking footprint; interaction and
// combat triggers keep their own authored radii and floor/occlusion checks.
export const arrivalRadius=(radius=160)=>Math.max(240,radius*1.5);
