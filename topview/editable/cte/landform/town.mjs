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

// Lengths of the wall that climb or fall (act3-rampart-*): metres of rise over six.
const climbs={'act3-rampart-r0':0,'act3-rampart-u1':.9,'act3-rampart-u2':1.8,'act3-rampart-u3':2.7,'act3-rampart-d1':-.9,'act3-rampart-d2':-1.8,'act3-rampart-d3':-2.7};
/** A town wall that is one wall: its walk follows the lie of the rock along [x,y] points, rising and falling length by length with no step between them.
 * at: [[x,y,asset],…] a length near that point is this level asset (an arch over water, a length without parapet). Returns what was laid, for what joins it:
 * rows {x,y,yaw,z,top} once every landform is in. */
export function rampart(k,id,points,{sink=.5,part='town-wall',at=[],walk=4.8}={}){const laid=[];k.lay(()=>{
  const parts=[];for(let i=1;i<points.length;i++){const [a,b]=[points[i-1],points[i]],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(L/6)),ux=(b[0]-a[0])/L,uy=(b[1]-a[1])/L;
    for(let q=0;q<n;q++)parts.push({x:a[0]+ux*L*(q+.5)/n,y:a[1]+uy*L*(q+.5)/n,ux,uy,each:L/n});}
  for(const [x,y,asset] of at)parts.reduce((m,p)=>Math.hypot(p.x-x,p.y-y)<Math.hypot(m.x-x,m.y-y)?p:m).level=asset;
  // Heights of the joints, on a ladder of .9 m, as near the ground as lengths of the seven kinds allow.
  const step=.9,ends=[...parts.map(p=>[p.x-p.ux*p.each/2,p.y-p.uy*p.each/2]),[parts.at(-1).x+parts.at(-1).ux*parts.at(-1).each/2,parts.at(-1).y+parts.at(-1).uy*parts.at(-1).each/2]],want=ends.map(([x,y],i)=>{const p=parts[Math.min(i,parts.length-1)];return Math.min(...[-1.4,0,1.4].map(o=>k.ground(x-p.uy*o,y+p.ux*o)))-sink;}),base=Math.min(...want),rungs=Math.ceil((Math.max(...want)-base)/step)+2,miss=(i,h)=>{const d=base+h*step-want[i];return d>0?d*d*2.2:d*d;};
  let cost=Array.from({length:rungs},(_,h)=>miss(0,h));const from=[];
  parts.forEach((p,i)=>{const back=[],next=Array.from({length:rungs},(_,h)=>{let best=Infinity;for(let d=-3;d<=3;d++){const g=h-d;if(g<0||g>=rungs||p.level&&d)continue;const c=cost[g]+d*d*.06;if(c<best){best=c;back[h]=g;}}return best+miss(i+1,h);});from.push(back);cost=next;});
  const hs=[cost.indexOf(Math.min(...cost))];for(let i=parts.length-1;i>=0;i--)hs.unshift(from[i][hs[0]]);
  parts.forEach((p,i)=>{
    const rise=+((hs[i+1]-hs[i])*step).toFixed(2),z=base+(hs[i]+hs[i+1])/2*step,asset=p.level??Object.keys(climbs).find(a=>Math.abs(climbs[a]-rise)<.01);
    // At a bend the lengths run a little into each other, as far as the outer face needs.
    const turn=j=>{const q=parts[j];return q?1.6*Math.tan(Math.abs(Math.asin(Math.max(-1,Math.min(1,p.ux*q.uy-p.uy*q.ux))))/2):0;},a=turn(i-1),b=turn(i+1),m=(b-a)/2,x=p.x+p.ux*m,y=p.y+p.uy*m,yaw=-Math.atan2(p.uy,p.ux)*180/Math.PI,lift=m*rise/p.each;
    k.prop(`${id}-${i}`,asset,[+x.toFixed(3),+y.toFixed(3)],{yaw,axes:[+((p.each+a+b)/6).toFixed(3),1,1],pad:false,airborne:true,floor:true,z:+(z+lift).toFixed(2),part});
    laid.push({x,y,yaw,z,top:z+walk,ux:p.ux,uy:p.uy});});
});return laid;}
