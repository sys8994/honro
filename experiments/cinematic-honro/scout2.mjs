import {V} from './stage.mjs';
const top={length:1,clock:100,at(s){const [x0,y0,x1,y1]=s.packet.bounds,cx=(x0+x1)/2,cy=(y0+y1)/2;s.film.fog=0;s.camera(V(cx,170,cy+.1),V(cx,0,cy),{fov:42});}};
const eye=(x,y,up,tx,ty,tz,fov=36)=>({length:1,clock:100,at(s){const z=s.floor(x,y);s.camera(V(x,z+up,y),V(tx,s.floor(tx,ty)+tz,ty),{fov});}});
export const shots={top};
for(let i=0;i<8;i++){const a=i*Math.PI/4;shots['r'+i]={length:1,clock:100,at(s){const [x0,y0,x1,y1]=s.packet.bounds,cx=(x0+x1)/2,cy=(y0+y1)/2,z=s.floor(cx,cy);s.camera(V(cx,z+9,cy),V(cx+Math.cos(a)*30,z+5,cy+Math.sin(a)*30),{fov:44});}};}
