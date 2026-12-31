import {V} from './stage.mjs';
import {perform} from './act.mjs';
import {POSES} from './poses.mjs';
const row=(kind,names,yaw=.35)=>({cast:[kind],length:1,clock:100,at(s,t){
  s.film.minutes=1200;s.film.exposure=1.15;const X=57,Y=50,z=s.floor(X,Y);
  names.forEach((n,i)=>{const e=s.actor(kind+i,kind);e.root.visible=true;s.place(e,X-3.6+i*1.45,Y,yaw,{z});perform(s,e,{...POSES[kind][n],flat:z},t+3);});
  s.camera(V(X,z+1.5,Y+8.6),V(X,z+.88,Y),{fov:31});s.spots[0].position.set(X+5,z+6,Y+8);s.spots[0].target.position.set(X,z+1,Y);s.spots[0].intensity=46;s.spots[0].angle=.8;s.spots[0].color.set(0xffd9b0);
  s.spots[1].position.set(X-6,z+5,Y-6);s.spots[1].target.position.set(X,z+1,Y);s.spots[1].intensity=90;s.spots[1].angle=.8;s.spots[1].color.set(0x9fc0ff);}});
export const shots={};
for(const k of Object.keys(POSES)){const n=Object.keys(POSES[k]);for(let i=0;i<n.length;i+=6){shots[k+i]=row(k,n.slice(i,i+6));shots[k+i+'s']=row(k,n.slice(i,i+6),1.7);}}
