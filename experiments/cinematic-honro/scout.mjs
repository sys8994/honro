// 장소 물색: 어느 지도든 네 방향에서 넓게, 두 자리에서 낮게.
import {V} from './stage.mjs';
const wide=(k)=>({length:1,clock:100,set(s){const [x0,y0,x1,y1]=s.packet.bounds,cx=(x0+x1)/2,cy=(y0+y1)/2,r=Math.max(x1-x0,y1-y0);return {cx,cy,r};},
  at(s,t,{cx,cy,r}){const a=k*Math.PI/2+.6,z=s.floor(cx,cy)||0;s.camera(V(cx+Math.cos(a)*r*.62,z+r*.30,cy+Math.sin(a)*r*.62),V(cx,z+2,cy),{fov:42});}});
const low=(k)=>({length:1,clock:100,set:wide(0).set,
  at(s,t,{cx,cy,r}){const a=k*Math.PI/2+.2,x=cx+Math.cos(a)*r*.18,y=cy+Math.sin(a)*r*.18,z=(s.floor(x,y)||0)+2.4;s.camera(V(x,z,y),V(x+Math.cos(a+2.6)*20,z+1.5,y+Math.sin(a+2.6)*20),{fov:50});}});

const row=f=>f;
export const shots={w0:row(wide(0)),w1:row(wide(1)),w2:row(wide(2)),l0:row(low(0)),l1:row(low(2))};
