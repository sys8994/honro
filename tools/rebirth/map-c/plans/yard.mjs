// 윗마당. The land of chapters 9 and 10: a level yard under the cliffs that has
// filled with a hand's depth of black water, and in the middle of it one ginkgo.
// The first night comes up to it from the south, over a rim that hides the water
// until one stands on it; the second comes down from the hill in the west.
import {createLand,clamp,curve,fbm,hash,lerp,nearest,smooth,within} from '../land.mjs';
import {bankFacing} from '../fields.mjs';
import {band} from '../crag.mjs';
import {pineKind} from '../wood.mjs';
import {corestones,dome} from '../../../../topview/editable/cte/landform/relief.mjs';

export const grid={cellMeters:.8,cell:.8,width:176,height:164,origin:[-16,-18]};
export const TREE=[56,38],LEVEL=12;
// Three stones break the water, each on a foot of its own.
// [x, y, reach, how much longer than wide, turn]
const STONES=[[43.2,49.4,2.2,1.35,.5],[71.6,49.2,2.0,1.8,-.62],[67.6,30.4,1.9,1.4,1.1]];
const POND={at:[57,42.4],half:[21.6,17]};
export const SHRINE=[35.0,17.4,.785]; // which way it looks: its model has the door at the back
export const GATE=[111.4,56.4];
// [x, y, half long, half wide, turn, height over the bed]
export const SLABS=[[68.2,57.2,5.2,2.6,-.35,.72],[38.6,54.2,4.4,2.5,.6,.66],[63.8,27.0,4.2,2.2,.2,.5]];
// How far a place lies up one of them: 1 on its back, 0 at its foot. Joints break the outline, and it leans up toward the water.
const slabAt=([a,b,p,q,turn],x,y)=>{const c=Math.cos(turn),s=Math.sin(turn),X=x-a,Y=y-b,u=X*c+Y*s,v=Y*c-X*s,j=(fbm(Math.floor(u/1.5+.3*v)*3.1,Math.floor(v/1.7)*2.3+a,1,101)-.5)*.5;return 1-smooth(Math.hypot(u/p,v/q)+j+(fbm(x*.45,y*.45,2,101)-.5)*.3,.3,1.15);};
// A back of rock that comes down to the road from the west shoulder.
const RIB=dome({at:[1.6,47.6],r:[7.4,2.5],yaw:-36,rise:1.7,sheets:3,lift:1.0,seed:911,keep:.9});
const BANKS=[[[32.6,57],[31.2,48],[31.2,39],[32.6,31.2],[35.0,28.0],[38.4,27.4]],[[22.4,55],[20.8,46],[21.0,36],[23.6,26]],[[26,24.4],[33,23.6],[40.4,21.6],[45,17.4]]];

// 1 at the middle of the water, 0 on its shore, negative beyond, in shares of its reach.
// Where a tongue of ground runs out into it, and where it runs back into the ground: [x, y, reach, shares].
const SHORE=[[37.6,33.4,4.2,-.13],[34.8,47.0,4.6,.05],[40.4,55.6,3.6,-.12],[62.4,60.4,3.4,-.07],[73.6,56.4,3.8,-.15],[79.0,46.6,3.4,-.06],[72.4,27.6,3.0,.14],[63.0,26.2,3.0,-.10],[47.4,27.0,3.2,.05]];
const mere=(x,y)=>{const u=(x-POND.at[0])/POND.half[0],v=(y-POND.at[1])/POND.half[1],a=Math.atan2(v,u);let more=0;for(const [p,q,r,k] of SHORE){const d=((x-p)**2+(y-q)**2)/(r*r);if(d<6)more+=k*Math.exp(-d);}
  return more+1-Math.hypot(u,v)/(1+.05*Math.sin(a*2+.7)+.045*Math.sin(a*3-1.1)+.03*Math.sin(a*5+.4)+(fbm(x*.16,y*.16,3,97)-.5)*.10);};
export const wet=(x,y)=>mere(x,y)*17;

const ways={
  approach:[[-14,90.6,9.0,1.7],[-3,90,8.5,1.8],[9,89.2,7.9,1.6],[19,88.2,7.5,1.6],[27,87.2,7.6,1.8],[34.6,83.4,8.8,1.5],[40.6,77.8,10.6,1.5],[45,72.2,12.4,1.5],[48,67.0,13.5,1.7],[50.6,62.6,12.7,1.6],[52.6,60.0,12.25,1.7]],
  west:[[52.6,60.0,12.25,1.5],[44.4,60.6,12.4,1.4],[36.8,57.8,12.6,1.4],[31.8,51.6,13.3,1.3],[28.0,45.8,14.4,1.3],[26.4,39.8,15.3,1.4],[27.0,33.8,15.6,1.8]],
  shrine:[[27.0,33.8,15.6,1.5],[28.6,27.6,15.2,1.3],[32.4,23.2,14.9,1.4],[36.8,20.2,14.7,1.8],[41.6,21.8,13.8,1.4],[46.4,22.6,12.8,1.4],[53,21.4,12.8,1.4],[60.4,21.0,12.8,1.4],[68,22.8,13.0,1.4],[74.4,27.0,13.4,1.4],[79.6,33.0,13.9,1.8]],
  east:[[52.6,60.0,12.25,1.5],[62,61.4,12.4,1.4],[70.6,59.2,12.5,1.4],[77.4,54.2,12.8,1.4],[81.0,47.6,13.1,1.6],[81.8,40.4,13.5,1.4],[79.8,33.8,13.9,1.6]],
  gate:[[81.0,47.0,13.1,1.5],[86,46.4,14.1,1.4],[90.6,46.6,14.9,1.4],[95.8,48.8,14.2,1.7],[101,51.8,12.3,1.4],[106.4,54.6,10.6,1.4],[111.6,56.6,9.7,1.7],[117.6,58.8,8.8,1.5],[124.4,62,7.7,1.5]],
  hill:[[-14,39.6,22.8,1.6],[-4,41,21.8,1.8],[4.4,42.2,20.6,1.5],[11,42.2,19.1,1.4],[17,40.8,17.6,1.4],[22,38.4,16.5,1.5],[26.6,34.8,15.7,1.6]],
};
// Trodden, but by nobody lately: these are not drawn as roads.
const quiet={
  hollow:[[56.6,22.0,12.75,1.2],[56.8,26.4,12.1,1.2],[57.2,31.4,12.2,1.3]],
  head:[[95.8,48.8,14.2,1.4],[98.4,44.8,15.5,1.1],[97.8,40.6,17.0,1.1],[99.6,36.8,18.5,1.1],[102.6,34.6,19.4,1.5]],
};

// Loose stone keeps off what is trodden bare and off open water.
const strewn=(land,x,y,r)=>land.waterAt(x,y)>r*1.6+1.2&&land.trails.every(l=>nearest(l,x,y).d>r*1.5+(l.quiet?.6:1.25));
export const at=(anchors,name)=>{let v=anchors[name];while(typeof v==='string')v=anchors[v];return v;};
export const foe=(level,kind,role,x,y,look,more)=>({site:[x,y],kind,role,level,...(look&&{look}),...more});
// Everybody and everything the two chapters set down, so that the woods keep off all of it in both.
export const everywhere=(...tables)=>tables.flatMap(rows=>Object.values(rows)).map(r=>r.site??r).filter(Array.isArray);
export const wait=(anchor,radius,alarm=anchor)=>({mission:'wait',trigger:'approach',anchor,radius,alarm});

export function yard(){
  const land=createLand({grid,seed:909});
  land.plate([
    // The lowland the road comes from.
    [-16,113,8],[10,106,5.6],[40,106,5.0],[70,106,4.6],[100,108,3.6],[124,108,3],[-16,96,9.6],[8,96,7.4],[44,92,7.0],[66,92,6.6],[92,92,5],[122,92,3.6],
    [-14,80,13],[8,79,11.6],[26,78,10.6],[60,80,9.8],[78,79,9.4],[100,78,6.4],[122,78,4.8],
    // The rim round the yard.
    [-12,66,17],[10,66,15],[24,67,14],[36,67,13.6],[58,67.4,13.5],[72,66.6,13.4],[86,64,13],[102,65,8.6],[122,68,6.4],
    [-14,54,21],[4,54,18.6],[14,53,17],[25,55,14.6],
    // The west shoulder.
    [-14,30,24.6],[2,31,22.4],[12,32,20],[18,28,18.4],[19,46,16.7],
    // The yard itself.
    [40,50,12.4],[40,34,12.6],[72,34,12.8],[74,50,12.5],[56,24,12.6],[57,58,12.3],
    // The north side goes up under the cliffs.
    [-14,12,30],[4,14,27],[18,16,22],[24,10,22],[35,17,14.9],[36,9,18.5],[48,16,14.2],[57,15,14],[66,16,14.4],[78,19,16],[88,20,19],[104,18,17],[122,18,14],
    [10,-4,36],[34,-6,31],[56,-4,27],[78,-4,29],[100,-6,27],[122,-6,24],[-14,-16,42],[30,-16,40],[70,-16,38],[110,-16,34],
    // The east side: two heads of rock and the land falling away behind them.
    [90,38,18.6],[91,55,17.6],[104,40,16.4],[114,40,11.6],[122,44,9],[104,60,9.8],[122,54,7.6],
    ...Object.values(ways).flatMap(l=>l.filter((_,i)=>i%2===1).map(p=>p.slice(0,3))),
  ]);
  for(const [name,line] of Object.entries(ways))land.way(line,{name});
  for(const [name,line] of Object.entries(quiet))land.way(line,{name,quiet:true});
  for(const line of BANKS)land.wall(line,{lift:1.5,soft:.55,reach:4.4,ragged:.6,clear:2.2});
  land.weather({swell:.9,rib:1.3,bed:1.1,hold:9,mask:(x,y)=>smooth(-mere(x,y),.10,.55)});
  const [tx,ty]=TREE,[sx,sy]=SHRINE;
  land.clearing(27.0,33.8,15.6,2.9,{firm:.75}).clearing(79.8,33.0,13.9,2.9,{firm:.75}).clearing(36.0,18.6,14.75,4.2,{firm:.62}).clearing(52.8,60.2,12.25,2.8,{firm:.6})
    .clearing(81.0,46.6,13.1,2.8,{firm:.7}).clearing(96.0,48.9,14.2,3.0,{firm:.7}).clearing(114.4,57.6,9.3,2.9,{firm:.7}).clearing(102.6,34.8,19.4,2.2,{firm:.6})
    .clearing(-3.6,90.0,8.5,5.8,{firm:.3}).clearing(-4.4,41.2,21.8,5.8,{firm:.3});
  land.set((x,y,z)=>RIB(x,y,z,{way:land.at(x,y,land.trail)}));
  land.tread();
  const {pond,nx}=land,level=(id)=>id==='mirror'||id==='fall-pool';
  // The rim of still water is as high as the ground is there, not a step of its own: the edge follows the slope.
  land.pond=o=>{const was=Float64Array.from(land.z);pond(o);if(!level(o.id))return land;const {z,pools}=land,wet=new Set(pools[o.id].cells.flatMap(([i,j])=>[0,1,nx,nx+1].map(q=>j*nx+i+q)).filter(k=>z[k]<o.level));
    for(let k=0;k<was.length;k++)if(was[k]<z[k])z[k]=Math.max(was[k],o.level+.014);
    // The line where they meet is drawn between the corners of the squares: ease the ground on both sides of it, each side staying what it is.
    const brim=new Set([...wet].flatMap(k=>[-2,-1,0,1,2].flatMap(a=>[-2,-1,0,1,2].map(b=>k+a+b*nx))).filter(k=>Math.abs(z[k]-o.level)<.5));
    for(let pass=0;pass<4;pass++){const src=Float64Array.from(z);for(const k of brim){let m=0;for(const [q,w] of [[-1,2],[1,2],[-nx,2],[nx,2],[-nx-1,1],[-nx+1,1],[nx-1,1],[nx+1,1]])m+=src[k+q]*w/12;const v=lerp(src[k],m,.6);z[k]=wet.has(k)?Math.min(v,o.level-.021):Math.max(v,o.level+.014);}}return land;};
  // The yard was swept level once. The water found it so, and lies in it no deeper than a shin.
  land.set((x,y,z)=>{
    const m=mere(x,y),r=Math.hypot(x-tx,y-ty)+(fbm(x*.5,y*.5,2,99)-.5)*1.2,ripple=(fbm(x*.35,y*.35,2,95)-.5)*.10;
    // It goes under by a hand's breadth to the pace, so that the edge follows the ground and not the squares of the map.
    const lie=fbm(x*.12,y*.12,2,141)+(fbm(x*.4,y*.4,2,143)-.5)*.16,brink=smooth(lie,.50,.60)*smooth(land.at(x,y,land.trail),1.0,2.4),spit=1-smooth(lie,.36,.46);
    // Here the turf hangs over the water, there a tongue of gravel runs out under it.
    const bed=LEVEL-.16*smooth(m,-.006,lerp(.07,.13,spit))-.20*smooth(m,.07,.42)+ripple*smooth(m,.05,.3),shore=LEVEL+.01+lerp(.20,.62,brink)*smooth(-m,0,lerp(lerp(.07,.13,spit),.062,brink))+Math.max(0,-m-lerp(.05,.12,spit))*2.2;
    // Near the water the ground may not lie lower than the shore it has to hold; beyond the
    // rim it goes its own way. Inside, nothing stands above the surface.
    let out=m>0?bed:lerp(lerp(shore,Math.max(z,shore),smooth(-m,.02,.16)),z,smooth(-m,.22,.40));
    // Only the tree's own foot is dry.
    const mound=LEVEL+.46-.92*smooth(r,2.4,7.6);if(r<9)out=Math.max(out,mound);
    for(const [a,b,q,long,turn] of STONES){const c=Math.cos(turn),s=Math.sin(turn),X=x-a,Y=y-b,d=Math.hypot((X*c+Y*s)/long,Y*c-X*s)-q*.8+(fbm(x*.42,y*.42,3,145)-.5)*3.0;if(d<1.8)out=Math.max(out,LEVEL+.17+(fbm(x*.8,y*.8,2,147)-.5)*.22-.46*smooth(d,-.6,1.7));}
    // Backs of rock washed bare, that lie in the water with one side.
    for(const row of SLABS){const on=slabAt(row,x,y)*smooth(land.at(x,y,land.trail),.9,1.9);if(on>0){const t=row[5]*on,k=t/.21,step=(Math.floor(k)+smooth(k-Math.floor(k),.5,.95))*.21;out=Math.max(out,LEVEL-.12+step);}}
    return out;
  });
  land.shelf(sx,sy,3.0);for(const [a,b,r] of [[31.0,19.6,1.2],[77.9,34.9,.9],[29.4,35.6,.9],[82.6,31.0,1.1],[87.2,43.6,.9],[87.6,49.4,.9]])land.shelf(a,b,r);land.shelf(...GATE,3.2);
  land.ease();
  land.pond({id:'mirror',level:LEVEL,at:[57,54],flow:[0,0],reach:30});
  land.settle();
  const crags=()=>[
    // The cliffs that close the yard to the north.
    ...band({id:'north-wall',line:[[20,6],[32,4.6],[44,8.4],[56,9.6],[68,8.4],[80,8.6],[92,12]],every:8.4,half:[5.4,3.2,10.5],rise:-.10,lean:.05,step:1.15}),
    {id:'west-bluff',form:'c04-te7',at:[11.4,28.4],half:[4.6,3.6,8.2],yaw:32,lean:.04,step:1.0},
    {id:'west-foot',form:'c04-te5',at:[13.4,51.6],half:[3.8,3.0,5.2],yaw:-22,lean:.03,step:.9},
    // 문바위: the way out of the yard goes between these two.
    {id:'gate-north',form:'c04-te7',at:[89.8,38.4],half:[4.4,3.6,8.4],yaw:14,lean:.04,step:1.0},
    {id:'gate-south',form:'c04-te10',at:[91.2,54.4],half:[4.6,3.2,6.6],yaw:-18,lean:-.04,step:.95},
    {id:'rim-stone',form:'c04-te5',at:[59.6,69.4],half:[3.0,2.0,2.6],yaw:12,lean:.03,step:.7},
    {id:'rim-west',form:'c04-te10',at:[35.4,70.2],half:[2.6,2.0,2.4],yaw:-28,lean:-.03,step:.7},
    {id:'mere-a',form:'c04-te5',at:[43.2,49.4],half:[1.5,1.05,1.35],yaw:24,lean:.02,step:.42},
    {id:'mere-b',form:'c04-te10',at:[71.6,49.2],half:[1.75,1.1,1.5],yaw:-32,lean:-.02,step:.45},
    {id:'mere-c',form:'c04-te7',at:[67.6,30.4],half:[1.2,1.0,1.6],yaw:60,lean:.02,step:.42},
  ];
  const far=(id,x,y,z,hx,hy,hz,yaw,step,lean,seed)=>({version:1,id,step,ops:[],domain:[-1,1].map(s=>[x,y,z].map((v,i)=>+(v+s*([hx,hy,hz][i]*(i<2?1.42:1.24)+4)).toFixed(3))),
    base:{shape:'island',center:[x,y,z],half:[hx,hy,hz],seed,variation:.96,outcrop:{kind:'spire',lean}},surfaceProfile:{version:2,kind:'granite-fractured',seed},transform:{offset:[0,0,0],scale:1,yawDeg:yaw},scenic:true,fixed:true});
  // Dry stone does not stop: at each end, and on either hand of a way through, it has come down and lies in the turf.
  const gapAt=(line,i,k)=>!line[k]||Math.hypot(line[k][0]-line[i][0],line[k][1]-line[i][1])>=4;
  const walls=()=>BANKS.map(line=>bankFacing(land,line,{low:.3,steep:.5,clear:2.1}));
  // The last length has lost its upper courses.
  const worn=line=>line.map((c,i)=>gapAt(line,i,i-1)||gapAt(line,i,i+1)?[...c.slice(0,4),+(c[4]*.82).toFixed(2),+(c[5]*.5).toFixed(2),c[6]]:c);
  const spill=()=>{const rows=[],set=props();for(const line of walls())line.forEach((c,i)=>{for(const [k,o] of [[i-1,i+1],[i+1,i-1]]){const inner=line[o];if(!inner||!gapAt(line,i,k))continue;
      const dx=c[0]-inner[0],dy=c[1]-inner[1],n=Math.hypot(dx,dy)||1,s=rows.length;for(let q=0;q<11;q++){const go=-.4+3.2*hash(s,q,5)**1.5,side=(hash(s,q,6)-.3)*(2.0-go*.3),r=.44-.09*go+.18*hash(s,q,7);rows.push([c[0]+dx/n*go+Math.sin(c[3])*side,c[1]+dy/n*go+Math.cos(c[3])*side,Math.max(.15,r),{ring:4,count:7,sit:.36,worn:.35}]);}}});
    return corestones('bank-spill',(x,y)=>land.at(x,y),{seed:149,rows,clear:(x,y,r)=>strewn(land,x,y,r)&&set.every(e=>Math.hypot(e.x-x,e.y-y)>r*1.6+(/paving/.test(e.asset)?3.4:2.2))}).map(b=>({...b,fixed:true}));};
  // Between the north road and the water the hill's own rock breaks the turf.
  const backs=()=>corestones('yard-backs',(x,y)=>land.at(x,y),{seed:153,clear:(x,y,r)=>strewn(land,x,y,r*.8),rows:[
    [62.0,24.0,1.5,{tall:.62,long:1.7,yaw:12,sit:.34,worn:.75,split:.24}],[64.9,24.9,1.1,{tall:.6,long:1.5,yaw:-20,sit:.36}],[60.2,24.9,.7,{sit:.4}],[66.4,25.7,.6,{sit:.35}],
    [51.6,24.6,1.25,{tall:.6,long:1.6,yaw:-14,sit:.36,worn:.8}],[53.4,25.2,.6,{sit:.4}],[36.6,56.2,.9,{tall:.6,long:1.6,yaw:30,sit:.4}],[84.6,49.8,1.1,{tall:.65,long:1.5,yaw:70,sit:.34}],[85.9,51.2,.6,{sit:.4}]]}).map(b=>({...b,fixed:true}));
  const bodies=()=>[...spill(),...backs(),far('summit-a',14,-52,26,13,11,40,20,4,.22,380757283),far('summit-b',64,-60,24,15,12,44,-18,4,-.14,397534902),far('summit-c',122,-46,18,12,10,36,33,4,-.15,414312521)];
  const props=()=>[
    {id:'great-tree',asset:'ginkgo',x:tx,y:ty,rotation:0,scale:1},
    {id:'hollow-light',asset:'cave-candle',x:57.23,y:34.17,rotation:.6,scale:.8,loose:true},
    {id:'shrine',asset:'shrine',x:sx,y:sy,rotation:SHRINE[2]+Math.PI,scale:1.5},
    {id:'shrine-table',asset:'stone-offering-altar',x:39.4,y:17.0,rotation:SHRINE[2],scale:1.05},{id:'shrine-light',asset:'cave-candle',x:39.6,y:18.5,rotation:0,scale:1},
    {id:'shrine-jars',asset:'jar_stand',x:31.0,y:19.6,rotation:1.0,scale:.8},
    {id:'west-lantern',asset:'stone_lantern',x:29.4,y:35.6,rotation:0,scale:1.05},{id:'east-lantern',asset:'stone_lantern',x:77.9,y:34.9,rotation:0,scale:1.05},{id:'south-lantern-a',asset:'stone_lantern',x:49.8,y:61.6,rotation:0,scale:1.1},{id:'south-lantern-b',asset:'stone_lantern',x:55.8,y:61.8,rotation:0,scale:1.1},
    // From the shrine to the tree there was a way with stones and lights before there was water.
    ...[[41.9,26.7,.35],[45.0,25.5,.5],[44.7,32.6,.2],[48.5,29.9,.75]].map(([x,y,rotation],i)=>({id:'sunk-lantern-'+i,asset:'stone_lantern',x,y,rotation,scale:i===3?.9:1.0})),
    ...[[43.0,25.2,.75],[44.5,27.6,.6],[45.9,29.7,.8],[47.3,31.7,.68],[48.8,33.6,.72]].map(([x,y,rotation],i)=>({id:'sunk-paving-'+i,asset:'act3-paving',x,y,rotation,scale:.62,loose:true})),
    ...[['act2-pond-stone-a',66.0,54.6,.4],['act2-pond-stone-c',70.9,53.6,1.2],['act2-pond-stone-b',42.0,52.6,2.2],['act2-pond-stone-c',37.6,50.9,.3],['act2-pond-stone-a',65.9,29.0,1.0],['act2-pond-stone-b',74.4,33.2,2.7],['act2-pond-stone-c',76.9,38.6,1.5]].map(([asset,x,y,rotation],i)=>({id:'mere-stone-'+i,asset,x,y,rotation,scale:1.1,loose:true})),
    {id:'yard-well',asset:'well',x:37.2,y:75.0,rotation:.3,scale:1.05},
    {id:'rim-cairn-a',asset:'seonang-cairn',x:44.0,y:67.2,rotation:.3,scale:1.25},{id:'rim-cairn-b',asset:'seonang-cairn',x:52.2,y:66.6,rotation:1.7,scale:1.05},
    {id:'west-cairn-a',asset:'seonang-cairn',x:23.4,y:37.0,rotation:.9,scale:1.3},{id:'west-cairn-b',asset:'seonang-cairn',x:24.0,y:30.4,rotation:2.2,scale:1.0},{id:'east-cairn',asset:'seonang-cairn',x:82.6,y:31.0,rotation:1.2,scale:1.2},
    {id:'pass-post-a',asset:'jangseung-worn',x:87.2,y:43.6,rotation:-1.3,scale:1.12},{id:'pass-post-b',asset:'jangseung-watch',x:87.6,y:49.4,rotation:-1.6,scale:1.08},
    {id:'outer-gate',asset:'ruin_gate',x:GATE[0],y:GATE[1],rotation:1.18,scale:1.12},
    {id:'camp-log-a',asset:'cut-log',x:-6.4,y:93.6,rotation:.2,scale:1},
    ...[['rock_large',42.0,64.8,1],['erratic',66.0,65.6,1.1],['bedrock',74.8,63.0,.9],['rock_large',84.4,58.0,1.1],['erratic',34.4,62.6,1],['rock_large',20.4,42.8,1],['bedrock',72.6,20.6,.9],['rock_large',48.2,18.6,.9],['erratic',83.4,26.6,1],['rock_small',45.0,26.0,1.3],['rock_large',30.8,85.4,1],['erratic',50.2,78.6,1],['rock_large',99.0,55.2,1],['erratic',104.6,49.8,.9],['bedrock',22.6,83.0,.9],['rock_large',10.6,51.8,1]]
      .map(([asset,x,y,scale],i)=>({id:'yard-stone-'+i,asset,x,y,scale,rotation:i*1.9%6.28,loose:true})),
    ...[[17.4,61.4,1.35],[24.0,72.6,1.3],[64.4,75.6,1.25],[88.4,70.0,1.3],[84.8,18.4,1.35],[16.6,22.0,1.4],[104.4,44.6,1.3]].map(([x,y,scale],i)=>({id:'yard-pine-'+i,asset:i%2?'pine_a':'pine_b',x,y,rotation:i*2.1%6.28,scale,...pineKind(930+i*37),loose:true})),
  ];
  // Nobody stands on a slope: nudge a seat to the nearest level ground.
  const seat=(x,y,r=.45,most=19)=>{
    for(let d=0;d<4;d+=.2)for(let k=0;k<(d?12:1);k++){
      const a=k/12*Math.PI*2+d,u=x+Math.cos(a)*d,v=y+Math.sin(a)*d;let ok=true;
      for(let i=0;i<8&&ok;i++)ok=land.degrees(u+Math.cos(i*.785)*r,v+Math.sin(i*.785)*r)<most;
      if(ok&&land.degrees(u,v)<most)return [+u.toFixed(2),+v.toFixed(2)];
    }
    console.log('! no level seat near',x,y);return [x,y];
  };
  const settle=rows=>{for(const f of Object.values(rows))if(!f.altitudeAt&&[0,1,2,3,4,5,6,7].some(i=>land.degrees(f.site[0]+Math.cos(i*.785)*.5,f.site[1]+Math.sin(i*.785)*.5)>26))f.site.splice(0,2,...seat(...f.site));};
  const RESTS={'rest-act1-09':{name:'윗마당 아랫길',note:'나무가 능선 위로 올려다보이는 길가.',rect:{x:-12.6,y:81.2,width:18.4,height:18.4}},'rest-site-act1-10':{name:'윗마당 서쪽 등성이',note:'물마당이 내려다보이는 언덕.',rect:{x:-13.2,y:32.4,width:17.8,height:17.8}}};
  return {settle,land,plan:{
    land,tag:'c09',seed:909,crags,bodies,props,discharge:.1,plantPlay:[5,5,119,107],
    paint:(x,y,m,{slope})=>{
      if(m!=='path'&&(RIB.bare(x,y)>.5&&land.at(x,y,land.trail)>.9||SLABS.some(row=>slabAt(row,x,y)>.34&&land.at(x,y,land.trail)>1.0)))return slope>26?'rock':m;
      if(m==='rock'&&wet(x,y)>-1.2&&slope<30)return 'dirt';
      if(m==='path'||m==='rock')return m;
      // Bare, swept earth round the water; needles and moss take over farther out.
      const d=wet(x,y);if(d>-3.4+(fbm(x*.3,y*.3,3,93)-.5)*4&&slope<30)return 'dirt';
      return m;
    },
    keepClear:[[-3.6,90,5.8],[-4.4,41.2,5.8],[52.8,60.2,5],[48,67,4.4],[36,18.6,5.4],[27,33.8,4],[79.8,33,4],[81,46.6,4],[96,48.9,4],[114.4,57.6,3.6],[102.6,34.8,3.6]],
    wood:{reach:17,veil:1,step:2.9,scree:.3,bank:.0,
      trees:(x,y,{want,stand})=>{
        const grove=smooth(stand,.46,.62)*.85,d=wet(x,y);
        if(d>-5)return 0;
        if(Math.hypot(x-27,(y-90)*.8)<10.5||Math.hypot(x-17,(y-44.5)*.9)<9)return 0; // nothing between the lens and whoever has just come up
        if(x>38&&x<64&&y>58&&y<82)return grove*.12; // the way up, and the crown over the rim
        if(x>96&&y>30&&y<70)return grove*.35;       // the land beyond the gate lies open
        if(y<18)return want*.7;
        if(x<16)return grove*(y>34&&y<50?.35:.9);
        return grove*.8;
      },
      tall:(x,y,level)=>level>16?1:.85,brush:(x,y)=>wet(x,y)>-3.5?0:.8,herb:(x,y,u)=>wet(x,y)>-2?null:u<.80?'mountain-grass':'fern'},
    fences:[],
    scene:()=>({water:{shallow:[.0035,.0045,.0055],deep:[.0012,.0018,.0028],open:.9},walls:walls().flatMap(worn),stone:2.1,mere:{level:LEVEL,at:POND.at,half:POND.half}}),
    restSpot:l=>RESTS[l.id]?{...l,...RESTS[l.id]}:l,
  }};
}

// 마른 폭포. The water that made this yard came over the cliff here. On these two nights it does not
// come: the chute stands wet and black, the pool under it holds what it has, and the stones of the bed
// go down to the mere with nothing between them. Laid over a finished plan of the yard, whoever made the rest of it.
const FALL={at:[75.8,12.4],floor:[4.7,4.2],level:14.6,pool:{at:[77.9,11.3],r:[2.9,2.4],level:14.3}};
const BED=[[76.4,14.0,14.2,.9],[75.2,16.6,13.85,1.0],[74.2,19.4,13.45,1.0],[72.9,22.2,12.95,.9],[71.6,24.6,12.7,.8],[71.4,26.8,12.25,1.0],[71.6,28.6,11.8,1.1]];
const FALL_WAYS={
  bed:[[71.0,23.8,13.0,1.1],[72.2,19.8,13.7,.9],[72.0,16.2,14.4,.9],[72.8,13.6,14.65,1.1]],
  west:[[72.8,13.6,14.65,.9],[69.4,14.0,14.6,.8],[65.6,15.6,14.0,1.0]],
  east:[[72.8,13.6,14.65,1.0],[75.6,15.3,14.5,1.0],[79.2,16.4,15.0,1.0],[82.6,18.8,16.4,.9],[86.2,20.6,17.2,.9]],
  // Up beside it, to where the water left the hill.
  sill:[[86.2,20.6,17.2,.9],[87.0,17.2,18.7,.8],[87.0,14.0,20.2,.8],[86.0,10.8,21.1,1.0]],
};
export function dryFall(plan){
  const {land}=plan,from=land.trails.length,near=(x,y)=>x>60&&x<92&&y>-14&&y<34,before=Float32Array.from(land.trail),was=Float64Array.from(land.z);
  // Nearer than this to a way that was there before, that way keeps its ground.
  const free=(x,y)=>smooth(land.at(x,y,before),1.1,3.0);
  const [cx,cy]=FALL.at,[a,b]=FALL.floor;
  // Metres outside the floor of the bowl. Its wall is two or three great masses with a recess between, not a curtain.
  const out=(x,y)=>{const u=(x-cx)/a,v=(y-cy)/b,r=Math.hypot(u,v),turn=Math.atan2(u,-v);return (r-1)*4.4+((fbm(Math.cos(turn)*1.25+3,Math.sin(turn)*1.25,2,121)-.5)*5.2+(fbm(x*.4,y*.4,2,122)-.5)*.9)*smooth(r,.75,1.2)*smooth(Math.abs(chute(x,y)),1.6,3.4);};
  // The water came out of the east and leapt with its face to the evening: from the road one looks straight at the slide it wore.
  const side=1.25,chute=(x,y)=>{const u=x-cx,v=y-cy,on=u*Math.sin(side)-v*Math.cos(side),off=u*Math.cos(side)+v*Math.sin(side);return on<1?9:off+.5*Math.sin(on*.42-1.2)+(fbm(x*.5,y*.5,2,124)-.5)*.7;};
  const FACE=6.4;
  land.set((x,y,z)=>{
    if(!near(x,y))return z;
    const u=x-cx,v=y-cy,turn=Math.abs(Math.atan2(u,-v)),up=u<0?1-smooth(turn,1.0,1.7):1-smooth(turn,1.35,1.8),c=Math.abs(chute(x,y)),open=1-smooth(c,1.7,3.1),d=out(x,y);
    if(d<0)return lerp(z,FALL.level+(fbm(x*.7,y*.7,2,123)-.5)*.14,free(x,y)*smooth(-d,0,.3)*(1-smooth(v,3.4,6)));
    const tall=u<0?.84:1,high=11.0*tall+(fbm(x*.16,y*.16,2,125)-.5)*3.0,bench=smooth(fbm(x*.13+7,y*.13,2,126),.40,.60);
    // A buttress stands in one face; where a bed gave way there is a ledge halfway. It never stands higher than the hill behind it.
    let wall=FALL.level+lerp(high*smooth(d,0,4.2),4.4*tall*smooth(d,0,1.7)+.8*smooth(d,1.7,3.6)+(high-4.4*tall-.8)*smooth(d,3.6,5.8),bench)+Math.max(0,d-5.4)*.30;
    // Two leaps with a basin between them, hollowed along the middle.
    const slide=FALL.level+2.5*smooth(d,.0,1.8)+.25*smooth(d,1.8,3.0)+(FACE-2.75)*smooth(d,3.0,5.6)+Math.max(0,d-5.6)*.16+.10*c*c-.12;
    // Between the high wall and the slide the hill has come down in steps, and the moon gets in.
    const gap=smooth(x,75.6,79.2)*(1-smooth(x,88,91)),t=Math.max(0,11-y),stair=16.6+.80*t+(fbm(x*.13,y*.13,3,128)-.5)*6.5+(x-81)*.22,q=(stair+(fbm(x*.5,y*.5,2,130)-.5)*.8)/2.3,cap=(Math.floor(q)+smooth(q-Math.floor(q),.3,.85))*2.3;
    wall=Math.min(wall,Math.max(z,FALL.level)+1.4);wall=lerp(wall,Math.min(wall,Math.max(cap,FALL.level+3.2*smooth(d,0,1.6),slide+1.3-.12*c*c-smooth(c,3.6,6)*4)),gap);
    // It has cut itself a trough: rock stands up on both hands.
    const lip=slide-.10*c*c+1.5+(fbm(x*.45,y*.45,2,132)-.5)*1.2-Math.max(0,c-3)*1.15,rim=c<5.2&&d>.4?smooth(d,.4,1.6)*(1-smooth(d,8,11)):0;wall=lerp(wall,Math.max(wall,lip),rim);
    const hold=Math.max(up*free(x,y)*(1-smooth(d,u<0?5:9,u<0?10:17)),gap*(y<9?1:0)*(1-smooth(-y,3,9)));
    return lerp(z,lerp(wall,Math.min(wall,slide),open),Math.max(hold,Math.max(open,rim*(1-smooth(c,4,5.2)))*free(x,y)*(1-smooth(d,12,18))));
  });
  // The bed below it.
  const slide=(x,y)=>near(x,y)&&Math.abs(chute(x,y))<3.6&&out(x,y)>.1&&out(x,y)<(Math.abs(chute(x,y))<1.8?13:8);
  const bed=curve(BED,.7),bedAt=(x,y)=>nearest(bed,x,y);
  land.set((x,y,z)=>{if(!near(x,y))return z;const q=bedAt(x+(fbm(x*.4,y*.4,2,127)-.5)*1.2,y),d=q.d-q.row[3];return d>1.8?z:Math.min(z,lerp(q.row[2]+(fbm(x*.9,y*.9,2,129)-.5)*.22,z,smooth(d,0,1.8)*smooth(d,0,1.8)))*free(x,y)+z*(1-free(x,y));});
  for(const [name,line] of Object.entries(FALL_WAYS))land.way(line,{name:'fall-'+name,quiet:true});
  const mine=land.trails.slice(from);
  land.set((x,y,z)=>{if(!near(x,y))return z;let sum=0,all=0,most=0;for(const line of mine){const q=nearest(line,x,y),k=1-smooth(q.d,q.row[3]*.9,q.row[3]+1.9);if(k>0){sum+=q.row[2]*k*k;all+=k*k;most=Math.max(most,k);}}return all?lerp(z,sum/all,most*smooth(land.at(x,y,before),.4,1.8)):z;});
  const {at:[px,py],r:[pa,pb],level}=FALL.pool;
  land.set((x,y,z)=>{const d=1-Math.hypot((x-px)/pa,(y-py)/pb)+(fbm(x*.5,y*.5,2,131)-.5)*.3;return d<-.12?z:lerp(z,level+.10-.75*smooth(d,-.1,.55),smooth(d,-.12,0)*(1-smooth(out(x,y),-.2,.5)));});
  land.footing();land.pond({id:'fall-pool',level,at:[px,py],reach:5});
  const inBed=(x,y)=>near(x,y)&&bedAt(x,y).d<1.9,inBowl=(x,y)=>near(x,y)&&y<16.6&&out(x,y)<7;
  const {crags,bodies,props,paint,wood,keepClear}=plan,h=(x,y)=>land.at(x,y);
  const clear=(x,y,r)=>strewn(land,x,y,r)&&Math.hypot((x-px)/(pa+r+1.3),(y-py)/(pb+r+1.3))>1;
  // What has come down with it: a few too great to move, sunk in the bed, and between them all sizes down to gravel.
  const cobbles=[];for(let i=0;cobbles.length<58&&i<900;i++){const x=68.5+10*hash(i,1,137),y=13.6+15.4*hash(i,2,137),q=bedAt(x,y),r=.11+.34*hash(i,3,137)**2.2;if(q.d>1.0+.6*hash(i,4,137)||cobbles.some(c=>Math.hypot(c[0]-x,c[1]-y)<(c[2]+r)*.9))continue;cobbles.push([x,y,r,{ring:4,count:7,sit:.4,worn:1}]);}
  const rocks=()=>corestones('fall-stones',h,{clear,seed:133,rows:[
    [70.9,11.0,1.1,{tall:.8,long:1.4,yaw:70,sit:.36,worn:.8}],[75.6,17.6,1.15,{tall:.62,long:1.45,yaw:62,sit:.42,worn:1,ring:7,count:12}],[73.6,21.3,.8,{tall:.6,long:1.3,yaw:110,sit:.42,worn:1}],[76.6,15.9,.55,{sit:.4,worn:1}],
    // A seat beside the dry lip.
    [86.9,9.4,.75,{tall:.36,long:1.5,yaw:80,sit:.3,worn:1}],[74.9,9.9,.75,{tall:.7,long:1.2,sit:.2,tip:0,worn:.8}],
    // Two shoulders the way up goes between.
    [84.9,17.6,1.1,{tall:.85,long:1.4,yaw:30,sit:.32,worn:.7,split:.3}],[88.9,16.4,1.3,{tall:.9,yaw:70,sit:.32,worn:.7}],[88.5,13.2,.9,{sit:.34}],...cobbles]}).map(b=>({...b,fixed:true}));
  const drop=new Set(['yard-stone-6']);
  return {...plan,
    crags:l=>crags(l).filter(c=>!(c.at[0]>62&&c.at[0]<87&&c.at[1]<16)),
    bodies:l=>[...(bodies?.(l)??[]),...rocks()],
    // What may give way comes last, so that it does.
    props:(l,o)=>[...props(l,o).filter(e=>!drop.has(e.id)),
      {id:'fall-trough',asset:'land-trough',x:74.3,y:12.0,rotation:1.1,scale:.9,airborne:true,floor:true,z:+(h(74.3,12.0)-.03).toFixed(2)},
      {id:'fall-bowls',asset:'act2-set-table',x:73.6,y:10.4,rotation:-.5,scale:1,airborne:true,floor:true,z:+(h(73.6,10.4)).toFixed(2)},
      {id:'fall-light',asset:'cave-candle',x:74.9,y:9.9,rotation:0,scale:1,airborne:true,floor:true,z:+(h(74.9,9.9)+.70).toFixed(2)},
      {id:'fall-cairn',asset:'spirit_cairn',x:84.3,y:12.3,rotation:.4,scale:1,airborne:true,floor:true,z:+(h(84.3,12.3)-.06).toFixed(2)},
      {id:'fall-pine',asset:'act2-cliff-pine-a',x:84.0,y:14.2,rotation:2.6,scale:1.3,airborne:true,floor:true,z:+(h(84.0,14.2)-.2).toFixed(2)}].sort((a,b)=>!!a.loose-!!b.loose),
    paint:(x,y,m,o)=>slide(x,y)?(o.slope>17?'rock':'dirt'):inBed(x,y)&&m!=='path'&&bedAt(x,y).d<1.5?'dirt':m!=='path'&&(inBowl(x,y)&&(o.slope>30)||inBed(x,y)&&o.slope>30)?'rock':m!=='path'&&near(x,y)&&Math.hypot(x-75.6,(y-13)*.8)+(fbm(x*.4,y*.4,2,135)-.5)*4<6.4?'dirt':paint(x,y,m,o),
    keepClear:[...keepClear,[px,py,4.6],[74.5,18.5,2.6],[71.4,26,2.4],[85.4,10.4,3.4]],
    wood:{...wood,// Nothing keeps the moon off the slide.
      trees:(x,y,o)=>inBed(x,y)||near(x,y)&&y>-3&&y<21&&x>(y<13?64:72)&&x<88?0:wood.trees(x,y,o)},
  };
}
export {clamp,lerp,nearest,smooth,within};
