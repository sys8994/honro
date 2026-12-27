// 망해탑: nine storeys, one shape, each smaller than the one below. The map builds it from these
// numbers and every chapter's horizon does too, so it is the same tower wherever it is seen from.
export const storeyHeight=7.4,plinthTop=3,scales=[1.2,1.1,1,.92,.84,.76,.69,.62,.56];
/** Height of each storey's floor over the ground the tower stands on. The first stands on the plinth. */
export const floors=scales.reduce((rows,s)=>[...rows,+(rows.at(-1)+s*storeyHeight).toFixed(3)],[plinthTop]);
export const mastFoot=+(floors[8]+scales[8]*10.4).toFixed(3),mastScale=.8,height=mastFoot+12*mastScale;
/** Half the width of a storey's gallery. */
export const gallery=i=>11.1*scales[i];
