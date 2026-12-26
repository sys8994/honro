// Rock that breaks through the turf. [id,x,y,half x,half y,half z,kind,lean,yaw,rise,step]
// `rise` lifts the middle of the mass above the ground under it, in half heights.
const ROWS=[
  ['falls-west',-.9,-13.2,3.6,2.5,7.6,'wall',.12,8,-.2,.72],
  ['falls-east',11.8,-12.4,3.6,2.5,7.4,'wall',-.14,-10,-.2,.72],
  ['gorge-west',1.0,1.4,2.2,3.8,3.8,'wall',.1,80,-.3,.62],
  ['gorge-east',16.6,5.2,2.4,3.4,3.6,'wall',-.1,96,-.2,.62],
  ['gorge-foot',1.2,24.5,2.6,3.2,2.8,'shelf',0,64,-.1,.62],
  ['bench',-6.4,-10.6,4.6,2.1,2.9,'wall',.1,176,-.1,.6],
  ['yard-lip',-28.4,11.6,3.8,2.5,3.0,'shelf',0,22,0,.6],
  ['look-west',-25.0,12.1,2.1,1.7,3.2,'spire',.06,14,.55,.5],
  ['look-east',-18.5,12.6,2.0,1.6,2.6,'spire',-.08,-20,.55,.5],
  ['yard-brow',-13.4,14.2,3.6,2.0,2.4,'wall',.1,-6,-.1,.58],
  ['old-road-a',33.8,12.2,4.0,2.5,3.2,'wall',-.14,18,0,.62],
  ['old-road-b',26.2,11.6,2.6,2.1,2.2,'shelf',0,-24,.1,.52],
  ['old-road-c',21.2,11.0,1.7,1.5,1.4,'shelf',0,40,.2,.46],
  ['camp-foot-a',31.4,-10.9,5.0,2.2,3.5,'wall',.12,4,-.1,.64],
  ['camp-foot-b',20.6,-13.8,4.2,2.0,3.1,'wall',.08,14,-.1,.62],
  ['shelter',27.0,-26.2,5.0,2.6,3.2,'shelf',0,-8,.25,.56],
  ['crest-foot-a',22.4,-31.0,4.8,1.9,2.9,'wall',.1,2,-.1,.6],
  ['crest-foot-b',11.0,-32.2,3.9,1.9,2.7,'wall',.12,16,-.1,.6],
  ['roost',-13.0,-23.0,4.2,2.3,3.3,'wall',-.12,-22,0,.62],
  ['tor-west',1.6,-46.2,3.0,2.5,4.1,'spire',.1,10,.25,.62],
  ['tor-east',31.8,-42.8,3.6,2.6,4.4,'spire',-.1,-20,.1,.66],
  ['gate-west',9.8,-51.2,2.2,1.8,2.4,'spire',.06,30,.2,.52],
  ['gate-east',21.6,-51.6,2.5,1.8,2.9,'spire',-.08,-14,.15,.54],
  ['walk-rock',14.6,64.8,2.9,2.2,1.9,'shelf',0,-30,.25,.5],
  ['foot-rock',38.4,41.2,3.1,2.2,2.4,'spire',-.08,-26,.0,.5],
  ['peak-west',-31,-40,9,5,8,'wall',.15,-38,-.1,1.4],
  ['peak-east',50,-41,9,5,9,'wall',-.15,34,-.1,1.4],
  ['west-flank',-42,-6,6,4,6,'wall',.1,70,-.1,1.1],
  ['east-flank',50,8,6,4,6,'wall',-.1,100,-.1,1.1],
];
const seedOf=text=>{let h=2166136261;for(const c of text)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0;};
const profile=(kind,seed,step)=>({version:2,kind,seed});
export const ROCKS=land=>ROWS.map(([id,x,y,hx,hy,hz,kind,lean,yaw,rise,step])=>{
  const center=[x,y,+(land.at(x,y)+hz*rise).toFixed(2)],half=[hx,hy,hz],pad=[hx*.42+1.1,hy*.42+1.1,hz*.24+1.1];
  const seed=seedOf('m1-'+id);
  return {version:1,id:'crag-'+id,step,embed:true,ops:[],
    domain:[-1,1].map(s=>center.map((v,i)=>+(v+s*(half[i]+pad[i]+.017)).toFixed(3))),
    base:{shape:'island',center,half,seed,variation:.85,outcrop:{kind,lean}},
    surfaceProfile:profile('granite-fractured',seed,step),
    transform:{offset:[0,0,0],scale:1,yawDeg:yaw}};
});
