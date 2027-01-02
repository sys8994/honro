// Only presentation is authored here. The story reader, event and mission
// owners still decide which rows exist and when they may be consumed.
const A=id=>({actor:id}), M=id=>({marker:id}), P=id=>({anchor:id});
const hero=A('p-archer'), mage=A('p-mage'), knight=A('p-knight');
const witness=A('npc-woodcutter'), bier=A('objective'), yeonsil=A('npc-yeonsil');
const damheo=A('npc-damheo'), hwigyeom=A('npc-hwigyeom'), chunrye=A('npc-chunrye');
const boss=A('boss'), sodan=A('npc-sodan'), exit=P('exit'), west=M('receiver-west'), east=M('receiver-east');
const gate=P('gate'), ledger=P('ledger'), stretcher=A('objective'), porter=A('ally-ropeguard'), outer=P('sodan-binding');
const ridge=P('ridge'), ritual=M('receiver-5'), cleat=A('cliff-cleat'), window=P('$window');
const doorway={site:[84.17,59.04]}; // the kitchen of the one lit house in 돌당골
// `more`: {clip,rest,loop} for the whole body (`rest` sinks into a crouch, with
// `seated` onto an edge of that height), `hold` keeps it over the next lines.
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
// 04 · the gate between the two rocks, and the eight who come out of it
const upTheRoad={eye:[45.0,67.4,7.9],look:[51.4,37,12.4],fov:40,to:{eye:[45.7,65.0,8.3],look:[51.6,36,12.5],fov:38},over:7};
const allNight={eye:[49.6,49.9,9.75],look:[51.2,45.8,10.0],fov:34,put:[.66,.29],to:{eye:[49.65,49.8,9.75],look:[51.2,45.8,10.0],fov:33},over:9};
const inTheLane={eye:[48.8,52.8,9.8],look:[51.9,27,11.0],fov:32,put:[.44,.36],to:{eye:[49.0,52.4,9.8],look:[51.9,27,11.0],fov:30},over:8};
const eightLeft={eye:[51.0,38.8,10.35],look:[54.0,32.9,10.75],fov:32,put:[.66,.28],to:{eye:[51.1,38.6,10.35],look:[54.0,32.9,10.75],fov:31},over:9};
const creekBed={eye:[45.6,41.0,12.4],look:[31,42,5.4],fov:46,to:{eye:[45.4,40.4,12.4],look:[23,31,7.0],fov:42},over:8};
const theirEyes={eye:[52.2,36.6,10.4],look:[54.0,32.9,10.78],fov:28,put:[.64,.28],to:{eye:[52.3,36.4,10.4],look:[54.0,32.9,10.78],fov:27},over:9};
const doNotStrike={eye:[49.4,49.0,9.5],look:[48.0,52.0,9.35],fov:34,put:[.66,.28],to:{eye:[49.3,49.1,9.5],look:[48.0,52.0,9.35],fov:33},over:9};
const onTheDeck={rest:.8,seated:true,hold:true};
const farFire={eye:[53.2,45.6,11.6],look:[56.6,68.6,6.9],fov:34,put:[.60,.40],to:{eye:[53.3,46.4,11.4],look:[56.6,68.6,6.9],fov:32},over:8};
const roundTheFire={eye:[58.6,77.0,9.0],look:[55.0,52,10.6],fov:44,to:{eye:[58.3,76.2,8.8],look:[55.0,52,10.7],fov:42},over:7};
const allEight={eye:[53.0,68.0,8.15],look:[58.2,72.4,7.9],fov:34,put:[.64,.27],to:{eye:[53.1,68.1,8.15],look:[58.2,72.4,7.9],fov:33},over:9};
const stillMissing={eye:[57.6,65.9,8.0],look:[54.4,65.2,7.85],fov:36,put:[.66,.28],to:{eye:[57.4,65.9,8.0],look:[52.6,64.8,7.6],fov:34},over:8};
const besideHim={eye:[62.0,65.4,7.95],look:[59.8,67.6,7.45],fov:32,put:[.62,.31],to:{eye:[61.8,65.6,7.9],look:[59.8,67.6,7.45],fov:31},over:9};
const heRemembers={eye:[61.7,65.3,7.75],look:[60.4,67.9,7.45],fov:30,put:[.56,.31],to:{eye:[61.6,65.5,7.75],look:[60.4,67.9,7.45],fov:29},over:11};
const theSameGate={eye:[60.9,71.9,8.5],look:[58.6,60,8.1],fov:38,to:{eye:[60.7,71.5,8.5],look:[57.9,56,8.9],fov:35},over:6};
const herOwnEaves={eye:[59.6,45.0,9.75],look:[61.9,42.3,10.1],fov:38,put:[.64,.36],to:{eye:[59.7,44.9,9.75],look:[61.9,42.3,10.1],fov:37},over:9};
const drawnTight={eye:[60.6,43.0,9.95],look:[59.4,39.4,11.1],fov:42,to:{eye:[60.3,42.7,9.95],look:[53.6,27.4,14.2],fov:40},over:4.0};
const towardTheFall={eye:[55.8,39.5,9.8],look:[57.4,42.4,10.15],fov:32,put:[.64,.28],to:{eye:[55.9,39.6,9.8],look:[57.4,42.4,10.15],fov:31},over:9};
const sameLine={eye:[59.7,41.7,10.0],look:[61.9,42.3,10.05],fov:34,put:[.66,.28],to:{eye:[59.8,41.7,10.0],look:[61.9,42.3,10.05],fov:33},over:9};
const beforeItGives={eye:[60.0,41.7,9.95],look:[58.7,43.6,10.0],fov:36,put:[.64,.28],to:{eye:[59.9,41.8,9.95],look:[58.7,43.6,10.0],fov:35},over:9};
const warmHere={eye:[59.5,69.0,7.35],look:[56.5,67.95,6.9],fov:33,put:[.55,.35],to:{eye:[59.3,69.0,7.3],look:[56.5,67.95,6.9],fov:31},over:7};
const inByTheGate={eye:[50.7,45.4,9.9],look:[52.2,27,12.4],fov:40,to:{eye:[50.8,44.6,9.9],look:[52.2,27,12.6],fov:38},over:7};
// 05 · up the gorge by the line, past the rock that hides the water, and what lay drying beside it
const upTheGorge={eye:[12.4,85.2,4.7],look:[28,62,4.6],fov:44,to:{eye:[12.9,83.6,4.6],look:[29,62,4.5],fov:42},over:7};
const hiddenWater={eye:[18.0,68.4,4.0],look:[15.6,70.4,4.0],fov:32,put:[.66,.28],to:{eye:[17.9,68.5,4.0],look:[15.6,70.4,4.0],fov:31},over:8};
const overhead={eye:[18.9,70.2,3.0],look:[17.4,72.6,4.05],fov:40,put:[.64,.36],to:{eye:[18.8,70.3,3.0],look:[17.4,72.6,4.05],fov:38},over:9};
const atTheStream={eye:[27.6,63.8,5.4],look:[39.4,69.4,1.5],fov:34,to:{eye:[28.6,64.2,5.2],look:[39.8,69.2,1.5],fov:30},over:9};
const byHand={eye:[14.2,75.2,4.3],look:[17.0,71.6,3.85],fov:36,put:[.60,.30],to:{eye:[14.3,75.0,4.3],look:[17.0,71.6,3.85],fov:35},over:9};
const cannotHear={eye:[17.6,70.9,4.0],look:[15.6,70.4,4.0],fov:28,put:[.64,.29]};
const pastTheRock={eye:[44.6,67.0,3.3],look:[60,40,5.0],fov:44,to:{eye:[52.4,62.4,4.2],look:[59.8,37,7.4],fov:50},over:5.0};
const theirBacks={eye:[51.2,62.2,3.5],look:[56.2,50.6,2.3],fov:32,to:{eye:[51.8,61.2,3.4],look:[56.4,50.2,2.4],fov:30},over:8};
const intoTheWater={eye:[53.4,60.8,3.7],look:[57.4,36.6,7.0],fov:36,to:{eye:[53.8,60.0,3.7],look:[57.5,36.4,7.2],fov:33},over:9};
const theSeal={eye:[50.8,59.6,3.7],look:[54.2,55.0,1.5],fov:36,put:[.62,.34],to:{eye:[51.2,59.4,3.8],look:[54.2,55.0,1.5],fov:33},over:9};
const farShore={eye:[50.4,65.6,4.5],look:[76,60.6,1.8],fov:44,put:[.60,.34],to:{eye:[50.8,65.4,4.6],look:[78,60.2,2.0],fov:41},over:9};
const theOther={eye:[66.4,51.4,4.4],look:[60.0,37.4,6.4],fov:40,to:{eye:[66.0,50.6,4.4],look:[60.0,37.2,6.5],fov:37},over:10};
const heardYou={anchor:hero,eye:[2.0,-1.5,1.72],look:[0,0,1.56],fov:32,put:[.64,.30],to:{eye:[1.9,-1.4,1.72],look:[0,0,1.56],fov:31},over:8};
const itParts={eye:[51.0,60.6,3.5],look:[57.4,40,5.4],fov:44,to:{eye:[51.3,60.1,3.5],look:[57.4,40,5.6],fov:42},over:5};
const whatWasBehind={eye:[66.6,49.4,4.8],look:[57.5,36.2,6.2],fov:32,to:{eye:[65.2,47.4,5.0],look:[57.5,36.2,6.3],fov:27},over:6};
const soHeavy={eye:[55.75,53.35,2.6],look:[54.05,55.35,2.66],fov:36,put:[.64,.29],to:{eye:[55.65,53.45,2.6],look:[54.05,55.35,2.66],fov:35},over:8};
const heldOpen={eye:[52.05,55.45,2.72],look:[53.98,55.4,2.64],fov:36,put:[.64,.29],to:{eye:[52.15,55.45,2.72],look:[53.98,55.4,2.64],fov:35},over:8};
const itGives={eye:[62.4,41.2,6.7],look:[58.1,36.3,5.9],fov:33,to:{eye:[63.0,41.9,6.7],look:[58.3,36.4,6.0],fov:35},over:4};
const drawsTighter={eye:[82.2,50.2,5.7],look:[70,43.2,6.35],fov:38,to:{eye:[82.0,50.0,5.7],look:[70,43.2,6.45],fov:35},over:7};
const afterTheWater={eye:[59.4,74.4,5.4],look:[60.4,52,4.4],fov:42,to:{eye:[59.6,73.9,5.2],look:[60.6,52,4.6],fov:41},over:5};
const byTheWater={eye:[60.9,65.6,1.75],look:[63.7,69.2,2.2],fov:36,to:{eye:[61.1,65.8,1.75],look:[63.7,69.2,2.2],fov:35},over:6};
const slackLine={eye:[67.0,69.3,2.85],look:[64.9,68.3,2.95],fov:34,put:[.66,.29],to:{eye:[66.9,69.2,2.85],look:[64.9,68.3,2.95],fov:33},over:9};
const tighterLine={eye:[60.9,71.0,2.75],look:[62.8,69.9,2.72],fov:36,put:[.66,.32],to:{eye:[61.0,70.9,2.75],look:[62.8,69.9,2.72],fov:35},over:9};
const elsewhere={eye:[66.4,67.4,2.8],look:[64.9,68.3,2.9],fov:31,put:[.64,.29],to:{eye:[66.3,67.5,2.8],look:[64.9,68.3,2.9],fov:30},over:10};
const smallBell={eye:[63.6,67.9,2.66],look:[62.63,69.99,2.76],fov:32,put:[.66,.30],to:{eye:[63.5,68.0,2.66],look:[62.63,69.99,2.76],fov:31},over:9};
const forgotten={eye:[63.5,69.4,2.75],look:[63.55,70.6,1.95],fov:30,to:{eye:[63.5,69.65,2.6],look:[63.55,70.6,1.95],fov:27},over:4};
const besideHer={eye:[65.0,69.7,2.6],look:[62.9,70.0,2.6],fov:34,put:[.62,.31],to:{eye:[64.9,69.7,2.6],look:[62.9,70.0,2.6],fov:33},over:9};
const toHer={eye:[62.05,71.25,3.0],look:[64.88,68.33,2.98],fov:34,put:[.66,.29],to:{eye:[62.2,71.1,3.0],look:[64.88,68.33,2.98],fov:33},over:9};
const alongTheLine={eye:[61.0,70.8,3.4],look:[84,59,4.6],fov:44,to:{eye:[61.3,70.6,3.4],look:[85,59,4.8],fov:41},over:9};
const downValley={eye:[88.0,63.8,4.9],look:[98,67.4,6.2],fov:46,to:{eye:[88.6,63.8,5.3],look:[99,67.6,6.2],fov:43},over:7};
// Chapter 7: harvest time and nobody in the fields. Three neighbours who asked
// to be tied, and one house where the rest are holding their breath.
const overTheTerraces={eye:[7.2,84.4,14.4],look:[36,45,12.6],fov:50,to:{eye:[8.8,82.0,13.8],look:[38,37,13.8],fov:47},over:8};
const leftLunch={eye:[35.4,66.5,8.5],look:[37.6,64.7,7.2],fov:42,put:[.60,.30],to:{eye:[35.7,66.3,8.4],look:[37.6,64.7,7.2],fov:39},over:8};
const oneChimney={eye:[66.4,73.2,11.4],look:[86,58,12.6],fov:34,put:[.60,.30],to:{eye:[67.4,72.6,11.4],look:[86,58,12.8],fov:32},over:8};
const upToTheTree={eye:[37,38,18.6],look:[38.8,17,22.6],fov:54,put:[.56,.34],to:{eye:[37.2,36.6,18.6],look:[39,17,23.0],fov:51},over:9};
const hisHands={eye:[31.0,90.3,7.1],look:[34,86.3,6.75],fov:36,put:[.64,.28],to:{eye:[31.4,89.9,7.0],look:[34,86.3,6.75],fov:33},over:7};
const theVoice={eye:[15.9,81.0,12.2],look:[12.8,79.6,12.2],fov:34,put:[.65,.28],to:{eye:[15.7,80.9,12.2],look:[12.8,79.6,12.2],fov:32},over:9};
const callingOut={eye:[16.8,78.3,12.1],look:[13.4,77.2,12.2],fov:34,put:[.66,.28],to:{eye:[16.6,78.2,12.1],look:[13.4,77.2,12.2],fov:32},over:8};
const theCarpenter={eye:[32.7,89.7,6.9],look:[34,86.4,6.85],fov:32,put:[.66,.27],to:{eye:[32.9,89.4,6.9],look:[34,86.4,6.85],fov:30},over:8};
const anotherSoul={eye:[13.8,78.55,12.2],look:[11.4,79.0,12.25],fov:38,put:[.66,.28],to:{eye:[13.7,78.55,12.2],look:[11.4,79.0,12.25],fov:36},over:10};
const inTheirTeeth={eye:[33.1,90.4,6.6],look:[35.7,86.7,6.1],fov:42,put:[.62,.30],to:{eye:[33.3,90.0,6.5],look:[35.7,86.7,6.1],fov:40},over:8};
const underTheRock={eye:[46.5,36.4,17.3],look:[46.2,30.4,16.5],fov:42,put:[.62,.31]};
const overTheWater={eye:[75.6,60.0,11.3],look:[79.6,62.8,10.4],fov:42,put:[.62,.30],to:{eye:[75.9,60.2,11.2],look:[79.6,62.8,10.4],fov:40},over:7};
const strawWalks={eye:[25.0,68.8,10.3],look:[36.0,60.6,8.4],fov:46,put:[.56,.32],to:{eye:[25.7,68.3,10.2],look:[36.0,60.6,8.5],fov:43},over:6};
const oneLitHouse={eye:[77.0,63.4,11.9],look:[84.7,59.5,10.6],fov:44,to:{eye:[78.1,62.8,11.7],look:[84.7,59.5,10.6],fov:42},over:7};
const atTheMat={eye:[85.65,61.24,10.65],look:[83.55,59.5,10.45],fov:38,put:[.60,.30],to:{eye:[85.5,61.1,10.62],look:[83.55,59.5,10.45],fov:36},over:8};
const theDarkBehind={eye:[83.93,61.24,9.85],look:[84.05,59.1,9.72],fov:36,put:[.56,.30],to:{eye:[83.95,61.0,9.82],look:[84.05,59.1,9.72],fov:34},over:7};
const theHand={eye:[84.3,61.07,10.4],look:[83.95,59.3,10.15],fov:42,put:[.52,.40],to:{eye:[84.25,60.85,10.38],look:[83.95,59.3,10.12],fov:39},over:7};
const hiddenHands={eye:[84.76,63.86,10.5],look:[84.95,61.7,10.2],fov:42,put:[.52,.42],to:{eye:[84.7,63.6,10.48],look:[84.95,61.7,10.2],fov:40},over:7};
const bothHands={eye:[83.2,61.5,10.72],look:[85.0,61.69,10.6],fov:54,put:[.62,.34],to:{eye:[83.25,61.5,10.7],look:[85.0,61.69,10.58],fov:51},over:9};
const theBowl={eye:[83.2,61.5,10.72],look:[85.0,61.69,10.38],fov:50,put:[.5,.46],to:{eye:[83.3,61.5,10.7],look:[85.0,61.69,10.34],fov:44},over:6};
const whereIsShe={eye:[84.0,64.2,10.75],look:[82.6,61.8,10.8],fov:36,put:[.66,.28],to:{eye:[83.9,64.0,10.75],look:[82.6,61.8,10.8],fov:34},over:9};
const theLineJumped={eye:[83.5,62.9,10.7],look:[85.9,63.8,10.75],fov:36,put:[.66,.28],to:{eye:[83.7,63.0,10.7],look:[85.9,63.8,10.75],fov:34},over:9};
const theTwoOfThem={eye:[80.9,64.6,10.75],look:[81.95,61.6,10.65],fov:38,put:[.55,.32],to:{eye:[81.0,64.3,10.75],look:[81.95,61.6,10.65],fov:36},over:7};
const thatRoad={eye:[82.6,62.9,10.65],look:[85.0,62.1,10.65],fov:36,put:[.66,.28],to:{eye:[82.8,62.8,10.65],look:[85.0,62.1,10.65],fov:34},over:10};
const hisOwnVoice={eye:[83.5,62.6,10.55],look:[85.0,62.1,10.62],fov:31,put:[.64,.28],to:{eye:[83.7,62.5,10.55],look:[85.0,62.1,10.62],fov:27},over:7};
const oneLight={eye:[82.5,60.6,10.85],look:[80.5,60.1,10.95],fov:38,put:[.66,.28],to:{eye:[82.4,60.6,10.85],look:[80.5,60.1,10.95],fov:36},over:9};
const somethingToCarry={eye:[82.05,61.12,10.55],look:[84.25,59.6,10.0],fov:48,put:[.50,.40],to:{eye:[82.2,61.0,10.5],look:[84.25,59.6,10.0],fov:45},over:8};
const notOneEaten={eye:[84.14,59.14,10.3],look:[84.08,60.5,10.42],fov:58,put:[.64,.30],to:{eye:[84.14,59.2,10.3],look:[84.08,60.5,10.42],fov:55},over:7};
const upTheDusk={eye:[84.4,45.2,15.0],look:[66,31,16.4],fov:48,to:{eye:[84.2,44.6,15.0],look:[66,31,16.8],fov:46},over:9};
// Chapter 8: white flowers, one gate of stone, and behind it every guardian of the valley with its back turned.
const overTheFlowers={eye:[52.4,46.0,11.6],look:[48.8,22.0,15.0],fov:46,to:{eye:[47.9,31.4,14.7],look:[48.8,17.0,15.0],fov:44},over:7};
const allTheirBacks={eye:[53.2,16.6,18.2],look:[57.6,0.0,8.4],fov:52,to:{eye:[63.5,8.0,13.6],look:[59.8,-20.0,8.5],fov:45},over:7.5};
const sawnAndSet={eye:[52.6,20.9,16.3],look:[54.3,24.3,16.0],fov:32,put:[.66,.28],to:{eye:[52.7,21.1,16.3],look:[54.3,24.3,16.0],fov:30},over:9};
const pasteAndIron={eye:[63.4,-11.6,8.4],look:[59.6,-21.4,9.4],fov:48,to:{eye:[59.4,-16.6,8.9],look:[57.9,-21.4,9.1],fov:42},over:7};
const yearOnYear={eye:[66.4,-7.4,8.6],look:[59.9,-21.6,5.9],fov:50,to:{eye:[65.2,-8.4,8.9],look:[59.8,-21.6,6.3],fov:47},over:8};
const theThinRedOne={eye:[60.4,-9.0,12.4],look:[54.4,-22.0,10.4],fov:46,to:{eye:[58.2,-3.6,16.4],look:[43.6,-18.0,11.6],fov:46},over:8};
const fromTheCrack={eye:[59.0,-13.4,8.4],look:[57.4,-21.6,8.9],fov:40,to:{eye:[58.0,-17.6,8.3],look:[57.0,-21.6,8.8],fov:34},over:7};
const theNailGives={eye:[58.3,-19.1,9.25],look:[56.85,-20.9,8.85],fov:30,to:{eye:[58.1,-19.3,9.2],look:[56.85,-20.9,8.8],fov:27},over:3.4};
const sheIsNotHere={eye:[59.2,20.9,16.35],look:[57.6,23.9,16.15],fov:32,put:[.66,.28],to:{eye:[59.1,21.1,16.35],look:[57.6,23.9,16.15],fov:30},over:8};
const sideBySide={eye:[56.8,20.0,16.5],look:[56.9,23.8,16.0],fov:40,to:{eye:[56.8,20.5,16.45],look:[56.8,23.8,16.05],fov:36},over:6};
const hisMouthIsShut={eye:[56.1,20.9,16.3],look:[56.3,23.7,16.15],fov:32,to:{eye:[56.1,21.5,16.25],look:[56.2,23.7,16.15],fov:25},over:4.4};
const doNotAnswer={eye:[55.6,21.0,16.3],look:[54.3,24.3,16.0],fov:30,put:[.66,.28],to:{eye:[55.5,21.2,16.3],look:[54.3,24.3,16.0],fov:28},over:8};
const heelsComeOut={eye:[58.0,-12.2,5.7],look:[60.2,-7.2,5.9],fov:36,to:{eye:[57.6,-11.6,5.6],look:[60.2,-6.4,5.9],fov:33},over:5};
const theyWalkBackward={eye:[62.6,-3.4,6.5],look:[59.6,-10.0,7.0],fov:46,to:{eye:[63.6,3.2,8.0],look:[59.9,-14.5,8.5],fov:42},over:6.4};
const theyOpenIt={eye:[59.3,21.0,16.3],look:[57.6,23.9,16.15],fov:32,put:[.66,.28],to:{eye:[59.2,21.2,16.3],look:[57.6,23.9,16.15],fov:29},over:6};
const shutIt={eye:[57.6,20.8,16.3],look:[56.1,23.7,16.1],fov:32,put:[.66,.28],to:{eye:[57.5,21.0,16.3],look:[56.1,23.7,16.1],fov:30},over:8};
const comeToRest={eye:[67.4,-6.4,9.6],look:[59.8,-20.6,9.0],fov:48,to:{eye:[66.4,-8.0,9.4],look:[59.6,-20.8,9.0],fov:45},over:5.4};
const theLineLeaps={eye:[61.8,-12.4,9.2],look:[55.6,-21.6,11.6],fov:42,to:{eye:[59.0,-9.0,12.4],look:[44.0,-18.0,17.2],fov:44},over:4.4};
const farOffTheBell={eye:[40.0,-2.0,20.0],look:[22.0,18.0,17.0],fov:44,to:{eye:[37.6,2.0,20.4],look:[13.6,27.4,17.2],fov:38},over:4};
const whoHoldsTheEnd={eye:[59.4,-14.4,8.3],look:[58.0,-11.4,8.0],fov:32,put:[.66,.28],to:{eye:[59.3,-14.2,8.3],look:[58.0,-11.4,8.0],fov:30},over:8};
const weTakeItFirst={eye:[54.6,-13.8,8.3],look:[55.9,-10.6,7.9],fov:32,put:[.66,.28],to:{eye:[54.7,-13.6,8.3],look:[55.9,-10.6,7.9],fov:30},over:8};
const everyFace={eye:[60.0,-17.4,8.5],look:[59.6,4.0,8.0],fov:50,to:{eye:[60.0,-18.6,9.6],look:[59.6,4.0,9.2],fov:56},over:8};
// 09 · the yard without wind
const overTheRim={eye:[17.2, 92.8, 9.6],look:[33.4, 67, 14.2],fov:46,to:{eye:[18.4, 91.6, 9.7],look:[34.4, 66, 15.0],fov:43},over:6.5};
const noWind={eye:[28.9, 83.7, 9.4],look:[27.4, 86.8, 9.05],fov:32,put:[.66,.29],to:{eye:[28.9, 83.7, 9.4],look:[27.4, 86.8, 9.05],fov:30},over:8};
const allToOneTree={eye:[30.6, 85.0, 8.8],look:[44.6, 65.4, 17.6],fov:42,to:{eye:[31.2, 84.4, 8.8],look:[45.4, 64.2, 18.4],fov:39},over:9};
const whatHeWasTold={eye:[29.0, 84.2, 9.4],look:[26.6, 87.2, 9.0],fov:36,put:[.66,.29],to:{eye:[29.0, 84.2, 9.4],look:[26.6, 87.2, 9.0],fov:34},over:8};
const halfOfIt={eye:[26.7, 84.9, 9.3],look:[25.2, 87.9, 9.0],fov:34,put:[.66,.29],to:{eye:[26.7, 84.9, 9.3],look:[25.2, 87.9, 9.0],fov:32},over:8};
const sixOfThem={eye:[25.4, 91.4, 10.4],look:[37.4, 76, 9.8],fov:36,put:[.62,.36],to:{eye:[25.4, 91.4, 10.4],look:[37.4, 76, 9.8],fov:34},over:8};
const treeInTheWater={eye:[52.8, 62.6, 14.4],look:[54.6, 49.5, 6.4],fov:48,to:{eye:[52.8, 63.2, 14.9],look:[55.6, 40, 22],fov:54},over:6.5};
const heThought={anchor:hero,eye:[1.3, -2.1, 1.7],look:[0, 0, 1.48],fov:33,put:[.64,.30],to:{eye:[1.3, -2.1, 1.7],look:[0, 0, 1.48],fov:31},over:8};
const theyLookAtIt={eye:[53.6, 60.4, 14.0],look:[56.6, 46, 12.9],fov:40,put:[.62,.36],to:{eye:[53.6, 60.4, 14.0],look:[56.6, 46, 12.9],fov:38},over:8};
const leaveThemBe={eye:[52.4, 49.2, 13.4],look:[49.2, 51.8, 13.1],fov:36,put:[.66,.29],to:{eye:[52.4, 49.2, 13.4],look:[49.2, 51.8, 13.1],fov:34},over:8};
const intoTheRing={anchor:M('$trigger'),eye:[3.0, 4.6, 3.2],look:[0, 0, 0.2],fov:46,to:{eye:[2.6, 4.0, 2.8],look:[0, 0, 0.2],fov:43},over:4.2};
const outOfTheDark={eye:[41.4, 24.2, 16.0],look:[36.8, 19.2, 16.3],fov:40,to:{eye:[40.6, 23.4, 16.0],look:[37.1, 19.5, 16.3],fov:36},over:4.6};
const atHerDoor={eye:[39.9, 22.8, 16.4],look:[37.4, 19.8, 16.1],fov:34,put:[.66,.29],to:{eye:[39.9, 22.8, 16.4],look:[37.4, 19.8, 16.1],fov:32},over:8};
const fromBelow={anchor:hero,eye:[1.5, -2.0, 1.7],look:[0, 0, 1.48],fov:33,put:[.64,.30],to:{eye:[1.5, -2.0, 1.7],look:[0, 0, 1.48],fov:31},over:8};
const sheAsks={eye:[39.0, 22.5, 16.3],look:[37.4, 19.8, 16.15],fov:29,put:[.66,.29],to:{eye:[39.0, 22.5, 16.3],look:[37.4, 19.8, 16.15],fov:27},over:8};
const untilYouSay={anchor:mage,eye:[1.5, -2.0, 1.75],look:[0, 0, 1.5],fov:33,put:[.64,.30],to:{eye:[1.5, -2.0, 1.75],look:[0, 0, 1.5],fov:31},over:8};
const eitherSideOfIt={eye:[53.2, 77.0, 24.5],look:[53.6, 38, 12.5],fov:52,to:{eye:[53.2, 75.0, 23.8],look:[53.6, 38, 12.8],fov:49},over:5.4};
const theEdgesFirst={eye:[35.2, 23.4, 16.2],look:[33.2, 26.6, 15.95],fov:34,put:[.66,.29],to:{eye:[35.2, 23.4, 16.2],look:[33.2, 26.6, 15.95],fov:32},over:8};
const stayThere={eye:[35.2, 22.9, 16.4],look:[37.4, 19.8, 16.15],fov:34,put:[.66,.29],to:{eye:[35.2, 22.9, 16.4],look:[37.4, 19.8, 16.15],fov:32},over:8};
const yourHands={eye:[37.1, 23.8, 15.7],look:[35.4, 26.9, 15.4],fov:32,put:[.66,.29],to:{eye:[37.1, 23.8, 15.7],look:[35.4, 26.9, 15.4],fov:30},over:8};
const allAtOnce={eye:[35.5, 22.5, 16.5],look:[37.4, 19.8, 16.25],fov:33,put:[.66,.29],to:{eye:[35.5, 22.5, 16.5],look:[37.4, 19.8, 16.25],fov:31},over:8};
const iDidNotSee={eye:[34.9, 23.6, 16.2],look:[33.2, 26.6, 15.95],fov:30,put:[.66,.29],to:{eye:[34.9, 23.6, 16.2],look:[33.2, 26.6, 15.95],fov:28},over:8};
const orElse={eye:[34.0, 24.2, 15.4],look:[37.4, 19.8, 16.6],fov:42,put:[.64,.34],to:{eye:[34.0, 24.2, 15.4],look:[37.4, 19.8, 16.6],fov:40},over:8};
const heldOut={eye:[40.6, 24.6, 16.1],look:[36.9, 22.4, 15.7],fov:40,to:{eye:[40.2, 24.3, 16.0],look:[36.9, 22.4, 15.7],fov:37},over:5};
const fromTheBoy={eye:[37.8, 22.2, 15.9],look:[36.1, 24.6, 15.2],fov:33,put:[.66,.29],to:{eye:[37.8, 22.2, 15.9],look:[36.1, 24.6, 15.2],fov:31},over:8};
const sheLooksAtIt={eye:[35.5, 22.5, 16.5],look:[37.4, 19.8, 16.25],fov:30,put:[.66,.29],to:{eye:[35.5, 22.5, 16.5],look:[37.4, 19.8, 16.25],fov:28},over:8};
const noHands={eye:[35.5, 22.5, 16.5],look:[37.4, 19.8, 16.25],fov:32,put:[.66,.29],to:{eye:[35.5, 22.5, 16.5],look:[37.4, 19.8, 16.25],fov:30},over:8};
const downToTheWater={eye:[48.0, 31.8, 13.5],look:[41.0, 24.6, 14.8],fov:40,to:{eye:[47.6, 32.2, 13.4],look:[42.2, 26.0, 14.2],fov:38},over:5};
const overTheWater9={eye:[41.4, 39.6, 13.1],look:[50.4, 38.6, 14.2],fov:50,to:{eye:[42.6, 41.0, 13.2],look:[54.0, 41.4, 15.6],fov:48},over:10.5};
const theyGoAfterHer={eye:[31.4, 31.4, 16.2],look:[50, 41.5, 13.4],fov:40,put:[.62,.36],to:{eye:[31.4, 31.4, 16.2],look:[50, 41.5, 13.4],fov:38},over:8};
// 10 · the same water, some hours on
const fromTheHill={eye:[13.4, 42.6, 21.0],look:[40, 42.6, 15.8],fov:50,to:{eye:[14.8, 42.2, 20.6],look:[50, 43, 15.2],fov:42},over:6.4};
const roundTheRoot={eye:[46.6, 54.6, 15.4],look:[56.6, 43.2, 13.0],fov:42,put:[.62,.36],to:{eye:[46.6, 54.6, 15.4],look:[56.6, 43.2, 13.0],fov:40},over:8};
const hisFace={anchor:hero,eye:[1.9, 1.2, 1.7],look:[0, 0, 1.48],fov:33,put:[.64,.30],to:{eye:[1.9, 1.2, 1.7],look:[0, 0, 1.48],fov:31},over:8};
const oldFace={anchor:mage,eye:[1.9, 1.2, 1.75],look:[0, 0, 1.5],fov:33,put:[.64,.30],to:{eye:[1.9, 1.2, 1.75],look:[0, 0, 1.5],fov:31},over:8};
const thePost={eye:[74.0, 51.8, 15.4],look:[81.2, 45.6, 13.9],fov:40,put:[.62,.34],to:{eye:[74.0, 51.8, 15.4],look:[81.2, 45.6, 13.9],fov:38},over:8};
const allTheCords={eye:[53.9, 47.0, 13.7],look:[56.6, 43.4, 13.15],fov:32,put:[.66,.29],to:{eye:[53.9, 47.0, 13.7],look:[56.6, 43.4, 13.15],fov:30},over:8};
const farBank={eye:[19.6, 43.0, 19.8],look:[80, 47.2, 13.4],fov:25,put:[.62,.36],to:{eye:[19.6, 43.0, 19.8],look:[80, 47.2, 13.4],fov:23},over:8};
const postDown={eye:[85.0, 51.0, 15.6],look:[80.8, 45.6, 13.6],fov:46,to:{eye:[83.4, 52.4, 16.4],look:[70, 43, 16.5],fov:50},over:4.2};
const intoTheWest={eye:[31.0, 38.4, 18.0],look:[27, 33.8, 15.8],fov:42,put:[.62,.36],to:{eye:[31.0, 38.4, 18.0],look:[27, 33.8, 15.8],fov:40},over:8};
const overTheCliff={eye:[69.0, 41.0, 15.6],look:[80, 25.5, 21.4],fov:48,put:[.64,.30],to:{eye:[69.0, 41.0, 15.6],look:[80, 25.5, 21.4],fov:46},over:8};
const onTheWestBank={eye:[37.6, 44.4, 16.4],look:[29.8, 40.4, 16.6],fov:42,put:[.64,.36],to:{eye:[37.6, 44.4, 16.4],look:[29.8, 40.4, 16.6],fov:40},over:8};
const sheHears={eye:[59.6, 46.8, 13.7],look:[56.6, 43.4, 13.15],fov:32,put:[.66,.29],to:{eye:[59.6, 46.8, 13.7],look:[56.6, 43.4, 13.15],fov:30},over:8};
const allTheWater={eye:[50, 64, 27],look:[56, 42, 12.5],fov:54,to:{eye:[50, 64, 27],look:[56, 42, 12.5],fov:52},over:8};
const lettingGo={eye:[46.8, 55.4, 14.4],look:[56, 41, 15.0],fov:50,to:{eye:[44.6, 59.4, 17.2],look:[56.4, 38.6, 18.6],fov:60},over:9.4};
const emptyHands={eye:[53.9, 47.0, 13.7],look:[56.6, 43.4, 13.2],fov:32,put:[.66,.29],to:{eye:[53.9, 47.0, 13.7],look:[56.6, 43.4, 13.2],fov:30},over:8};
const theWayOut={eye:[84.6, 51.0, 16.8],look:[95.8, 48.6, 15.0],fov:42,put:[.62,.36],to:{eye:[84.6, 51.0, 16.8],look:[95.8, 48.6, 15.0],fov:40},over:8};
const bareTree={eye:[84, 26.5, 22.5],look:[56.5, 38.4, 16.8],fov:44,to:{eye:[84.8, 26.2, 22.8],look:[56.5, 38.4, 17.4],fov:41},over:7.2};
const outsideTheGate={eye:[111.3, 54.0, 11.35],look:[113.4, 55.4, 11.1],fov:36,put:[.66,.29],to:{eye:[111.3, 54.0, 11.35],look:[113.4, 55.4, 11.1],fov:34},over:8};
const mayI={eye:[116.0, 59.9, 11.0],look:[114.4, 57.4, 11.05],fov:34,put:[.66,.29],to:{eye:[116.0, 59.9, 11.0],look:[114.4, 57.4, 11.05],fov:32},over:8};
const stoodWithYou={eye:[114.9, 60.0, 10.9],look:[116.4, 57.6, 10.5],fov:36,put:[.66,.29],to:{eye:[114.9, 60.0, 10.9],look:[116.4, 57.6, 10.5],fov:34},over:8};
const sitDown={eye:[115.4, 60.4, 11.0],look:[113.2, 58.9, 11.05],fov:34,put:[.66,.29],to:{eye:[115.4, 60.4, 11.0],look:[113.2, 58.9, 11.05],fov:32},over:8};
const besideHer10={eye:[116.7, 61.0, 11.0],look:[113.9, 58.1, 10.1],fov:42,to:{eye:[116.4, 60.7, 10.8],look:[113.9, 58.1, 10.1],fov:39},over:4.4};
const fromTheFall={eye:[115.3, 59.95, 10.8],look:[113.2, 58.9, 10.85],fov:36,put:[.66,.29],to:{eye:[115.3, 59.95, 10.8],look:[113.2, 58.9, 10.85],fov:34},over:8};
const herOwn={eye:[115.75, 59.5, 10.8],look:[114.4, 57.4, 10.85],fov:36,put:[.66,.29],to:{eye:[115.75, 59.5, 10.8],look:[114.4, 57.4, 10.85],fov:34},over:8};
const oneByOne={eye:[115.4, 59.0, 10.7],look:[114.4, 57.4, 10.5],fov:34,to:{eye:[115.35, 58.9, 10.65],look:[114.4, 57.4, 10.48],fov:30},over:8};
const oneIsHis={eye:[116.7, 61.0, 11.0],look:[113.9, 58.1, 10.2],fov:42,put:[.62,.36],to:{eye:[118.9, 63.6, 12.8],look:[113.9, 57.0, 10.8],fov:46},over:9};

// Whoever comes to hold those hands: both of them first, then the face of the
// one who has just got them back. What is asked after that is asked there too.
const rescue=(id,place,far)=>{
  const them=A(`resident-${id}`),who=A('$actor');
  const seen=(eye,look,fov,to)=>({pair:[who,them],toward:far,eye,look,fov,put:[.62,.29],to,over:8});
  // The cords fall and so do the knees: whoever came goes down with them.
  const falls=seen([.15,3.3,1.52],[0,0,1.22],42,{eye:[.10,3.0,1.20],look:[0,0,.84]}),near=seen([-.55,2.7,1.18],[.32,0,.84],38,{eye:[-.45,2.5,1.16],look:[.32,0,.84]}),both=seen([.15,3.1,1.24],[0,0,.88],41,{eye:[.10,2.9,1.22],look:[0,0,.88]});
  const kneel={rest:1,hold:true};
  return {stage:7,source:`interaction.rescue.${place}`,story:[`rescue-resident-${id}`],beats:[
    {foley:'rope',at:0,shot:shot([them,who],1.27,{cut:true,near:6,view:falls}),acts:[act(who,them,'reach',.35,kneel),act(them,who)],gate:1.2},
    {at:1,shot:shot([them,who],1.27,{cut:true,near:6,view:near}),acts:[act(who,them,'brace',0,kneel)],gate:.7},
    {at:2,shot:shot([who,them],1.27,{cut:true,near:6,view:both}),acts:[act(who,them,undefined,0,kneel)]},
    {at:3,shot:shot([them,who],1.27,{cut:true,near:6,view:near})},
    {at:4,shot:shot([who,them],1.27,{cut:true,near:6,view:both}),acts:[act(who,them,'bowHead',0,kneel)]}
  ]};
};

// Chapter 6: a bridge without its first span. What they talk about lies under
// their feet; the far side is a stone's throw away.
const overTheGorge={eye:[70.4,59.6,24.4],look:[49,38,10],fov:50,to:{eye:[68.8,60.4,22.6],look:[49,38.8,9.2],fov:47},over:8};
const heIsBack={eye:[21.6,84.8,17.9],look:[33,76,14.9],fov:50,to:{eye:[22.2,84.5,17.8],look:[33.4,76,14.9],fov:48},over:7};
const onTheGravel={eye:[54.8,49.7,4.5],look:[49.8,47.1,2.6],fov:40,put:[.62,.27],to:{eye:[54.5,49.6,4.4],look:[49.8,47.1,2.6],fov:38},over:9};
const theFirstSpan={eye:[43.2,43.8,16.8],look:[46.6,40.2,14.4],fov:58,to:{eye:[43.1,43.6,16.7],look:[46.8,40.0,14.3],fov:55},over:8};
const sawItWalk={eye:[28.0,84.6,17.1],look:[28.9,81.2,17.2],fov:34,put:[.64,.29],to:{eye:[28.1,84.4,17.1],look:[28.9,81.2,17.2],fov:32},over:9};
const postsThatWalk={eye:[28.3,85.4,17.2],look:[25.4,84.6,17.2],fov:34,put:[.65,.28],to:{eye:[28.1,85.3,17.2],look:[25.4,84.6,17.2],fov:33},over:8};
const theyLookUp={eye:[56.4,51.0,3.5],look:[50.5,54.6,3.3],fov:44,put:[.62,.27],to:{eye:[56.0,51.2,3.4],look:[50.5,54.6,3.4],fov:42},over:9};
const oneStrand={eye:[52.6,47.8,5.2],look:[49.0,43.2,10.4],fov:58,put:[.60,.26],to:{eye:[52.5,47.6,5.2],look:[49.0,43.2,9.6],fov:56},over:10};
const theOtherWall={eye:[39.4,60,17.2],look:[70,72,8],fov:46,to:{eye:[39.6,60.4,17.1],look:[71,73,8.4],fov:43},over:9};
const fromThisRim={eye:[24.9,81.7,17.8],look:[48,84,12.4],fov:46,to:{eye:[24.9,81.9,17.8],look:[48,84.4,12.2],fov:44},over:8};
const nobodyWaves={eye:[51.2,50.8,2.8],look:[52.0,46.6,4.0],fov:46,put:[.66,.28],to:{eye:[51.2,50.5,2.8],look:[52.0,46.6,4.0],fov:44},over:9};
const oneOfThePosts={eye:[47.4,52.4,5.2],look:[61.4,51.2,5.6],fov:58,put:[.65,.28],to:{eye:[48.2,52.4,5.1],look:[61.4,51.2,5.6],fov:56},over:6};
const theyTurn={eye:[49.6,45.8,3.4],look:[49.4,55,2.9],fov:58,to:{eye:[49.6,46.0,3.3],look:[49.3,55,2.9],fov:55},over:6};
const downTheSlope={eye:[54,50,14.6],look:[35,63,14.6],fov:36,put:[.62,.29],to:{eye:[53.6,50.6,14.6],look:[35,63.6,14.6],fov:34},over:7};
const overTheTop={eye:[78.6,43.6,16.7],look:[73.8,47.4,15.6],fov:46,to:{eye:[78.2,43.8,16.7],look:[73.8,47.4,15.6],fov:44},over:7};
const theBearer={eye:[71.9,43.5,16.8],look:[74.9,46.9,16.6],fov:35,put:[.64,.29],to:{eye:[72.05,43.7,16.8],look:[74.9,46.9,16.6],fov:33},over:9};
const whereSheJumped={eye:[46.4,42.0,16.5],look:[42.4,40.2,14.7],fov:50,put:[.58,.31],to:{eye:[46.3,41.7,16.4],look:[42.4,40.2,14.7],fov:47},over:10};
const wasSheAlone={eye:[75.6,45.6,16.8],look:[73.6,44.0,16.7],fov:36,put:[.65,.28],to:{eye:[75.5,45.5,16.8],look:[73.6,44.0,16.7],fov:34},over:9};
const whatSheSaw={eye:[49.6,39.6,17.2],look:[49.4,46.8,3.0],fov:58,to:{eye:[49.6,39.9,17.0],look:[49.5,47,3.0],fov:55},over:11};
const onTheBrink={eye:[58.6,47.2,16.0],look:[66.2,42.8,15.4],fov:40,to:{eye:[59.2,46.8,16.0],look:[66.4,42.8,15.5],fov:38},over:8};
const oneOfThree={eye:[62.8,45.0,16.1],look:[66.6,42.6,16.0],fov:40,put:[.64,.31],to:{eye:[63.0,44.9,16.1],look:[66.6,42.6,16.0],fov:38},over:8};
const allThisWay={eye:[63.0,44.7,15.8],look:[65.9,43.1,15.85],fov:34,put:[.64,.30],to:{eye:[63.2,44.6,15.8],look:[65.9,43.1,15.85],fov:32},over:9};
const aLittleWet={eye:[66.8,45.4,16.4],look:[67.2,42.1,16.5],fov:36,put:[.65,.28],to:{eye:[66.8,45.2,16.4],look:[67.2,42.1,16.5],fov:34},over:8};
const overTheEdge={eye:[70.2,44.4,16.6],look:[58,41.2,14.8],fov:48,to:{eye:[70.0,44.4,16.6],look:[58,41.2,14.9],fov:46},over:8};
const stillThemselves={eye:[66.9,42.95,16.6],look:[68.8,44.6,16.65],fov:38,put:[.65,.28],to:{eye:[67.0,43.05,16.6],look:[68.8,44.6,16.65],fov:36},over:9};
const heGetsUp={eye:[68.7,43.35,16.6],look:[65.9,43.1,16.75],fov:38,put:[.64,.27],to:{eye:[68.5,43.35,16.6],look:[65.9,43.1,16.75],fov:36},over:8};
const threeOfThem={eye:[63.2,45.8,16.6],look:[77,39.2,17.2],fov:46,to:{eye:[63.4,45.7,16.8],look:[77.6,39.0,17.4],fov:43},over:8};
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
    {at:0,shot:shot([gate],1,{cut:true,view:upTheRoad})},
    {at:1,shot:shot([hwigyeom,gate],1,{cut:true,view:allNight}),acts:[act(hwigyeom,hero,'testify')]},
    {at:2,shot:shot([gate],1,{cut:true,view:inTheLane}),acts:[act(hero,gate,'point')]},
    {at:3,shot:shot([chunrye,gate],1,{cut:true,view:eightLeft}),acts:[act(chunrye,hero,'beckon')],gate:.8},
    {at:4,shot:shot([P('leftLane')],1,{cut:true,view:creekBed}),acts:[act(hwigyeom,P('leftLane'),'point')],gate:1.1},
    {at:5,shot:shot([chunrye],1,{cut:true,view:theirEyes}),acts:[act(chunrye,hero,'testify')],gate:.7},
    {at:6,shot:shot([mage],1,{cut:true,view:doNotStrike}),acts:[act(mage,hero,'staffSet')]},
    {at:7,shot:shot([P('refuge-fire')],1,{cut:true,view:farFire}),gate:1.0}
  ]},
  '04-2':{stage:4,source:'4.outro',when:b=>b.phase==='won',beats:[
    {at:0,shot:shot([P('refuge-fire'),gate],1,{cut:true,view:roundTheFire})},
    {at:1,shot:shot([chunrye],1,{cut:true,view:allEight}),acts:[act(chunrye,P('refuge-fire'),'testify')],gate:.7},
    {at:2,shot:shot([hwigyeom],1,{cut:true,view:stillMissing}),acts:[act(hwigyeom,P('refuge-5'),'point')]},
    {at:3,shot:shot([hero,A('refugee-7')],1,{cut:true,view:besideHim}),acts:[act(hero,gate,'testify',0,onTheDeck)],gate:.9},
    {at:4,shot:shot([A('refugee-7')],1,{cut:true,view:heRemembers}),gate:1.0},
    {at:5,shot:shot([hero,gate],1,{cut:true,view:theSameGate}),acts:[act(hero,gate,'bowHead',0,onTheDeck)]},
    {at:6,shot:shot([chunrye],1,{cut:true,view:herOwnEaves}),acts:[act(chunrye,{site:[59.4,42.8]},'point'),act(hero,chunrye,'guard')],gate:.9},
    {at:7,shot:shot([gate],1,{cut:true,view:drawnTight}),acts:[act(chunrye,gate,'beckon')]},
    {at:8,shot:shot([mage],1,{cut:true,view:towardTheFall}),acts:[act(mage,gate,'point')]},
    {at:9,shot:shot([chunrye],1,{cut:true,view:sameLine}),acts:[act(chunrye,hero,'testify')]},
    {at:10,shot:shot([hero],1,{cut:true,view:beforeItGives}),acts:[act(hero,gate,'resolve')]},
    {at:11,shot:shot([gate],1,{cut:true,view:inByTheGate})}
  ]},
  '04-3':{stage:4,source:'4.events.refuge-first',beats:[
    {at:0,shot:shot([P('refuge-fire')],1,{cut:true,view:warmHere}),gate:.7}
  ]},
  '05-1':{stage:5,source:'5.story',story:['act1-v6:entry-5'],beats:[
    {at:0,shot:shot([P('neck')],1,{cut:true,view:upTheGorge})},
    {at:1,shot:shot([hero],1,{cut:true,view:hiddenWater}),acts:[act(hero,P('neck'),'guard')],gate:.8},
    {at:2,shot:shot([mage],1,{cut:true,view:overhead}),acts:[act(mage,P('neck'),'point')],gate:.8},
    {at:3,shot:shot([P('gorge')],1,{cut:true,view:atTheStream}),acts:[act(hero,P('gorge'))],gate:.9},
    {at:4,shot:shot([mage,hero],1,{cut:true,view:byHand}),acts:[act(mage,hero,'beckon'),act(hero,P('gorge'))]},
    {at:5,shot:shot([hero],1,{cut:true,view:cannotHear}),acts:[act(hero,mage)],gate:.7},
    {at:6,shot:shot([mage,hero],1,{cut:true,view:byHand}),acts:[act(mage,P('neck'),'point'),act(hero,P('neck'),'resolve')]}
  ]},
  '05-4':{stage:5,source:'5.events.fall-seen',beats:[
    {at:0,shot:shot([P('waterfallFoot')],1,{cut:true,view:pastTheRock})},
    {at:1,shot:shot([P('receiver')],1,{cut:true,view:theirBacks}),gate:.8},
    {at:2,shot:shot([P('waterfallFoot')],1,{cut:true,view:intoTheWater}),gate:.8},
    {at:4,shot:shot([P('receiver')],1,{cut:true,view:theSeal}),gate:.8},
    {at:5,shot:shot([P('shoreShot')],1,{cut:true,view:farShore}),gate:.8},
    {at:6,shot:shot([window],1,{cut:true,view:theOther}),gate:.8},
    {at:7,shot:shot([hero],1,{cut:true,view:heardYou}),acts:[act(hero,P('receiver'),'resolve')]}
  ]},
  '05-2':{stage:5,source:'interaction.ritual.currentWaterfall',beats:[
    {at:0,shot:shot([ritual],1,{cut:true,view:itParts}),acts:[act(mage,P('waterfallFoot'),'staffSet',0,{hold:true})],after:2.7,next:shot([window],1,{cut:true,view:whatWasBehind})},
    {at:1,shot:shot([mage],1,{cut:true,view:soHeavy}),gate:.8}
  ]},
  '05-3':{stage:5,source:'5.events.bell',when:b=>!!b.units.find(u=>u.id==='cliff-cleat')?.dead||
    !!globalThis.HonroQuestTargets?.records(b).find(t=>t.id==='cliff-cleat')?.broken,beats:[
    {at:0,shot:shot([window],1,{cut:true,view:itGives}),after:2.3,next:shot([P('ledge')],1,{cut:true,view:drawsTighter})},
    {at:1,shot:shot([hero],2,{cut:true,near:6}),acts:[act(hero,P('ledge'),'testify')],gate:.7},
    {at:2,shot:shot([mage],1,{cut:true,view:heldOpen}),acts:[act(mage,P('gorge'),'release')],gate:.7}
  ]},
  '05-5':{stage:5,source:'5.outro',when:b=>b.phase==='won',beats:[
    {at:0,shot:shot([P('waterfallFoot')],1,{cut:true,view:afterTheWater}),acts:[act(hero,P('waterfallFoot'),undefined,0,onTheDeck)],after:2.5,next:shot([hero,mage],1,{cut:true,view:byTheWater})},
    {at:1,shot:shot([mage],1,{cut:true,view:slackLine}),acts:[act(mage,P('neck'),'bowHead')],gate:.7},
    {at:2,shot:shot([hero],1,{cut:true,view:tighterLine}),acts:[act(hero,P('ledge'),undefined,0,onTheDeck)],gate:.7},
    {at:3,shot:shot([mage],1,{cut:true,view:elsewhere}),acts:[act(mage,P('ledge'),'bowHead')],gate:.7},
    {at:4,shot:shot([hero],1,{cut:true,view:smallBell}),acts:[act(hero,mage,'testify',0,onTheDeck)]},
    {at:5,shot:shot([P('waterfallFoot')],1,{cut:true,view:forgotten})},
    {at:6,shot:shot([hero],1,{cut:true,view:besideHer}),acts:[act(hero,{site:[64.2,69.4]},'inspect',0,onTheDeck)]},
    {at:7,shot:shot([mage],1,{cut:true,view:toHer}),acts:[act(mage,hero,'staffSet')]},
    {at:8,shot:shot([hero],1,{cut:true,view:besideHer}),acts:[act(hero,mage,'bowHead',0,onTheDeck)]},
    {at:9,shot:shot([P('ledge')],1,{cut:true,view:alongTheLine}),acts:[act(hero,P('shoreShot'),'point',0,{hold:true}),act(mage,P('shoreShot'))],gate:.9},
    {at:10,shot:shot([mage],1,{cut:true,view:toHer}),acts:[act(mage,hero,'resolve')]},
    {at:11,shot:shot([P('ledge')],1,{cut:true,view:downValley})}
  ]},
  '06-1':{stage:6,source:'6.story',beats:[
    {at:0,shot:shot([P('stack')],1,{cut:true,view:overTheGorge})},
    {at:1,shot:shot([knight],1,{cut:true,view:heIsBack}),acts:[act(knight,P('westHead'),'guard')]},
    {at:2,shot:shot([stretcher],1,{cut:true,view:onTheGravel}),acts:[act(knight,hero,'bowHead')],gate:.9},
    {at:3,shot:shot([P('westHead')],1,{cut:true,view:theFirstSpan}),acts:[act(hero,P('westHead'),'inspect')],gate:.8},
    {at:4,shot:shot([knight],1,{cut:true,view:sawItWalk}),acts:[act(knight,hero,'testify')]},
    {at:5,shot:shot([mage],1,{cut:true,view:postsThatWalk}),acts:[act(mage,knight,'staffSet')]},
    {at:6,shot:shot([P('rescue')],1,{cut:true,view:theyLookUp}),gate:.9},
    {at:7,shot:shot([P('stack')],1,{cut:true,view:oneStrand}),gate:.8},
    {at:8,shot:shot([P('climb')],1,{cut:true,view:theOtherWall}),acts:[act(knight,P('hairpin'),'point')],gate:.8},
    {at:9,shot:shot([hero],1,{cut:true,view:fromThisRim}),acts:[act(hero,P('climb'),'point')]},
    {at:10,shot:shot([stretcher],1,{cut:true,view:nobodyWaves}),acts:[act(knight,P('descent'),'resolve')],gate:.8}
  ]},
  '06-3':{stage:6,source:'6.events.midboss-stage6-seen',beats:[
    {at:0,shot:shot([A('midboss-stage6')],1,{cut:true,view:oneOfThePosts})}
  ]},
  '06-4':{stage:6,source:'6.events.pursuit',beats:[
    {foley:'rope',at:0,shot:shot([stretcher],1,{cut:true,view:theyTurn})},
    {at:1,shot:shot([P('descent')],1,{cut:true,view:downTheSlope}),gate:.7}
  ]},
  '06-2':{stage:6,source:'6.outro',when:b=>b.phase==='won',beats:[
    {at:0,shot:shot([stretcher],1,{cut:true,view:overTheTop}),acts:[act(porter,exit)]},
    {at:1,shot:shot([porter],1,{cut:true,view:theBearer}),acts:[act(porter,hero,'testify')]},
    {at:2,shot:shot([P('stack')],1,{cut:true,view:whereSheJumped}),acts:[act(porter,P('stack'),'point')],gate:.9},
    {at:3,shot:shot([mage],1,{cut:true,view:wasSheAlone}),acts:[act(mage,porter)]},
    {at:4,shot:shot([P('trace-knot')],1,{cut:true,view:whatSheSaw}),gate:.9},
    {at:5,shot:shot([mage],1,{cut:true,view:wasSheAlone}),acts:[act(mage,P('stack'),'bowHead')]},
    {at:6,shot:shot([porter],1,{cut:true,view:theBearer}),acts:[act(porter,mage,'bowLow')]},
    {at:7,shot:shot([knight],1,{cut:true,view:onTheBrink}),acts:[act(knight,P('stack'),undefined,0,onTheDeck),act(mage,P('stack'),'staffSet')]},
    {at:8,shot:shot([knight,hero],1,{cut:true,view:oneOfThree}),acts:[act(knight,P('stack'),undefined,0,onTheDeck),act(hero,knight,'reach')]},
    {at:9,shot:shot([knight],1,{cut:true,view:allThisWay}),acts:[act(knight,P('stack'),undefined,0,onTheDeck)]},
    {at:10,shot:shot([hero],1,{cut:true,view:aLittleWet}),acts:[act(hero,knight,'bowHead')]},
    {at:11,shot:shot([knight],1,{cut:true,view:overTheEdge}),acts:[act(knight,P('stack'),'bowHead',0,onTheDeck),act(hero,P('stack'))]},
    {at:12,shot:shot([knight],1,{cut:true,view:allThisWay}),acts:[act(knight,P('stack'),undefined,0,onTheDeck)]},
    {at:14,shot:shot([mage],1,{cut:true,view:stillThemselves}),acts:[act(mage,hero,'testify')]},
    {at:15,shot:shot([hero],1,{cut:true,view:aLittleWet}),acts:[act(hero,mage,'resolve')]},
    {at:16,shot:shot([knight],1,{cut:true,view:heGetsUp}),acts:[act(knight,mage,'recover')]},
    {at:17,shot:shot([exit],1,{cut:true,view:threeOfThem})}
  ]},
  '07-4':{stage:7,source:'7.story',beats:[
    {at:0,shot:shot([P('start')],1,{cut:true,view:overTheTerraces})},
    {at:1,shot:shot([P('trace-lunch')],1,{cut:true,view:leftLunch}),gate:.8},
    {at:2,shot:shot([P('hearth')],1,{cut:true,view:oneChimney}),gate:.8},
    {at:3,shot:shot([P('upperShrine')],1,{cut:true,view:upToTheTree}),gate:.9},
    {foley:'rope',at:4,shot:shot([A('resident-1')],1,{cut:true,view:hisHands}),gate:.8},
    {at:5,shot:shot([knight],1,{cut:true,view:theVoice}),acts:[act(knight,A('resident-1'),'guard')]},
    {at:6,shot:shot([hero],1,{cut:true,view:callingOut}),acts:[act(hero,A('resident-1'),'beckon')]},
    {at:7,shot:shot([A('resident-1')],1,{cut:true,view:theCarpenter}),gate:.7},
    {at:8,shot:shot([mage],1,{cut:true,view:anotherSoul}),acts:[act(mage,hero,'testify'),act(hero,mage)]},
    {at:9,shot:shot([A('resident-1')],1,{cut:true,view:inTheirTeeth}),gate:.8},
    {at:10,shot:shot([A('resident-3')],1,{cut:true,view:underTheRock}),after:2.4,next:shot([A('resident-2')],1,{cut:true,view:overTheWater9}),acts:[act(hero,A('resident-3'),'point')]}
  ]},
  '07-1':rescue(1,'덕수',P('supply-jars')),
  '07-2':rescue(2,'월이',P('hearth')),
  '07-3':rescue(3,'칠복',P('trace-shrine')),
  '07-6':{stage:7,source:'7.events.straw-wakes',beats:[
    {at:0,shot:shot([P('trace-lunch')],1,{cut:true,view:strawWalks}),gate:1}
  ]},
  // Its rows are counted by the scene too: rebirth/act1/scenes/07.mjs `ROWS`.
  '07-5':{stage:7,source:'7.outro',when:b=>b.phase==='won',beats:[
    {at:0,shot:shot([A('resident-2')],1,{cut:true,view:oneLitHouse}),acts:[act(A('resident-2'),doorway)]},
    {at:1,shot:shot([A('resident-2')],1,{cut:true,view:atTheMat})},
    {at:2,shot:shot([doorway],1,{cut:true,view:theDarkBehind}),gate:.8},
    {at:3,shot:shot([A('resident-2')],1,{cut:true,view:atTheMat})},
    {at:5,shot:shot([doorway],1,{cut:true,view:theHand})},
    {at:7,shot:shot([A('resident-1')],1,{cut:true,view:hiddenHands})},
    {at:8,shot:shot([A('resident-1')],1,{cut:true,view:bothHands}),gate:.6},
    {at:9,shot:shot([A('resident-1')],1,{cut:true,view:theBowl})},
    {at:10,shot:shot([hero],1,{cut:true,view:whereIsShe}),acts:[act(hero,A('resident-3'),'testify')]},
    {at:11,shot:shot([A('resident-3')],1,{cut:true,view:theLineJumped}),acts:[act(A('resident-3'),hero)]},
    {at:12,shot:shot([hero,mage],1,{cut:true,view:theTwoOfThem}),acts:[act(hero,mage),act(mage,hero,'bowHead')]},
    {at:13,shot:shot([A('resident-1')],1,{cut:true,view:thatRoad}),acts:[act(A('resident-1'),hero)]},
    {at:14,shot:shot([knight],1,{cut:true,view:oneLight}),acts:[act(knight,A('resident-1'))]},
    {at:15,shot:shot([A('resident-1')],1,{cut:true,view:hisOwnVoice}),acts:[act(A('resident-1'),P('exit'),'bowHead')]},
    {at:16,shot:shot([knight],1,{cut:true,view:oneLight}),acts:[act(knight,A('resident-1'),'resolve')]},
    {at:17,shot:shot([doorway],1,{cut:true,view:somethingToCarry}),acts:[act(hero,doorway,undefined,0,{rest:1,hold:true})]},
    {at:19,shot:shot([hero],1,{cut:true,view:notOneEaten}),acts:[act(hero,doorway,'reach',0,{rest:1,hold:true})]},
    {at:20,shot:shot([P('exit')],1,{cut:true,view:upTheDusk})}
  ]},
  // Its rows are counted by the scene too: rebirth/act1/scenes/08.mjs `ROWS`.
  '08-1':{stage:8,source:'8.story',beats:[
    {at:0,shot:shot([P('gate')],1,{cut:true,view:overTheFlowers})},
    {at:1,shot:shot([P('hollow')],1,{cut:true,view:allTheirBacks})},
    {at:2,shot:shot([mage],1,{cut:true,view:sawnAndSet}),acts:[act(mage,P('gate-door'),'testify')]},
    {at:3,shot:shot([P('gate-door')],1,{cut:true,view:pasteAndIron})},
    {at:4,shot:shot([P('gate-door')],1,{cut:true,view:yearOnYear})},
    {at:5,shot:shot([P('gate-door')],1,{cut:true,view:theThinRedOne})},
    {at:6,shot:shot([P('gate-door')],1,{cut:true,view:fromTheCrack}),gate:.8},
    {at:7,shot:shot([P('gate-door')],1,{cut:true,view:theNailGives})},
    {at:8,shot:shot([knight],1,{cut:true,view:sheIsNotHere}),acts:[act(knight,P('gate-door'),'guard')]},
    {at:9,shot:shot([hero,knight],1,{cut:true,view:sideBySide}),acts:[act(hero,P('gate-door')),act(knight,hero)],gate:.9},
    {at:10,shot:shot([hero],1,{cut:true,view:hisMouthIsShut}),acts:[act(hero,P('gate-door')),act(knight,hero)]},
    {at:11,shot:shot([mage],1,{cut:true,view:doNotAnswer}),acts:[act(mage,P('gate-door'),'resolve')]},
    {at:12,shot:shot([P('haul-from')],1,{cut:true,view:heelsComeOut})},
    {at:13,shot:shot([P('haul-from')],1,{cut:true,view:theyWalkBackward})},
    {at:14,shot:shot([knight],1,{cut:true,view:theyOpenIt}),acts:[act(knight,P('gate-door'),'point')]},
    {foley:'rope',at:15,shot:shot([hero],1,{cut:true,view:shutIt}),acts:[act(hero,P('gate-door'),'resolve')]}
  ]},
  '08-2':{stage:8,source:'8.outro',when:b=>b.phase==='won',beats:[
    {at:0,shot:shot([P('gate-door')],1,{cut:true,view:comeToRest})},
    {at:1,shot:shot([P('gate-door')],1,{cut:true,view:theLineLeaps})},
    {at:2,shot:shot([P('exit')],1,{cut:true,view:farOffTheBell})},
    {at:3,shot:shot([hero],1,{cut:true,view:whoHoldsTheEnd}),acts:[act(hero,mage)]},
    {at:4,shot:shot([mage],1,{cut:true,view:weTakeItFirst}),acts:[act(mage,P('exit'),'resolve')]},
    {at:5,shot:shot([P('hollow')],1,{cut:true,view:everyFace})}
  ]},
  '09-3':{stage:9,source:'9.story',beats:[
    {at:0,shot:shot([P('start')],1,{cut:true,view:overTheRim})},
    {at:1,shot:shot([hero],1,{cut:true,view:noWind}),acts:[act(hero,P('well'))]},
    {at:2,shot:shot([P('well')],1,{cut:true,view:allToOneTree})},
    {at:3,shot:shot([hero],1,{cut:true,view:whatHeWasTold}),acts:[act(hero,mage)]},
    {at:4,shot:shot([mage],1,{cut:true,view:halfOfIt}),acts:[act(mage,P('well'),'staffSet')]},
    {at:5,shot:shot([P('well')],1,{cut:true,view:sixOfThem}),acts:[act(knight,P('well'),'point')]}
  ]},
  '09-4':{stage:9,source:'9.events.two-trees',beats:[
    {at:0,shot:shot([P('mirror')],1,{cut:true,view:treeInTheWater})},
    {at:1,shot:shot([hero],1,{cut:true,view:heThought}),acts:[act(hero,P('exit'))]},
    {at:2,shot:shot([P('mirror')],1,{cut:true,view:theyLookAtIt})},
    {at:3,shot:shot([P('mirror')],1,{cut:true,view:leaveThemBe})}
  ]},
  '09-1':{stage:9,source:'9.sodan-first-receiver',extra:Array.from({length:6},(_,i)=>`sodan-first-receiver.turn-${i}`),staging:'act1-sodan-first-receiver-v1',beats:[
    {at:0,shot:shot([M('$trigger')],1,{cut:true,view:intoTheRing})},
    {at:1,shot:shot([P('sodan')],1,{cut:true,view:outOfTheDark})},
    {at:2,shot:shot([P('sodan')],1,{cut:true,view:atHerDoor}),acts:[act(sodan,M('$trigger'),'brace')]},
    {at:3,shot:shot([hero],1,{cut:true,view:fromBelow}),acts:[act(hero,sodan)]},
    {at:4,shot:shot([P('sodan')],1,{cut:true,view:sheAsks})},
    {at:5,shot:shot([hero],1,{cut:true,view:fromBelow}),acts:[act(hero,sodan)]},
    {at:6,shot:shot([P('sodan')],1,{cut:true,view:atHerDoor}),acts:[act(sodan,M('$trigger'),'brace')]},
    {at:7,shot:shot([mage],1,{cut:true,view:untilYouSay}),acts:[act(mage,sodan,'bowHead')]}
  ]},
  // Its rows are counted by the scene too: rebirth/act1/scenes/09.mjs `GIFT`.
  '09-2':{stage:9,source:'9.outro',when:b=>b.phase==='won',beats:[
    {at:0,shot:shot([P('mirror')],1,{cut:true,view:eitherSideOfIt})},
    {at:1,shot:shot([mage],1,{cut:true,view:theEdgesFirst}),acts:[act(mage,sodan)]},
    {at:2,shot:shot([P('sodan')],1,{cut:true,view:stayThere}),acts:[act(sodan,hero,'brace')]},
    {at:3,shot:shot([hero],1,{cut:true,view:yourHands}),acts:[act(hero,sodan)]},
    {at:4,shot:shot([P('sodan')],1,{cut:true,view:allAtOnce})},
    {at:5,shot:shot([mage],1,{cut:true,view:iDidNotSee}),acts:[act(mage,sodan,'bowHead',0,{hold:true})]},
    {at:6,shot:shot([P('sodan')],1,{cut:true,view:orElse}),acts:[act(sodan,hero,'brace')]},
    {at:7,shot:shot([P('sodan')],1,{cut:true,view:heldOut})},
    {at:8,shot:shot([hero],1,{cut:true,view:fromTheBoy}),acts:[act(hero,sodan,'reach',0,{rest:1,hold:true})]},
    {at:9,shot:shot([P('sodan')],1,{cut:true,view:sheLooksAtIt})},
    {at:10,shot:shot([P('sodan')],1,{cut:true,view:noHands})},
    {at:11,shot:shot([hero],1,{cut:true,view:fromTheBoy})},
    {at:12,shot:shot([P('sodan')],1,{cut:true,view:downToTheWater})},
    {at:13,shot:shot([sodan],1,{cut:true,view:overTheWater9})},
    {at:14,shot:shot([knight],1,{cut:true,view:theyGoAfterHer}),acts:[act(knight,P('exit'))]}
  ]},
  '10-1':{stage:10,source:'10.story',when:b=>!b.honroState.sodanCoop,beats:[
    {at:0,shot:shot([P('start')],1,{cut:true,view:fromTheHill})},
    {at:1,shot:shot([boss],1,{cut:true,view:roundTheRoot})},
    {at:2,shot:shot([hero],1,{cut:true,view:hisFace}),acts:[act(hero,boss)]},
    {at:3,shot:shot([outer],1,{cut:true,view:thePost})},
    {at:4,shot:shot([boss],1,{cut:true,view:allTheCords}),acts:[act(boss,hero,'brace')]},
    {at:5,shot:shot([hero],1,{cut:true,view:hisFace}),acts:[act(hero,boss)]},
    {at:6,shot:shot([outer],1,{cut:true,view:farBank}),acts:[act(knight,outer,'point')]}
  ]},
  '10-2a':{stage:10,source:'10.cooperation',when:b=>b.honroState.sodanBinding?.phase==='offering',beats:[
    {at:0,shot:shot([outer],1,{cut:true,view:postDown})},
    {at:1,shot:shot([boss],1,{cut:true,view:allTheCords}),acts:[act(boss,outer,'brace')]},
    {at:2,shot:shot([west],1,{cut:true,view:intoTheWest})},
    {at:3,shot:shot([boss],1,{cut:true,view:allTheCords})},
    {at:4,shot:shot([hero],1,{cut:true,view:hisFace}),acts:[act(hero,boss)]},
    {at:5,shot:shot([boss],1,{cut:true,view:allTheCords}),acts:[act(boss,mage,'release')]}
  ]},
  '10-2b':{stage:10,source:'10.cooperationDefense',reinforcement:true,when:b=>b.honroState.sodanCoop&&b.honroState.sodanBreach?.units.length>0,beats:[
    {at:0,shot:shot([east],1,{cut:true,view:overTheCliff})},
    {at:1,shot:shot([P('westHall')],1,{cut:true,view:onTheWestBank})},
    {at:2,shot:shot([boss],1,{cut:true,view:sheHears}),acts:[act(boss,P('eastHall'),'brace')]},
    {at:3,shot:shot([boss],1,{cut:true,view:allTheCords})},
    {at:4,shot:shot([hero],1,{cut:true,view:hisFace}),acts:[act(hero,boss)]},
    {at:5,shot:shot([boss],1,{cut:true,view:allTheWater})}
  ]},
  '10-4':{stage:10,source:'10.finaleMidpoint',beats:[
    {at:0,shot:shot([boss],1,{cut:true,view:allTheCords}),acts:[act(boss,P('start'),'brace')]},
    {at:1,shot:shot([hero],1,{cut:true,view:hisFace}),acts:[act(hero,boss)]},
    {at:2,shot:shot([boss],1,{cut:true,view:allTheCords})},
    {at:3,shot:shot([mage],1,{cut:true,view:oldFace}),acts:[act(mage,boss)]}
  ]},
  // The scene lets the last cord go, and the leaves, by this card: rebirth/act1/scenes/10.mjs.
  '10-3a':{stage:10,source:'stage10-east-gate-retreat',when:b=>b.honroState.coopHold>=6&&b.honroState.sodanWithdrawal?.phase==='escape',beats:[
    {at:0,shot:shot([boss],1,{cut:true,view:lettingGo}),acts:[act(boss,P('start'),'release')]},
    {at:1,shot:shot([boss],1,{cut:true,view:emptyHands}),acts:[act(boss,P('start'),'release')]},
    {at:2,shot:shot([exit],1,{cut:true,view:theWayOut}),acts:[act(knight,exit,'point')]}
  ]},
  // Its rows are counted by the scene too: `SOCKS`, `GIFT`.
  '10-3b':{stage:10,source:'10.outro',when:b=>b.phase==='won'&&b.honroState.sodanWithdrawal?.phase==='safe',beats:[
    {at:-1,shot:shot([exit],1,{cut:true,view:bareTree})},
    {at:0,shot:shot([exit],1,{cut:true,view:bareTree})},
    {at:1,shot:shot([knight],1,{cut:true,view:outsideTheGate})},
    {at:2,shot:shot([boss],1,{cut:true,view:mayI}),acts:[act(boss,mage)]},
    {at:3,shot:shot([mage],1,{cut:true,view:stoodWithYou}),acts:[act(mage,boss)]},
    {at:4,shot:shot([boss],1,{cut:true,view:mayI}),acts:[act(boss,mage,'exhausted')]},
    {at:5,shot:shot([hero],1,{cut:true,view:sitDown}),acts:[act(hero,boss)]},
    {at:6,shot:shot([boss],1,{cut:true,view:besideHer10}),acts:[act(boss,hero,'exhausted',0,{rest:1,hold:true}),act(hero,boss,'reach',0,{rest:1,hold:true})]},
    {at:7,shot:shot([hero],1,{cut:true,view:fromTheFall})},
    {at:8,shot:shot([boss],1,{cut:true,view:herOwn})},
    {at:9,shot:shot([boss],1,{cut:true,view:herOwn}),acts:[act(boss,hero,'bowHead',0,{rest:1,hold:true})]},
    {at:10,shot:shot([hero],1,{cut:true,view:fromTheFall})},
    {at:11,shot:shot([boss],1,{cut:true,view:herOwn})},
    {at:12,shot:shot([knight],1,{cut:true,view:outsideTheGate}),acts:[act(knight,boss)]},
    {at:13,shot:shot([mage],1,{cut:true,view:stoodWithYou})},
    {at:14,shot:shot([hero],1,{cut:true,view:fromTheFall})},
    {at:15,shot:shot([boss],1,{cut:true,view:herOwn})},
    {at:16,shot:shot([hero],1,{cut:true,view:fromTheFall})},
    {at:17,shot:shot([boss],1,{cut:true,view:oneByOne})},
    {at:18,shot:shot([hero],1,{cut:true,view:fromTheFall}),acts:[act(hero,boss,'reach',0,{rest:1,hold:true})]},
    {at:19,shot:shot([boss],1,{cut:true,view:oneIsHis}),acts:[act(boss,hero,'reach',0,{rest:1,hold:true})]}
  ]}
};
