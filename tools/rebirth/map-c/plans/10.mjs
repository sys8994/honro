// 1막 10장 · 소단 — 놓지 못한 밤. The same water some hours later, seen from the hill in
// the west. What stood about in it has drawn close round the tree. She sits at its foot
// with every cord in the village round her fingers; the post that keeps them taut stands
// on the far bank, and what comes for her does not come out of her net at all.
import {at,everywhere,foe as someone,wait,yard} from './yard.mjs';
import {ACTORS as EARLIER,ANCHORS as THERE,SPOTS} from './09.mjs';

const foe=(kind,role,x,y,look,more)=>someone(12,kind,role,x,y,look,more),lead={level:13,elite:true};
const HER=[56.6,43.4];
export const ANCHORS={start:[17.0,40.8],'p-archer':[17.4,40.2],'p-mage':[15.4,41.6],'p-knight':[17.8,42.0],
  boss:HER,ritual:'boss','receiver-west':[27.0,33.8],receiverWest:'receiver-west','receiver-east':[79.8,33.0],receiverEast:'receiver-east',
  'sodan-binding':[81.4,46.4],altar:'sodan-binding',westHall:[31.8,51.6],eastHall:[90.6,46.6],outerEast:[106.4,54.6],
  withdrawal:[95.8,48.8],'withdrawal-block':[88.4,46.4],exit:[114.4,57.6],shore:[52.8,60.2],north:[58,21.2],hollow:[57.3,33.1],view:[102.6,34.8],
  'marker-0':[36.8,57.8],'marker-1':'westHall','marker-2':'shore','marker-3':[77.4,54.2],'marker-4':'eastHall','marker-5':'outerEast','marker-6':'exit',
  'trace-hollow':[56.3,33.4],'trace-view':[103.4,34.4],
  'supply-lamp-west':[29.7,35.0],'supply-lamp-east':[78.2,35.2],'supply-well-yard':[37.9,73.6]};
export const FOES={
  // On the way down from the hill, between it and the water.
  'foe-0':foe('mourner','E1',30.2,47.8,[24,40]),'foe-0-cluster':foe('mourner','E1',33.6,53.6,[26,42]),'eco-west-hall-approach':foe('mourner','E1',36.0,58.6,[28,46]),'foe-1':foe('ghost','E1',27.4,44.4,[20,40]),
  'eco-west-steps-hound-a':foe('hound','E1',31.0,42.0,[24,38]),'eco-west-steps-hound-b':foe('hound','E1',28.6,49.6,[23,40]),
  'foe-1-cluster':foe('ghost','E1',60.8,44.8,HER),
  // Round the post on the far bank.
  'foe-2':foe('human','E2',79.4,49.0,HER,lead),'foe-2-cluster':foe('lantern','E2',83.8,48.4,HER),'foe-3':foe('lantern','E2',82.2,42.6,HER),'eco-altar-flank':foe('lantern','E2',78.8,42.4,HER),'foe-3-cluster':foe('crow','E2',80.0,37.4,HER,{altitudeAt:'receiver-east',airOffset:6.4}),
  'eco-post-warden':foe('warden','E2',84.8,44.4,HER),'eco-post-crow':foe('crow','E2',84.6,38.6,HER,{altitudeAt:'receiver-east',airOffset:7.4}),
  // In the pass and beyond it, already on their way in.
  'foe-4':foe('mourner','E3',92.4,46.8,[84,46]),'foe-4-cluster':foe('mourner','E3',96.6,48.0,[86,46],lead),'foe-5':foe('human','E3',98.8,50.8,[90,47]),'foe-5-cluster':foe('human','E3',94.4,51.0,[88,47]),'eco-outer-east-threshold':foe('human','E3',104.2,54.2,[95,48]),
  'eco-pass-boar':foe('boar','E3',101.4,52.6,[92,47]),
  // On the south bank.
  'foe-6':foe('hound','E4',70.2,60.0,HER),'foe-6-cluster':foe('hound','E4',74.6,58.0,HER),'eco-withdrawal-rear-hound':foe('hound','E4',66.4,61.6,HER),'foe-7':foe('lantern','E4',61.6,61.2,HER),'foe-7-cluster':foe('ghost','E4',58.0,60.6,HER),'eco-south-rim-mourner':foe('mourner','E4',49.8,64.0,HER),
  // Those from the first night. They have come up to the root.
  ...Object.fromEntries([[48.4,42.6],[50.2,48.2],[54.0,51.0],[59.6,51.0],[63.6,48.0],[65.2,42.6],[63.6,34.8],[48.8,35.0]].map(([x,y],i)=>['eco-ring-still-'+i,foe('ghost','E5',x,y,HER)])),
};
export const WAVES={
  ...Object.fromEntries([[29.2,37.6],[31.0,39.8],[28.2,41.6],[32.2,43.6]].map(([x,y],i)=>['finale-west/'+i,foe('hound','R1',x,y,HER)])),
  ...Object.fromEntries([[79.0,25.0],[82.0,26.6],[76.2,24.0],[84.4,28.4],[78.0,28.2],[81.4,23.6]].map(([x,y],i)=>['finale-east/'+i,foe(i>3?'bat':'crow','R4',x,y,HER,{altitudeAt:'receiver-east',airOffset:6+i%3*.8})])),
  ...Object.fromEntries([[58.6,61.4],[61.8,61.8],[55.4,61.6],[65.0,61.6],[68.6,60.6],[52.0,62.4]].map(([x,y],i)=>['finale-lower/'+i,foe(i>2?'boar':'hound','R3',x,y,HER)])),
  ...Object.fromEntries([[52.0,14.0],[56.0,12.8],[60.2,13.2],[64.2,14.6]].map(([x,y],i)=>['finale-high/'+i,foe('crow','R2',x,y,HER,{altitudeAt:'north',airOffset:7+i%2*.9})])),
  'finale-tail/0':foe('hound','R5',89.6,45.4,[80,46]),'finale-tail/1':foe('hound','R5',90.4,48.0,[80,46]),'finale-tail/2':foe('boar','R5',92.6,46.6,[80,46]),
  'sodan-hounds':{kind:'site',role:'legacy-display',site:[58,21.2]},
};
export const ACTORS=[FOES,WAVES];
const each=(ids,row)=>Object.fromEntries(ids.map(id=>[id,row]));
const BEHAVIORS={
  ...each(['foe-0','foe-0-cluster','eco-west-hall-approach','foe-1','eco-west-steps-hound-a','eco-west-steps-hound-b'],wait('westHall',15.5)),
  ...each(['foe-2','foe-2-cluster','foe-3','eco-altar-flank','foe-3-cluster','eco-post-warden','eco-post-crow'],wait('sodan-binding',13)),
  ...each(['foe-4','foe-4-cluster','foe-5','foe-5-cluster','eco-outer-east-threshold','eco-pass-boar'],wait('withdrawal',11)),
  ...each(['foe-6','foe-6-cluster','eco-withdrawal-rear-hound','foe-7','foe-7-cluster','eco-south-rim-mourner'],wait('shore',14)),
};
for(const id of Object.keys(FOES).filter(k=>k.startsWith('eco-ring-still-'))){ANCHORS[id]=FOES[id].site;BEHAVIORS[id]=wait(id,3.2,id);}

export default function(){
  const {plan,settle}=yard();
  for(const rows of [...EARLIER,...ACTORS])settle(rows);
  return {...plan,play:[5,5,119,107],aimed:ACTORS.flatMap(rows=>Object.keys(rows).filter(id=>rows[id].altitudeAt)),stands:everywhere(...EARLIER,...ACTORS,ANCHORS,THERE),
    environment:{cameraBounds:[2,2,122,110],title:'소단 — 놓지 못한 밤',climate:'ritual',look:'sunset',tileset:'yeonmok'},
    story:()=>({spots:SPOTS.map(([id,name,note,r,p])=>({id:'draft-anchor-'+id,name,note,r,at:p})),campaign:{schemaVersion:1,stage:10,mapId:'act1-10-cte3',anchors:ANCHORS,
      placements:Object.fromEntries(['p-archer','p-mage','p-knight'].map(k=>[k,k])),
      actorSites:{boss:{kind:'boss',role:'ritual',site:HER,look:[48,60]},'sodan-binding':{kind:'target',role:'ritual',site:at(ANCHORS,'sodan-binding')},...FOES},
      spawnSites:WAVES,behaviors:BEHAVIORS,triggerRadii:{},
      convoy:[HER,[62.0,48.4],[70.0,49.6],[77.6,48.0],[81.0,47.6],[86,46.4],[90.6,46.6],[95.8,48.8],[101,51.8],[106.4,54.6],[111.6,56.6],[114.4,57.6]].map(xy=>({surfaceId:'ground',xy})),
      waveSites:Object.fromEntries(['finale-east','finale-high','finale-lower','finale-tail','finale-west'].map(k=>[k,Object.entries(WAVES).filter(([id])=>id.startsWith(k+'/')).map(([,r])=>r.site)])),
      rest:{type:'preparation',locationId:'rest-site-act1-10',center:[-4.4,41.2],heading:[.998,-.05],practice:false,
        departure:{route:[[-3.5,42.8],[0.2,41.9],[4.4,42.2],[11,42.2],[17,40.8]]}}}}),
  };
}
