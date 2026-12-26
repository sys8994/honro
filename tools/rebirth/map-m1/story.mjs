// Who stands where, what wakes them, and the marks the inn and the walk need.
import fs from 'node:fs';
import {CLIMB,WALK,LAMPS} from './plan.mjs';
import {curve} from './sculpt.mjs';
const inn=JSON.parse(fs.readFileSync(new URL('./inn.json',import.meta.url)));
const old=JSON.parse(fs.readFileSync(new URL('./inn-rest.json',import.meta.url)));
const at=name=>CLIMB.find(c=>c.name===name).at.slice(0,2);
const lamp=id=>LAMPS.find(l=>l.id===id).xy;

export const ANCHORS={
  start:at('start'),'p-archer':'start',first:[25.4,24.4],
  cart:[19.4,21.0],'cart-wave':[-3,9.9],yard:at('yard'),more:at('roost'),
  witness:[28.8,-18.2],ridge:at('brow'),exit:at('exit'),crosswind:[11.5,-26.5],
  ...Object.fromEntries(LAMPS.map(l=>[l.id,l.xy])),
  'trace-cart':[18.3,20.6],'trace-logs':[-5.6,9.2],'trace-camp':[30.2,-19.4],'trace-shrine':[20.4,-43.4],'trace-cairn':[14.6,-43.6],
  'marker-0':'first','marker-1':'cart','marker-2':'lamp-bridge','marker-3':'yard','marker-4':'lamp-falls',
  'marker-5':'more','marker-6':'lamp-shelter','marker-7':'exit',
};
const foe=(site,kind,role,extra)=>({site,kind,level:1,role,...extra});
// `look`: the thing on the ground that has a beast's mind until it finds him.
// The body faces it, in the walk and on the field alike.
export const ACTORS={
  'npc-woodcutter':{site:'witness',kind:'npc',role:'witness'},
  // At the cart: one tears at the harness and makes its bell ring, one is in
  // the split sacks, one follows the drag marks into the trees. The stag stands
  // across the road among them.
  'foe-1':foe([25.2,23.0],'stag','E1',{look:[23.1,25.1]}),
  'foe-0':foe([21.0,20.6],'hound','E1',{look:[21.0,21.9],bell:true}),
  'foe-0-cluster':foe([20.4,22.9],'hound','E1',{look:[19.3,24.1]}),
  'eco-cart-road-hound':foe([23.4,18.4],'hound','E1',{look:[26.2,18.6]}),
  // Under the log chute. The dogs have a man's scent going up the road; the
  // boar roots at the verge.
  'foe-2':foe([-19.9,2.7],'boar','E2',{look:[-20.4,1.4]}),
  'foe-1-cluster':foe([-18.3,-.9],'hound','E2',{look:[-19.7,-1.5]}),
  'watch-1-pine-2-1':foe([-20.9,5.8],'hound','E2',{look:[-21.7,4.5]}),
  // One has not left the splinters under the stack: whoever lets the logs go
  // sends them through all of these.
  'eco-chute-boar':foe([-17.4,-5.6],'boar','E2',{look:[-16.4,-7.0]}),
  // Down on the gravel, where the drovers' salt went over the rail. They have
  // no way up but the long one, and no reason to look up.
  'eco-bar-boar':foe([12.5,3.2],'boar','E4',{look:[12.0,1.8]}),
  'eco-bar-hound':foe([12.7,7.4],'hound','E4',{look:[11.8,6.2]}),
  // On the dead tree above the falls, over the road.
  'foe-3':foe([-9.4,-19.0],'crow','E3',{look:[-8.3,-17.2]}),
  'foe-3-cluster':foe([-5.0,-19.6],'crow','E3',{look:[-6.2,-18.0]}),
  // Round the woodcutter's lean-to, one on either side of the way in.
  'eco-camp-hound-a':foe([22.6,-22.4],'hound','E5',{look:[24.6,-21.2]}),
  'eco-camp-hound-b':foe([34.9,-20.4],'hound','E5',{look:[33.2,-20.2]}),
};
export const SPAWNS={
  // They come across the log bridge, and up out of the gorge.
  'cart-wave/0':foe([.6,10.7],'hound','R1'),
  'cart-wave/1':foe([-1.6,10.4],'hound','R1'),
  'cart-wave/2':foe([10.4,20.5],'crow','R1'),
  'cart-wave/3':foe([12.6,9.0],'crow','R1'),
  // The lord of the pass and what follows it.
  'ridge/foe-lord':foe([15.2,-40.2],'stag','R3',{level:7,elite:true,name:'산군 사슴',scale:1.45}),
  'ridge/1':foe([21.0,-37.0],'hound','R3'),
  'ridge/2':foe([18.8,-42.0],'hound','R3'),
  'ridge/3':foe([12.4,-37.4],'crow','R3'),
};
const sleep=(radius,extra)=>({mission:'wait',trigger:'approach',radius,after:'hunt',...extra});
export const campaign=()=>({
  schemaVersion:1,stage:1,mapId:'act1-01-cte2',
  anchors:ANCHORS,placements:{'p-archer':'start'},actorSites:ACTORS,spawnSites:SPAWNS,
  behaviors:{
    'foe-2':sleep(18),'foe-1-cluster':sleep(18),'watch-1-pine-2-1':sleep(18),
    'eco-chute-boar':sleep(12),'eco-bar-boar':sleep(9),'eco-bar-hound':sleep(9),
    'foe-3':sleep(15),'foe-3-cluster':sleep(15),'eco-camp-hound-a':sleep(11),'eco-camp-hound-b':sleep(11),
  },
  triggerRadii:{cart:3.2,more:4.2,witness:2.6,ridge:5.6},
  rest:{...old,departure:{version:4,path:WALK.slice(0,-1).map((_,i)=>'v4-trail-'+String(i).padStart(2,'0')),
    cues:old.departure.cues,targets:{knot:old.departure.targets.knot,lantern:old.departure.targets.lantern},
    // It grazes where the road tops the rise until he comes in sight of it,
    // does not run, and goes up the road ahead of him to where the field finds it.
    deer:{actor:'foe-1',path:[[31.7,39.7],[31.2,39.1],[30.9,37.6],[30.7,35.2],[30.3,33.0],[29.7,31.0],[28.9,29.2],[28.3,27.2],[27.8,25.2],[27.1,23.3],[26.1,22.6]]}}},
});
const rect=(id,[x,y],size,name)=>({id,name,note:'',rect:{x:+(x-size/2).toFixed(3),y:+(y-size/2).toFixed(3),width:size,height:size}});
export const CUES={knot:.17,boundary:.27,presence:.55,silhouette:.765,tacticalStart:.80,discovery:.88,tacticalEnd:.95};
export function locations(land){
  const line=curve(WALK.map(c=>c.at.slice(0,2)),.1),long=[0];
  for(let i=1;i<line.length;i++)long.push(long[i-1]+Math.hypot(line[i][0]-line[i-1][0],line[i][1]-line[i-1][1]));
  const total=long.at(-1),on=t=>line[long.findIndex(d=>d>=t*total)];
  const cue=old.departure.cues;
  return [...inn.locations,
    ...WALK.slice(0,-1).map((c,i)=>rect('v4-trail-'+String(i).padStart(2,'0'),c.at,.72,'출정 보행 '+i)),
    ...Object.entries(CUES).map(([key,t])=>rect(cue[key],on(t),1.04,'출정 신호 '+key))];
}
const RADIUS={hound:.2844,stag:.3378,boar:.3644,crow:.2933};
export const units=land=>[
  {asset:'seolo',id:'p-archer',kind:'unit',radius:.1867,surfaceId:'ground',team:'player',x:ANCHORS.start[0],y:ANCHORS.start[1]},
  ...Object.entries(ACTORS).map(([id,a])=>{
    const [x,y]=typeof a.site==='string'?ANCHORS[a.site]:a.site;
    return a.kind==='npc'?{asset:'woodcutter',id,kind:'unit',radius:.1778,surfaceId:'ground',team:'neutral',x,y}
      :{asset:a.kind,id,kind:'unit',radius:RADIUS[a.kind],surfaceId:'ground',team:'enemy',x,y,...(a.kind==='crow'&&{airborne:true,z:+(land.at(x,y)+3).toFixed(2)})};
  }),
];
