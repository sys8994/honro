// 25장 · the masons' own granite under the town, wet and dark: a broad stair that goes on down into the
// water, slab bridges on stone legs, and the wall they shut the last vault with. Rows: catalog.mjs.
import {block,boulder,Model,range,rng,stoneTint} from './lib.mjs';
import {granite} from './town.mjs';
import {rib} from './under.mjs';

const V=(x,y,z)=>[x,y,z];
// Granite that never dries keeps its grain and loses its yellow.
const wet=(q,o={})=>{const f=stoneTint(q,{moss:.10,warm:-.03,...o,dark:granite*(o.dark??.62)});return (p,n)=>{const c=f(p,n);return [c[0]*.80,c[1]*.90,c[2]*1.10];};};
const lay=(m,q,at,half,{dark,moss,...o}={})=>block(m,q,at,half,{bevel:.14,rough:.016,chips:3,scale:.62,tint:wet(q,{dark:(dark??.62)*q.in(.86,1.12),moss}),...o});

// 잠기는 계단. High end at -Z and level there; origin at its foot.
export const stair={half:2.8,rise:.32,n:12,run:7.44};
const flight=()=>{const m=new Model(),q=rng(2511),{half:W,rise:h,n,run}=stair,d=run/n,H=h*n;
  for(let i=0;i<n;i++){const y=H-h*(i+.5)+h/2-.02,z=-run/2+d*(i+.5);let x=-W;while(x<W-.01){let w=q.in(1.5,2.9);if(W-x-w<.9)w=W-x;const slip=i>4&&q()<.16?q.in(.03,.07):0;
      lay(m,q,V(x+w/2,y-.17-slip,z+.06+slip),[w/2-.012,.17,d/2+.10],{n:[2,1,1],faces:40,yaw:slip*.4,moss:i>8?.4:.1,dark:(i%2?.36:.60)*q.in(.8,1.2)});x+=w;}}
  for(const s of [-1,1])for(let i=0;i<6;i++){if(s>0&&i===3)continue;const t=(i+.5)/6,y=H*(1-t);lay(m,q,V(s*(W+.27),y-.18,-run/2+run*t),[.25,.42,run/12-.02],{pitch:q.in(-.03,.03),dark:.56,moss:.25});}
  lay(m,q,V(W+.62,H*(1-3.5/6)-.42,-run/2+run*3.4/6),[.25,.24,.60],{yaw:.7,roll:.25,dark:.56,moss:.3});
  // It begins with one long sill, let into the quay.
  for(const [a,b] of [[-W-.5,-.4],[-.38,W+.5]])lay(m,q,V((a+b)/2,H-.15,-run/2-.33),[(b-a)/2,.17,.34],{n:[4,1,1],dark:.72});
  return {body:m};};

// 널다리 한 칸. Three long slabs side by side; legs under the high end. `fall`: how much lower the end at +Z lies.
export const span={half:1.42,long:2.325,thick:.36};
export const spans={'slab-span':{fall:.4,legs:7.4,seed:2521,crack:1},'slab-span-level':{fall:0,legs:3.4,seed:2527,crack:0}};
const bridge=({fall,legs,seed,crack})=>()=>{const m=new Model(),q=rng(seed),{long:L,thick:t}=span,p=Math.atan2(fall,2*L),top=z=>fall*(.5-z/(2*L));
  for(const [i,[x,w]] of [[-.965,.455],[0,.485],[.975,.44]].entries()){
    if(i===crack){const c=q.in(-.5,.6);for(const [a,b,k] of [[-L,c-.02,.012],[c+.03,L,-.012]])lay(m,q,V(x,top((a+b)/2)-t/2-.035,(a+b)/2),[w-.02,t/2,(b-a)/2-.01],{pitch:p+k,n:[1,1,3],bevel:.18,dark:.42});}
    else lay(m,q,V(x,top(0)-t/2-q.in(0,.018),0),[w-.02,t/2,L-.012-q.in(0,.05)],{pitch:p,yaw:q.in(-.006,.006),n:[1,1,5],bevel:.18,dark:q.in(.38,.56)});}
  // A capstone across, and squared blocks down to the floor of the water.
  lay(m,q,V(0,fall-t-.21,-L),[1.66,.20,.52],{n:[4,1,1],dark:.54,moss:.3});
  let y=fall-t-.42;for(let k=0;y>-legs;k++){const h=q.in(.62,.86);for(const s of [-1,1])lay(m,q,V(s*(.80+k*.012),y-h/2,-L+q.in(-.03,.03)),[.60+k*.02,h/2-.008,.38+k*.02],{n:[1,1,1],faces:26,yaw:q.in(-.04,.04),dark:.48,moss:.1});y-=h;}
  return {body:m};};

// 막음벽. Fills one rib of the vault (under.mjs) but for a door; over the door one long stone.
export const shut={door:2.02,lintel:[3.66,4.26],deep:.36};
const wall=()=>{const m=new Model(),q=rng(2537),{door:D,lintel:[a,b],deep:T}=shut,wide=y=>y<rib.pier?rib.span+.12:(rib.span+.12)*Math.sqrt(Math.max(0,1-((y-rib.pier)/(rib.rise+.1))**2));
  const rows=[.62,.62,.60,.60,.60,.62,.60,.56,.52,.50];let y=0;
  for(const [r,h] of rows.entries()){const mid=y+h/2,W=wide(mid);
    if(W>.3)for(const s of [-1,1]){let x=mid<a?D:mid<b?2.75:0;while(x<W-.02){let w=q.in(.7,1.5)*(r<2?1.15:1);if(W-x-w<.45)w=W-x;
      // Three stones over the door have gone.
      if(!(r>6&&s<0&&x<.9&&r<9))lay(m,q,V(s*(x+w/2),mid,-T-(r%2)*.03),[w/2-.007,h/2-.007,T+q.in(-.02,.05)],{n:[2,1,1],faces:30,dark:q.in(.50,.70),moss:.12});x+=w;}}
    y+=h;}
  lay(m,q,V(0,(a+b)/2,-T+.05),[2.74,(b-a)/2-.01,T+.10],{n:[5,1,1],dark:.76,moss:.2});
  for(const [x,z,r] of [[-3.3,.75,.5],[-4.0,1.15,1.3],[3.5,.8,2.1]])lay(m,q,V(x,.24,z),[.52,.27,.34],{yaw:r,roll:.1,n:[1,1,1],dark:.6});
  boulder(m,2539,V(-2.9,.12,1.35),[.26,.2,.24],{level:1,moss:.1,dark:granite*.5});
  return {body:m};};
void range;
const near={rays:14,reach:1,keep:.8};
export default {'sunk-stair':{make:flight,bake:near},...Object.fromEntries(Object.entries(spans).map(([id,o])=>[id,{make:bridge(o),bake:near}])),'end-wall':{make:wall,bake:near}};
