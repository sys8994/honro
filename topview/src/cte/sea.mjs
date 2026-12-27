// The sea of a coast chapter: one level for the whole map, named stages of a
// tide, and the flag that says which stage it is (`tide`). The map script writes
// it (kit: k.sea), feet, bodies and shots read it here, and so does the picture.
//   {levels:{low:-.4,high:1.2},start:'low',dry:[[x,y,r],…]}
// `dry` are hollows that lie below the level but have no way in for the water.
export const seaOf=packet=>packet?.campaign?.manifest?.sea??null;
export const tideOf=(sea,flags)=>sea.levels[flags?.tide]!==undefined?flags.tide:sea.start;
export const levelOf=(sea,flags)=>sea.levels[tideOf(sea,flags)];
export const topOf=sea=>Math.max(...Object.values(sea.levels));
export const isDry=(sea,x,y)=>!!sea.dry?.some(([a,b,r])=>(x-a)**2+(y-b)**2<r*r);
/** Where a line first goes under, as a hit of the collision field. */
export function seaHit(sea,level,a,b,radius=0){
  if(a.z-radius<=level||b.z-radius>level)return null;
  const t=(a.z-radius-level)/(a.z-b.z),x=a.x+(b.x-a.x)*t,y=a.y+(b.y-a.y)*t;
  return isDry(sea,x,y)?null:{t,x,y,z:level+radius,normal:{x:0,y:0,z:1},id:'sea',surfaceId:'sea',kind:'water',material:'water',landable:false};
}
