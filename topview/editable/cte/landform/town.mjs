// What holds a town together: walls that follow a lane and step with the ground, for an act2-kit chapter.
// These lay things end to end. Which lane bends where, and what is behind a wall, is written by hand for each place.
import {curve,hash,seedOf} from '../act2-kit/form.mjs';

// The first is what the wall is made of; the others are what became of it here and there.
const pieces={yard:[['act3-yard-wall','act3-yard-wall-worn'],3],low:[['act3-yard-wall-b'],3],mud:[['act3-mud-wall'],3],long:[['act3-long-wall','act3-long-wall-worn'],9],'long-mud':[['act3-long-wall-mud'],9],dyke:[['land-field-dyke','land-field-dyke-b'],4],revet:[['act3-revet'],6],'revet-low':[['act3-revet-low'],6]};

/** One wall along [x,y] points (straight from point to point). kind: yard (tiled, 3 m), low (pan tiles only, 3 m), mud (thatched earth, 3 m), long and long-mud (9 m), dyke (dry stone, 4 m).
 * gaps: [[x,y,width],…] left open: a gate, a door, a place where it fell. Pieces shrink a little to meet the corners; each stands at the height of
 * its own ground, so on a slope the roofs go down in steps. It is laid when every landform is in, wherever it is called. */
export function wallrun(k,id,points,{kind='yard',gaps=[],sink=.12,part='wall',assets}={}){return k.lay(()=>{
  const [names,length]=pieces[kind],of=assets??names;let n=0;
  for(let i=1;i<points.length;i++){
    const [ax,ay]=points[i-1],[bx,by]=points[i],L=Math.hypot(bx-ax,by-ay),ux=(bx-ax)/L,uy=(by-ay)/L;
    const cuts=gaps.map(([x,y,w])=>({m:(x-ax)*ux+(y-ay)*uy,d:Math.abs((x-ax)*-uy+(y-ay)*ux),w})).filter(g=>g.d<1.6&&g.m>-g.w&&g.m<L+g.w).sort((a,b)=>a.m-b.m);
    let at=0;const runs=[];for(const g of cuts){if(g.m-g.w/2>at)runs.push([at,g.m-g.w/2]);at=Math.max(at,g.m+g.w/2);}if(at<L)runs.push([at,L]);
    for(const [from,to] of runs){
      const many=Math.max(1,Math.round((to-from)/length)),each=(to-from)/many;if(to-from<length*.45)continue;
      for(let q=0;q<many;q++){
        const m=from+(q+.5)*each,x=ax+ux*m,y=ay+uy*m,z=Math.min(...[-.42,0,.42].map(t=>k.ground(x+ux*each*t,y+uy*each*t)));
        k.prop(`${id}-${n}`,of[of[1]&&hash(n,i,seedOf(id))<.26?1+(n%(of.length-1)):0],[x,y],{yaw:-Math.atan2(uy,ux)*180/Math.PI,axes:[+(each/length).toFixed(3),1,1],pad:false,airborne:true,floor:true,z:+(z-sink).toFixed(2),part});n++;
      }
    }
  }
});}
/** Both walls of a lane. line: [x,y] points of its middle; width between the walls. gaps as in wallrun, on either side. */
export function alley(k,id,line,{width=3,kind='yard',left=kind,right=kind,gaps=[],smooth=false}={}){
  const l=smooth?curve(line,3):line,side=s=>l.map((p,i)=>{const a=l[Math.max(0,i-1)],b=l[Math.min(l.length-1,i+1)],dx=b[0]-a[0],dy=b[1]-a[1],n=Math.hypot(dx,dy)||1;return [p[0]-dy/n*s*(width/2+.45),p[1]+dx/n*s*(width/2+.45)];});
  if(left)wallrun(k,id+'-l',side(-1),{kind:left,gaps});if(right)wallrun(k,id+'-r',side(1),{kind:right,gaps});return k;
}
