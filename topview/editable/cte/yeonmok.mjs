// The mountain from the tavern to the last yard. Run only on the original
// inputs, writing a new study. The editor's final HMAP remains authoritative.
import {readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {MODULES,fbm,seedOf,smooth,smax} from '../../editor/landform-presets.mjs';
import {addTerrainKits} from '../../editor/terrain-kit.mjs';
import {buildCtePacket,loadCteMap,serializeCteMap} from '../../src/cte/map.mjs';
import {makeRockProfile} from '../../src/cte/rock-surface.mjs';
import {meshTerrainBody} from '../../src/cte/terrain-sculpt.mjs';
import {paintTerrainCell} from '../../src/cte/environment-catalog.mjs';
import {vegetationProfile,vegetationVariation,vegetationRandom} from '../../src/cte/vegetation.mjs';

const [input,output]=process.argv.slice(2),raw=await readFile(input);
const scene=loadCteMap(raw.toString()),stage=scene.campaign.stage;
const bases={
  "1": "ec2ce15116c8e0f593acd38b6cc7aa64d0b40afe9b306fdb5def2908861b7c9a",
  "2": "ed0f09981925a02861309049e02cb70eb5b29724baddb5ffcc83fcab86dcd3a4",
  "3": "00d5a04314a7e53f8db1c199093e170e1def5e95337eb2d8930a767ce3aaca7a",
  "4": "95a54b6c1bccb87083cf0181de397ccd68380a7e21d4da9c12e7ced2db1fcbf4",
  "5": "13f6af844da7e8bafc9e167113a5ec30772dd5c869f65c0638ed73222da745c5",
  "6": "cef5b82f8035d0b0adc19fad2ab8d0ab3c93499d426321197847e81469e0f6f5",
  "7": "12dde69b5e02be4bf4fe78c2792d6d1b3cad11ec531a1dd2fc51d6f3ce3219a7",
  "8": "670f24602c523cfbb319aec8758eafc9710c3484daa0903c3c6f3fe1db8ad2b3",
  "9": "46a764f6a957f55a99c3b8b140e944662a0a32faaa2495e56ff9d257c8ebf55d",
  "10": "82ade63d9f3d9d760e4c03ce7754856dd5d4a4df5611e2388ae0a291ec2be5c0"
};
if(createHash('sha256').update(raw).digest('hex')!==bases[stage])
  throw Error('원본은 861567d62의 final.hmap.json입니다. 편집본을 덮어쓰지 마세요.');
const catalog=JSON.parse(await readFile(new URL('../terrain/doodads.json',import.meta.url)));
const seed=seedOf(1894,'yeonmok-'+(stage===10?9:stage));
const kits=[],ridges=[],beds=[],art=[],glades=[];
const ridge=(id,width,footZ,...points)=>ridges.push(MODULES.spur({
  id,points,width,footZ,shape:1.03,rough:width*.17,rockiness:.7
},seed));
// XYZ is the buried foot, followed by the silhouette in metres.
function rock(id,use,at,width,depth,height,yawDeg,lean=0,extra={}){
  kits.push({id,use,at,width,depth,height,yawDeg,lean,mode:'embed',
    step:Math.max(.5,Math.min(3.8,Math.min(width,height,depth)*.218,
      Math.max(width,height,depth)/(use==='stone-arch'?26:17))),...extra});
}
const wall=(id,...v)=>rock(id,'wall',...v);
const slab=(id,...v)=>rock(id,'shelf',...v);
const peak=(id,...v)=>rock(id,'spire',...v);
function far(id,at,width,depth,height,yawDeg,lean){
  rock(id,'wall',at,width,depth,height,yawDeg,lean,{mode:'scenic',step:Math.min(4,depth/3)});
}
function bed(material,x,y,rx,ry,angle=0){beds.push({material,x,y,rx,ry,angle});}
function glade(x,y,rx,ry,angle=0){glades.push({x,y,rx,ry,angle});}
function ellipse(x,y,e){
  const a=e.angle,c=Math.cos(a),s=Math.sin(a),dx=x-e.x,dy=y-e.y;
  return Math.hypot((dx*c+dy*s)/e.rx,(dy*c-dx*s)/e.ry);
}
function place(asset,...places){
  for(const [x,y,rotation=0,scale=1,extension] of places){
    const id='valley-'+asset.replaceAll('_','-')+'-'+art.filter(e=>e.asset===asset).length;
    const row={id,asset,kind:'doodad',x,y,rotation,scale,surfaceId:'ground'};
    if(vegetationProfile(asset)){
      row.slopeAdapt=true;
      row.variation=vegetationVariation(asset,seedOf(seed,id),.53);
    }
    if(extension)row.trunkExtension=extension;
    art.push(row);
  }
}
function course(...points){
  for(const [x,y,rotation,scale] of points)place('terrace_wall',[x,y,rotation,scale]);
}

function foothill(){
  // A low orchard in the lee of the tavern and the much higher pass
  // glimpsed through the two creeks. Keep the V4 walk and its props intact.
  ridge('mulberry',15,-1,[-54,28,18],[-32,36,11],[-17,35,6],[2,28,4]);
  ridge('apron',14,0,[-47,80,14],[-27,95,16],[1,97,11],[14,94,16]);
  ridge('green-sleeve',11,-1,[2,-1,10],[9,8,6],[8,20,4],[4,33,2.8]);
  ridge('crane',14,3,[36,-4,12],[47,1,15],[64,-3,21],[72,6,14]);
  ridge('ox-back',11,0,[72,35,8],[65,48,5],[58,56,3]);
  wall('bowl',[-31,38,2],15,7.6,10,-14,-.18,{profile:'granite-fractured'});
  slab('swallows',[-14,37,1],8,5.6,5.6,17);
  wall('ridge-cairn',[45,7.3,6],11,6,11,24,.16,{profile:'granite-fractured'});
  slab('shrine-brow',[58.5,27.4,2.3],7.4,5.8,6.9,-52);
  slab('millstone',[23,25,-.4],6.3,4,3,25);
  slab('ducks',[38.3,55.5,-.55],7,5,3.7,-23);
  far('pine-pass',[14,-26,-4],42,18,33,13,.28);
  far('far-crane',[53,-42,-6],50,25,46,26,-.22);
  bed('dirt',-21,60,6.2,3.6,.32);
  bed('path',-15.5,59,3.8,1.1,-.31);
  bed('dirt',20,35,5,2.5,-.43);
  bed('slate-weathered',47.8,23.3,3.6,2.1,.6);
  glade(-20,58,10,6);glade(17,40,7,5,-.8);glade(32,34,9,5);
  place('pine_a',[-30,54,.94,1.54,2.7],[-14.6,52,-1,1.33,1.2],[21,28,1,1.48,1.8],[53,20,.42,1.52,2]);
  place('pine_b',[-32.3,52.5,2,1.14,2.4],[40.4,31,.38,1.45,2],[24,43,.85,1.37,2]);
  place('cut-log',[-25.7,62,.18,1.28],[-25.8,62.8,-.13,.89]);
  place('cargo_basket',[-21,62.5,.35,.84]);
  place('washstones',[27.7,29,.8,1.3],[35.8,21,.33,1.26]);
  place('seonang-cairn',[46.2,25.8,.7,1.14],[55.7,16,0,1.3]);
  place('ritual_rope',[50.5,21,.51,1.26]);
  place('jangseung-worn',[25.9,37,-.71,1.06]);
  course([47,20,.33,1.16]);
}
function river(){
  // A long, scalloped wall of eroded stone on the high bank. The funeral
  // procession on the low bank appears through gaps in the old pines.
  ridge('high-bank',14,7,[-3,84,21],[4,57,28],[7,36,19],[0,18,16]);
  ridge('tiger',12,1,[85,-5,21],[75,23,18],[78,43,13],[90,56,18]);
  ridge('reeds',10,0,[88,68,10],[75,80,6],[82,97,8]);
  ridge('heron',8,2,[54,4,5.7],[59,17,8.4],[64,33,10]);
  wall('split-tail',[10,62,11],21,9,16,75,.13);
  wall('pinion',[10.7,30,7],12,7,17,-68,-.21,{profile:'granite-fractured'});
  slab('high-beak',[27.3,41,5],10.5,7.8,11.4,69);
  slab('folded-wing',[31,64,5],8,5.5,11.8,81);
  slab('breast',[37,90,3],12,7,12,74);
  wall('reed-cliff',[69,41,3],18,10,14,67,-.19);
  wall('shrike',[60,23,4],10,6,8,-42,.25,{profile:'layered-weathered'});
  slab('trailing-cloth',[73,75,.36],11.3,6.2,5.46,-49);
  far('upstream',[8,-23,-3],40,14,34,-22,.22);
  far('far-eaves',[68,-31,-8],52,19,42,22,-.24);
  bed('dirt',66.6,94,6.7,4.6,.3);bed('slate-weathered',46,10.6,4.1,2.2,-.35);
  bed('dirt',55.3,67.3,4.1,2.7,-.51);bed('path',50.2,50,1.65,8,-.17);
  glade(25,97,5.9,8);glade(66,92,7,6);glade(53,68,9,5);glade(45,23,4,15,-.19);
  place('pine_a',[30.1,87.7,2,1.53,3.2],[24,32,.8,1.56,1.62],[51,30,.2,1.5,1.84],[59.4,62,1.7,1.52,2]);
  place('pine_b',[30,84.2,.74,1.31,1.42],[60.7,63.6,.3,1.14,2.53],[42.5,12,.4,1.48,2.1],[68.7,82.3,2,1.44,2.2]);
  place('funeral_flags',[62,92,-.85,1.32],[51,19,.9,1.1]);
  place('stone_lantern',[45,9,0,1.28],[53.4,71,0,1.1]);
  place('jangseung-quiet',[54,66,.43,1.25]);
  place('jangseung-worn',[24.8,11.8,-.78,1.16]);
  place('ritual_rope',[69.5,89,1.5,1.38],[43.5,10.5,-.73,1.27]);
  place('seonang-cairn',[53.3,65,0,1.1],[68.5,88.9,0,1.42]);
  place('washstones',[39,26,.84,1.34],[45.2,86,.23,1.43],[42.7,57,.4,1.29]);
  course([49.7,7,.47,1.1],[46.6,6.4,.16,1.02],[43.3,6.5,-.17,1.08]);
}
function ferry(){
  scene.environment.title='서낭나루';
  // Layered river terraces. The grain and boat sheds spill toward the
  // ferry. The far side is a narrow shore beneath a high rock nose.
  ridge('hollow',14,10,[-15,4,22],[17,9,23],[32,6,16],[44,-2,19]);
  ridge('quarry',12,9,[62,1,18],[79,8,25],[95,-6,22],[108,4,26]);
  ridge('kiln',8,3,[100,40,10],[94,32,9],[98,23,11]);
  ridge('potters',9,5,[14,16,12],[23,20,11],[30,30,8.9]);
  wall('rain-swallow',[21,15,9],21,9,13,18,-.19,{profile:'granite-fractured'});
  slab('baskets',[15,24,6.5],11,6.7,6.1,-26);
  slab('terrace',[43.5,26,5.6],11,5.7,6.8,-17);
  wall('clay',[68,17,7],13,7,11,-24,.13,{profile:'layered-weathered'});
  peak('kiln-chimney',[78,12,10],11,10,17,-10,.21);
  slab('turtles',[11,53,-1],10,6,4.1,-31);
  slab('jetty-stone',[72,52,-.72],9.4,6.9,5.1,27);
  wall('river-tooth',[97,53,-1.5],8,5.3,7,27,.17,{profile:'granite-fractured'});
  slab('shoal',[29,72.5,-1.8],10,3.6,5.75,-13);
  far('downstream',[19,96,-4],48,20,28,5,-.22);
  far('old-quarry',[93,106,-6],49,19,41,9,.27);
  bed('dirt',30,49,11,5,-.2);bed('path',23.5,51,2.1,5,.6);
  bed('dirt',67,42,10,4.6,.06);bed('dirt',89,44,5.6,4,-.3);
  bed('slate-weathered',59,22,4.6,3.8,.1);
  glade(27,47,13,10);glade(62,43,16,8);glade(87,42,10,6);
  place('hut',[46.8,35,-.12,1.39],[54.6,34,.36,1.21],[79.3,39,-.33,1.28],[35.2,16,.4,1.19]);
  place('shed',[20.72,39.3,.28,1.1],[72.7,32.3,-.24,1.02],[83,45,.1,1.24]);
  place('well',[51.8,37.3,.08,1.16]);
  place('firewood-stack',[48.7,37.25,-.12,1.05],[80.36,45.5,.53,1.08]);
  place('cargo_sack',[20.1,52.6,.5,1.2],[30.6,49.7,.09,1.33],[85.6,44.5,.31,1.44]);
  place('cargo_crate',[19.4,51,.35,1.32],[21,51.3,-.2,1.04],[85.6,46.4,-.06,1.3]);
  place('cargo_basket',[19.2,53.76,1,1.04],[36.3,47,.5,1.54],[63.6,40.6,-.3,1.24]);
  place('pine_a',[24,37,1,1.45,2.4],[45,41.3,-.84,1.33,2],[67,31.5,.57,1.42,3],[85,36,1.5,1.52,2.7]);
  place('pine_b',[43.8,42,-.6,1.16,1.49],[81,36,2,1.19,2],[31,29,.7,1.27,2]);
  place('ritual_rope',[33,30,-.52,1.28]);place('stone_lantern',[35.6,31.2,0,1.3]);
  course([45.25,39.5,.08,1.18],[48.65,39.6,.03,1.14],
    [75,40,-.56,1.1],[77.7,41.8,-.14,1.06]);
}

function gate(){
  // The two granite leaves of the pass part just behind the old timber gate.
  ridge('monk',14,3,[-1,47,14],[4,18,24],[15,6,19],[21,-2,27]);
  ridge('left-leaf',11,3,[15,2,19],[28,14,17],[32,26,11],[32,37,6]);
  ridge('right-leaf',12,3,[69,-2,28],[67,14,22],[65,28,12],[61,46,5]);
  ridge('defile',10,3,[96,0,29],[96,27,23],[91,49,14],[96,68,8]);
  ridge('shoulder',12,0,[1,51,11],[6,68,9],[-3,85,17]);
  ridge('cedars',10,1,[70,97,13],[78,83,11],[76,71,7],[81,54,6]);
  wall('left-wing',[25,12,7],22,11,27,42,-.12);
  peak('gwan',[32,23,4],13,11,31,30,.28);
  slab('west-eave',[33,33,3.3],9,6,10,57);
  peak('hairpin',[64,23.8,3.6],7.2,8,21,139,-.18);
  wall('eastern-screen',[68,18,5],22,12,35,101,.12);
  wall('east-rib',[66.5,35,3],14,6.4,13,116,-.24);
  slab('tooth',[63,43,1.4],10,6,6.2,117);
  wall('outer-watch',[10,24,5],24,10,27,76,.08);
  wall('outer-quarry',[89,38,7],17,8,20,109,-.18);
  slab('shorn',[81,58,1.5],13,9,10.2,103);
  slab('broken-leaf',[13,48,.9],15,9,10,-31);
  far('beyond-gate',[41,-31,-3],34,16,47,33,.08);
  far('cloud-stair',[83,-23,0],39,13,35,-20,.26);
  bed('slate-weathered',39,34,6,2,1.2);bed('dirt',49,34,8,5);
  bed('dirt',48,17,10,4);bed('path',49,27,2.7,8);
  glade(49,62,7,10);glade(49,37,10,13);glade(48,20,10,9);
  place('jangseung-watch',[43.1,34,.26,1.52]);
  place('jangseung-worn',[55.6,34,-.25,1.39]);
  place('stone_lantern',[45.7,31.8,0,1.2],[52.7,31.5,.2,1.17]);
  place('ritual_rope',[43.1,36,.3,1.23]);
  place('seonang-cairn',[56,44.6,1.1,1.19],[54.7,45.4,-1,.8]);
  place('pine_b',[35.2,40,.65,1.51,3],[56,23.5,2.5,1.58,3.3],[76,28,1.3,1.25]);
  place('pine_a',[40.1,25,1.6,1.44,2],[65.4,51.5,.48,1.38,2.2],[38,44,.6,1.24]);
  place('firewood-stack',[39.7,21,1.4,1.08],[54.8,21.4,.2,.85]);
  place('cargo_sack',[42.1,21.6,2,1.2],[56,21,1.2,1]);
  course([40.1,26.5,.27,1.12],[43.3,26,.08,1.07],[55.5,26.4,-.28,1.14]);
}

function village(){
  // The pass opens up again. Houses in three little fan-shaped terraces
  // face the water, with bare outcrops where the stream undercut the banks.
  ridge('foreland',14,6,[-6,-4,25],[7,21,18],[10,41,14],[4,69,11]);
  ridge('outfield',14,2,[4,47,10],[16,51,8],[23,59,5.4]);
  ridge('shrine-hill',10,6,[5,5,20],[19,8,15],[24,16,11]);
  ridge('west-field',11,3,[-6,84,11],[8,83,7],[15,93,5]);
  ridge('east-field',12,3,[94,52,12],[83,57,9.6],[78,70,6.8]);
  ridge('far-side',13,3,[64,0,15],[83,9,18],[93,24,15],[90,38,9]);
  ridge('walnut',11,4,[81,124,15],[85,96,11],[79,89,7.2]);
  wall('rocky-weir',[13,39,6],15,8,12,71,.23);
  slab('toad',[32,54,2],9,6,5.4,-18);
  wall('northern-knoll',[14,12,8],19,11,16,45,.29);
  slab('cat',[6.6,25,7],10,6,7.1,8);
  wall('granary',[82.4,54,4],13,8,14,117,.14);
  wall('old-bend',[61,26,6],17,9,13,32,.07);
  slab('fisher',[59.5,56,2.4],8,5.1,6,58);
  slab('molars',[82,92,3.4],13,8,9,32);
  wall('doorstone',[2,77,4],13,8,10,131,.1);
  far('ravine',[6,-29,-23],50,16,61,28,.25);
  far('north-bank',[63,-22,-24],38,15,56,-27,-.25);
  bed('dirt',23,82,12,7,.1);bed('dirt',70,74,10,7,-.48);
  bed('dirt',22,25,10,5);bed('dirt',30,13,5.2,3);
  bed('path',31,87,8,1.4,.42);bed('path',64,78,7,1.07,-.64);
  glade(12,115,7,9);glade(24,82,13,8);glade(70,76,10,8);
  glade(26,26,11,8);glade(53,88,15,9);
  place('hut',[17,81.4,.16,.89],[22.4,75.2,-.09,.93],[78.9,66,-.62,1.04],[18.1,25.5,.43,.92]);
  place('shed',[72,62.5,-.45,.96],[79,75.2,-1.4,.9],[26.4,32.3,.8,.92]);
  place('firewood-stack',[19.2,80.9,1.35,1.3],[25.9,76,-.45,1.31],[75.2,71.6,.5,1.25],[21,28.1,.38,1.1]);
  place('cargo_basket',[21,85,.5,1.1],[70.7,77,.5,1.1],[67,75,.8,1],[18,28.3,1.7,1.28]);
  place('cargo_sack',[29,81,1.3,1.08],[65.2,74,.3,1.24]);
  place('pine_b',[19.2,89,.41,1.37,2],[70.4,82.5,2.31,1.52,3.5],[16,29,.4,1.27,2]);
  place('pine_a',[25.5,11,1.6,1.53,2.62],[82,73,.8,1.33,1.8],[27.4,72,.61,1.24,1.32]);
  place('seonang-cairn',[30,14.6,.7,1.42],[31.6,14,2.7,.75],[34.6,86.7,.7,1.01]);
  place('ritual_rope',[30,16.4,.2,1]);
  place('jangseung-quiet',[63.9,81.1,.4,1.16]);
  course([16,89.7,-.12,1.14],[19.2,90.1,.02,1.1],[22.5,89.8,.14,1.08],
    [21.2,78.3,.02,1.13],[24.3,78.1,.1,1.07],[72.5,69.1,.45,1.2],[75.6,67.7,.49,1.03],
    [76,78.7,.72,1.14],[78.5,76.8,.4,1.06],[20,30.9,-.11,1.14],[23,30.6,.16,1.03]);
}

function bier(){
  // Inverted fan. The sunset breaks against the stone ribs above the
  // empty bier. Old cloth repeats the colours of the second chapter.
  ridge('pall',14,4,[4,27,21],[7,8,25],[33,4,19],[46,5,23],[68,2,17]);
  ridge('shroud',15,5,[64,-1,20],[85,4,27],[97,7,23],[110,1,20],[132,8,27]);
  ridge('right-wall',13,4,[136,9,21],[133,31,14],[137,48,19],[134,72,11]);
  ridge('west-wall',12,4,[1,12,18],[2,35,16],[-1,63,21],[5,78,10]);
  ridge('knuckle',9,3,[36,12,11],[40,26,9],[48,33,8],[53,42,5]);
  ridge('closed-hand',9,3,[96,9,14],[99,27,10],[95,47,8],[93,62,6]);
  ridge('hump',13,2,[30,104,14],[40,90,8],[41,77,5.8]);
  wall('lacquer',[25,8,8],33,11,21,6,.12);
  wall('broken-hinge',[42,22,6],19,9,17,53,-.24);
  slab('eave',[49,37,3.2],13,6.3,10.7,54);
  wall('lid',[80,6.7,8],24,8,24,-9,.22);
  peak('nail',[70,13,5.3],8,7,23,34,.29);
  wall('far-wrist',[99,20,7],19,10,23,91,.27);
  slab('shut-eye',[96,36,3],17,9,13,99);
  peak('thumb',[92,50,4],10,8,17,142,.29);
  wall('screen',[130,45,5],20,10,22,92,-.16);
  wall('spine',[11,37,4],22,10,20,-67,.18);
  slab('mourner',[41,85,2],17,8,10,101);
  far('sundown',[58,-33,-2],65,20,40,-13,.22);
  bed('slate-weathered',80,16,13,4,-.2);bed('dirt',84,22,8,6);
  bed('dirt',32,40,12,6,-.42);bed('dirt',111,46,12,7);bed('path',75,43,1.1,12,.19);
  glade(119,93,6,9);glade(83,26,9,12);glade(33,40,11,6);glade(112,43,13,6);
  place('funeral_flags',[79.2,20.7,-.84,1.44],[88.7,18.8,1.2,1.32],[32,38,.21,1.2],[111,43,-.6,1.12]);
  place('ritual_rope',[80.5,16.5,.15,1.46],[87,17.4,.06,1.52],[28,39,.24,1.18],[114,45,-.53,1.43]);
  place('stone_lantern',[79.6,24,.23,1.12],[88.4,23.7,-.22,1.27],[29.4,39.1,-1,1.16],[115,43,.3,1.12]);
  place('jangseung-worn',[71,35.8,1.1,1.51],[86.6,41.2,-.56,1.52]);
  place('seonang-cairn',[76.7,20.4,.56,1.37],[90.3,22.3,1.7,1.12],[108.6,40,1,1.03]);
  place('pine_a',[67.3,20.8,1.18,1.58,3.1],[42.3,46.4,1.1,1.45,2.3],[88.8,29,.1,1.47,3.2]);
  place('pine_b',[90,17.8,1,1.52,2.43],[117.8,37,2.4,1.48,2],[26.5,32,.8,1.58,3.5]);
  place('deadfall',[57,39,-.32,1.37],[118,52,-1.3,1.26],[38,47,-.44,1.25]);
  course([80,15,.08,1.1],[83.2,14.7,.04,1.15],[86.5,14.7,-.14,1.05],[89.5,15.4,-.28,1]);
}

function cataracts(){
  // Broaden the daylight opening on the east bank without sculpting
  // through the receiver, quest target, catchment or falling water.
  const cave=scene.terrain.volumeSculpt;
  cave.surfaceProfile=makeRockProfile('flowstone-eroded',cave.formation.seed,cave.step);
  for(const op of cave.ops)if(op.tool==='push'){
    op.radius*=1.26;
    op.center[2]+=.14;
  }
  bed('dirt',40,66,5.2,3.3);bed('slate-weathered',74,64,5,3,.41);
  bed('rock-wet',78,51,3,6,.35);
  glade(16,75,6,8);glade(40,70,7,9);glade(73,69,8,11);
  glade(56,50,12,18);glade(85,44,7,7);
  place('cave-oil-lamp',[40.72,67.3,.5,1.22],[82.7,46.6,.4,1.35]);
  place('stone_lantern',[37.3,68,.5,1.38]);
  place('seonang-cairn',[43.7,66.6,1.4,1.21],[79.6,65.8,-.6,1.14]);
  place('jangseung-quiet',[34.3,65.2,.42,1.3]);
  place('washstones',[48.1,49,1.7,1.52],[76,68,.25,1.46],[80.5,55,.4,1.27]);
  place('pine_b',[31,60,1.6,1.42,2.14],[81,66.7,-1.4,1.57,2.51]);
}

function ravine(){
  // A split lip catches light from the sky. Keep the lower crossing and
  // the landing beside the injured carrier free of planted trunks.
  const cave=scene.terrain.volumeSculpt;
  for(const op of cave.ops)if(op.tool==='push'){
    if(op.direction[2]>.55)op.radius*=1.18;
    else if(op.center[1]>29)op.radius*=1.15;
  }
  bed('dirt',44,62,5.6,3.6);bed('dirt',116,53,5.2,4.6);
  bed('slate-weathered',50.8,26,4.9,5,.7);bed('slate-weathered',77,22,4.4,3.3);
  glade(13,62.5,6,9);glade(44,63,7,6);glade(67,64,16,4);
  glade(28,35,6.5,5);glade(50,23,5,6);glade(79,23,6,6);
  place('cut-log',[47.5,24.8,-.46,1.25],[81,21.5,.98,1.07],[43.4,60,.32,.93]);
  place('ritual_rope',[35.9,36.1,.07,1.18],[113.3,53.8,-.64,1.38]);
  place('seonang-cairn',[32.5,35.4,-.3,1.39],[110.8,54.6,.51,1.03]);
  place('cave-oil-lamp',[28.6,34.4,.32,1.4],[44.8,63.1,.3,1.1]);
  place('cargo_basket',[117.2,53.8,.2,1.17]);
  place('deadfall',[48,28,1.4,1.3],[83,25.3,.4,1.07]);
}

function sanctuary(){
  // One landscape, even inside the playable bounds of only one chapter.
  // The leafless forecourt gradually opens onto the crown and two altars.
  bed('dirt',49,29.5,10,5.3);bed('path',49.5,31,2.9,6.5,.17);
  bed('dirt',29,33.4,4,3.3);bed('dirt',68,37,5.4,3.1,-.15);
  bed('slate-weathered',37,26,5,3,.58);bed('slate-weathered',62,26,5,3,-.55);
  bed('dirt',92,36,5,4,.37);bed('dirt',36,75,6,4);
  glade(14,92,6,9);glade(36.5,77,6,10);glade(36,68,6,8);
  glade(28,36,6,10);glade(67,40,6.7,9);glade(50,33,13,17,.17);
  glade(48,51,7,12,-.1);glade(93,41,8,11);glade(113,81,6.5,7);
  place('stone_lantern',[40.3,37,.31,1.12],[57.8,37,-.22,1.27]);
  place('seonang-cairn',[38.6,37.4,.76,1.19],[59.2,36.9,1.8,.85],[91.1,38.7,-1.2,.96]);
  place('cave-candle',[40.85,37.6,.62,1.05],[57.2,37.4,.6,1.22]);
  place('ritual_rope',[58.2,33,1.1,1.13],[38.7,34,-.81,1.25]);
  place('cave-oil-lamp',[111.5,81.5,.14,1.2],[94,36.6,.02,1.07]);
  place('firewood-stack',[45,79,.3,1.1],[98.3,67,1.53,.92]);
}

const chapters={1:foothill,2:river,3:ferry,4:gate,5:cataracts,6:ravine,7:village,8:bier,9:sanctuary,10:sanctuary};
chapters[stage]();

// Heights in world metres. Keep channels, deck abutments and discontinuous
// ground vertices tied to their original authored water levels.
const {grid:{origin:[ox,oy],width:w,height:h,cellMeters:m},terrain:t}=scene;
const stride=w+1,keep=new Float32Array(t.heights.length);
function protect(x,y,r){
  const px=(x-ox)/m,py=(y-oy)/m,n=(r+3)/m;
  for(let j=Math.max(0,Math.floor(py-n));j<=Math.min(h,py+n);j++)
    for(let i=Math.max(0,Math.floor(px-n));i<=Math.min(w,px+n);i++){
      const k=j*stride+i;
      keep[k]=Math.max(keep[k],smooth((r+3-m*Math.hypot(i-px,j-py))/3));
    }
}
function land(){
  if(stage===1){
    // Preserve the ground under the animated tavern departure and its mounted cues.
    protect(56,18,3);
    for(const p of scene.entities)if(/^(v4-|rest-)/.test(p.id)&&p.x!=null)protect(p.x,p.y,2.6);
    for(const {id,rect:r} of scene.locations)if(id.startsWith('v4-trail-'))
      protect(r.x+r.width/2,r.y+r.height/2,2.3);
  }
  if(stage===2)for(let x=2;x<=27;x++)protect(x,98-x*.26,3.4);
  for(const water of scene.water)for(const [i,j] of water.cells)protect(ox+(i+.5)*m,oy+(j+.5)*m,1.5);
  for(const {x,y} of t.splitVertices??[])protect(ox+x*m,oy+y*m,1.4);
  for(const {start,end,width} of scene.structures){
    for(const point of [start,end])protect(...point,width*.6+1.5);
  }
  const added=t.heights.map((z,k)=>{
    if(keep[k]===1)return 0;
    const x=ox+k%stride*m,y=oy+Math.floor(k/stride)*m;
    const dx=1.45*fbm(seed,x,y,7),dy=1.6*fbm(seed+2,x,y,8);
    let high=z;
    for(const ridge of ridges){
      const p=ridge.sample(x+dx,y+dy);
      if(p)high+=(smax(high,p.v,1.4)-high)*p.w;
    }
    return (high-z)*(1-keep[k]);
  });
  t.heights=t.heights.map((z,k)=>added[k]?+(z+added[k]).toFixed(4):z);
}
if(ridges.length)land();
// The foundations of the inhabited terraces follow the bank's fall.
function terrace(x,y,rx,ry,level,grade=0,tilt=0){
  t.heights=t.heights.map((z,i)=>{
    const dx=ox+i%stride*m-x,dy=oy+Math.floor(i/stride)*m-y;
    const dist=Math.max(Math.abs(dx)-rx,Math.abs(dy)-ry);
    return dist<2.6?+(z+(level+dy*grade+dx*tilt-z)*smooth(1-dist/2.6)).toFixed(4):z;
  });
}
if(stage===4){
  terrace(89,15.4,2.7,3.8,11.58,-.06,.23);
  terrace(42.6,20.7,4.2,5.3,3.85,-.08,-.05);
  terrace(54.8,19.6,3.7,5,3.73,-.076,.04);
  terrace(55.8,30,4,4.7,3.09,-.025,.024);
}
if(stage===8)terrace(84,18,7.8,5.1,6.68,-.195,-.023);
if(stage===7){
  terrace(16.6,83.3,6.4,9.1,4.27,-.07,-.11);
  terrace(22,76,4,2.5,3.78,-.14,.04);
  terrace(78,67.7,4,4.3,5.48,-.15,.042);
  terrace(72,63.2,3,2.4,5.57,-.08,.12);
  terrace(78,75.6,3,2.4,4.25,-.076,.052);
  terrace(20,25.8,6,6.7,10.34,-.112,-.082);
  terrace(26.4,32.6,2.72,2.7,8.21,-.19,-.16);
  terrace(31,30.5,2.5,3.2,7.27,-.19,-.22);
  terrace(78.6,21.4,2.7,4,10.5,-.13,.05);
}
if(stage===3){
  terrace(22,39.6,3.1,2.6,4.56,-.072);
  terrace(29.5,44.8,5.15,5.85,2.72,-.205,.043);
  terrace(37.8,44,3,3.7,3.71,-.04);
  terrace(48,36.3,8.7,4.1,5.8,-.085,-.045);
  terrace(72.8,33.2,3.6,3.34,7.28,-.155);
  terrace(79.1,28.3,2.9,1.73,9.26,-.16);
  terrace(78,40,4.4,3.02,5.23,-.076);
  terrace(84,45,4.5,3,4.47,-.06,.04);
  terrace(40.4,41.7,2.5,2.9,4.41,-.225,.036);
}
if(stage===1){
  const z=t.heights[Math.round(18/m)*stride+Math.round((56.9-ox)/m)];
  t.heights=t.heights.map((v,i)=>{
    const r=Math.hypot(ox+i%stride*m-56.9,oy+Math.floor(i/stride)*m-18.1);
    return r<3.9?+(v+(z-v)*.87*smooth((3.9-r)/1.94)).toFixed(4):v;
  });
}

const toes=kits.filter(k=>k.mode==='embed').map(({at:[x,y],width,depth,yawDeg})=>
  ({x,y,rx:width*.62+1,ry:depth*.62+1,angle:yawDeg*Math.PI/180}));
for(let i=0;i<w*h;i++){
  const x=ox+(i%w+.5)*m,y=oy+(Math.floor(i/w)+.5)*m;
  const k=i+Math.floor(i/w),n=fbm(seed,x,y,3.7);
  const slope=Math.max(Math.abs(t.heights[k]-t.heights[k+1]),Math.abs(t.heights[k]-t.heights[k+stride]))/m;
  const rock=toes.some(e=>ellipse(x,y,e)<1+n*.17);
  const bed=beds.findLast(e=>ellipse(x,y,e)<1+n*.2);
  if(rock||ridges.length&&slope>1.16+n*.29&&!keep[k])paintTerrainCell(t,i,'rock');
  else if(bed)paintTerrainCell(t,i,bed.material);
}
const map=kits.length?addTerrainKits(scene,{seed,kits,allowThrough:true}).map:scene;
// The joint can extend beyond the design ellipse on the leaning side.
// Derive the actual planting exclusion from the same closed rock surfaces.
const footprint=new Set();
for(const body of map.terrainBodies??[]){
  if(!body.embed||!kits.some(k=>k.id===body.id))continue;
  for(const face of meshTerrainBody(body)){
    const xs=face.map(p=>(p[0]-ox)/m),ys=face.map(p=>(p[1]-oy)/m);
    for(let j=Math.floor(Math.min(...ys));j<=Math.max(...ys);j++)
      for(let i=Math.floor(Math.min(...xs));i<=Math.max(...xs);i++)footprint.add(j*w+i);
  }
}
for(const i of footprint)if(t.materials[i]==='path')paintTerrainCell(map.terrain,i,'rock');
function underRock(e){
  const x=(e.x-ox)/m,y=(e.y-oy)/m,r=(.85*e.scale+.18)/m;
  for(let j=Math.floor(y-r);j<=y+r;j++)for(let i=Math.floor(x-r);i<=x+r;i++)
    if(footprint.has(j*w+i))return true;
  return false;
}
const planted=e=>e.id.startsWith('draft-veg-')||e.id.startsWith('wc-veg-');
const retained=map.entities.filter(e=>!planted(e));
const trees=retained.filter(p=>p.asset.startsWith('pine'));
const garden=map.entities.filter(planted).filter(e=>{
  if(underRock(e))return false;
  if(stage===2&&e.x<26&&Math.abs(e.y-97.5+e.x*.235)<1.35)return false;
  if(art.some(p=>Math.hypot(e.x-p.x,e.y-p.y)<1.45*p.scale))return false;
  const grove=glades.some(g=>ellipse(e.x,e.y,g)<1);
  if(grove)return !e.asset.startsWith('pine')&&vegetationRandom(seed,e.id)>.58;
  if(stage>=9&&e.asset.startsWith('pine')){
    // Allow clustered stands on the rim. Give individual crowns room over
    // the shrines, where overlapping foliage also costs the most to draw.
    const edge=e.x<9||e.x>113||e.y<10||e.y>93;
    if(trees.some(p=>Math.hypot(e.x-p.x,e.y-p.y)<(edge?3.9:6.1)))return false;
    trees.push(e);
  }
  return true;
});
map.entities=[...retained,...art,...garden];
// Only prune automatic vegetation that no longer has a valid contact.
// Any authored conflict must be resolved in the chapter itself.
const packet=buildCtePacket(map,catalog,{draft:true});
const culled=new Set();
for(const {id,message} of packet.diagnostics){
  if(id?.startsWith('draft-veg-'))culled.add(id);
  else {console.error(stage,id,message);process.exitCode=1;}
}
if(!process.exitCode){
  map.entities=map.entities.filter(e=>!culled.has(e.id));
  await writeFile(output,serializeCteMap(map),{flag:'wx'});
  console.log(stage,'ready',map.entities.length);
}
