// 윗마당. The land of chapters 9 and 10: a level yard under the cliffs that has
// filled with a hand's depth of black water, and in the middle of it one ginkgo.
// The first night comes up to it from the south, over a rim that hides the water
// until one stands on it; the second comes down from the hill in the west.
import {createLand,clamp,fbm,lerp,nearest,smooth,within} from '../land.mjs';
import {bankFacing} from '../fields.mjs';
import {band} from '../crag.mjs';
import {pineKind} from '../wood.mjs';

export const grid={cellMeters:.8,cell:.8,width:176,height:164,origin:[-16,-18]};
export const TREE=[56,38],LEVEL=12;
// Three stones break the water, each on a foot of its own.
const STONES=[[43.2,49.4,2.3],[71.6,49.2,2.5],[67.6,30.4,2.1]];
const POND={at:[57,42.4],half:[21.6,17]};
export const SHRINE=[35.0,17.4,.785]; // which way it looks: its model has the door at the back
export const GATE=[111.4,56.4];
const BANKS=[[[32.6,57],[31.2,48],[31.2,39],[33.0,29.5]],[[22.4,55],[20.8,46],[21.0,36],[23.6,26]],[[26,24.4],[33,23.6],[40.4,21.6],[45,17.4]]];

// 1 at the middle of the water, 0 on its shore, negative beyond, in shares of its reach.
const mere=(x,y)=>{const u=(x-POND.at[0])/POND.half[0],v=(y-POND.at[1])/POND.half[1],a=Math.atan2(v,u);return 1-Math.hypot(u,v)/(1+.05*Math.sin(a*2+.7)+.045*Math.sin(a*3-1.1)+.03*Math.sin(a*5+.4)+(fbm(x*.16,y*.16,3,97)-.5)*.10);};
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
  land.tread();
  // The yard was swept level once. The water found it so, and lies in it no deeper than a shin.
  land.set((x,y,z)=>{
    const m=mere(x,y),r=Math.hypot(x-tx,y-ty)+(fbm(x*.5,y*.5,2,99)-.5)*1.2,ripple=(fbm(x*.35,y*.35,2,95)-.5)*.10;
    const bed=LEVEL-.10-.27*smooth(m,.02,.42)+ripple*smooth(m,.05,.3),shore=LEVEL+.12+Math.max(0,-m)*2.2;
    // Near the water the ground may not lie lower than the shore it has to hold; beyond the
    // rim it goes its own way. Inside, nothing stands above the surface.
    let out=m>0?bed:lerp(lerp(shore,Math.max(z,shore),smooth(-m,.02,.16)),z,smooth(-m,.22,.40));
    // Only the tree's own foot is dry.
    const mound=LEVEL+.46-.92*smooth(r,2.4,7.6);if(r<9)out=Math.max(out,mound);
    for(const [a,b,q] of STONES){const d=Math.hypot(x-a,y-b)-q;if(d<1.6)out=Math.max(out,LEVEL+.16-.42*smooth(d,-.4,1.5));}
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
  const bodies=()=>[far('summit-a',14,-52,26,13,11,40,20,4,.22,380757283),far('summit-b',64,-60,24,15,12,44,-18,4,-.14,397534902),far('summit-c',122,-46,18,12,10,36,33,4,-.15,414312521)];
  const props=()=>[
    {id:'great-tree',asset:'ginkgo',x:tx,y:ty,rotation:0,scale:1},
    {id:'hollow-light',asset:'cave-candle',x:57.23,y:34.17,rotation:.6,scale:.8,loose:true},
    {id:'shrine',asset:'shrine',x:sx,y:sy,rotation:SHRINE[2]+Math.PI,scale:1.5},
    {id:'shrine-table',asset:'stone-offering-altar',x:39.4,y:17.0,rotation:SHRINE[2],scale:1.05},{id:'shrine-light',asset:'cave-candle',x:39.6,y:18.5,rotation:0,scale:1},
    {id:'shrine-jars',asset:'jar_stand',x:31.0,y:19.6,rotation:1.0,scale:.8},
    {id:'west-lantern',asset:'stone_lantern',x:29.4,y:35.6,rotation:0,scale:1.05},{id:'east-lantern',asset:'stone_lantern',x:77.9,y:34.9,rotation:0,scale:1.05},{id:'south-lantern-a',asset:'stone_lantern',x:49.8,y:61.6,rotation:0,scale:1.1},{id:'south-lantern-b',asset:'stone_lantern',x:55.8,y:61.8,rotation:0,scale:1.1},
    {id:'yard-well',asset:'well',x:37.2,y:75.0,rotation:.3,scale:1.05},
    {id:'rim-cairn-a',asset:'seonang-cairn',x:44.0,y:67.2,rotation:.3,scale:1.25},{id:'rim-cairn-b',asset:'seonang-cairn',x:52.2,y:66.6,rotation:1.7,scale:1.05},
    {id:'west-cairn-a',asset:'seonang-cairn',x:23.4,y:37.0,rotation:.9,scale:1.3},{id:'west-cairn-b',asset:'seonang-cairn',x:24.0,y:30.4,rotation:2.2,scale:1.0},{id:'east-cairn',asset:'seonang-cairn',x:82.6,y:31.0,rotation:1.2,scale:1.2},
    {id:'pass-post-a',asset:'jangseung-worn',x:87.2,y:43.6,rotation:-1.3,scale:1.12},{id:'pass-post-b',asset:'jangseung-watch',x:87.6,y:49.4,rotation:-1.6,scale:1.08},
    {id:'outer-gate',asset:'ruin_gate',x:GATE[0],y:GATE[1],rotation:1.18,scale:1.12},
    {id:'camp-log-a',asset:'cut-log',x:-6.4,y:93.6,rotation:.2,scale:1},
    ...[['rock_large',42.0,64.8,1],['erratic',66.0,65.6,1.1],['bedrock',74.8,63.0,.9],['rock_large',84.4,58.0,1.1],['erratic',34.4,62.6,1],['rock_large',20.4,42.8,1],['bedrock',72.6,20.6,.9],['rock_large',48.2,18.6,.9],['erratic',83.4,26.6,1],['rock_small',45.0,26.0,1.3],['rock_large',30.8,85.4,1],['erratic',50.2,78.6,1],['rock_large',99.0,55.2,1],['erratic',104.6,49.8,.9],['bedrock',22.6,83.0,.9],['rock_large',9.0,46.8,1]]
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
    scene:()=>({water:{shallow:[.0035,.0045,.0055],deep:[.0012,.0018,.0028],open:.9},walls:BANKS.flatMap(line=>bankFacing(land,line)),stone:2.1,mere:{level:LEVEL,at:POND.at,half:POND.half}}),
    restSpot:l=>RESTS[l.id]?{...l,...RESTS[l.id]}:l,
  }};
}
export {clamp,lerp,nearest,smooth,within};
