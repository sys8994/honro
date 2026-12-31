import {V} from './stage.mjs';
const rnd=(i,k)=>{const v=Math.sin(i*127.1+k*311.7)*43758.5453;return v-Math.floor(v);};
function host(s,n=14000){
  if(s.host)return s.host;const out=[];
  for(let i=0;i<n;i++){const x=-90+290*rnd(i,1),y=88+260*rnd(i,2)**1.3;out.push({i,x,y,z:s.floor(x,y),kind:Math.floor(rnd(i,3)*16),size:.93+.14*rnd(i,4),shade:rnd(i,5),yaw:Math.PI+(rnd(i,6)-.5)*.5,phase:rnd(i,7)});}
  return s.host=out;
}
const look=(minutes,eye,at,fov=40)=>({crowd:true,length:1,clock:100,at(s,t){
  s.film.minutes=minutes;const z=s.floor(eye[0],eye[1]);s.camera(V(eye[0],z+eye[2],eye[1]),V(at[0],s.floor(at[0],at[1])+at[2],at[1]),{fov});
  const c=s.crowd;c.begin(s.lens,402);for(const h of host(s))c.put(h.kind,h.x,h.z,h.y,h.yaw,{walk:h.phase+t*.8,k:1,size:h.size,shade:h.shade,turn:0});c.end(s.time);s.flags.n=c.count;}});
export const shots={a:look(1180,[57,24.6,8],[50,120,0]),b:look(1214,[57,24.6,8],[50,120,0]),c:look(1260,[57,24.6,8],[50,120,0]),d:look(1260,[70,84,1.7],[66,100,1.2],34),e:look(1260,[20,60,30],[80,160,0],44)};
