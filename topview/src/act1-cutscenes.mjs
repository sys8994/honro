// Only presentation is authored here. The story reader, event and mission
// owners still decide which rows exist and when they may be consumed.
const A=id=>({actor:id}), M=id=>({marker:id}), P=id=>({anchor:id});
const hero=A('p-archer'), mage=A('p-mage'), knight=A('p-knight');
const witness=A('npc-woodcutter'), bier=A('objective'), yeonsil=A('npc-yeonsil');
const damheo=A('npc-damheo'), hwigyeom=A('npc-hwigyeom'), chunrye=A('npc-chunrye');
const boss=A('boss'), sodan=A('npc-sodan'), exit=P('exit'), west=M('receiver-west'), east=M('receiver-east');
const gate=P('gate'), ledger=P('ledger'), stretcher=A('objective'), outer=P('sodan-binding');
const ridge=P('ridge'), ritual=M('receiver-5'), cleat=A('cliff-cleat'), window=P('$window');
// `more`: {clip,rest,loop} for the whole body, `hold` keeps it over the next lines.
const act=(actor,towards,pose,step=0,more)=>({actor,towards,pose,step,...more});
const shot=(at,zoom,options={})=>({at,zoom,...options});
// Anchor each opening view to its actual ground. Keep the subject above
// the reader and leave subsequent actor and interaction shots in charge.
// Chapter 1: the lord under the sacred tree, then the land beyond the pass.
const underTree={anchor:P('ridge'),eye:[-11.6,2.8,1.8],look:[-14.1,-8.9,.1],fov:54,
  to:{eye:[-12.4,2.4,1.4],look:[-14.8,-9,-.2],fov:51},over:7};
const overPass={anchor:exit,eye:[4.6,9.5,5.2],look:[1.5,-34,-3.2],fov:46,
  to:{eye:[1.4,1.2,4.4],look:[1.0,-60,-13.5],fov:42},over:11};
const lampRoad={anchor:P('ridge'),eye:[-5,-12,8.1],look:[-19.1,22.9,-5.6],fov:50,
  to:{eye:[-1,-11,9.6],look:[-15.5,23.1,-5.4],fov:54},over:10};
// Up the dark slope to the crest, where the bell was.
const bellAbove={anchor:P('ridge'),eye:[-7.5,16.4,-1.4],look:[-18.3,-7,6.2],fov:50,
  to:{eye:[-10,15,-1],look:[-19,-7,5.8],fov:48},over:9};
// Where the birds dive: his carrier left at the block, the dark lamp, and the
// red tree over it all, still far above.
const underBirds={anchor:P('more'),eye:[-1.4,9.2,.75],look:[.1,-1.4,.35],fov:56,
  to:{eye:[-.6,8.8,.8],look:[.7,-1.4,.6],fov:54},over:9};
// The woodcutter's shelter: hero left, witness right, his lamp behind them.
const talk=(eye,look,fov,to,over=8)=>({pair:[hero,witness],toward:P('lamp-shelter'),eye,look,fov,to,over});
const twoOfThem=talk([-.35,4.7,1.62],[0,0,.86],40,{eye:[.10,4.0,1.56],look:[.05,0,.84]});
const heHears=talk([.85,2.75,1.62],[-.42,0,1.02],38,{eye:[.80,2.45,1.60],look:[-.44,0,1.04]});
const heTells=talk([-.95,2.75,1.60],[.02,0,1.00],39,{eye:[-.90,2.45,1.58],look:[.10,0,1.02]});
// Chapter 2, in metres of the map: [east, south, height]. The valley under the
// first ridge at dawn, the road on the far bank, and the ferry where it ends.
const overMist={eye:[27.6,92.0,15.6],look:[52,88.4,9.8],fov:52,to:{eye:[29.2,91.3,15.3],look:[54,88.0,8.8],fov:48},over:6};
const banners={eye:[44.6,94.2,6.0],look:[67.6,94.2,6.3],fov:21,to:{eye:[45.4,94.0,5.8],look:[67.8,94.4,6.2],fov:19},over:7};
const atTheEdge={eye:[36.6,90.9,14.2],look:[32.9,89.0,14.45],fov:34,put:[.66,.27],to:{eye:[36.3,91.2,14.2],look:[32.9,89.0,14.45],fov:32},over:8};
const fromTheRoad={eye:[63.9,91.5,4.55],look:[33.2,89.0,13.2],fov:50,put:[.42,.20],to:{eye:[63.75,91.4,4.55],look:[33.2,89.0,13.2],fov:48},over:9};
const toWillowBridge={eye:[57.6,68.8,6.4],look:[46.4,62.0,2.9],fov:46,put:[.66,.36],to:{eye:[56.8,68.4,6.0],look:[46.2,62.0,2.9],fov:44},over:9};
const hisName={eye:[35.9,86.9,14.5],look:[32.9,89.0,14.5],fov:34,put:[.66,.30],to:{eye:[35.7,87.0,14.5],look:[32.9,89.0,14.5],fov:32},over:8};
const roundTheBier={eye:[62.3,97.0,5.7],look:[66.8,92.6,4.9],fov:42,put:[.66,.30],to:{eye:[62.9,97.2,5.6],look:[66.8,92.6,4.9],fov:40},over:9};
const hisRoad={eye:[30.2,92.8,16.0],look:[33.0,88.9,14.2],fov:50,put:[.62,.36],to:{eye:[30.2,92.8,16.4],look:[33.0,88.9,14.2],fov:52},over:7};
const setDown={eye:[45.8,23.0,4.6],look:[47.0,11,3.0],fov:42,to:{eye:[45.9,21.6,4.3],look:[47.0,11,3.1],fov:40},over:7};
const twoMet={eye:[44.4,17.4,3.9],look:[43.9,12.2,3.7],fov:38,put:[.66,.27],to:{eye:[44.3,17.1,3.9],look:[43.9,12.2,3.7],fov:36},over:10};
const herFather={eye:[50.9,15.7,3.8],look:[48.7,12.3,3.55],fov:36,put:[.66,.27],to:{eye:[50.8,15.5,3.8],look:[48.7,12.3,3.55],fov:34},over:9};
const acrossBier={eye:[46.6,19.6,4.0],look:[46.9,12.3,3.55],fov:38,put:[.67,.27],to:{eye:[46.6,19.2,4.0],look:[46.9,12.3,3.55],fov:37},over:10};
const tooLate={eye:[47.0,14.7,3.85],look:[44.75,12.9,3.8],fov:30,put:[.64,.27],to:{eye:[46.9,14.6,3.85],look:[44.75,12.9,3.8],fov:28},over:8};
const stillness={eye:[46.95,20.6,4.2],look:[46.95,11,3.4],fov:38,to:{eye:[46.95,21.6,4.5],look:[46.95,10,3.6],fov:40},over:8};
const goingDown={eye:[42.6,15.4,5.2],look:[47.2,6.4,3.1],fov:46,put:[.54,.52],to:{eye:[42.8,14.8,5.6],look:[47.4,4.2,3.2],fov:43},over:8};
// Chapter 3: the bend of the river in low sun, a supper nobody came back to,
// and a swordsman on the lane who has met too many that only walked like men.
const emptyFerry={eye:[6.4,31.9,12.6],look:[40,57,1.8],fov:50,to:{eye:[7.4,32.6,12.2],look:[42,57.6,1.6],fov:47},over:7};
const warmTable={eye:[50.9,43.8,5.95],look:[48.6,56,2.6],fov:52,to:{eye:[50.6,44.3,5.8],look:[48.2,57,2.7],fov:48},over:7};
const swordOut={eye:[12.8,36.1,10.55],look:[17.4,38.2,9.5],fov:36,put:[.64,.29],to:{eye:[13.0,36.2,10.5],look:[17.4,38.2,9.5],fov:34},over:8};
const livingMen={eye:[15.3,37.7,10.7],look:[10.6,35.3,11.0],fov:40,put:[.66,.29],to:{eye:[15.1,37.6,10.7],look:[10.6,35.3,11.0],fov:38},over:9};
const hisSword={eye:[14.2,35.8,10.4],look:[17.4,38.2,9.55],fov:32,put:[.66,.28],to:{eye:[14.3,35.9,10.4],look:[17.4,38.2,9.55],fov:31},over:9};
const herErrand={eye:[14.0,36.7,10.65],look:[11.2,34.4,11.05],fov:32,put:[.66,.28],to:{eye:[13.9,36.6,10.65],look:[11.2,34.4,11.05],fov:31},over:9};
const upTheBank={eye:[13.3,35.9,10.4],look:[52,43.5,4.9],fov:46,put:[.50,.33],to:{eye:[13.5,36.0,10.3],look:[54,43.0,5.0],fov:43},over:10};
const hisCircle={eye:[12.7,38.6,10.6],look:[10.0,36.2,11.1],fov:34,put:[.66,.28],to:{eye:[12.6,38.5,10.6],look:[10.0,36.2,11.1],fov:33},over:9};
const theyStare={eye:[21.2,45.6,8.4],look:[30.4,57.4,2.4],fov:20,put:[.60,.30],to:{eye:[21.4,45.9,8.3],look:[30.4,57.4,2.4],fov:15},over:14};
const outOfTheWater={eye:[51.8,67.4,1.35],look:[47.2,62.4,3.5],fov:46,to:{eye:[51.4,67.2,1.3],look:[47.2,61.6,3.7],fov:44},over:6};
const hisLedger={pair:[A('$actor'),ledger],toward:{site:[60.4,38.8]},eye:[-.75,3.3,2.25],look:[-.35,0,1.3],fov:38,put:[.63,.29],to:{eye:[-.5,3.1,2.2],look:[-.35,0,1.3],fov:36},over:9};
const redCord={eye:[63.2,43.1,5.85],look:[60.2,40.6,6.7],fov:42,put:[.60,.27],to:{eye:[63.0,42.9,5.85],look:[60.2,40.6,6.7],fov:39},over:10};
const redRiver={eye:[57.2,42.4,7.5],look:[20,64,.6],fov:42,to:{eye:[56.6,42.8,7.2],look:[19,64,.8],fov:39},over:7};
const sameInn={eye:[49.7,49.0,6.0],look:[47.6,46.9,5.95],fov:32,put:[.66,.28],to:{eye:[49.6,48.9,6.0],look:[47.6,46.9,5.95],fov:31},over:9};
const theirWarden={eye:[46.7,45.4,6.0],look:[49.3,44.9,6.1],fov:33,put:[.66,.28],to:{eye:[46.8,45.4,6.0],look:[49.3,44.9,6.1],fov:32},over:10};
const emptyRoom={eye:[47.7,47.5,6.0],look:[45.7,45.6,5.95],fov:34,put:[.66,.28],to:{eye:[47.6,47.4,6.0],look:[45.7,45.6,5.95],fov:33},over:9};
const untilMorning={eye:[45.4,49.2,6.3],look:[48.6,45.9,5.7],fov:42,put:[.60,.32],to:{eye:[45.6,49.0,6.3],look:[49.4,45.6,5.7],fov:40},over:8};
const lightOnTheRoad={eye:[50.4,50.2,6.9],look:[70.5,42.0,7.0],fov:36,to:{eye:[50.0,50.4,7.2],look:[71.5,41.6,7.3],fov:35},over:7};
const pass={anchor:gate,eye:[1,18,3.5],look:[0,-2,3.4],fov:61};
const cascade={anchor:P('shoreShot'),eye:[29,33,38.3],look:[-20,-55,22.3],fov:71};
const emptyYard={anchor:P('bier'),eye:[-2,13,2.5],look:[0,0,1.4],fov:55};
const courtyard={anchor:P('ritual'),eye:[-7,43,10],look:[2,-8,8.2],fov:61};
const knot={anchor:P('sodan'),eye:[-1.33,4.74,1.27],look:[.1,-.15,.6],fov:48};

const rescue=(id,place,gesture,towards)=>({stage:7,source:`interaction.rescue.${place}`,
  story:[`rescue-resident-${id}`],beats:[
    {at:0,shot:shot([A(`resident-${id}`),A('$actor')],1.27,{near:6}),
      acts:[act(A('$actor'),A(`resident-${id}`),'reach',.55),act(A(`resident-${id}`),A('$actor'),'recover')],gate:1.45},
    {at:1,acts:[act(A(`resident-${id}`),towards,gesture)],gate:.85}
  ]});

// 04-2 uses the same roofs for pointing, framing and the visible thread.
// The CTE village and the legacy field have different placement IDs.
export function villageThreadRoofs(map){
  return map.meta?.cte?['stage-4-prop-3','stage-4-prop-4']:['hut-90','hut-91'];
}

export const act1Cutscenes={
  '01-1':{stage:1,source:'1.events.cart',reinforcement:true,when:(b,_,meta)=>!!meta.reinforcementIds?.length,beats:[
    {at:-1,shot:shot([P('cart'),hero],.94,{near:14})},
    {at:0,shot:shot([P('cart'),hero],.94,{near:14}),acts:[act(hero,P('cart-wave'),'guard')],
      after:.85,next:shot([A('$reinforcement'),P('cart-wave')],.95,{cut:true,near:17}),gate:2.65}
  ]},
  '01-5':{stage:1,source:'1.events.more',beats:[
    {at:-1,shot:shot([P('more'),hero],.95,{view:underBirds})},
    {at:0,shot:shot([P('more'),hero],.95,{view:underBirds}),acts:[act(hero,P('lamp-falls'),'guard')],gate:.9}
  ]},
  '01-2':{stage:1,source:'1.events.witness',beats:[
    {at:-1,shot:shot([witness,hero],1.03,{near:6,view:twoOfThem})},
    {at:0,shot:shot([witness,hero],1.17,{near:6,view:twoOfThem}),acts:[act(witness,hero,'beckon',.68),act(hero,witness,'bowLow')],gate:1.5},
    {at:2,shot:shot([witness,hero],1.17,{near:6,view:heTells}),acts:[act(witness,hero,'testify')]},
    {at:3,shot:shot([hero,witness],1.17,{near:6,view:heHears})},
    {at:4,shot:shot([witness,hero],1.17,{near:6,view:heTells})},
    {at:5,shot:shot([hero,witness],1.17,{near:6,view:twoOfThem}),acts:[act(witness,ridge,'point')],gate:.85},
    {at:6,shot:shot([ridge],.95,{cut:true,view:bellAbove}),sound:'sodanBell'},
    {at:7,shot:shot([hero,witness],1.12,{cut:true,near:7,view:heHears})},
    {at:8,shot:shot([witness,hero],1.12,{cut:true,near:7,view:heTells}),acts:[act(witness,exit,'point')],gate:.6},
    {at:9,shot:shot([hero,witness],1.10,{near:7,view:twoOfThem}),acts:[act(hero,P('start'),'point')],gate:.7},
    {at:10,acts:[act(witness,P('start'),'resolve')],gate:.7}
  ]},
  '01-3':{stage:1,source:'1.events.ridge',beats:[
    {at:-1,shot:shot([ridge],.95,{view:underTree})},
    {at:0,shot:shot([ridge],.95,{view:underTree}),acts:[act(hero,P('lamp-crest'),'guard')],gate:1.6}
  ]},
  '01-4':{stage:1,source:'1.outro',when:b=>b.phase==='won',beats:[
    {at:-1,shot:shot([exit],.95,{view:lampRoad})},
    {at:0,shot:shot([exit],.95,{view:lampRoad}),gate:1.2},
    {at:2,shot:shot([exit],.95,{view:overPass}),gate:1.2}
  ]},
  '02-1':{stage:2,source:'2.story',story:['act1-v6:entry-2'],beats:[
    {at:0,shot:shot([hero,bier],1,{cut:true,view:overMist})},
    {at:1,shot:shot([bier],1,{cut:true,view:banners})},
    {at:2,shot:shot([hero,bier],1,{cut:true,view:atTheEdge}),acts:[act(hero,bier,'guard')],gate:.9},
    {at:3,shot:shot([damheo,hero],1,{cut:true,view:fromTheRoad}),acts:[act(damheo,hero,'beckon')],gate:1},
    {at:4,shot:shot([damheo,P('rightBasin')],1,{cut:true,view:toWillowBridge}),acts:[act(damheo,P('rightBasin'),'point')],gate:.7},
    {at:5,shot:shot([hero],1,{cut:true,view:hisName}),acts:[act(hero,bier,'resolve')]},
    {foley:'staff',at:6,shot:shot([bier,damheo],1,{cut:true,view:roundTheBier}),acts:[act(damheo,hero,'staffSet'),act(yeonsil,bier,'bowHead',0,{hold:true})]},
    {at:7,shot:shot([hero,bier],1,{cut:true,view:hisRoad}),acts:[act(hero,P('rightBasin'),'guard')],gate:.8}
  ]},
  '02-2':{stage:2,source:'2.outro',extra:['chapter.2.outro.hongman-name'],when:b=>b.phase==='won',beats:[
    {at:0,shot:shot([bier],1,{cut:true,view:setDown}),acts:[act(yeonsil,bier,'bowHead',0,{hold:true}),act(A('ally-baeksan'),bier,'exhausted',0,{hold:true})]},
    {at:1,shot:shot([damheo,hero],1,{cut:true,view:twoMet}),acts:[act(damheo,hero,'staffSet'),act(hero,damheo,'bowLow')],gate:.9},
    {at:5,acts:[act(damheo,bier,'resolve')]},
    {at:6,shot:shot([yeonsil,bier],1,{cut:true,view:herFather}),acts:[act(yeonsil,bier,'bowHead',0,{hold:true}),act(hero,yeonsil,undefined)],gate:1.6},
    {at:7,shot:shot([hero,bier],1,{cut:true,view:acrossBier}),acts:[act(hero,yeonsil,'bowLow')]},
    {at:8,acts:[act(yeonsil,hero,'testify')],gate:.8},
    {at:9,shot:shot([hero,bier],1,{cut:true,view:tooLate}),acts:[act(hero,bier,undefined)],gate:1.1},
    {at:10,shot:shot([hero,bier],1,{cut:true,view:stillness}),acts:[act(hero,bier,'bowHead',0,{hold:true})]},
    {at:11,shot:shot([yeonsil,hero],1,{cut:true,view:acrossBier}),acts:[act(yeonsil,hero,undefined)]},
    {at:12,acts:[act(hero,yeonsil,'testify')]},
    {at:13,shot:shot([yeonsil,hero],1,{cut:true,view:herFather}),acts:[act(yeonsil,exit,'point')]},
    {at:16,shot:shot([hero,yeonsil],1,{cut:true,view:acrossBier}),acts:[act(hero,yeonsil,'bowLow')],gate:.8},
    {at:17,shot:shot([damheo,hero],1,{cut:true,view:twoMet}),acts:[act(damheo,hero,'staffSet'),act(hero,damheo,undefined)],gate:.85},
    {at:19,acts:[act(damheo,P('sniper-seen'),'point')]},
    {at:20,acts:[act(hero,damheo,'bowLow')]},
    {at:21,shot:shot([exit],1,{cut:true,view:goingDown}),acts:[act(yeonsil,hero,'bowLow')]}
  ]},
  '03-1':{stage:3,source:'3.story',beats:[
    {at:0,shot:shot([hero,P('ferry')],1,{cut:true,view:emptyFerry}),acts:[act(hwigyeom,hero,'guard',0,{hold:true})]},
    {at:1,shot:shot([P('ferry')],1,{cut:true,view:warmTable})},
    {at:2,shot:shot([hwigyeom,hero],1,{cut:true,view:swordOut}),acts:[act(hwigyeom,hero,'guard',.3,{hold:true}),act(hero,hwigyeom,undefined)],gate:.8},
    {at:3,shot:shot([mage,hwigyeom],1,{cut:true,view:livingMen}),acts:[act(mage,hwigyeom,'staffSet')]},
    {at:4,shot:shot([hwigyeom,hero],1,{cut:true,view:hisSword}),acts:[act(hwigyeom,hero,'release')],gate:.8},
    {at:5,shot:shot([hero,hwigyeom],1,{cut:true,view:herErrand}),acts:[act(hero,hwigyeom,'bowLow')],gate:.7},
    {at:6,shot:shot([hwigyeom,ledger],1,{cut:true,view:upTheBank}),acts:[act(hwigyeom,ledger,'point')],gate:.8},
    {at:7,shot:shot([mage,hwigyeom],1,{cut:true,view:hisCircle}),acts:[act(mage,hwigyeom,'staffSet')]},
    {at:8,shot:shot([P('south-bank')],1,{cut:true,view:theyStare})},
    {at:10,shot:shot([A('midboss-stage3')],1,{cut:true,view:outOfTheWater})}
  ]},
  '03-2':{stage:3,source:'interaction.ledger',related:{'3.events.transfer':20},beats:[
    {foley:'page',at:0,shot:shot([ledger,A('$actor')],1.23,{near:8,view:hisLedger}),acts:[act(A('$actor'),ledger,'inspect',.64)],gate:1.6},
    {at:1,acts:[act(hero,ledger,'bowLow')]},
    {at:20,shot:shot([ledger],1.03,{near:14,cut:true,view:redCord}),acts:[act(hero,{site:[60.6,40]}),act(mage,{site:[60.6,40]})],gate:1.25}
  ]},
  '03-3':{stage:3,source:'3.outro',when:b=>b.phase==='won',beats:[
    {at:0,shot:shot([P('ferry')],1,{cut:true,view:redRiver})},
    {at:1,shot:shot([hero,hwigyeom],1,{cut:true,view:sameInn}),acts:[act(hero,hwigyeom,'testify')]},
    {at:2,shot:shot([hwigyeom,hero],1,{cut:true,view:theirWarden}),acts:[act(hwigyeom,hero,'testify')],gate:.7},
    {at:3,shot:shot([mage,ledger],1,{cut:true,view:emptyRoom}),acts:[act(mage,ledger,'point')]},
    {at:4,shot:shot([hero,hwigyeom],1,{cut:true,view:untilMorning}),acts:[act(hero,hwigyeom,'bowLow')],gate:.7},
    {at:5,shot:shot([P('cargo')],1,{cut:true,view:lightOnTheRoad})}
  ]},
  '04-1':{stage:4,source:'4.story',beats:[
    {at:0,shot:shot([gate,hwigyeom,P('cartChoke')],.96,{near:18,view:pass}),acts:[act(hwigyeom,P('cartChoke'),'guard',.75)],gate:1.2},
    {at:2,acts:[act(hwigyeom,gate,'point')]},
    {at:3,shot:shot([chunrye,gate],1.10,{near:11,cut:true,track:true}),acts:[act(chunrye,gate,'beckon')],gate:1.05},
    {at:5,shot:shot([mage,hero,gate],1,{near:13,cut:true}),acts:[act(mage,gate,'staffSet')]}
  ]},
  '04-2':{stage:4,source:'4.outro',when:b=>b.phase==='won',beats:[
    {at:0,shot:shot([gate,hwigyeom],1.05,{near:14}),acts:[act(hwigyeom,gate,'resolve',.65)],gate:.85},
    {at:1,shot:shot([P('villageThread'),chunrye,gate],1.05,{near:14}),acts:[act(chunrye,P('villageThread'),'point')],gate:1.0},
    {at:3,shot:shot([exit],.91,{cut:true}),acts:[act(hero,exit,'resolve')]}
  ]},
  '05-1':{stage:5,source:'5.story',story:['act1-v6:entry-5'],beats:[
    {at:0,shot:shot([P('waterfallFoot'),P('shotGap'),P('basin')],.78,{near:19,view:cascade}),acts:[act(hero,cleat,'guard')],gate:1.15},
    {at:3,shot:shot([ritual,P('ritualWest'),P('ritualEast')],.89,{near:18,cut:true}),acts:[act(mage,ritual,'point')]},
    {at:5,shot:shot([P('shoreShot'),P('upperShot')],.85,{near:18,cut:true}),acts:[act(hero,P('shoreShot'),'resolve')]}
  ]},
  '05-2':{stage:5,source:'interaction.ritual.currentWaterfall',beats:[
    {at:0,shot:shot([ritual],1.02),acts:[act(mage,P('shotGap'),'staffSet')],after:1.2,next:shot([window,cleat,P('waterfallFoot')],1.10,{near:10,cut:true,focusHeight:true}),gate:2.35},
    {at:1,shot:shot([window,cleat,P('waterfallFoot')],1.10,{near:10,cut:true,focusHeight:true}),acts:[act(hero,cleat,'resolve')],gate:1.3}
  ]},
  '05-3':{stage:5,source:'5.events.bell',when:b=>!!b.units.find(u=>u.id==='cliff-cleat')?.dead||
    !!globalThis.HonroQuestTargets?.records(b).find(t=>t.id==='cliff-cleat')?.broken,beats:[
    {at:0,shot:shot([window,P('waterfallFoot')],1.20,{near:8,focusHeight:true,cut:true}),acts:[act(hero,cleat,'resolve')],sound:'sodanBell',gate:2.5}
  ]},
  '06-1':{stage:6,source:'6.story',beats:[
    {at:0,shot:shot([P('westDeck'),P('midDeck'),P('pillarNest')],.79,{near:22}),acts:[act(knight,stretcher,'point')],gate:1},
    {foley:'rope',at:2,shot:shot([stretcher,A('ally-ropeguard'),P('rescue')],.97,{near:14,cut:true}),acts:[act(A('ally-ropeguard'),stretcher,'inspect',.54)]},
    {at:5,shot:shot([P('westHead'),hero,knight],.9,{near:16,cut:true}),acts:[act(hero,P('westDeck'),'guard')]}
  ]},
  '06-2':{stage:6,source:'6.outro',when:b=>b.phase==='won',beats:[
    {at:0,shot:shot([stretcher,knight,exit],1.06,{near:10}),acts:[act(knight,stretcher,'inspect',.64)],gate:1.2},
    {at:2,shot:shot([exit,stretcher],.92,{near:14}),acts:[act(knight,exit,'point')]},
    {at:4,shot:shot([hero,mage],1.03,{near:10,cut:true}),acts:[act(mage,hero,'staffSet'),act(hero,exit,'bowLow')]}
  ]},
  '07-1':rescue(1,'덕수','recover',A('$actor')),
  '07-2':rescue(2,'월이','point',P('turn1')),
  '07-3':rescue(3,'칠복','resolve',A('$actor')),
  '08-1':{stage:8,source:'8.story',beats:[
    {at:0,shot:shot([boss,P('knotWest'),P('knotEast')],.86,{near:22,view:emptyYard}),acts:[act(hero,boss,'guard')],gate:1},
    {foley:'staff',at:3,acts:[act(mage,boss,'staffSet')]},
    {at:4,shot:shot([P('knotWest'),P('knotEast')],.95,{cut:true}),acts:[act(knight,P('knotWest'),'point')]}
  ]},
  '08-M':{stage:8,staging:'stage8-bier-courtyard-v1',beats:[
    {at:-1,shot:shot([boss,P('courtyard')],.82,{track:true,near:24})},
    {at:0,shot:shot([boss,P('courtyard')],.82,{track:true,near:24}),gate:1.15},
    {at:1,shot:shot([boss,P('courtyard')],.93,{near:15}),gate:.8}
  ]},
  '08-2':{stage:8,source:'8.outro',when:b=>b.phase==='won',beats:[
    {at:0,shot:shot([{...boss,remains:true},P('courtyard')],.88,{near:18}),acts:[act(hero,boss,'bowLow')],gate:1},
    {at:2,shot:shot([knight,exit],.9,{near:14,cut:true}),acts:[act(knight,exit,'resolve'),act(mage,exit,'staffSet')]}
  ]},
  '09-1':{stage:9,source:'9.sodan-first-receiver',extra:Array.from({length:6},(_,i)=>`sodan-first-receiver.turn-${i}`),staging:'act1-sodan-first-receiver-v1',beats:[
    {at:-4,shot:shot([M('$trigger')],1.01)},
    {at:-3,shot:shot([sodan,P('sodan')],1.04,{cut:true,track:true}),gate:.6},
    {at:-2,shot:shot([sodan,P('sodan')],1.04,{track:true})},
    {at:-1,acts:[act(sodan,M('$trigger'),'brace')],gate:.85},
    {at:0,shot:shot([sodan,P('sodan')],1.17,{near:8,view:knot}),acts:[act(sodan,M('$trigger'),'brace')],gate:.85},
    {at:3,acts:[act(sodan,M('$trigger'),'recover')]}
  ]},
  '09-2':{stage:9,source:'9.outro',staging:'act1-sodan-upper-yard-departure-v1',when:b=>b.phase==='won',beats:[
    {at:-1,shot:shot([sodan,west,east],.85,{near:25})},
    {at:0,shot:shot([sodan,west,east],.84,{near:28}),acts:[act(mage,sodan,'staffSet')]},
    {at:1,shot:shot([sodan,P('sodan')],1.15,{near:11,view:knot}),acts:[act(sodan,west,'recover')],gate:1.15},
    {at:3,acts:[act(sodan,mage,'brace')]},
    {at:5,acts:[act(sodan,exit,'brace'),act(hero,sodan,'bowLow')]},
    {at:20,shot:shot([sodan,exit],.96,{near:17,track:true}),acts:[act(sodan,exit,'guard')]},
    {at:22,shot:shot([exit,sodan],.89,{near:14}),gate:.9}
  ]},
  '10-1':{stage:10,source:'10.story',distantDialogue:{pair:[hero,boss],through:3,anchor:P('ritual'),establish:courtyard},when:b=>!b.honroState.sodanCoop,beats:[
    {at:0,shot:shot([boss,west,east],.83,{near:28,view:courtyard}),acts:[act(hero,boss,'bowLow')],gate:1.0},
    {at:1,shot:shot([boss,P('ritual')],1.16),acts:[act(boss,hero,'brace')],gate:1.15},
    {at:4,acts:[act(mage,boss,'staffSet')]},
    {at:5,shot:shot([outer,P('outerEast')],.91,{near:12,cut:true}),acts:[act(knight,outer,'point')]}
  ]},
  '10-2a':{stage:10,source:'10.cooperation',when:b=>b.honroState.sodanBinding?.phase==='offering',beats:[
    {at:0,shot:shot([outer],1.05),acts:[act(boss,outer,'brace')],after:1.0,next:shot([boss,P('ritual')],1.21,{cut:true}),gate:1.6},
    {at:2,shot:shot([boss,west,east],.88,{near:28}),acts:[act(mage,west,'staffSet')]},
    {at:4,shot:shot([boss,P('ritual')],1.16),acts:[act(boss,mage,'recover')],gate:1.2}
  ]},
  '10-2b':{stage:10,source:'10.cooperationDefense',reinforcement:true,when:b=>b.honroState.sodanCoop&&b.honroState.sodanBreach?.units.length>0,beats:[
    {at:0,shot:shot([A('$breachEast'),P('eastHall')],.83,{near:18}),acts:[act(knight,P('eastHall'),'guard')],gate:1.45},
    {at:1,shot:shot([A('$breachWest'),P('westHall')],.84,{near:18,cut:true}),gate:1.10},
    {at:2,shot:shot([boss,P('ritual')],1.11,{cut:true}),acts:[act(boss,P('eastHall'),'brace')],gate:1.25},
    {at:4,shot:shot([boss,west,east],.85,{near:24}),acts:[act(hero,P('eastHall'),'guard'),act(mage,boss,'staffSet')]}
  ]},
  '10-3a':{stage:10,source:'stage10-east-gate-retreat',when:b=>b.honroState.coopHold>=6&&b.honroState.sodanWithdrawal?.phase==='escape',beats:[
    {at:0,shot:shot([boss,P('ritual')],1.16),acts:[act(boss,exit,'release')],gate:1.55},
    {at:1,shot:shot([exit,P('eastHall')],.9,{near:18,cut:true}),acts:[act(knight,exit,'point')],gate:1.4}
  ]},
  '10-3b':{stage:10,source:'10.outro',when:b=>b.phase==='won'&&b.honroState.sodanWithdrawal?.phase==='safe',beats:[
    {at:-1,shot:shot([P('$gate'),exit],.88,{near:16,cut:true})},
    {at:0,shot:shot([boss,hero,P('$gate')],1.08,{near:13}),acts:[act(boss,P('$gate'),'resolve')],gate:.85},
    {at:3,shot:shot([boss,hero],1.2,{near:7}),acts:[act(boss,hero,'exhausted'),act(knight,P('$gate'),'guard')],gate:1.25},
    {at:5,acts:[act(hero,boss,'bowLow'),act(boss,hero,'bowHead')]},
    {at:9,shot:shot([P('$gate'),P('eastHall')],.88,{near:17,cut:true}),acts:[act(knight,P('eastHall'),'point')]},
    {at:13,shot:shot([boss,hero,mage],1.17,{near:9,cut:true}),acts:[act(boss,hero,'recover')]},
    {at:15,acts:[act(boss,hero,'exhausted')],gate:1.6}
  ]}
};
