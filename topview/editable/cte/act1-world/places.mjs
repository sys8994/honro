// The country between the chapters: every place here is new, and each has one
// thing that happened to it. A way goes to each, and from each the next is seen.
// Coordinates are world metres.
import {enclosure,thicket} from '../landform/places.mjs';

export function places({k,by,stamps,form,at,held}){
  const {smooth,fbm}=form;
  const z=(x,y)=>{for(const s of stamps)if(s.weight(x,y)>.98)return +s.height(x,y).toFixed(2);return null;};
  const way=(id,points,o)=>k.trail(id,points.map(([x,y,h,half])=>{h??=z(x,y);if(h==null)throw Error(`${id}: (${x}, ${y}) 높이가 없습니다`);return half?[x,y,h,half]:[x,y,h];}),{half:1.3,...o});
  const p=(id,asset,x,y,o)=>k.prop(id,asset,[x,y],o);
  /** Small things round a middle: [asset, dx, dy, options]. */
  const set=(id,[x,y],rows)=>rows.forEach(([asset,dx,dy,o],i)=>k.prop(`${id}-${i}`,asset,[x+dx,y+dy],o));

  // The rim of the world: high in the north and west, falling to the river.
  k.mass([[2,2,48],[60,2,52],[120,2,56],[300,2,44],[2,60,50],[2,120,44],[2,180,40],[2,240,38],[2,300,36],[2,360,22],[2,410,8],[646,2,58],[560,2,56],[470,2,44],[646,60,56],[646,120,50],[646,170,46],[646,300,32],[646,360,20],[646,410,5]]);

  // ── 서쪽 산등 ────────────────────────────────────────────────
  // 빈 화전마을: the hill people the chief is looking for lived here.
  k.mass([[60,220,33],[36,168,35],[96,248,20.5],[62,112,46.5],[62,140,36],[92,96,34],[40,96,46],[56,62,49],[84,50,48],[110,36,49],[30,256,40]]);
  way('slash-road',[[88,280,24.6],[82,268,26.4],[76,254,28.6],[70,240,30.8],[64,230,32.4],[60,221,33]],{half:1.6,cart:true});
  k.shelf('slash',[59,218,33],{r:14,lip:4}).shelf('slash-upper',[42,203,34.6],{r:5.4,lip:3});
  way('slash-up',[[57,216,33],[46,208,33.8],[42,199,34.8],[40,186,35.2],[36,174,35]]);
  p('slash-house-a','act2-house-b-cold',52,223,{face:[60,219],scale:.95});p('slash-house-b','act2-house-a-cold',63,210.5,{face:[60,220]});
  p('slash-hearth','land-hearth-ruin',69.5,221,{yaw:70});p('slash-hut','land-straw-hut',44,204,{face:[52,212]});
  p('slash-tree','land-winter-persimmon',58.5,214.6,{scale:1.15});p('slash-well','act2-well',66,227.5,{yaw:20});
  set('slash-thing',[59,218],[['land-millstone',-9.5,-3,{yaw:30}],['land-wood-rick',-3.5,8.4,{yaw:80}],['jige',2.4,-6.2,{yaw:200}],['act2-jars',-9.4,1.6,{yaw:95}],['chop_block',-1.4,7.4],['jangseung-worn',9.4,11,{face:[84,272]}],['jangseung-quiet',7,12.6,{face:[84,272]}],['land-trough',4.6,3,{yaw:12}]]);
  p('slash-stook-a','land-field-stook',41.5,211,{}).prop('slash-stook-b','land-field-stook',[44.5,213]).prop('slash-crow','scarecrow',[40.6,208.6],{yaw:120});
  k.sow('buckwheat',[[36,206],[42,200],[50,200],[42,210],[40,216],[34,214]]);
  // 숯가마골: two kilns, one still warm.
  k.shelf('kiln',[36,166,35],{r:10,lip:3.4});
  p('kiln-a','land-kiln',33,160.6,{yaw:80}).prop('kiln-b','land-kiln',[33,175.4],{yaw:15,scale:.9}).prop('kiln-hut','lean_to',[43,161.6],{face:[36,167]});
  set('kiln-thing',[36,166],[['log-pile',6.4,3.6,{yaw:75}],['wood_rick_v1',4.2,-6.4,{yaw:5}],['wood_rick_v2',7.4,.4,{yaw:80}],['act2-tools',1.4,-4.4,{yaw:30}],['jige_load',2.6,1.4,{yaw:220}]]);
  // 봉수대: the highest place a voice can be sent from.
  way('beacon-way',[[36,166,35],[33,150,36.4],[36,136,38.4],[44,125,41.2],[53,118,44],[61,112,46.5]]);
  k.shelf('beacon',[62,111,46.5],{r:8,lip:2.6});
  p('beacon-hearth-a','land-round-cairn',58,107,{}).prop('beacon-hearth-b','land-round-cairn',[63.4,105.4],{scale:.92}).prop('beacon-hearth-c','act4-signal',[68,108.6],{yaw:15});
  set('beacon-thing',[62,111],[['wood_rick_v2',-6,3.2,{yaw:60}],['stump',3.8,3.4],['act3-banner-torn',6.4,2.4,{yaw:40}],['watch_fire',.4,2.2]]);
  // 벼랑 끝 능선: past the beacon there is only the ridge, and the falls far below it.
  way('ridge-way',[[60,108,46.5],[52,98,46.2],[48,82,47.6],[54,66,49],[70,55,49],[88,48,48.4],[104,38,49]],{half:1.2});
  k.shelf('ridge-end',[107,37,49],{r:6,lip:2});
  p('ridge-pine','act2-cloud-pine',110.4,33.8,{yaw:210}).prop('ridge-cairn','pass_cairn_v1',[103,41.4]).prop('ridge-cairn-b','pass_cairn_v2',[52,71]).prop('ridge-bowl','act2-offerings',[107.4,40.4],{yaw:20});
  // 벌통골, and the shelter under the leaning rock.
  way('hive-way',[[64,110,46.5],[75,103,42.6],[87,107,38],[93,119,33],[88,131,28.6],[98,138,24],[107,133,19.8],[112,124,17]],{half:1.2});
  k.shelf('hives',[112,121,17],{r:7.6,lip:3});
  for(const [i,[x,y,yaw]] of [[108,116,20],[112.4,114.8,0],[116.4,117.4,-35]].entries())p('hives-'+i,'land-hives',x,y,{yaw});
  p('hives-tree','act2-cherry',106.4,121.4,{scale:1.1}).prop('hives-tree-b','persimmon_tree',[118.4,122.6]).prop('hives-hut','shed',[113,128.6],{face:[112,120]});
  way('rock-way',[[114,117,17.4],[119,108,19.4],[122,99,21.4]],{half:1.2});
  k.shelf('rock-house',[123,95,21.6],{r:5,lip:2});
  k.crag('rock-house-back',[124,88.6],[5.6,2.6,7],{kind:'wall',yaw:-6}).crag('rock-house-roof',[123.4,91.6],[4.6,3,1.6],{kind:'shelf',z:26.4}).crag('rock-house-side',[129.6,94],[2.2,3.4,6],{kind:'spire'});
  p('rock-house-bed','act2-hideaway',122,92.6,{yaw:8,pad:false}).prop('rock-house-fire','watch_fire',[122.6,96.4]).prop('rock-house-pot','jar_stand',[126.4,95.4],{yaw:80,scale:.8});
  way('hive-down',[[115,124,16.6],[121,136,13],[128,147,9],[130,158,6.4],[130,168]],{half:1.3});
  // 고인돌 밭: older than the pass and older than the prayers.
  way('dolmen-way',[[66,222,33],[77,229,29],[87,238,24.4],[95,246,21],[100,258,20.8],[101,274,21.4]],{half:1.3});
  k.shelf('dolmens',[96,246,20.8],{r:12,lip:4});
  p('dolmen-a','land-dolmen',95,241,{yaw:12}).prop('dolmen-b','land-dolmen',[103.4,247.6],{yaw:70,scale:.8}).prop('dolmen-c','land-dolmen',[89.4,250],{yaw:-35,scale:.72}).prop('dolmen-stone','erratic',[98.6,253.6]).prop('dolmen-pile','spirit_cairn',[92.6,244.6]);
  k.sow('reed',[[84,240],[96,234],[108,240],[110,252],[104,258],[92,256]]);
  // 산못: water that no stream feeds, and one roof beside it.
  way('tarn-way',[[53,223,33],[45,231,35.6],[39,240,38.4],[36,247,40.4]],{half:1.2});
  k.pond('hill-tarn',{shape:[[24,257,8],[30,260,6]],level:40,depth:1.3,shore:3}).shelf('tarn-side',[37,250,40.6],{r:4.6,lip:2});
  p('tarn-hut','hut',40.4,254.6,{face:[33,254]}).prop('tarn-boat','boat_keel',[34.6,250.4],{yaw:120,scale:.8}).prop('tarn-pine','act2-cliff-pine-b',[19.6,247.4],{scale:1.3,yaw:80});

  // ── 큰 내의 서쪽 기슭 ─────────────────────────────────────────
  k.mass([[150,330,9.6],[146,372,8.4],[150,404,6.4],[122,414,4.6]]);
  way('bank-path',[[115,270,17.6],[124,281,16],[136,291,13.6],[146,302,11],[150,320,9.6],[151,340,9.8],[148,358,8.8],[146,370,8.4],[150,386,7],[148,402,6.4],[134,411,5],[116,414,4],[100,409,3.8],[86,399]],{half:1.3});
  // 외딴집: a loom, a lamp, and washing that nobody took in.
  k.shelf('lone',[143,372,8.4],{r:8,lip:3});
  p('lone-house','act2-house-a-dark',140,370.6,{face:[146,373]}).prop('lone-line','land-wash-line',[142.4,379],{yaw:10}).prop('lone-tree','act2-willow-old',[151.6,377.4]).prop('lone-rick','land-wood-rick',[138.8,365.6],{yaw:4}).prop('lone-jars','jar_stand',[146,366.8],{yaw:0});
  enclosure(k,'lone-wall',[[132,364],[143,361.6],[150.6,365],[151,382],[136,383],[131.6,376]],{style:'brush',open:[[150.8,371,3.4]]});
  way('wash-way',[[150,386,7],[159,391,4.4],[168,393,2.2],[176,393,1]],{half:1.2});
  k.shelf('wash',[176,392.6,1],{r:3.6,lip:2.4});
  p('wash-stones','washstones',178.4,390.8,{}).prop('wash-stones-b','washstones',[178.8,394.6],{yaw:50}).prop('wash-basket','cargo_basket',[175,395]).prop('wash-line','wash_line',[172.6,389.6],{yaw:20});

  // ── 성황고개 ───────────────────────────────────────────────
  way('grove-path',[[206,173,7.8],[209,182,11],[211,194,14.8],[212,206,17],[213,222,17],[211,238,15.6],[213,254,12.6],[212,268,9],[208,280,5]],{half:1.4});
  k.shelf('grove',[212,213,17.2],{r:8,lip:2.6});
  p('grove-zelkova','sacred-zelkova',207.4,215.4,{yaw:40,scale:.86}).prop('grove-dol','seonang_dol',[215.4,207.6],{yaw:200,scale:.7}).prop('grove-altar','stone-offering-altar',[211,218.6],{face:[215,212]}).prop('grove-rope','ritual_rope',[214.6,219.6],{yaw:20});
  p('grove-post-a','jangseung-watch',210.4,200.6,{yaw:180}).prop('grove-post-b','jangseung-quiet',[213.6,226.6],{yaw:0});
  // 주막터 on the falls road.
  k.shelf('old-inn',[240,176.4,11],{r:7,lip:3});
  p('old-inn-floor','act2-tavern-ruin',240,180.6,{yaw:4}).prop('old-inn-chimney','land-chimney',[245.4,178.8]).prop('old-inn-bed','tavern-daybed',[236,175],{yaw:12}).prop('old-inn-jars','act2-jars',[234.4,179],{yaw:80}).prop('old-inn-cart','cart_wreck',[247,172.6],{yaw:30});
  p('fork-post-a','jangseung-watch',281,184,{face:[285,178]}).prop('fork-cairn','seonang-cairn',[279.6,176.6]);

  // ── 북쪽 능선 ───────────────────────────────────────────────
  k.mass([[309,108,24.6],[300,46,47],[318,78,32]]);
  way('hunter-way',[[325,140,22.4],[319,128,23],[312,116,24.2],[309,107,24.6]]);
  k.shelf('hunter',[308,105,24.6],{r:7,lip:2.8});
  p('hunter-hut','land-straw-hut',303,102,{face:[310,107]}).prop('hunter-rack','act2-drying-rack',[309.6,99.6],{yaw:8}).prop('hunter-poles','land-three-poles',[313.4,103],{yaw:70}).prop('hunter-fire','watch_fire',[308.8,106]).prop('hunter-log','deadfall',[306,110],{yaw:60});
  way('stone-way',[[311,101,25],[316,90,28.4],[320,79,32],[317,67,36.4],[309,58,40.6],[302,49,45.4],[299,45,47]],{half:1.2});
  k.shelf('standing',[298,43,47],{r:7.4,lip:2.4});
  k.crag('standing-a',[293,39.6],[1.5,1.3,8.4],{kind:'spire'}).crag('standing-b',[297.6,36.4],[1.8,1.4,10.6],{kind:'spire',yaw:30}).crag('standing-c',[303.4,38.4],[1.4,1.3,7],{kind:'spire',yaw:60});
  p('standing-cairn','pass_cairn_v1',302,46,{}).prop('standing-lamp','spirit_cairn',[296.6,45]);
  // 돌미륵: carved by someone who had never seen one.
  way('mireuk-way',[[312,148,21.2],[308,143,20.8],[305,138,20.6]],{half:1.2});
  k.shelf('mireuk',[304,135,20.6],{r:5,lip:2});
  k.crag('mireuk-back',[300,131.6],[3.6,2,5.4],{kind:'wall',yaw:28});
  p('mireuk-row','act2-small-buddhas-rough',303.4,133.4,{yaw:-24}).prop('mireuk-stupa','act4-stupa-c',[307.6,133]).prop('mireuk-gift','act2-offerings',[304.4,136],{yaw:-20});

  // ── 억새벌: the high level between the gorge and the farms ─────────
  k.mass([[364,176,27.4],[384,150,27],[352,210,26.4],[350,250,18]]);
  way('moor-path',[[338,131,22.6],[348,140,25],[357,152,26.6],[363,166,27.3],[364,180,27.4],[360,196,27],[353,210,26.4],[351,226,23],[351,242,19],[348,258,16.4],[344,274,13.4],[342,291,11.4]],{half:1.5,cart:true});
  way('moor-east',[[364,180,27.4],[376,190,26.8],[388,199,25.4],[403,211]],{half:1.3});
  k.shelf('moor',[364,177,27.4],{r:9,lip:4});
  p('moor-altar','altar',364.4,170.4,{face:[364,180]}).prop('moor-tower','land-round-cairn',[370.4,173],{scale:1.05}).prop('moor-post-a','act3-sotdae-a',[358.4,172]).prop('moor-post-b','act3-sotdae-b',[359.6,169.4],{yaw:30}).prop('moor-post-c','act3-sotdae-small',[370,168.6]);
  way('fold-way',[[357,152,26.6],[368,148,27],[380,150,27]],{half:1.3});
  k.shelf('fold',[384,150,27],{r:11,lip:4});
  enclosure(k,'fold-wall',[[374,143],[386,139.6],[395,146],[394,157],[384,161.4],[374.6,156.6]],{style:'fieldstone',open:[[373.8,149.6,3.6],[394.6,151,2.4]]});
  p('fold-shed','shed',387.4,144.4,{yaw:180,scale:1.1}).prop('fold-trough','land-trough',[382,154.6],{yaw:20}).prop('fold-stook','rice_rick',[390.4,154.6]);
  k.shelf('well-house',[347.6,211,26.4],{r:6,lip:2.6});
  p('well-house-well','act2-well',346,208.4,{yaw:0}).prop('well-house-tree','persimmon_tree',[343.4,213]).prop('well-house-hut','hut',[348.6,216],{yaw:180});
  k.sow('reed',[[340,146],[356,136],[372,134],[398,140],[402,162],[392,176],[392,194],[374,206],[362,216],[342,204],[338,176]]);

  // ── 아랫장터: four roads, and the only lights that are not a grave's ────
  k.mass([[342,291,11.4],[326,288,12.2],[358,288,12.4],[342,276,12.6]]);
  k.shelf('market',[342,290,11.4],{half:[17,13],lip:4.5});
  p('market-row','act3-row-shops',343,281.4,{yaw:0,scale:.82}).prop('market-shop','act3-shop',[328.4,287.4],{face:[340,291],scale:.86}).prop('market-inn','tavern-daybed',[339.4,295.4],{yaw:10});
  p('market-house-a','act2-house-a',356.6,286.6,{face:[345,291]}).prop('market-house-b','act2-house-b',[355.4,296.2],{face:[345,291]}).prop('market-house-c','act2-house-c',[329.6,297.6],{face:[340,292]}).prop('market-store','act2-granary',[336.6,302],{face:[341,294]});
  p('market-well','act2-well',347.4,289.4,{}).prop('market-tree','persimmon_tree',[351.6,281],{scale:1.2}).prop('market-lamp-a','pass-lamp',[337.6,287.4]).prop('market-lamp-b','act2-lantern-post',[350.6,292.6]).prop('market-lamp-c','act2-lantern-post',[333.4,293.4]);
  set('market-thing',[342,290],[['act3-goods-a',-2.6,-4.6,{yaw:10}],['act3-goods-b',3.4,-4.6,{yaw:-6}],['cargo_sack',-10,2.4],['cargo_basket',-9.2,3.4],['cargo_crate',9.8,-5.6,{yaw:20}],['jige_load',5.6,5.4,{yaw:140}],['act2-jars',9,10,{yaw:90}],['act2-drying-rack',11.6,2.2,{yaw:86}],['meal_deck',-3.6,5.6,{yaw:12}],['watch_fire',-.6,3.4]]);
  p('market-guard-a','jangseung-watch',352.4,303.6,{face:[348,310]}).prop('market-guard-b','jangseung-quiet',[342.4,304.6],{face:[346,312]});
  // 다랑논 and the lower landing.
  k.mass([[338,346,12],[346,384,5.4],[338,408,2.2]]);
  way('paddy-path',[[350,318,9],[345,330,11.4],[341,344,11.6],[343,358,9.8],[346,372,7],[344,386,5],[341,398,3.2],[338,409,1.4]],{half:1.5,cart:true});
  k.shelf('paddy-a',[353,346,11],{half:[7,5],lip:2}).shelf('paddy-b',[354,360,8.8],{half:[8,5],lip:2}).shelf('paddy-c',[354,374,6.6],{half:[8,5],lip:2}).shelf('paddy-d',[333,362,10],{half:[6,6],lip:2}).shelf('paddy-e',[333,378,6.8],{half:[7,6],lip:2});
  for(const [x,y,w,h] of [[353,346,7,5],[354,360,8,5],[354,374,8,5],[333,362,6,6],[333,378,7,6]])k.sow('rice',[[x-w,y-h],[x+w,y-h],[x+w,y+h],[x-w,y+h]]);
  p('paddy-crow','scarecrow',355,361,{yaw:30}).prop('paddy-crow-b','scarecrow',[331.6,377],{yaw:200}).prop('paddy-stook','rice_stook',[349.4,366.6]).prop('paddy-stook-b','rice_stook',[351.4,367.6]).prop('paddy-lunch','field_lunch',[347.6,351.6]).prop('paddy-hut','lean_to',[336,351.4],{face:[342,352]});
  k.shelf('landing',[338,409.6,1.3],{r:5,lip:2.4});
  p('landing-boat','boat',331.8,411.4,{yaw:15}).prop('landing-net','net_rack',[342.6,407],{yaw:30}).prop('landing-cargo','cargo_crate',[340.6,405]).prop('landing-shed','shed',[334,404.6],{yaw:160}).prop('landing-lamp','pass-lamp',[341.4,411.6]);

  // ── 동쪽 산: 절터, 산성, 대숲, 용소 ───────────────────────────────
  k.mass([[510,120,39],[548,72,49],[588,44,52.4],[600,70,50],[640,84,57],[632,76,56],[634,97,55],[624,84,54],[608,106,45],[574,142,39]]);
  way('temple-way',[[466,110,26.4],[477,105,29],[488,108,32.6],[498,115,36.4],[507,120,39]],{half:1.5});
  k.shelf('temple',[512,120,39],{half:[12,10],lip:4});
  p('temple-stupa','act4-stupa-a',512,113.4,{scale:1.5}).prop('temple-stupa-b','act4-stupa-b',[505.4,112.4],{scale:1.2}).prop('temple-lamp','stone_lantern',[512,121.6]).prop('temple-hall','act3-burnt-house',[519.4,125],{yaw:80,scale:.9}).prop('temple-stele','act3-stele-scratched',[504,126.6],{yaw:150}).prop('temple-basin','land-trough',[507.6,128],{yaw:80});
  p('temple-maple','act2-maple',501.6,118,{scale:1.3}).prop('temple-maple-b','act2-maple',[522.4,114.6],{scale:1.1});
  way('fort-way',[[514,111,39.6],[520,101,42],[529,92,44.8],[538,84,47],[545,77,48.6]],{half:1.5});
  k.shelf('fort',[549,71,49],{half:[17,14],lip:5});
  // The old wall stands where the slope was already hard to climb.
  for(const [i,[x,y,yaw,a]] of [[534,66,90,'act3-town-wall-broken'],[534,60,90,'act3-town-wall'],[538,56.6,0,'act3-town-wall-broken'],[552,56.4,0,'act3-town-wall'],[558,56.4,0,'act3-town-wall-broken'],[565.6,66,-90,'act3-town-wall'],[565.6,78,-90,'act3-town-wall-broken']].entries())p('fort-wall-'+i,a,x,y,{yaw,scale:.8});
  p('fort-tower','lookout',560.4,61.6,{yaw:200}).prop('fort-gate-a','act3-stone-man',[540.6,80.4],{face:[534,90]}).prop('fort-gate-b','act3-stone-man',[547.6,83.4],{face:[540,92]}).prop('fort-rack','act3-spear-rack',[541,62],{yaw:10}).prop('fort-armour','act3-fallen-armour',[552.6,72]).prop('fort-banner','act3-banner-torn',[557,66.6],{yaw:30}).prop('fort-barricade','act3-barricade',[545.6,69.4],{yaw:35}).prop('fort-brazier','act3-brazier',[551,62.6]);
  way('bamboo-way',[[560,71,49.4],[570,62,50.8],[579,53,52],[587,46,52.4]],{half:1.3});
  k.shelf('bamboo',[591,43,52.4],{r:6.6,lip:3});
  p('bamboo-hut','land-straw-hut',593.6,39.6,{face:[589,46],scale:1.1}).prop('bamboo-table','act2-baduk',[589.4,42.8]).prop('bamboo-jars','jar_stand',[596.6,43.6],{yaw:80});
  k.scatter({id:'bamboo-stand',of:{'act4-bamboo-a':4,'act4-bamboo-b':4,'act4-bamboo-c':2},step:2.6,scale:[.8,1.15],way:[.5,99],slope:[0,42],veil:false,gap:0,limit:190,density:(x,y)=>.86*(1-smooth(Math.hypot((x-588)/26,(y-44)/21)+(fbm(x*.1,y*.1,2,5)-.5)*.5,.7,1))});
  way('pool-way',[[592,49,52],[600,60,50.8],[604,74,49],[604,88,46.6],[600,99,45.2]],{half:1.3});
  k.beck('dragon-water',[[633,85,51,1.6,4],[629,88,51,1.6,4],[624,93,51,1.6,3],[620,97,44.4,3.4,5],[614,103,44.4,7,4,1.8],[609,111,44.4,5.4,5,1.6],[606,121,44.4,2.4,5],[603,130,41,2.4,5],[600,142,41,3.4,6],[597,150,41,3.4,6]],{depth:.8});
  k.shelf('dragon',[600,101,45.2],{r:5,lip:2.4});
  p('dragon-altar','stone-offering-altar',597.4,98.6,{face:[610,106]}).prop('dragon-rope','ritual_rope',[601.4,96.2],{yaw:80}).prop('dragon-maple','act3-maple-red',[595.6,104],{scale:1.3});
  way('east-down',[[598,105,45],[591,115,43.6],[584,127,41.6],[576,140,39],[564,150,36],[549,156,33.6],[534,162,31.4],[520,170,29.4],[508,181,27.6],[499,195,26.6],[493,208,26.4],[492,216,26.4]],{half:1.4});
  p('east-down-cairn','pass_cairn_v1',579.6,143,{});

  // ── 남동 저지대: 솔숲, 묵은 묘, 갈대늪 ──────────────────────────────
  k.mass([[556,336,10],[598,322,14],[616,338,15.6],[590,402,5.6],[556,384,4],[620,384,5],[548,414,4.6],[600,424,2.4]]);
  way('pine-way',[[519,350,9.4],[531,346,10],[544,339,10],[558,335,10.2],[574,331,11.6],[588,326,13],[597,322,14]],{half:1.3});
  k.shelf('hollow',[557,331,10.1],{r:6,lip:2.6});
  p('hollow-post','land-three-poles-down',555.6,327,{yaw:30}).prop('hollow-stump','stump',[560.4,328.8]).prop('hollow-pack','act2-hideaway',[552.6,332.4],{yaw:70});
  k.shelf('graves',[600,320,14],{r:13,lip:4});
  for(const [i,[x,y,a]] of [[593,315,'act3-mound'],[599.6,313.4,'act3-mound'],[606,314.4,'act3-mound-low'],[609.4,320,'act3-mound-low'],[594.4,325,'act3-mound-low'],[602,327.6,'act3-mound-low']].entries())p('graves-'+i,a,x,y,{yaw:i*40});
  p('graves-wall','land-grave-wall',600,308.8,{yaw:0}).prop('graves-table','act3-tomb-table',[599.4,317.2]).prop('graves-post-a','act3-tomb-post',[596,318.4]).prop('graves-post-b','act3-tomb-post',[602.6,318.4]).prop('graves-man-a','act3-stone-man',[595,321.4],{yaw:90}).prop('graves-man-b','act3-stone-man',[604.6,322],{yaw:-90}).prop('graves-jug','field_lunch',[609,323]);
  way('graves-north',[[600,309.6,14],[606,300,13.8],[600,290,13.6],[588,280]],{half:1.3});
  way('marsh-way',[[604,325,14],[614,335,15.2],[620,348,13],[618,362,9.6],[611,376,6.6],[602,390,5.4],[592,400,5.6]],{half:1.3});
  // The marsh, and the one tree that the river never took.
  k.pond('marsh',{shape:[{line:[[556,372,9],[566,384,12],[578,392,8],[584,382,9],[600,374,6]]},{line:[[560,398,6],[572,398,7]]}],level:3.9,depth:.75,shore:4});
  k.shelf('isle',[590,403,5.6],{r:8,lip:3});
  p('isle-ginkgo','ginkgo',593.6,399.4,{scale:.8,yaw:60}).prop('isle-shrine','shrine',[586,406.6],{face:[593,399],scale:.8}).prop('isle-cairn','seonang-cairn',[595.6,406]).prop('isle-rope','ritual_rope',[590,398],{yaw:-10});
  way('fisher-way',[[588,407,5.4],[576,411,4.8],[562,415,4.6],[549,414,4.6],[536,408,5],[524,398,5.6],[514,388,6.4]],{half:1.3});
  k.shelf('fisher',[549,413,4.6],{r:7,lip:2.8});
  p('fisher-house','act4-port-house',545,408,{yaw:10,scale:.86}).prop('fisher-nets','act4-net-rack',[554.4,409.4],{yaw:30,scale:.8}).prop('fisher-boat','boat_keel',[556,416.6],{yaw:60}).prop('fisher-jars','jar_stand',[540.6,413.4],{yaw:90});
  way('wreck-way',[[592,408,5.4],[600,415,3.6],[608,421,1.9],[616,425,1]],{half:1.2});
  p('wreck','act3-ferry',619,424.2,{yaw:62,pad:false,airborne:true,z:.35}).prop('wreck-cargo','cargo_crate',[609.6,419],{yaw:40}).prop('wreck-sack','cargo_sack',[617,428]).prop('wreck-basket','cargo_basket',[612.6,424]);
  k.sow('reed',[[540,366],[566,360],[600,362],[612,374],[604,388],[584,394],[580,416],[552,406],[544,390]],[[600,410],[640,402],[644,424],[612,430],[598,422]]);
  k.sow('reed',[[150,404],[176,398],[186,412],[176,424],[140,426],[132,416]]);

  // ── 돌과 나무 ───────────────────────────────────────────────
  k.bluff([[70,150],[82,164],[90,184],[88,204]],{lift:6,reach:7});
  k.bluff([[20,140],[18,120],[26,100]],{lift:6,reach:7});
  k.bluff([[528,146],[546,138],[562,130]],{lift:7,reach:8});
  k.bluff([[484,72],[492,56],[508,46],[526,40]],{lift:6,reach:7});
  k.bluff([[624,130],[622,152],[606,164]],{lift:6,reach:7});
  k.bluff([[112,300],[122,318],[126,342]],{lift:6,reach:7});
  k.bluff([[356,238],[372,232],[384,238]],{lift:4,reach:6});
  k.bluff([[626,310],[634,330],[632,350]],{lift:5,reach:6});
  for(const [i,[x,y,a,b,h,kind]] of [[80,196,3.6,2.8,6,'spire'],[24,196,4,3,6],[30,120,3,2.4,5.4,'spire'],[76,90,3.4,2.6,6,'spire'],[62,48,4,2.6,5],[90,60,2.8,2.2,5,'spire'],[128,128,3.4,3,5],[104,156,4,3,5.6],[20,220,4,3,6],[84,212,3,2.4,4.6],[142,320,3,2.4,4.4],[126,360,4,3,5.6],[160,350,2.4,2,3.4],[218,190,3,2.4,4.6],[206,246,2.8,2.2,4.4],[262,184,3,2.4,4.4],[326,112,3,2.6,5],[328,60,3.6,3,7,'spire'],[290,64,3,2.4,6,'spire'],[346,160,3,2.4,3.6],[392,184,2.6,2.2,3.4],[374,218,3.4,2.6,5],[376,246,3.6,2.8,5.4],[482,88,3.6,2.8,6,'spire'],[486,134,4,3,6.4],[526,130,3.4,2.6,6],[572,84,3.6,3,6,'spire'],[528,72,3,2.4,5.4],[616,62,4,3,7,'spire'],[620,114,3.6,3,7],[590,96,2.6,2.2,4.6],[556,142,3.4,2.6,5.4],[604,140,3,2.4,5],[540,322,3,2.4,4.4],[570,346,2.8,2.2,3.8],[580,304,3.6,2.8,5],[628,352,3.4,2.8,5.4],[532,374,2.6,2,3],[634,396,2.6,2,3.2],[366,390,2.6,2,3.2]].entries())
    k.crag('world-crag-'+i,[x,y],[a,b,h],{yaw:i*47%180,...(kind&&{kind})});
  const outside=(x,y)=>1-smooth(held(x,y),.2,.55);
  const open=[[364,170,34,30],[96,246,15,12],[354,362,22,28],[342,290,24,17],[566,386,34,24],[59,216,16,15]];
  const clear=(x,y)=>open.reduce((m,[a,b,r,q])=>Math.min(m,smooth(Math.hypot((x-a)/r,(y-b)/q),.8,1.15)),1);
  // Deep woods stand in three places: over the west hills, on the grove pass, in the south-east.
  const deep=(x,y)=>Math.max(1-smooth(Math.hypot((x-556)/42,(y-326)/28),.7,1.1),1-smooth(Math.hypot((x-212)/13,(y-222)/52),.7,1.15),1-smooth(Math.hypot((x-76)/36,(y-172)/40),.7,1.1),.8-smooth(Math.hypot((x-540)/60,(y-150)/26),.7,1.1));
  k.woods({way:[1.6,99],limit:2300,veil:false,step:3.1,scale:[.9,1.65],density:(x,y,a)=>outside(x,y)*clear(x,y)*(Math.max(deep(x,y)*.62,.72*smooth(fbm(x*.035+4,y*.035-2,3,91),.46,.62))*(.4+.6*smooth(a.way,1.6,7))+.02)});
  k.scatter({id:'leaf',of:{'act2-maple':4,'act2-cherry':2,persimmon_tree:1},step:7,scale:[.85,1.3],way:[2,60],slope:[0,34],wet:[2,99],limit:170,veil:false,density:(x,y)=>outside(x,y)*clear(x,y)*.42*smooth(fbm(x*.04+9,y*.04,2,17),.5,.66)});
  k.scatter({id:'trunk',of:{deadfall:3,stump:3,'cut-log':1},step:7,scale:[.8,1.3],way:[1.2,60],slope:[0,30],wet:[1.2,99],limit:170,veil:false,density:(x,y)=>outside(x,y)*clear(x,y)*(.05+.35*deep(x,y))});
  k.brush({way:[.6,99],limit:2000,step:2.6,density:(x,y)=>outside(x,y)*(.05+.42*smooth(fbm(x*.09,y*.09,3,95),.5,.66))});
  k.scree({way:[.9,99],limit:700,step:3,density:(x,y,a)=>outside(x,y)*(.05+.2*smooth(a.slope,24,42))});
  k.bank({limit:320,density:(x,y)=>outside(x,y)*.3});
  k.cover({limit:220,step:6,density:(x,y)=>outside(x,y)*.24});
}
