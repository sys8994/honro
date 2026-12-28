// One world out of the ten chapters of act 1. World metres: x east, y south, z up.
// `at` moves a chapter's own coordinates into the world; every step is a whole
// grid cell, so its ground arrives exactly as it was made.
export const SIZE=[648,448],CELL=.8,MAP='act1-openworld';
const row=(stage,at,keep,more={})=>({id:'s'+String(stage).padStart(2,'0'),stage,at,keep,fade:13,...more});
// `keep`: rectangles [x0,y0,x1,y1] or discs [x,y,r] of the chapter, in its own
// coordinates, that stand in the world unchanged. Past them the land takes over.
export const STAMPS=[
  row(1,[56,350.8,4.7],[[-36,-51,49,45.5],[-21,59,15],[2,57,8],[16,56,9],[30,48,8]]),
  // The river of the bier road ran north. Here it comes down from the falls: the whole reach is tilted, bed and banks together.
  row(2,[112,161.6,.9],[[4,4,84,107]],{tilt:[-.035,52]}),
  row(3,[214.8,335.2,0],[[-14,8,100,102],[-20,70,-4,102],[92,4,8]]),
  row(4,[224.8,195.2,2],[[6,6,104,91],[53,100,10]]),
  row(5,[164.8,56,4.5],[[5,-52,112,80],[16,88,9],[31,86,5]],{fade:12}),
  row(6,[335.2,20,6],[[6,-14,104,89],[20,96,9]]),
  row(7,[395.6,186,7],[[4,4,90,108],[-8,81,10]]),
  row(8,[365.2,324.8,3],[[4,4,118,86],[57,-5,14],[128,70,9]]),
  row(9,[504.8,175.6,9],[[5,-4,119,107],[-4,90,9],[-8,40,8]]),
];
export const stampOf=id=>STAMPS.find(s=>s.id===id);
/** A point of a chapter in the world. */
export const fromStage=(stage,x,y)=>{const {at}=STAMPS.find(s=>s.stage===(stage===10?9:stage));return [x+at[0],y+at[1]];};
/** Which chapter's ground this is, and how far into it: metres outside its kept shape, 0 or less within. */
export function outside(stamp,x,y){
  const u=x-stamp.at[0],v=y-stamp.at[1];let d=Infinity;
  for(const k of stamp.keep)d=Math.min(d,k.length===3?Math.hypot(u-k[0],v-k[1])-k[2]:Math.hypot(Math.max(k[0]-u,0,u-k[2]),Math.max(k[1]-v,0,v-k[3])));
  return d;
}
