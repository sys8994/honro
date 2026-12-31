import {V,THREE,lerp,clamp} from './stage.mjs';
import {plantTree} from './tree.mjs';
import {createStrands} from './threads.mjs';
import {createHost,rnd,soulify} from './host.mjs';
import {perform} from './act.mjs';
import {POSES} from './poses.mjs';
import {TREE} from './land.mjs';
export async function setup(s,map){if(map!=='act1-08')return;s.world.traverse(o=>{if(o.name==='REBIRTH 빈 상여')o.visible=false;});
  s.tree=await plantTree(s,{at:TREE});s.strands=createStrands(s.world);const c=s.tree.tree.heart.clone();s.near=new THREE.PerspectiveCamera();s.near.position.copy(c).add(V(0,0,34));s.host=createHost(s);}
const O=[57,25.5];
const look=(eye,at,fov=40,o={})=>({crowd:true,cast:['sodan','npc_child'],length:1,clock:100,at(s,t){
  s.film.minutes=o.min??1220;const z=s.floor(eye[0],eye[1]);s.camera(V(eye[0],z+eye[2],eye[1]),V(at[0],s.floor(at[0],at[1])+at[2],at[1]),{fov});
  s.tree.tree.update(s.time,s.near);s.tree.set(1.2,0,s.time,1);
  const c=s.crowd;c.begin(s.lens,402);s.host.show(s.time,{front:x=>28.5+.004*Math.abs(x-57)**1.6});c.end(s.time);
  const so=s.actor('so','sodan');so.root.visible=true;s.place(so,...O,0);perform(s,so,{...POSES.sodan.cast},s.time);
  const w=s.strands;w.begin();
  for(const [sd,h] of [[1,V(57.6,s.floor(57,25)+1.4,25.8)],[-1,V(56.4,s.floor(57,25)+1.4,25.8)]])for(let i=0;i<3500;i++){const r=rnd(i,11),x=57+sd*(26+9*rnd(i,13)),y=26+8*rnd(i,12),b=V(x,s.host.height(x,y)-.3+r**1.6*12,y);const tc=.2+.7*rnd(i,31),mid=h.clone().lerp(b,tc).add(V(0,-.2,-1.2*rnd(i,33)));w.put(h.clone().add(V((rnd(i,14)-.5)*.08,(rnd(i,15)-.5)*.1,(rnd(i,16)-.5)*.08)),b,{seed:rnd(i,17),sag:.1+1.2*rnd(i,18)**3,mid,tc,width:.6+rnd(i,19)});}
  w.end(s.time,s.lens,402);}});
const people=['npc_okbun','npc_nosung','npc_townswoman','village_woman','npc_cave_elder','npc_child','mourner'];
export const shots={
 a:look([57,18.5,2.2],[58,60,2],42),b:look([49,27,1.5],[60,27.2,1.6],40),c:look([57,34,3.4],[57,20,1.0],44),d:look([57,5,12],[58,90,0],46),
 e:look([72,40,3],[50,26,2],42),
 cast:{cast:people,length:1,clock:100,at(s){s.film.minutes=1220;const z=s.floor(57,24);people.forEach((k,i)=>{for(const j of [0,1]){const e=s.actor(k+j,k);e.root.visible=true;s.place(e,54+i*.95+(j?.0:0),24-j*0+ (j?1.6:0),Math.PI*.0+.2,{z:z-(j?.55:0)});s.pose(e,'Idle',.3,{},{face:{mood:j?'sad':'calm'}});if(j)soulify(e).set({time:s.time});}});
   s.camera(V(57,z+1.3,30.2),V(57,z+.75,24),{fov:34});s.spots[0].position.set(60,z+4,31);s.spots[0].target.position.set(57,z+1,24);s.spots[0].intensity=26;s.spots[0].angle=.8;s.spots[0].color.set(0xffd0a0);}},
};
