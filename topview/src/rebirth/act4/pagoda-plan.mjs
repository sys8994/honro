// 망해탑: nine storeys, one shape, each smaller than the one below, hollow from the rock to the ninth roof.
// The map builds it from these numbers and every chapter's horizon does too, so it is the same tower wherever it is seen from.
export const storeyHeight=17,scales=[1,.94,.88,.82,.76,.70,.65,.60,.56],lampStorey=6;
/** Height of each storey's floor over the rock the tower stands on. */
export const floors=scales.reduce((rows,s)=>[...rows,+(rows.at(-1)+s*storeyHeight).toFixed(3)],[0]);
/** Half the width of a storey at its wall, and to the edge of its gallery. */
export const wallAt=n=>30*scales[n-1],innerAt=n=>21*scales[n-1];
export const mastFoot=+(floors[8]+scales[8]*26.1).toFixed(3),mastScale=1.5,height=mastFoot+12*mastScale;
/** Which side stands on which storey: south, east, north, west. */
export const sidesOf=n=>n===1?['gate','wall','wall','wall']:n===lampStorey?Array(4).fill('open'):n<lampStorey?['wall','side','side','side']:Array(4).fill('wall');
