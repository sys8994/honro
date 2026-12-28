import {trails} from './districts.mjs';
import {freePoint,column} from './contact.mjs';
import {height} from './land.mjs';
import {dist} from './atlas.mjs';

// Local formations face the approach. The pack's first member is the leader.
// A front of grazing animals, a ford, a night watch and a nest fight differently.
const herds={
  litter:[['boar',2,3],['hound',-3,2],['hound',0,-4]],
  orchard:[['stag_lord',1,-1],['stag',5,4],['stag',-4,3],['crow',-6,-6],['hound',3,8]],
  crop:[['boar',-2,1],['boar',4,-2],['crow',-6,-4],['crow',3,6]],
  wake:[['ghost',-2,-4],['drowned',-3,4],['drowned',4,1],['ghost',5,-6]],
  shallows:[['drowned',2,1],['drowned',-3,5]],
  lost:[['ghost',0,0],['shade',-4,-4],['possessed',4,1]],
  wall:[['warden',0,-1],['possessed',-5,2],['possessed',6,1],['shade',4,-6],['crow',-4,-7]],
  path:[['stag',3,-3],['hound',0,2],['hound',-3,6]],
  flock:[['crow',1,0],['crow',-2,-2]],
  ash:[['shade',2,-6],['ghost',-4,-2],['possessed',1,4],['hound',-5,5]],
  haunt:[['warden',-4,-1],['shade',5,-4],['ghost',6,3],['possessed',2,7],['ghost',-5,2],['shade',-3,-6]],
  horns:[['stag_lord',0,-1],['stag',-4,3],['boar',4,3],['crow',-6,-5],['crow',6,-5],['shade',0,-9]]
};
// Guard contracts are attached to a particular group, never a radius kill count.
const groups=[
  [1,'orchard',4],[3,'crop',3],[6,'wake',5],[10,'wake',6],[13,'ash',7],[15,'wall',9],
  [19,'horns',12],[23,'haunt',11],[25,'path',5],[28,'lost',5],[31,'orchard',8]
].map(([i,k,l])=>[trails[i].x,trails[i].z,k,l,i]);
// Keep the inns and the measured shooting lane open. Stragglers gather by
// food, stranded nets, fallen carts and the blind side of the switchbacks.
const outliers=[
  [-189,139,'path',2],[-263,69,'litter',3],[-290,95,'flock',2],[-207,186,'crop',3],
  [-288,239,'litter',3],[-305,-39,'orchard',4],[-223,-72,'path',4],[-283,-168,'litter',5],
  [-143,304,'shallows',4],[-124,235,'wake',4],[8,310,'shallows',5],[80,251,'lost',5],
  [114,303,'wake',5],[173,274,'litter',5],[203,227,'path',5],[298,241,'crop',6],
  [191,140,'litter',4],[250,107,'flock',4],[212,28,'ash',6],[309,-3,'wall',7],
  [258,-88,'lost',7],[213,-86,'litter',6],[298,-133,'ash',8],[291,-214,'wall',9],
  [208,-300,'horns',10],[202,-237,'lost',9],[90,-251,'ash',9],[-41,-279,'haunt',10],
  [-170,-323,'wall',10],[-284,-295,'orchard',9],[-190,-252,'ash',8],[-263,-215,'litter',7],
  // Spurs off the original road, in order of the valley's pilgrimage.
  [-166,82,'flock',1],[-120,60,'litter',2],[-74,94,'path',2],[-12,65,'shallows',2],
  [70,106,'wake',3],[113,9,'litter',3],[161,-16,'shallows',3],[116,-125,'flock',4],
  [79,-164,'lost',4],[9,-75,'path',4],[-73,-42,'ash',5],[-107,-123,'flock',5],
  [-153,-147,'litter',6],[-19,-189,'lost',6],
];
const members=[];
for(const [pack,[x,z,kind,rank,guard]] of [...groups,...outliers].entries()){
  const a=Math.atan2(x,z)+.47*pack,c=Math.cos(a),s=Math.sin(a);
  for(const [i,[species,l,b]] of herds[kind].entries()){
    const pt={x:x+l*c-b*s,z:z+l*s+b*c};
    let p;
    // Beach formations can touch the waterline. No combatant spawns in
    // deep water, in a solid, on a cliff or on top of an earlier member.
    for(let j=0;j<200;j++){
      const r=j?1.5*Math.sqrt(j):0;
      const q=freePoint({x:pt.x+Math.sin(j*2.4)*r,z:pt.z+Math.cos(j*2.4)*r},.88);
      if(q.y<.1||column(q.x,q.y+.5,q.z,.8)||members.some(k=>dist(q,k.p)<1.9)||
        Math.abs(height(q.x-.6,q.z)-height(q.x+.6,q.z))>.86||
        Math.abs(height(q.x,q.z-.6)-height(q.x,q.z+.6))>.86)continue;
      p=q;break;
    }
    if(!p)throw new Error('짐승이 설 곳이 없습니다 '+pack+'-'+i);
    members.push({id:'wild-'+pack+'-'+i,p,species,rank:i?Math.max(1,rank-i%2):rank,pack,guard});
  }
}
export const wildlife=members;
export function settleWildlife(g){
  const existing=new Set(g.s.enemies.map(n=>n.id));
  for(const {id,p,species,rank,pack,guard} of members)if(!existing.has(id)){
    g.spawn(id,p,species,rank);
    Object.assign(g.s.enemies.at(-1),{pack,guard});
  }
}
