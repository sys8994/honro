// 망해탑 as the maps build it: thirty-six sides, a post, stairs hung in the hollow, and floors to stand on.
import {floors,innerAt,lampStorey,mastFoot,mastScale,scales,sidesOf} from '../../../src/rebirth/act4/pagoda-plan.mjs';

export function raise(k,[X,Y],base,{inside=true}={}){
  const G=n=>+(base+floors[n-1]).toFixed(3),r=v=>+v.toFixed(3);let n=0;
  const put=(id,x,y,z,asset,scale=1,dx=0,dy=200)=>k.work(id,[r(X+x),r(Y+y)],r(z),{body:['act4-'+asset]},{part:'tower',face:[r(X+x+dx),r(Y+y+dy)],floor:true,scale,calm:.01});
  const compass=[[0,200],[200,0],[0,-200],[-200,0]];
  scales.forEach((s,i)=>sidesOf(i+1).forEach((kind,q)=>put(`storey-${i+1}-${q}`,0,0,G(i+1),'pg-'+kind,s,...compass[q])));
  put('cap',0,0,G(9),'pg-cap',scales[8]);put('mast',0,0,base+mastFoot,'mast',mastScale);
  const boards=(x,y,z,s=.56,down=.02)=>put('boards-'+n++,x,y,z-down,'pg-boards',s);
  for(let i=0;i<(inside?lampStorey-1:1);i++)put('post-'+(i+1),0,0,G(i+1),'pg-post',scales[i]);
  const feet={};
  const flight=(x,y,z,s,d)=>{for(const q of [0,1])put('stair-'+n++,x,y+d*(8.5+q*21.4)*s,z+8.5*s*q,'pg-stair',s,0,d*200);put('turn-'+n++,x,y+d*19.2*s,z+8.5*s-.07,'pg-landing',s*1.01);};
  // The boards at the head of a stair begin where it ends, a hand lower. Lips are either none or more than .06: the legs take a step, but one or two centimetres stop them.
  /** From the rock: one long stair up the west of the hollow, from the door side to the north. */
  const rise=(i,side)=>{const s=scales[i-1],x=side*(innerAt(i+1)-1.9*s-.15),foot=19.2*s,z=G(i);flight(x,foot,z,s,-1);boards(x+side*.1,-foot-2.76,G(i+1),.56,.08);feet[i]={foot:[r(X+x),r(Y+foot+1.6)],head:[r(X+x),r(Y-foot-2)]};};
  /** Between galleries: out over the hollow and back, so that it starts and ends on the north, in the open. */
  const turn=(i,side)=>{const s=scales[i-1],out=side*(innerAt(i+1)-1.9*s-.15),into=out-side*4.0*s,y=-19.0*s,z=G(i),h=8.5*s;
    put('stair-'+n++,into,y+8.5*s,z,'pg-stair',s,0,200);put('turn-'+n++,into,y+19.2*s,z+h-.07,'pg-landing',s*1.01);put('turn-'+n++,out,y+19.2*s,z+h+.05,'pg-landing',s*1.01);put('stair-'+n++,out,y+8.5*s,z+h,'pg-stair',s,0,-200);
    boards(into-side*.5,y-2.8,z,.56,.08);boards(out+side*.2,y-2.8,G(i+1),.56,.08);feet[i]={foot:[r(X+into),r(Y+y-1.8)],head:[r(X+out),r(Y+y-2)]};};
  if(inside){
    rise(1,-1);turn(2,1);turn(3,-1);turn(4,1);turn(5,-1);
    // The crossing: round the post on the third floor, and over the hollow to both galleries.
    for(const a of [-1,0,1])for(const b of [-1,0,1])if(a||b)boards(a*5.3,b*5.3,G(3));
    for(const side of [-1,1])for(const q of [0,1])put('cross-'+n++,side*(8+2.6+q*5.22),0,G(3)-.01,'gangway',.86,200,0);
  }
  // The lamp's floor closes the hollow, but for the corner where the last stair comes up.
  for(const a of [-1,0,1])for(const b of [-1,0,1])if(!inside||a>-1||b>-1)boards(a*9.85,b*9.85,G(lampStorey),.995);
  if(inside)for(const y of [-12,-7])boards(-7.68,y,G(lampStorey));
  return {G,feet};
}
