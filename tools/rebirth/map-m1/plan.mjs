// The pass, drawn by hand. World metres: x east, y south, z up.
// Everything the sculptor, the compiler and the runtime share starts here.
export const GRID={cell:.8,width:168,height:184,origin:[-60,-66]};
export const PLAY=[-36,-51,49,45.5];
// Kept from the present map: the inn stands on its own yard.
export const YARD={x:-21.6,y:60.2,keep:10,blend:4.5};

// The climb. [x,y,z,half width]; `flat` is a clearing's radius.
export const CLIMB=[
  {at:[31,38.5,1.8],w:2.6,flat:5.5,name:'start'},
  {at:[30,31.5,2.9],w:2.2},
  {at:[26.4,25.6,4.4],w:2.3},
  {at:[20.8,19.8,6.1],w:2.6,flat:6.4,name:'cart'},
  {at:[15.6,15.9,7.0],w:1.9,name:'bridgeEast'},
  {at:[3.8,11.7,7.0],w:1.9,name:'bridgeWest'},
  {at:[-2.4,9.8,7.5],w:2.1},
  {at:[-10,8.4,9.1],w:2.2},
  {at:[-19.5,4.6,11.0],w:2.6,flat:7.6,name:'yard'},
  {at:[-26.6,-2.4,12.7],w:2.1},
  {at:[-25.6,-9.6,14.5],w:2.1},
  {at:[-18,-14.2,16.3],w:2.4,flat:3.6},
  {at:[-8.4,-17.4,17.35],w:2.4,flat:4.8,name:'roost'},
  {at:[2.2,-21.4,17.5],w:2.2,name:'ford'},
  {at:[11.5,-22.6,18.0],w:2.2},
  {at:[20,-20.6,18.7],w:2.2},
  {at:[28,-17.6,19.4],w:2.4,flat:5.6,name:'shelter'},
  {at:[35.6,-22,20.7],w:2.1},
  {at:[36.4,-30,22.8],w:2.2},
  {at:[29,-35,24.4],w:2.4,flat:3.4,name:'brow'},
  {at:[17,-38.5,25.6],w:3,flat:9.4,name:'crest'},
  {at:[15.6,-46.6,25.1],w:2.4,flat:3.2,name:'exit'},
];
// From the yard gate to the first battle.
export const WALK=[
  {at:[-20.70,60.20]},{at:[-20.54,60.77]},{at:[-18.4,60.9]},{at:[-13.6,61.6]},
  {at:[-7.8,62.9,-3.15],w:1.7},{at:[-3.2,62.7,-3.0],w:1.5},{at:[5.0,61.5,-3.0],w:1.5},
  {at:[11.4,60.3,-2.55],w:1.7},{at:[18.2,57.9,-1.5],w:1.7},{at:[24.4,53.6,-.45],w:1.8},
  {at:[29.0,48.4,.55],w:1.8},{at:[31.0,43.2,1.35],w:2.1},{at:[31,38.5,1.8],w:2.6},
];
// Between two boulders on the lip of the yard, worn by whoever wanted to look
// back once more: from the ledge behind them the inn's lamp can be seen.
export const LOOK=[
  {at:[-20.6,8.0,10.95],w:1.3},{at:[-21.4,11.4,10.35],w:.95},{at:[-22.0,13.4,9.75],w:1.1},{at:[-22.4,15.3,9.45],w:1.2,flat:2.0},
];
export const BRIDGES=[
  {id:'log-bridge',from:'bridgeEast',to:'bridgeWest',width:2.7,style:'timber',strength:.72},
  {id:'brook-bridge',start:[-2.9,62.66],end:[4.7,61.54],width:2.0,style:'timber',strength:.5},
];
// The stream, source to valley: bed level, half width of the bed, reach of the walls.
// Each pool is dug below its level and held by a sill; between sills the water runs.
export const STREAM=[
  [-15,-61,27.0,.6,9],[-11.5,-51,23.4,.7,8],[-9,-44.5,20.6,.8,7],
  [-7.6,-41.5,19.7,1.3,6.5],[-6.0,-38,19.7,1.4,6],[-4.6,-35.2,20.1,.9,5.5],
  [-1.6,-29.5,18.2,1.0,5],[.6,-25.6,16.9,1.7,4.6],[2.2,-21.4,16.86,1.9,4.4],[3.8,-17.6,16.86,1.7,3.6],[4.8,-15.5,17.06,1.3,2.6],
  [5.4,-13.9,16.5,1.3,2.2],[6.4,-11.4,2.3,2.6,6.6],[7.2,-8.8,1.9,3.0,6.8],[8.2,-5.2,2.3,2.7,6.6],[8.6,-3.2,3.0,2.1,6.2],
  [9.0,1.6,.9,2.3,5.8],[9.2,6,.72,2.2,5.8],[9.3,13.8,.72,2.2,5.3],[9.5,17,1.42,2.0,5.0],
  [8.9,21.6,-1.6,2.1,5.4],[7.9,27,-1.75,2.0,6.0],[7.0,32,-1.6,1.9,6.3],[6.4,34.6,-1.08,1.8,6.5],
  [4.6,42,-3.6,1.7,7.2],[2.4,52,-4.5,1.6,7.0],[1.3,58,-4.75,1.8,5.2],[.7,63,-4.75,1.7,5.0],[-.4,66.8,-4.06,1.5,5.6],
  [-3,72.5,-5.5,1.6,6.5],[-7,81.2,-6.6,1.8,7],
];
// Standing water: level and a point inside.
export const POOLS=[
  {id:'crown-spring',level:20.16,at:[-6.7,-39.6],sill:[-4.6,-35.2],flow:[.1,.24]},
  {id:'ford-water',level:17.1,at:[2.4,-20.6],sill:[4.8,-15.5],flow:[.06,.26]},
  {id:'fall-pool',level:3.05,at:[7.1,-9],sill:[8.6,-3.2],flow:[.05,.2]},
  {id:'gorge-run',level:1.46,at:[9.5,10],sill:[9.5,17],flow:[0,.3]},
  {id:'lower-run',level:-1.04,at:[8.2,27],sill:[6.4,34.6],flow:[-.08,.24]},
  {id:'brook',level:-4.02,at:[.9,61.5],sill:[-.4,66.8],flow:[-.05,.2]},
];
// A gravel bar under the east wall: whoever falls into the gorge walks out along it.
export const BAR=[[11.8,-8.2,3.25],[12.2,-3,3.2],[12.4,2.5,1.95],[12.6,9,1.62],[12.7,15.5,1.6],[12.2,20.5,.2],[11.4,27,-.85],[10.4,33.5,-.86],[10.6,39,-.6],[13.4,42.2,.2]];
export const LAMPS=[
  {id:'lamp-foot',xy:[28.5,35.6]},{id:'lamp-bridge',xy:[1.6,8.6]},{id:'lamp-yard',xy:[-22.9,-.6]},
  {id:'lamp-falls',xy:[-1.9,-23.2]},{id:'lamp-shelter',xy:[25.0,-21.5]},{id:'lamp-crest',xy:[23.4,-41.2]},
];
export const LOGS=[
  {id:'logs-yard',xy:[-15.4,-12.5],dir:[-.27,.963],run:22,foot:15,count:7},
  {id:'logs-brow',xy:[34.6,-41.4],dir:[-.82,.572],run:12.5,foot:10.5,count:6},
];
export const TREE={xy:[8.6,-41.6],yaw:.6};
export const SHRINE={xy:[21.4,-45.2],yaw:-.35};
export const CAIRN={xy:[13.4,-44.2],yaw:0};
export const CART={xy:[18.5,23.0],yaw:.65};
export const CAMP={xy:[31.6,-20.6],yaw:-.6};

// Mountain body: [x,y,z]. The surface runs smoothly through every point; ground marked with a radius keeps it.
export const MASS=[
  // valley floor, south
  [-60,81,3],[-46,80,7.5],[-34,80,8.5],[-20,80,-1],[-7,80,-5.0],[8,80,-3.4],[24,80,-1.6],[42,80,1.5],[60,80,6],[74,80,10],
  [-60,62,6],[-46,60,5],[-37,62,7.5],[10,70,-3.4],[24,68,-2.2],[40,66,.6],[56,64,5.5],[74,60,12],
  [-8,55,-1.6],[-9,48,2.2],[-20.5,49,-1.0],[-32,49,4.5],[-46,46,9],[-60,44,13],
  [15,51,-1.2],[14,44,.2],[19,38,1.6],[38,54,1.4],[46,50,4.5],[60,46,10.5],[74,42,18],
  // west flank under the yard
  [-14,38,3.2],[-24,37,2.0],[-21.5,43,1.0],[-36,36,8.5],[-48,32,14],[-60,28,20],
  [-6,30,2.6],[-14,24,4.0],[-24,22,5.2],[-34,20,8.4],[-6,20,4.6],[-12,16,6.2],[-22,14,7.4],[-31,10,10.6],[-42,14,16],[-60,8,27],
  [-36,0,14.6],[-46,-4,22],[-60,-10,34],
  // between second and third leg
  [-3,2,8.2],[-10,1,10.0],[-4,-6,11.6],[-12,-5,12.4],[-3.4,-13.2,17.5],[1.2,-14.6,17.9],[9.8,-14.8,17.9],[14.6,-16.0,17.8],[-34,-10,17.6],[-34,-20,22.5],[-44,-22,29],[-60,-28,42],
  // west peak
  [-24,-22,20.4],[-14,-26,21.0],[-24,-32,26],[-34,-34,32],[-22,-44,33],[-30,-50,41],[-42,-46,43],[-26,-62,44],[-44,-64,50],[-60,-50,50],[-60,-66,52],
  [-12,-34,22.8],[-14,-44,26.5],[-3,-38,21.8],[-4,-48,25],[-10,-64,32],[2,-56,27],
  // east bank: the old road's landslide
  [38,40,4.0],[37,32,5.4],[44,38,8],[34,24,7.4],[42,26,11.5],[52,30,16],[62,28,22],[74,24,28],
  [28,13,9.0],[22,8,9.4],[34,12,12.0],[44,12,18],[56,12,25],[74,6,36],
  [18,0,9.6],[26,1,11.4],[36,1,15.6],[46,-2,22.5],[60,-6,33],[74,-12,42],
  [16,-9,12.0],[25,-8,14.2],[34,-10,17.4],[43,-12,22.4],[54,-18,32],
  [14,-28,20.4],[24,-28,21.4],[43,-24,23.6],[45,-33,26.2],[52,-34,33],
  // crest and east peak
  [36,-38,26.4],[29,-41,26.2],[38,-46,33],[48,-46,42],[60,-34,42],[74,-34,48],[58,-52,49],[74,-60,50],[44,-60,44],[30,-54,30],[30,-64,28],
  [7,-33,22.6],[6,-44,25.6],[8,-51,25.6],[17,-54,22.8],[17,-65,14],[4,-65,23],
];
// Walls the eye should read as stone: line, height gained, and how sharply.
// Left of the direction of travel is the high side.
export const WALLS=[
  {id:'bench',line:[[2.6,-11.4],[-1.5,-9.8],[-7,-9.4],[-11.5,-10.2]],lift:4.2,soft:1.3,reach:6},
  {id:'yard-back',line:[[-20,-5.2],[-22,-7.6]],lift:2.2,soft:1.2,reach:4},
  {id:'yard-lip',line:[[-9,12.2],[-16,12.6],[-23,12.0],[-28.5,7.5]],lift:4.2,soft:1.3,reach:6},
  {id:'old-road',line:[[56,20],[47,17],[40,14.6],[34,12.2],[28.5,9.6],[21.5,9.4],[17.0,6.2]],lift:6.6,soft:1.4,reach:7},
  {id:'under-camp',line:[[54,-19],[46,-15.4],[40,-12.6],[33,-10.4],[25,-10.8],[16.5,-13.5],[11,-14.5]],lift:5.6,soft:1.4,reach:7},
  {id:'under-crest',line:[[33,-30.6],[26,-30.2],[18,-28.6],[9.4,-30.4],[4.5,-34.5]],lift:4.0,soft:1.5,reach:6},
];

// What people set down here, each on its own small shelf.
export const PASS_SET={lamps:LAMPS,logs:LOGS,tree:TREE,shrine:SHRINE,cart:CART,camp:CAMP};
