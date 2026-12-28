// The ground of 18장 as numbers: one plan of the dry pans, the casting pit, the trough and the benches, read by
// the map script (heights) and by the light module (colour), so that what is seen lies exactly where the ground turns.
const sm=(v,p,q)=>{const t=Math.max(0,Math.min(1,(v-p)/(q-p)));return t*t*(3-2*t);},mix=(a,b,t)=>a+(b-a)*t;
export const bell=[60,58],pit=[67,89.4];
/** Where the steps of the benches stand (metres from the bell), how high each brings one, and the bearings it is cut between. */
export const bench=[[17.6,1.05,-122,-59],[20.4,2.1,-117,-57],[23,3.15,-111,-61],[25.4,4.2,-116,-58]],worn=[-92,-73];
/** Steps of the pit, from the lip down: radius, height of the tread inside it. */
export const rings=[[8,-.5],[6.4,-1.45],[4.8,-2.4]];
/** The trough: where the bell was dragged. [x,y,depth] */
export const pull=[[62,67.4,.35],[63,71,.7],[64.4,76,.95],[65.7,80,1.25],[66.8,83.6,2],[67,85.6,2.4]];
export function along(line,x,y){let best={d:1e9,m:0,side:0,t:0,i:0},m=0;for(let i=0;i+1<line.length;i++){const [ax,ay]=line[i],[bx,by]=line[i+1],u=bx-ax,v=by-ay,l=Math.hypot(u,v),t=Math.max(0,Math.min(1,((x-ax)*u+(y-ay)*v)/(l*l))),dx=x-ax-u*t,dy=y-ay-v*t,d=Math.hypot(dx,dy);if(d<best.d)best={d,m:m+l*t,side:(u*dy-v*dx)/l,t,i};m+=l;}best.total=m;return best;}

/** Pans the water built: x, y, half along, half across, turn, level. */
const pans=[[89.6,41.6,3.1,2.4,-24,3.1],[84.4,42.2,2.3,1.9,14,2.45],[90.4,46.6,2.2,2.2,15,2.1],[84.8,47,3.5,2.6,-15,1.7],[79.8,45.4,1.7,2.2,20,1.35],[91,51.6,2.1,2.7,0,1.2],[85.4,52.6,3.2,2.5,-10,.85],[80,51,2.1,2.9,10,.55],[89.4,57.2,2.9,2,-16,.5],[83.2,57.4,3.4,2.2,8,.15]]
  .map(([x,y,a,b,turn,level])=>({x,y,a,b,c:Math.cos(turn*Math.PI/180),s:Math.sin(turn*Math.PI/180),r:Math.sqrt(a*b),level}));
/** da: metres outside the nearest pan (negative: inside), t: metres from the rim it shares with the next, level, up: the level of a higher neighbour. */
export function pan(x,y){
  const wx=x+.55*Math.sin(y*.83+1.3)+.32*Math.sin(x*1.27+y*.6),wy=y+.5*Math.sin(x*.91+.4)+.32*Math.sin(y*1.1-x*.7+2);let a,b,da=99,db=99;
  for(const p of pans){const u=(wx-p.x)*p.c+(wy-p.y)*p.s,v=(wy-p.y)*p.c-(wx-p.x)*p.s,d=(Math.hypot(u/p.a,v/p.b)-1)*p.r;if(d<da){b=a;db=da;a=p;da=d;}else if(d<db){b=p;db=d;}}
  return {da,t:(db-da)/2,level:a.level,up:db<2.2&&b.level>a.level?b.level:0,down:db<2.2&&b.level<a.level};
}
export function panHeight(x,y,z){
  const {da,t,level,up}=pan(x,y);if(da>3.2)return z;const floor=level-.26,top=level+.08;
  if(da>.4)return mix(top,z,sm(da,.7,3.2));
  // The upper pan ends in its rim and falls to the lower over two paces.
  const inside=mix(top,floor,sm(-da,-.3,.9));return up?mix(up+.08,inside,sm(t,.1,1.7)):mix(top,inside,sm(t,.25,.9));
}
/** The one thread it still ran in at the end: from the crack to the uppermost pan. */
export const run=[[104.6,22.4],[103,26],[101.6,29.4],[98.6,31.6],[95.8,35.2],[94,37.6],[92.6,39]];
