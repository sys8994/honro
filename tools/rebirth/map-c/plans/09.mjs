// 1막 9장 · 바람 없는 마당. Not a leaf moves. From the road below only a pale crown
// shows over the rim; from the rim there is a second one, hanging in black water.
// Two 받이진 have to be laid, one on either side of it, and whoever wants the short
// way between them has to wade past those who stand in the water and look at the tree.
import {at,dryFall,foe as someone,wait} from './yard.mjs';
// One mountain, two nights: what lies round the yard is made where the second night is planned.
import later from './10.mjs';

const foe=(kind,role,x,y,look,more)=>someone(11,kind,role,x,y,look,more),lead={level:12,elite:true};
const TREE=[56,38],DOOR=[37.4,19.8];
export const ANCHORS={start:[27.0,87.2],'p-archer':[27.4,86.8],'p-mage':[25.2,87.9],'p-knight':[27.6,89.0],
  'receiver-west':[27.0,33.8],receiverWest:'receiver-west','receiver-east':[79.8,33.0],receiverEast:'receiver-east',
  sodan:DOOR,'npc-sodan':'sodan',exit:[56.6,43.4],lookout:[48.2,66.6],shore:[52.8,60.2],well:[38.8,73.4],
  mirror:[57.6,52.4],hollow:[57.3,33.1],north:[58.0,21.2],'east-bank':[77.2,54.6],
  // What the old campaign measured its events by.
  'marker-0':[45.0,72.2],'marker-1':[31.8,51.6],'marker-2':'well','marker-3':[41.6,21.8],'marker-4':'receiver-east','marker-5':[77.4,54.2],'marker-6':[70.6,59.2],
  'trace-hollow':[56.3,33.4],'trace-table':[38.8,18.2],'trace-well':[37.9,73.9],
  'supply-lamp-west':[29.7,35.0],'supply-lamp-east':[78.2,35.2],'supply-well-yard':[37.9,73.6]};
export const FOES={
  // At the well under the rim, and over it, where the road bends in front of them.
  'foe-0':foe('human','E1',40.4,75.2,[38,73]),'foe-0-cluster':foe('human','E1',36.6,72.6,[38,75]),'foe-2':foe('hound','E1',42.8,73.6,[36,82]),'eco-well-verge-hound':foe('hound','E1',34.6,76.4,[30,85]),
  'foe-1':foe('mourner','E1',45.6,69.4,[38,80]),'foe-1-cluster':foe('mourner','E1',50.4,67.0,[42,78]),
  // Round the west receiver, where the wall drops to the water.
  'foe-4':foe('mourner','E2',25.4,31.6,TREE,lead),'foe-2-cluster':foe('hound','E2',26.6,40.4,[31,50]),'foe-3':foe('hound','E2',29.4,39.2,[33,50]),'eco-west-ritual-approach':foe('hound','E2',28.6,45.2,[33,54]),
  'foe-3-cluster':foe('mourner','E2',29.2,30.8,[33,44]),'eco-west-shoulder-post':foe('warden','E2',22.0,34.6,[30,40]),
  // They have waited at the door all night.
  'foe-4-cluster':foe('lantern','E3',40.6,22.0,DOOR),'foe-5':foe('lantern','E3',35.2,23.4,DOOR),'foe-5-cluster':foe('hound','E3',32.2,22.8,[36,19]),'foe-6':foe('hound','E3',42.4,20.4,[37,19]),'eco-hollow-veil':foe('ghost','E3',38.4,23.6,DOOR),
  // On the cliff, with their beaks to the crown.
  'eco-ridge-roost':foe('crow','E4',50.4,14.6,TREE,{altitudeAt:'north',airOffset:7.0}),'foe-7-cluster':foe('crow','E4',55.2,13.0,TREE,{altitudeAt:'north',airOffset:7.8}),'foe-8':foe('crow','E4',60.6,13.2,TREE,{altitudeAt:'north',airOffset:7.4}),
  'foe-9-cluster':foe('crow','E4',65.4,14.4,TREE,{altitudeAt:'north',airOffset:6.6}),'foe-10':foe('crow','E4',70.0,16.0,TREE,{...lead,altitudeAt:'north',airOffset:6.2}),'foe-6-cluster':foe('lantern','E4',60.6,21.0,TREE),
  // Round the east receiver.
  'foe-7':foe('lantern','E5',77.2,30.2,TREE,lead),'eco-receiver-east-watch':foe('mourner','E5',82.6,36.2,[80,46]),'foe-8-cluster':foe('mourner','E5',82.8,31.4,[79,42]),'foe-9':foe('mourner','E5',76.4,34.0,[74,48]),'eco-east-rock-post':foe('warden','E5',84.6,34.8,[80,44]),
  // On the low bank to the south-east.
  'foe-10-cluster':foe('hound','E6',74.6,57.4,[58,60]),'foe-11':foe('hound','E6',78.6,56.4,[66,60]),'eco-withdrawal-flank':foe('hound','E6',80.8,50.2,[74,60]),'foe-11-cluster':foe('human','E6',71.0,60.2,[60,60]),
  'eco-south-bank-boar':foe('boar','E6',77.0,60.2,[64,62]),'eco-east-bank-boar':foe('boar','E6',82.6,53.4,[76,60]),
  // In the water up to the shins. They do not look round.
  ...Object.fromEntries([[49.2,51.8],[56.0,55.4],[63.4,52.6],[68.6,44.4],[44.6,43.6],[51.2,46.8],[62.0,46.2]].map(([x,y],i)=>['eco-mere-still-'+i,foe('ghost','E7',x,y,TREE)])),
};
export const WAVES={
  'evac-beasts/0':foe('hound','R1',35.0,60.4,[31,46]),'evac-beasts/1':foe('hound','R1',37.6,61.8,[31,46]),'evac-beasts/2':foe('boar','R1',40.6,61.6,[34,50]),'evac-beasts/3':foe('mourner','R1',39.2,63.2,[34,50]),
  'evac-crows/0':foe('crow','R2',63.0,16.4,TREE,{altitudeAt:'north',airOffset:7.6}),'evac-crows/1':foe('crow','R2',67.2,17.6,TREE,{altitudeAt:'north',airOffset:7.9}),'evac-crows/2':foe('crow','R2',71.4,18.6,TREE,{altitudeAt:'north',airOffset:8.0}),'evac-crows/3':foe('bat','R2',74.6,20.8,TREE,{altitudeAt:'north',airOffset:7.0}),
};
export const ACTORS=[FOES,WAVES];
const each=(ids,row)=>Object.fromEntries(ids.map(id=>[id,row]));
const BEHAVIORS={
  ...each(['foe-0','foe-0-cluster','foe-2','eco-well-verge-hound','foe-1','foe-1-cluster'],wait('well',12.5)),
  ...each(['foe-4','foe-2-cluster','foe-3','eco-west-ritual-approach','foe-3-cluster','eco-west-shoulder-post'],wait('receiver-west',13)),
  ...each(['foe-4-cluster','foe-5','foe-5-cluster','foe-6','eco-hollow-veil'],wait('sodan',9.5)),
  ...each(['eco-ridge-roost','foe-7-cluster','foe-8','foe-9-cluster','foe-10','foe-6-cluster'],wait('north',10)),
  ...each(['foe-7','eco-receiver-east-watch','foe-8-cluster','foe-9','eco-east-rock-post'],wait('receiver-east',12)),
  ...each(['foe-10-cluster','foe-11','eco-withdrawal-flank','foe-11-cluster','eco-south-bank-boar','eco-east-bank-boar'],wait('east-bank',11.5)),
};
const still=Object.keys(FOES).filter(k=>k.startsWith('eco-mere-still-'));
for(const id of still){ANCHORS[id]=FOES[id].site;BEHAVIORS[id]=wait(id,4.4,id);}

// The spots both nights name, so that the same trees stand on the same ground in both.
export const SPOTS=[
  ['start','윗마당 아랫길','능선 위로 큰 나무의 우듬지만 보인다.',1.8,[27,87.2]],['well','오래 묵은 우물','',1.6,[38.8,73.4]],['rim','마당 어귀','물에 비친 나무가 처음 보이는 자리.',2.4,[48.2,66.6]],['shore','물가','',2.0,[52.8,60.2]],
  ['receiver-west','서쪽 빈터','',2.3,[27,33.8]],['receiver-east','동쪽 빈터','',2.3,[79.8,33]],['shrine','사당 문간','',2.0,DOOR],['hollow','뿌리 사이','',1.4,[57.3,33.1]],['bank','동쪽 물가','',2.0,[81,46.6]],
  ['pass','문바위 어귀','',2.6,[95.8,48.8]],['view','문바위 위','',1.8,[102.6,34.8]],['gate','동쪽 외문','',2.0,[114.4,57.6]],['hill','서쪽 등성이','물마당이 내려다보이는 언덕.',2.0,[17,40.8]],
];
const REEDS=[[[33.6,40.0],[38.6,39.0],[39.6,46.0],[41.0,51.0],[36.8,52.4],[33.6,48.0]],[[73.6,30.4],[77.6,34.6],[79.2,41.6],[76.4,42.0],[73.6,36.6],[71.6,32.4]]].map((poly,i)=>({kind:'reed',poly,patch:.44+.04*i}));
export default function(){
  const plan=dryFall(later()),{scene,land}=plan;
  // No water runs this night, neither under the bank nor over a sill: every basin has sunk below its lip.
  for(const [id,pool] of Object.entries(land.pools))if(id.startsWith('under-'))pool.level=+(pool.level-.09).toFixed(3);
  return {...plan,play:[5,5,88,107],aimed:ACTORS.flatMap(rows=>Object.keys(rows).filter(id=>rows[id].altitudeAt)),
    scene:l=>{const s=scene(l);return {...s,rivers:[],crops:[...s.crops,...REEDS]};},hydrology:undefined,
    environment:{cameraBounds:[2,2,122,110],title:'바람 없는 마당',climate:'still',look:'afternoon',tileset:'yeonmok'},
    story:()=>({spots:SPOTS.map(([id,name,note,r,p])=>({id:'draft-anchor-'+id,name,note,r,at:p})),campaign:{schemaVersion:1,stage:9,mapId:'act1-09-cte3',anchors:ANCHORS,
      placements:Object.fromEntries(['p-archer','p-mage','p-knight'].map(k=>[k,k])),
      actorSites:{'npc-sodan':{kind:'npc',role:'shrine',site:at(ANCHORS,'sodan'),look:TREE},'receiver-east':{kind:'site',role:'shrine',site:at(ANCHORS,'receiver-east')},'receiver-west':{kind:'site',role:'shrine',site:at(ANCHORS,'receiver-west')},...FOES},
      spawnSites:WAVES,behaviors:BEHAVIORS,triggerRadii:{},convoy:[],
      // Over the bank, by whichever side: the first sight of it.
      voices:{'two-trees':{near:[['lookout',7],['shore',6],['marker-1',6],['marker-6',6]]}},
      waveSites:{'evac-beasts':[0,1,2,3].map(i=>WAVES['evac-beasts/'+i].site),'evac-crows':[0,1,2,3].map(i=>WAVES['evac-crows/'+i].site)},
      rest:{type:'rest',locationId:'rest-act1-09',center:[-3.6,90],heading:[.753,-.658],
        sockets:{campfire:[-3.6,90],practice:[-4.47,86.65],departure:[0.34,90.4]},arrival:{stand:[-7.8,90.6],toward:TREE},
        camera:{eye:[-8.4,94.2,11.4],target:[-2.6,88.9,9.6],fov:48,portrait:{eye:[-12.4,97.8,14.2],target:[-2.2,88.6,9.9],fov:57}},
        departure:{route:[[-4.08,88.33],[-1.8,87.4],[1.6,88.6],[9,89.2],[15,88.6],[21,87.9],[27,87.2]]}}}}),
  };
}
