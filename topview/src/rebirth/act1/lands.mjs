// What the ground of a chapter remembers: the lines people walk, which of them
// carts use, and the course of its river. Written with the map (tools/rebirth/map-c).
const files={
  'act1-02':()=>import('./lands/02.mjs'),'act1-03':()=>import('./lands/03.mjs'),'act1-04':()=>import('./lands/04.mjs'),
  'act1-05':()=>import('./lands/05.mjs'),'act1-06':()=>import('./lands/06.mjs'),'act1-07':()=>import('./lands/07.mjs'),
  'act1-08':()=>import('./lands/08.mjs'),'act1-09':()=>import('./lands/09.mjs'),'act1-10':()=>import('./lands/10.mjs'),
};
export const openLand=profile=>files[profile]?.().then(m=>m.default)??null;

// The compiled pools lie still. Along the line of the river they move with it:
// quick in the middle and in the narrows, slack along the banks.
export function runRiver(geometry,rivers=[]){
  const {position,waterCurrent,waterVelocity}=geometry.attributes;
  if(!waterVelocity||!rivers.length)return;
  for(let i=0;i<position.count;i++){
    if(waterCurrent.getX(i)>0)continue;
    const x=position.getX(i),y=position.getZ(i);let best=null,near=Infinity;
    for(const line of rivers)for(let k=1;k<line.length;k++){
      const [ax,ay,ah,av]=line[k-1],[bx,by,bh,bv]=line[k],dx=bx-ax,dy=by-ay,t=Math.min(1,Math.max(0,((x-ax)*dx+(y-ay)*dy)/(dx*dx+dy*dy||1))),d=Math.hypot(x-ax-dx*t,y-ay-dy*t);
      if(d<near){near=d;const l=Math.hypot(dx,dy)||1;best=[dx/l,dy/l,ah+(bh-ah)*t,av+(bv-av)*t];}
    }
    const [dx,dy,half,pace]=best,speed=pace*Math.max(.12,1-(near/(half+.8))**2);
    waterCurrent.setX(i,speed);waterVelocity.setXY(i,dx*speed,dy*speed);
  }
}
