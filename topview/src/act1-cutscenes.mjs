// Only presentation is authored here. The story reader, event and mission
// owners still decide which rows exist and when they may be consumed.
const A=id=>({actor:id}), M=id=>({marker:id}), P=id=>({anchor:id});
const hero=A('p-archer'), mage=A('p-mage'), knight=A('p-knight');
const witness=A('npc-woodcutter'), bier=A('objective'), yeonsil=A('npc-yeonsil');
const damheo=A('npc-damheo'), hwigyeom=A('npc-hwigyeom'), chunrye=A('npc-chunrye');
const boss=A('boss'), sodan=A('npc-sodan'), exit=P('exit'), west=M('receiver-west'), east=M('receiver-east');
const gate=P('gate'), ledger=P('ledger'), stretcher=A('objective'), outer=P('sodan-binding');
const ridge=P('ridge'), ritual=M('receiver-5'), cleat=A('cliff-cleat'), window=P('$window');
const act=(actor,towards,pose,step=0)=>({actor,towards,pose,step});
const shot=(at,zoom,options={})=>({at,zoom,...options});
// Anchor each opening view to its actual ground. Keep the subject above
// the reader and leave subsequent actor and interaction shots in charge.
// Chapter 1: the lord under the sacred tree, then the land beyond the pass.
const underTree={anchor:P('ridge'),eye:[-11.6,2.8,2.3],look:[-14.1,-8.9,2.2],fov:54,
  to:{eye:[-13.5,.8,2.15],look:[-15.4,-11.05,2.05],fov:57},over:7};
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
    {at:0,shot:shot([bier,P('procession')],.90,{near:18}),acts:[act(hero,bier,'guard')],gate:.9},
    {at:1,shot:shot([bier,damheo,P('procession')],.92,{near:18}),acts:[act(damheo,hero,'point')],gate:1},
    {at:3,shot:shot([P('safeDescentUpper'),P('safeDescentLower')],.89,{cut:true})},
    {foley:'staff',at:4,shot:shot([bier,P('procession')],.91,{near:18,cut:true}),acts:[act(damheo,P('exit'),'staffSet')]}
  ]},
  '02-2':{stage:2,source:'2.outro',extra:['chapter.2.outro.hongman-name'],when:b=>b.phase==='won',beats:[
    {at:0,shot:shot([bier,yeonsil,damheo,A('ally-bokman'),A('ally-baeksan')],1.04,{near:7}),acts:[act(damheo,bier,'staffSet'),act(A('ally-bokman'),bier,'inspect'),act(A('ally-baeksan'),bier,'guard')],gate:.9},
    {at:5,shot:shot([yeonsil,bier],1.27),acts:[act(yeonsil,bier,'bowHead',.45)],gate:2.2},
    {at:8,shot:shot([hero,bier],1.24,{near:6,cut:true}),acts:[act(hero,bier,'bowLow')],gate:1.15},
    {at:10,shot:shot([yeonsil,bier,damheo],1.14,{near:7,cut:true}),acts:[act(yeonsil,bier,'testify')]},
    {at:16,acts:[act(damheo,P('exit'),'staffSet')],gate:.85}
  ]},
  '03-1':{stage:3,source:'3.story',beats:[
    {at:-1,shot:shot([hwigyeom,P('pier')],1.04,{near:12,track:true})},
    {at:0,shot:shot([hwigyeom,A('midboss-stage3'),P('ferry')],.85,{near:18}),acts:[act(hwigyeom,A('midboss-stage3'),'guard')],gate:1.05},
    {at:1,shot:shot([hero,mage],1.02,{near:11,cut:true}),acts:[act(hero,hwigyeom,'bowLow'),act(mage,P('ferry'),'guard')]},
    {at:3,shot:shot([ledger,P('roof')],.89,{near:17,cut:true}),acts:[act(hwigyeom,ledger,'point')]}
  ]},
  '03-2':{stage:3,source:'interaction.ledger',related:{'3.events.transfer':20},beats:[
    {foley:'page',at:0,shot:shot([ledger,A('$actor')],1.23,{near:8}),acts:[act(A('$actor'),ledger,'inspect',.64)],gate:1.6},
    {at:1,acts:[act(hero,ledger,'bowLow')]},
    {at:20,shot:shot([ledger,P('roof')],1.03,{near:14}),acts:[act(hero,ledger,'point'),act(mage,ledger,'inspect')],gate:1.25}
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
