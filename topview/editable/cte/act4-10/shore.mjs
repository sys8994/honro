// What the ebb of the morning after lays bare round the foot of the head, and the neck of land behind it over which one goes to the mountains.
// Chapter 37 has neither: there the night sea stands over the one, and the other is dark.
import {form} from '../act2-kit/kit.mjs';
import {clefts} from '../landform/relief.mjs';
const {smooth,lerp,clamp,fbm,ridged,noise,hash,curve,nearest,footprint,plate}=form;
export const LOW=-1.3,HIGH=0,size=[210.4,152],play=[8,8,202,148];

// The floor the sea leaves: beds of rock tipped a little to the land, each broken off to seaward, so that water lies behind every edge.
const EBB=[[2,94],[1,122],[5,142],[13,150],[24,147],[33,150.6],[44,149],[49.6,147],[50.4,139],[57.4,139],[58.6,148],[70,151],[81,149],[91,150],[95,143],[95.6,136],[101,136],[102.4,145],[112,151],[123,146],[131,141],[140,146.6],[152,147],[160,141.6],[160.6,132],[168,128],[178,127],[186,125.6],[194,127],[200,124],[206,118],[206,100],[150,94],[60,94]];
// Deep water that never goes: the berth, and the way out of the slot. Everything else is waded.
const DEEP=[{line:[[53.8,138.4,1.6],[54,146,3],[55,158,4]]},{line:[[100.2,141.6,1.4],[100.4,147,2.2],[101,158,4]]}];
// Where the ebb runs between the head and the far rock.
const RUN=[[128.6,143,2],[132,138.4,2.2],[136.6,132.4,3.2],[142,132,3.6],[149,131.2,2.6],[154,129,1.8],[158.6,126,1.5],[163.6,121.6,1.1]];
// The water of the spring goes on to the sea in a groove it has sawn across the beds.
const GROOVE=[[180.8,119.4,.9],[178,121.8,.9],[176,124.2,1],[174.6,127,1.4],[174,131,2]];
/** Rock the sea has stood back from: [x,y,half width,height,how much longer,turn]. */
const ROCKS=[[16.4,148.4,2.2,1.6,1.7,-14],[64.4,147.4,2,2.6,1.5,20],[86.6,150,1.8,1.2,1.8,-16],[113.6,147,2.4,2.6,1.6,10],[128,139.6,2,1.9,1.7,-20],[170.4,118.8,2.2,4.4,1.4,-30],[176,117.2,1.7,7.4,1.2,10]];
/** The stack before the wreck lost its head on some night of storm: it is broken off along a bed, tipped to seaward, and the head lies in the water beside it. */
const BROKEN=[109.4,139.2,11.4,8.6];
const HEAD=[[104.4,146.6,2.5,2.3,1.25,-24],[109.6,147.4,1.7,1.5,1.5,30],[113.8,144.6,1.3,.9,1.3,-50]];
/** Blocks out of the cliff, each with the hole the water has turned round it: [x,y,half,height,longer,turn]. */
const BLOCKS=[[86,143.4,1.7,1.7,1.5,-18],[89.6,144.2,1,.6,1.3,40],[79.2,149.2,1.3,.5,1.4,10],[66.4,141.6,1.2,.5,1.5,-30],[170,128,1.4,.4,1.6,-16],[165.6,129.6,1.1,.1,1.4,30],[34,144.4,1.2,.3,1.5,-10]];
const CAVES=[{at:[66.4,122],r:[5.2,2.9],floor:.8},{at:[119,117],r:[6.4,5.2],floor:1.5}];
// 독살: a bow of stones that keeps back what the ebb would have taken.
const WEIR=[[8.8,131.4],[11.4,139.4],[19.8,142.4],[27.8,138.4]];

// The neck: road, saddle, and the cove the spring falls into.
const EDGE=[[166,95],[174,99.4],[180,102.6],[185,101],[190.6,101.6],[194.4,107],[198.6,114],[205,118.6],[212,118],[226,119]];
const BODY=plate([[172,0,35],[172,20,40],[174,36,38.4],[174,52,35.4],[174,66,30],[174,78,24.6],[176,88,22.4],[176,95,20.6],[183,47,41.8],[187,42,38.6],[183,58,36],[183,70,29.4],[184,80,23.8],[184,90,21.6],[186,98,18.6],
  [190,38,37],[191,48,36.4],[195,50,34.4],[195,42,32.6],[190,20,31],[180,8,34],[180,-6,33],[201.6,50,39],[210,54,47],[226,52,54],[206,64,32],[204,74,27],[204,84,23.6],[206,77,24.2],[226,76,27],[206,92,21],[226,92,23],[207,100,19],[218,106,18],[206,34,30.4],[206,24,27.6],[206,10,25.4],[218,30,36],[218,10,28],[226,-4,27],[196,-4,28],[196,12,28.4],[226,120,15]]);
const COVE=[[189.8,76.6,25.1],[193.4,81,23.9],[196.6,86.4,21.8],[199.2,92.4,19],[199.6,97.6,16.8],[196.4,101.2,14.6],[192.6,104.6,12.2],[191.6,109.4,9.8],[195.2,112,7.8],[198.8,115.2,5.6],[195.4,118.4,3.4],[191.4,118.8,1.8],[188.4,118.8,1]];
const LOOK=[[193.6,47.6,34.5],[190.8,43.2,36.4],[187.4,41.6,38.4],[184.4,43.4,40.4],[183.2,46.6,41.8]];
// Where one gets along the bared floor without climbing its steps. Nobody made these: sand lies there.
const SANDS={
  'sands-west':[[41.8,136.8,1.2],[39.4,139.4,.2],[34,140.6,-.75],[30,142.6,-.9],[25,145.2,-.95],[17,145.4,-.95],[11.6,146,-.95]],
  'weir-way':[[15.6,145,-.95],[15.6,141.4,-1.1],[18.4,137.6,-1],[21,134.6,0],[23.4,132,1.2]],
  'sands-mid':[[58.6,128.4,1.7],[60.6,132.6,.6],[63.4,136.4,-.6],[69,136.8,-.8],[74.4,138.4,-.9],[74.8,145.6,-1],[81.4,147.2,-1],[88.6,146,-1],[92.8,139.8,-1],[97.4,132,-1.05],[96.4,126,-1.24],[97.2,121,-1],[97.4,117,-.85],[96.8,113.4,-.7]],
  'slot-out':[[97.6,115.6,-.8],[98.9,118.6,.3],[100.2,121.6,1.3],[102.8,125,1.9]],
  'sands-east':[[97.8,131,-1],[102,132.6,-.95],[107,133.4,-.85],[114,135,-.9],[121,134.8,-.9],[128,131.6,-.85],[133.6,128.4,-.9]],
  'up-again':[[129.6,130.8,-.85],[128.2,126.8,.3],[126,123.4,1.7],[124.6,120.8,2.4]],
  'boat-way':[[120.6,134.8,-.9],[120,138,-.9],[119.6,141.4,-1]],
  'to-the-rock':[[133.6,128.4,-.9],[135,130.4,-1.16],[137.8,133,-1.2],[141.4,134.8,-1.2],[145,135.2,-1.14]],
  'rock-side':[[145,135.2,-1.14],[147.4,135.9,-.1],[149.8,136.4,.9]],
  'from-the-rock':[[152,136.4,.9],[154.4,134.2,-.2],[157.4,131,-1.1],[160.4,128.4,-1.4],[164,126.4,-.9],[169.4,125.2,-.85],[173.6,124.2,-.9],[175.4,123.6,-1.42],[177.2,123.1,-1.5],[179,122.7,-1.3],[181.4,122.4,-.8],[185.2,121.2,-.1],[188.4,119.2,1]]};
const CLIMB=new Set(['slot-out','up-again','weir-way','rock-side']);
// 노두: flat stones laid end to end over the race, for the hours when it runs low. By night there was nothing here but sea.
const STEPS=[[134,129],[135,130.4],[137.8,133],[141.4,134.8],[144.8,135.2]];
const PASS=[[178,84.4,23],[183.6,80.6,24.3],[187,78.4,24.2],[190,76.4,25.1],[194.6,70.6,27.4],[190.4,65,29.8],[189.6,59,31.8],[192.4,53.6,33.8],[195,49.6,34.4],[196.6,43,33],[199.4,35,30.6],[200,26,28],[198.6,14,26.4]];

export function shore(k){
  k.sea({levels:{low:LOW,high:HIGH},start:'low',open:[165,140],dry:[[183,114.6,3.8]]});
  const ebb=footprint([{polygon:EBB}]),deep=footprint(DEEP,1.5),run=curve(RUN,.8),groove=curve(GROOVE,.8),edge=curve(EDGE,1),down=curve(COVE,.8);
  const inland=(x,y)=>{const n=nearest(edge,x,y);return -n.side*n.d;};
  // The neck, whole, before the weather works on it.
  k.form((x,y,z)=>{const t=smooth(x,173,183);if(!t)return z;
    const d=inland(x,y)+(ridged(x*.07,y*.07,2,208)-.55)*5+(fbm(x*.2,y*.2,3,209)-.5)*2.4,top=BODY(x,y),b=3.4*smooth(fbm(x*.07,y*.07,2,211),.42,.62),s=.34+.3*noise(x*.06,y*.06,212);
    let own=lerp(top,-3.8,s*smooth(d,-1.6,.6)+(1-s)*smooth(d,.6+b,3+b));
    const q=nearest(down,x,y);if(q.d<12)own=Math.max(own,q.row[2]-Math.max(0,q.d-2.2)*(1.5+noise(x*.12,y*.12,215)));
    return lerp(z,own,t);});
  // The floor of the ebb. It is laid after the weather, so that its edges stay edges.
  const cut=clefts({yaw:74,gap:11,half:1,deep:1.5,cross:.3,seed:23,floor:-2,keep:.8,where:()=>1});
  k.field((z,{nx,ny,X,Y,way})=>{for(let j=0,q=0;j<ny;j++)for(let i=0;i<nx;i++,q++){
    const x=X(i),y=Y(j);if(y<92)continue;
    const w=way[q],clear=smooth(w,.3,2.4),e=ebb(x,y)+(noise(x*.13,y*.13,221)-.5)*4;if(e>4)continue;
    // Beds of rock, seen on edge from the sea.
    const strike=y+x*.19+(noise(x*.035,y*.035,223)-.5)*8,t=strike/6.4,n=Math.floor(t),f=t-n,ledge=smooth(fbm(x*.05,y*.05,2,227),.40,.54),size=(.5+1.1*fbm(x*.06+n*7,y*.02,2,225))*ledge,saw=f<.84?f/.84:1-(f-.84)/.16;
    const t2=(strike+(fbm(x*.09,y*.09,2,251)-.5)*5)/4.9,m=Math.floor(t2),g2=t2-m,tall=.35+(1.15+.55*smooth(x,166,171)*(1-smooth(x,184,188)))*smooth(fbm(x*.055+m*3.3,y*.02,2,253),.3,.68),rise2=g2<.8?smooth(g2,.02,.8):1-smooth(g2,.8,.97);
    let bed=lerp(-1.62,-1.1+tall*.95,rise2)+.25*smooth(x,40,20)-.3*smooth(e,-6,0);
    bed=lerp(bed,cut(x,y,bed,{way:w}),ledge);
    const r=nearest(run,x,y);bed=lerp(Math.min(bed,-1.62),bed,smooth(r.d-r.row[2]+(fbm(x*.25,y*.25,2,231)-.5)*1.6,-.6,1.8));
    const gr=nearest(groove,x,y);bed=lerp(Math.min(bed,-1.62),bed,smooth(gr.d-gr.row[2]+(fbm(x*.3,y*.3,2,271)-.5)*.8,-.4,1));
    const h=deep(x,y)+(fbm(x*.3,y*.3,2,233)-.5)*1;bed=lerp(-3.4,bed,smooth(h,-1.4,2.2));
    const floor=lerp(bed,-3.6,smooth(e,-2.4,3.4));
    if(z[q]<floor||z[q]<-.2)z[q]=lerp(Math.max(z[q],floor),floor,z[q]<-1.2?1:clear*.7);
    {const [a,b,p,u]=BROKEN,c=Math.hypot((x-a)/p,(y-b)/u)+(fbm(x*.3,y*.3,2,255)-.5)*.2;if(c<1.2){const lie=Math.min(1.5+2.1*smooth(x,112,117)*smooth(y,137,140),-.9+(y-134.4)*.5),n=lie/.8,cap=(Math.floor(n)+smooth(n-Math.floor(n),.35,.8))*.8+(fbm(x*.4,y*.4,2,257)-.5)*.6;z[q]=Math.min(z[q],lerp(Math.max(cap,-1),z[q],smooth(c,1.02,1.18)));}}
    for(const [sx,sy,R,H,long,turn] of BLOCKS){const d=Math.hypot((x-sx)/1.3,y-sy)-R;if(d<2.6&&z[q]<.6)z[q]=lerp(z[q],Math.min(z[q],-1.64),(1-smooth(d,.8,2.6))*smooth(w,.3,1.6));}
    for(const [sx,sy,R,H,long,turn] of [...ROCKS,...HEAD,...BLOCKS]){const a=turn*.01745,u=((x-sx)*Math.cos(a)+(y-sy)*Math.sin(a))/long,v=(y-sy)*Math.cos(a)-(x-sx)*Math.sin(a),g=Math.hypot(u,v)-R+(fbm(x*.34,y*.34,2,235)-.5)*R;if(g<4.4)z[q]=Math.max(z[q],lerp(lerp(H*(1+.14*v/R)+(fbm(x*.4,y*.4,2,237)-.5)*.9,-1.2,smooth(g,-.7,1.3)),-3.6,smooth(g,1,4.4)));}
    {const n=nearest(WEIR,x,y);if(n.side<0?false:n.d<7&&x>9&&x<27.4&&y>130.6)z[q]=lerp(z[q],Math.min(z[q],-1.58+(fbm(x*.3,y*.3,2,243)-.5)*.3),smooth(n.d,1.2,2.4)*(1-smooth(n.d,4.6,7))*smooth(w,.4,2));}
    // What the sea has eaten out of the foot of the cliff.
    for(const {at:[a,b],r:[p,s],floor:f0} of CAVES){const c=Math.hypot((x-a)/p,(y-b)/s)+(fbm(x*.3,y*.3,2,239)-.5)*.36;if(c<1.25)z[q]=Math.min(z[q],lerp(f0+(1-smooth(c,.2,1))*-.3+(fbm(x*.5,y*.5,2,241)-.5)*.3,z[q],smooth(c,.92,1.22)));}
  }});
  // Below the reeds the neck ends in a nose that has come down in steps: a gully slants off to the west of it, and its last block lies at the foot.
  k.field(((nose)=>(z,{nx,ny,X,Y,way})=>{for(let j=0,q=0;j<ny;j++)for(let i=0;i<nx;i++,q++){const x=X(i),y=Y(j);if(x<168||x>190||y<88||y>116)continue;
    const n=nearest(nose,x,y),wob=(fbm(x*.24,y*.24,2,261)-.5)*2.6,d=Math.max(0,n.d-n.row[3]+wob);if(d>9)continue;const u=d*1.25/2.3+n.m*.11,b=Math.floor(u),drop=((b+smooth(u-b,.34,.8))-n.m*.11)*2.3;
    z[q]=lerp(z[q],Math.max(n.row[2]-Math.max(0,drop)+(fbm(x*.4,y*.4,2,263)-.5)*.6,-.9),smooth(y,90,95)*(1-smooth(d,5.4,9))*(1-smooth(x,185.6,188))*smooth(way[q],.6,2.6));}})(curve([[181.6,90,21,3.2],[182.6,95,19.7,2.8],[182.4,99.4,18.6,2],[181,102.4,15.6,1.6],[179.4,105,11.4,1.4],[178.4,107.4,6.6,1.2],[178.2,109.4,2.4,1]],.6)));
  // The bank between the first road and the drop: beds of the same rock, coming out of the turf one under another, with a gap that shows the sea.
  k.field((z,{nx,ny,X,Y,way})=>{for(let j=0,q=0;j<ny;j++)for(let i=0;i<nx;i++,q++){const x=X(i),y=Y(j);if(x<152||x>172||y<87||y>101)continue;
    const line=lerp(93.6,90.4,smooth(x,154,169)),s=y-line+(fbm(x*.16,y*.16,2,265)-.5)*3,notch=Math.exp(-(((x-162.6)/2.6)**2)),v=(s+notch*2.2)/2.5,n=Math.floor(v),t=n+smooth(v-n,.5,.85);if(s<-3)continue;
    z[q]=lerp(z[q],Math.min(z[q],lerp(26.6,23.2,smooth(x,154,169))-Math.max(0,t)*(.9+notch*.5)),smooth(way[q],.4,2)*smooth(s,-3,-1)*(1-smooth(y,96.5,100)));}});
  // Bared bedrock is swept: no soil on it, and each face of it plain.
  const rooted=(x,y)=>x>73&&x<90&&y<140||x>87&&x<100&&y<126||CAVES.some(({at:[a,b],r:[p,s]})=>Math.abs(x-a)<p+3&&y<b+s+2);
  const seaward=curve([[8,133],[36,137],[60,130.6],[98,129],[126,127.6],[150,124],[172,115],[210,116]],2);
  k.paint((x,y,q,m)=>y>92&&q.z<.9&&q.z>-2.6&&!rooted(x,y)?'path':y>126&&q.z<9&&y>nearest(seaward,x,y).row[1]?'rock':m);
  k.paint((x,y,q,m)=>x>150&&x<172&&y>88&&y<102&&q.way>.5&&q.slope>17?'rock':m);
  // No ground lies a finger's breadth under the water: it is wet, or it is dry.
  k.touch((x,y,z)=>y>100&&z<-1.27&&z>-1.5?lerp(z,-1.5,smooth(z,-1.27,-1.34)):z);
  k.trail('pass',PASS,{half:1.3,shoulder:1.8,paved:true}).trail('cove-way',COVE,{half:1.3,shoulder:1.2,free:true,paved:true});
  k.trail('look-way',LOOK,{half:1,shoulder:1.4,free:true}).shelf('look',[182.6,47.6,42],{r:2.6,lip:1.6,free:true});
  for(const [id,line] of Object.entries(SANDS))k.trail(id,line,{half:id==='to-the-rock'?.45:CLIMB.has(id)?1.2:.75,shoulder:id==='to-the-rock'?.8:CLIMB.has(id)?2.2:1.1,free:true});
  k.shelf('answer',[150.2,136.6,.9],{shape:[{line:[[150.4,136.5,1.5],[152,136.6,1.8]]}],lip:2,free:true}).shelf('weir-side',[24.6,135.2,.2],{r:1.6,lip:2,free:true});
  k.trail('nose-way',[[176.4,87,22.5],[179.6,90.6,21.2],[182.2,95,19.8],[182.4,98.8,18.7]],{half:.7,shoulder:1.6,free:true}).shelf('nose',[182.4,98.8,18.7],{r:1.5,lip:1.2,free:true});
  k.trail('brow-way',[[166.2,87.6,23.7],[164.2,90.4,23.5],[162.4,93,22.8]],{half:.7,shoulder:1.4,free:true}).shelf('brow',[162.2,93.4,22.8],{r:1.6,lip:1.3,free:true});
  // On the keepers' stair: a nose of rock where whoever carries something puts it down.
  k.shelf('pause',[42.6,112.8,13],{shape:[{line:[[40.8,112,1.8],[44.4,113.2,2]]}],lip:1.4,free:true});
  // The hurt: one level place under the foot of the rock.
  k.shelf('camp-bench',[28.6,126.2,1.5],{shape:[{line:[[24.6,127,2.4],[29,125.6,2.9],[33.6,126.8,2.4]]}],lip:1.5,free:true});
  k.trail('hollow-way',[[67,125.6,2.1],[66.8,123.6,1.3],[66.2,121.8,.8]],{half:1,shoulder:1,free:true}).trail('ring-way',[[122.6,122.2,2.3],[122,120,2],[121,118,1.6]],{half:1,shoulder:1,free:true}).shelf('ring-floor',[118.6,117.2,1.5],{r:2.6,lip:1.2,free:true});
  // Out of the foot of the granite, across the road, and over the edge.
  k.beck('neck',[[181.8,63.6,30,1.2,2],[183,67,30,1,2],[184.4,70.4,27.6,.9,2],[185.4,73.6,27.6,.9,2],[186.4,76.4,24.35,1.2,2,.26],[187.2,80.2,24.35,1.2,2,.26],[187.8,84,21.6,.9,2],[188.2,88.4,21.6,.9,2],[188.4,92,18.6,1,2],[188.4,96,18.6,1,2],[187.4,103.6,1.4,1.9,1.6,.7],[186.4,108.4,1.4,1.9,1.6,.7],[185.6,110.8,.3,.9,1.8],[184.8,113.2,.3,.9,1.8],[183.4,115.2,-.7,.8,2,.24],[182.4,117.4,-.7,.8,2,.24],[180.8,119.6,-1.22,1,2.4,.24]],{depth:.4});
  // The sills of its pools stop at their own banks, short of the way that comes down from the graves.
  const graves=curve([[168.4,64,32],[168.4,66,30.9],[168.6,69,29.4],[169.1,73,27.3],[169.8,77,24.85],[170.2,79,23.7],[170.8,80.5,22.95],[171,84,22.6]],.4);
  k.touch((x,y,z)=>{if(x<164||x>175||y<66||y>83)return z;const q=nearest(graves,x,y);return Math.min(z,q.row[2]+.15+Math.max(0,q.d-1.6)*1.1);});
  // The way to the cove keeps its own fall where the bank beside it has slipped.
  k.touch((x,y,z)=>{if(x<192||x>203||y<82||y>98)return z;const q=nearest(down,x,y);return lerp(q.row[2],z,smooth(q.d,1.2,2.2));});
  k.shelf('spring',[185.6,65.4,30.3],{r:1.9,lip:1.6}).trail('spring-side',[[190.4,65,29.8],[187.6,65.2,30.2],[185.6,65.4,30.3]],{half:1,shoulder:1.4});
  k.erode({steps:22,where:(x,y)=>smooth(x,178,184)*smooth(y,14,24)*(1-smooth(y,90,98)),deep:2.6,force:.8,least:9,spread:1.7,clear:1.6});
  k.dome({at:[181.6,52],r:[8.4,11],yaw:12,rise:4.6,sheets:4,lift:1.7,seed:41,where:(x,y)=>smooth(x,172.6,176)});
  // Brows over what the sea has eaten out.
  k.shelter('cave-west',{line:[[61.4,121],[64.4,120.2],[68.4,120.2],[71.6,121]],out:3,back:.3,clear:5.6,rise:3.2,thick:3.4,rough:1.3,floor:()=>.6});
  k.shelter('cave-east',{line:[[112.4,115.4],[116.4,114.2],[121.4,114],[125.8,115.2]],out:4.6,back:.3,clear:5.4,rise:3,thick:3.2,rough:1.3,floor:()=>1.2});
  k.corestones('neck-stones',{rows:[[199.6,51.4,2.6,{yaw:20,tall:1.05,long:1.2}],[201.4,48.6,1.7,{yaw:80,tall:.9}],[190.2,51.4,2.1,{yaw:-20,tall:1.1,long:1.1,split:true}],[178.6,43.8,1.9,{yaw:40,tall:.8}],[179.4,48.6,1.3,{yaw:0,tall:.85}],[180.6,61.4,1.8,{yaw:10,long:1.5,tall:.8}],[185.4,61.6,1.4,{yaw:60}],[192.6,84.6,1.1,{}],[180.4,114.6,1.9,{tall:.7}],[182.6,120.8,.8,{}]]});
  k.shelf('col',[195,49.6,34.4],{r:3,lip:2.4});
}

/** What people have put there: the camp of the hurt, the boats that sit on the bared floor, the pass. */
export function furnishShore(k){
  const lay=(id,rows,o0={})=>k.lay(()=>rows.forEach(([asset,x,y,o={}],i)=>k.prop(id+'-'+i,asset,[x,y],{yaw:(i*53)%360,pad:false,airborne:true,floor:true,z:+(k.ground(x,y)+.02+(o.up??0)).toFixed(2),...o0,...o})));
  const stand=(id,rows)=>rows.forEach(([asset,x,y,o={}],i)=>k.prop(id+'-'+i,asset,[x,y],{yaw:(i*53)%360,...o}));
  // The hurt are laid along the lee of the landing, heads to the rock.
  const bed=['act4-wait-bed-a','act4-wait-bed-c','act4-wait-bed-b'];
  lay('mat',[[23.9,125.5,-12],[26.7,124.8,2],[29.4,124.6,-3],[32.6,125.2,10],[52.6,133.2,-86],[52.4,135.8,-94]].map(([x,y,yaw],i)=>[bed[[0,2,0,0,2,0][i]],x,y,{yaw}]));
  lay('shoes',[[24,127.4,10],[26.6,126.6,-20],[29.2,126.4,30],[32.4,126.9,-40],[50.8,133.4,0]].map(([x,y,yaw])=>['act2-straw-shoe',x,y,{yaw}]));
  lay('camp',[['watch_fire',28.2,128.2,{scale:.8}],['act2-jars',35.4,125,{yaw:20,scale:.8}],['act2-set-table',30.8,127.7,{yaw:30}],['firewood-stack',24.4,129,{yaw:70}],['land-wash-line',38.4,128.4,{yaw:82}],['act2-lantern-post',34.8,128.6,{yaw:170}],['watch_fire',50.2,135.2,{scale:.8}],['act2-lantern-post',43.4,139.4,{yaw:200}],['cargo_basket',46.6,130.4],['act3-goods-b',56,136.2,{yaw:-30}]]);
  // Flat-bottomed boats: when the water goes they simply sit down.
  lay('aground',[['act4-fisher',38.6,143.4,{yaw:24}],['act4-fisher-sail',29.6,146,{yaw:-16}],['act4-homeboat',67.2,144.6,{yaw:72}],['act4-fisher',123,142.8,{yaw:-34}],['act4-fisher',154,140.4,{yaw:-60,scale:.9}],['act4-fisher',198,122.6,{yaw:84}],['act4-anchor',42.6,147,{yaw:200,scale:.8}]]);
  const steps=curve(STEPS,.1),nodu=[];let gone=0,next=0;
  for(let i=1;i<steps.length;i++){const [a,b]=steps[i-1],[x,y]=steps[i],n=nodu.length;gone+=Math.hypot(x-a,y-b);if(gone<next)continue;const size=.66+.22*hash(n,7,411);next=gone+size*2.1+.3;
    const way=Math.atan2(y-b,x-a),off=(hash(n,3,407)-.5)*.3;nodu.push([n%3===1?'act4-step-b':'act4-step-a',x-Math.sin(way)*off,y+Math.cos(way)*off,{yaw:way*57.3+(hash(n,5,409)-.5)*16+(n%2?180:0),scale:+size.toFixed(2),up:.05}]);}
  // One set on end at either side of the water.
  nodu.push(['act2-pond-stone-b',132.8,130.6,{yaw:20,scale:1.2}],['act2-pond-stone-b',146.4,133.6,{yaw:200,scale:1.3}]);
  lay('nodu',nodu);
  // One that did not get in, years ago. Only this low a tide gives it back.
  lay('lost',[['act4-wreck',115.6,130.4,{yaw:94,scale:.84,up:-.5}],['act4-anchor',104.4,130.4,{yaw:60}],['cut-log',125.4,132.6,{yaw:30}]]);
  lay('weir',WEIR.slice(1).map((b,i)=>{const a=WEIR[i],L=Math.hypot(b[0]-a[0],b[1]-a[1]);return [i===1?'act4-tide-weir-gap':'act4-tide-weir',(a[0]+b[0])/2,(a[1]+b[1])/2,{yaw:-Math.atan2(b[1]-a[1],b[0]-a[0])*57.3,axes:[+(L/6.6*.84).toFixed(2),1,1]}];}));
  lay('catch',[['cargo_basket',26.4,133.4],['act4-net-heap',18.6,131.6,{yaw:30}],['act2-straw-shoe',24.4,134.4,{yaw:60}]]);
  // Where the answer came from in the night.
  lay('answer',[['watch_fire',150.6,135.2,{scale:.8}],['act2-hideaway',148.6,136.6,{yaw:60}],['act2-straw-shoe',151.8,137,{yaw:30}],['cut-log',152.6,135.4,{yaw:70,scale:.7}]]);
  lay('hollow-west',[['act2-small-buddhas-rough',64.2,120.8,{yaw:6}],['act2-sent-lamp-out',68.4,120.8],['act2-offerings',69.8,121.4,{yaw:-20}]]);
  lay('hollow-east',[['watch_fire',117.4,116.8,{scale:.9}],['firewood-stack',122.2,115.8,{yaw:-30,scale:.8}],['act2-drying-rack',113.4,117,{yaw:60}],[bed[0],119.8,114.8,{yaw:8}],['act2-straw-shoe',119,116.4,{yaw:-20}],['cargo_basket',115,119.2]]);
  // An empty grave is not needed any more.
  lay('dug',[['act2-tools',171.6,49.6,{yaw:80,scale:.8}],['act3-mound-low',171.6,46.2,{scale:.6}],['act2-asters',171.6,52]]);
  // Where the wind comes over the neck nothing stands up but silver grass.
  k.sow('reed',{poly:[[178,82],[196,80],[212,84],[212,120],[196,112],[188,102],[176,100]],patch:.42,high:.9,way:1.3},{poly:[[169,87.6],[178,86],[184,97],[176,101],[169,96]],patch:.45,high:.8,way:1.2},{poly:[[186,8],[212,8],[212,46],[202,46],[196,36],[186,34]],patch:.5,high:.9,way:1.4});
  // The pass: a heap everyone has added to, two worn posts, and the tree.
  stand('pass',[['act2-thick-tree',189.8,48,{yaw:20,pad:2.4}],['seonang-cairn',198.6,46.4],['jangseung-worn',191.6,56.4,{yaw:20}],['jangseung-quiet',196.4,55.2,{yaw:-10}],['act3-sotdae-a',199.4,54.6,{yaw:-120}]]);
  lay('pass-side',[['act2-offerings',192.4,48,{yaw:20,scale:.8}],['act2-cairn',202,36],['spirit_cairn',197.4,30.4],['act2-cairn',186.4,83.2],['spirit_cairn',177.6,81.2],['act2-lantern-post',181.8,82.8,{yaw:160}],['land-trough',184.4,67.2,{yaw:70}],['act2-offerings',186.4,63.6,{yaw:-10}],['act2-irises',182,69],['act2-asters',188.4,68],['act2-azalea',179.8,66.4],['act2-azalea',188.8,74.2,{yaw:70}],['act2-hideaway',180.8,49.6,{yaw:-60}],['spirit_cairn',184.4,49.8]]);
  stand('neck-tree',[['act3-maple-red',187.6,62.2,{pad:1.4}],['land-winter-persimmon',190.2,72.4,{pad:1.2}],['act2-maple',194.8,64.2],['act2-cliff-pine-b',203.6,89.4,{yaw:60,pad:1.2}],['act2-cliff-pine-a',204.2,101.6,{yaw:40,pad:1.2}],['act2-cliff-pine-a',180.4,44.6,{yaw:200,pad:1.2}]]);
  // Someone came up from the shore in the night, wet through, and put down here what was not needed any more.
  lay('came-up',[['cargo_basket',170.2,89.4,{yaw:20}],['act2-straw-shoe',169,89.8,{yaw:-30}],['act4-net-heap',167.4,89.4,{yaw:60,scale:.6}],['act2-sent-lamp',161,94,{yaw:20}],['cut-log',163.4,93.6,{yaw:80}]]);
  lay('pause',[['act2-lantern-post',38.6,87.4,{yaw:170}],['act2-lantern-post',45.6,112.4,{yaw:180}],['cargo_basket',41.2,113.4,{yaw:40}],['act2-straw-shoe',42.4,113.8,{yaw:10}],['cut-log',43.2,114.2,{yaw:6}]]);
  lay('nose',[['act2-pond-stone-a',182.2,99.6,{yaw:10}],['act2-sent-lamp-out',183.4,99.2]]);
  lay('cove',[['act4-net-rack',189.4,122.6,{yaw:20}],['act4-net-heap',188.4,115.4,{yaw:60,scale:.8}],['act2-jars',196.6,121,{scale:.8}]]);
}
