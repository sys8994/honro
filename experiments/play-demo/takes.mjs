// 촬영 목록. 배치·각도·세기는 연습장(desk.mjs)에서 찾았고 결과는 모두 게임 엔진이 낸다.
// shot:[각도,고각,세기]  from:조준을 시작하는 어긋난 각  roll:'aim'이면 조준부터, 'loose'면 놓기 직전부터 녹화  tail:결과 뒤 여유(초)
const ARC={archer:['A05','A04','A15']},VILLAGE={archer:['A15','A05','A12'],mage:['M05','M14','M13'],knight:['S07','S13','S02'],occultist:['O16','O03','O06']};
const FORT={archer:['A05','A04','A15'],mage:['M13','M14','M05'],knight:['S10','S07','S15'],occultist:['O16','O03','O06']};
const C=[73,71],crowd=Object.fromEntries(Object.entries({'mid-guard':[-1.5,1.8],'mid-guard-b':[1.6,1.6],'mid-archer':[0,0],'west-ledger':[-2.4,-.6],'main-guard':[2.4,-.8],'main-guard-b':[-.4,-2.4],'west-lantern':[.2,3]}).map(([k,v])=>[k,[v[0]+C[0],v[1]+C[1]]]));
const court={'gate-guard':[72,90],'gate-guard-b':[74,90]},PINE={'s5-pine-archer':[46.8,50.6],'watch-5-pine-shot-5-1':[40,40],'watch-5-pine-shot-3-1':[28,58]};
const CRAB={'weir-crab':[116,69],'weir-crab-b':[113.5,67.5],'weir-crab-c':[114,71]},POND=['eco-ring-still-0','eco-ring-still-1','eco-ring-still-2'];
export const stages={
  2:{level:10,skills:ARC},5:{level:12,skills:{...ARC,mage:['M13','M09','M05']}},7:{level:12,skills:{archer:['A05','A08','A15'],mage:['M06','M13','M05'],knight:['S15','S07','S13']}},
  10:{level:10,skills:{archer:['A15','A12','A09'],mage:['M05','M13','M14'],knight:['S10','S07','S13']}},21:{level:16,skills:FORT},28:{level:20,skills:VILLAGE},
  33:{level:23,skills:{archer:['A01','A11','A15'],mage:['M09','M05','M12'],knight:['S06','S07','S11'],occultist:['O13','O03','O14']}},
  14:{},16:{},26:{},30:{},35:{},
};
export const takes=[
  {name:'cold',stage:2,hero:'archer',skill:'A05',at:[14,71],foes:{'foe-0':[27.4,77.5]},shot:[-25.88,-10,.86],from:16,roll:'aim',aim:2.2,lead:1.2,tail:.9,bare:true},
  {name:'cold2',stage:2,hero:'archer',skill:'A05',at:[18,76.5],foes:{'foe-0':[27.4,77.5]},shot:[-6.07,-16,.68],from:16,roll:'aim',aim:2.2,lead:.6,tail:.9,bare:true},
  {name:'ridge',stage:2,hero:'archer',skill:'A05',walk:{keys:['KeyW'],sec:4.5,turn:-10},roll:'aim'},
  {name:'path',stage:5,hero:'archer',skill:'A05',foes:PINE,at:[22,55.5],walk:{face:8,keys:['KeyW'],sec:4.5,turn:4},roll:'aim'},
  {name:'miss',stage:5,hero:'archer',skill:'A05',at:[32,52.5],foes:PINE,shot:[7.32,12,.8],from:12,roll:'aim',tail:.4},
  {name:'hit',stage:5,hero:'archer',skill:'A05',at:[32,52.5],foes:PINE,shot:[7.32,12,.97],from:5,roll:'aim',tail:.9},
  {name:'whirl',cut:[.1,4.7],stage:5,hero:'mage',skill:'M13',at:[34,52],foes:{'s5-pine-archer':[46.6,50.2],'watch-5-pine-shot-5-1':[47.2,51.6],'watch-5-pine-shot-3-1':[45,50]},shot:[5.88,25,.95],from:14,tail:.6},
  {name:'wallA',stage:21,hero:'archer',skill:'A05',at:[52,46],foes:court,watch:['wall-archer'],shot:[-26.3,35,.75],from:12,roll:'aim',aim:.9,tail:.6},
  {name:'wallA2',cut:[1.0,4.1],stage:21,hero:'archer',skill:'A05',at:[52,46],foes:court,watch:['wall-archer'],shot:[-26.3,35,.765],from:12,roll:'aim',aim:.6,tail:.6},
  {name:'wallM',cut:[0.2,4.6],stage:21,hero:'mage',skill:'M13',at:[67,56],foes:court,watch:['wall-archer'],shot:[137.45,52,.815],tail:.6},
  {name:'wallO',cut:[0,3.9],stage:21,hero:'occultist',skill:'O03',at:[52,46],foes:court,watch:['wall-archer'],shot:[-26.31,35,.712],tail:.6},
  {name:'wallK',cut:[0.2,2.05],stage:21,hero:'knight',skill:'S07',at:[69.8,72.6,12],foes:{'wall-archer-b':[67.6,73.6],'wall-archer':[67.2,71.8],'ditch-ghost-b':[68.4,70.9]},shot:[180,0,.8],tail:.3,bare:true},
  {name:'logs',cut:[2.6,7.3],stage:7,hero:'archer',skill:'A05',at:[17,79],foes:{'site-7-patrol-0-1':[28.4,90.6],'site-7-patrol-0-3':[31,90.6],'site-7-patrol-0-0':[30.4,93],'eco-lower-yard-watch':[27.6,88.6],'site-7-patrol-0-2':[29.6,89],'resident-1':[11,84]},shot:[-42.65,-15,1],from:10,roll:'aim',aim:1,tail:.8},
  {name:'ginkgo',cut:[1.0,6.45],stage:10,hero:'archer',skill:'A15',at:[52,61],watch:POND,shot:[74.74,35,.75],from:10,roll:'aim',aim:1.6,lead:.5,tail:.6,bare:true},
  {name:'pond',cut:[.1,2.36],stage:10,hero:'mage',skill:'M05',at:[50,63],foes:{'eco-ring-still-0':[53.5,50],'eco-ring-still-1':[57,49],'eco-ring-still-2':[55,52.5],'eco-ring-still-3':[59,51.5],'eco-ring-still-4':[52,53],'foe-1-cluster':[56.5,46.5],'eco-ring-still-5':[60.5,48.5]},shot:[65.22,25,.8],tail:.5,bare:true},
  {name:'enemy',stage:10,hero:'archer',skill:'A01',foes:{'p-archer':[48,60],'p-mage':[45.5,61],'p-knight':[50.5,61],boss:[52,52.5],'foe-0':[45,56.5],'foe-1':[50,57]},guard:true,sec:12},
  {name:'treeA',cut:[.5,3.4],stage:10,cam:[[[38,62,13.5],[57,44,18]],[[42,64,14.5],[57,44,20]],50],sec:5},
  {name:'bolt',cut:[1.9,7.4],stage:28,hero:'mage',skill:'M05',at:[74,85],foes:crowd,point:[73,71,5.6,{elev:[20,30],lo:.5}],from:10,roll:'aim',aim:.8,tail:1.1,bare:true},
  {name:'souls',cut:[0.3,3.2],stage:28,hero:'occultist',skill:'O16',at:[74,85],foes:crowd,point:[73,71,5.6,{elev:[10,20],lo:.5}],tail:.5,bare:true},
  {name:'seven',cut:[0.4,2.3],stage:28,hero:'archer',skill:'A15',at:[74,85],foes:crowd,shot:[94.09,30,.8],tail:.5,bare:true},
  {name:'slash',cut:[0.2,4.05],stage:28,hero:'knight',skill:'S07',at:[72.4,75.4],foes:crowd,shot:[94.09,2,.8],tail:.6,bare:true},
  {name:'leap',cut:[.2,2.1],stage:28,hero:'knight',skill:'S13',at:[74,82],foes:crowd,shot:[94.09,10,.7],tail:.5,bare:true},
  {name:'thrust',cut:[.05,1.95],stage:28,hero:'knight',skill:'S02',at:[73,77.2],foes:crowd,shot:[90,2,.8],tail:.5,bare:true},
  {name:'crab',cut:[.55,3.0],stage:33,hero:'mage',skill:'M05',at:[128,62],foes:CRAB,shot:[-152.59,30,.75],tail:.5,bare:true},
  {name:'crabup',stage:33,hero:'occultist',skill:'O03',at:[124,64],foes:CRAB,point:[114.5,69.2,1.2,{elev:[15,30],lo:.4}],tail:.6,bare:true},
  {name:'falls',cut:[.2,2.9],stage:5,orbit:[52,40],sec:5},{name:'cave',cut:[.8,3.3],stage:14,walk:{keys:['KeyW'],sec:4.5,turn:6},roll:'aim',bare:true},
  {name:'clouds',stage:16,walk:{keys:['KeyW'],sec:4.5,turn:0},roll:'aim',bare:true},{name:'snow',cut:[.5,3],stage:26,walk:{keys:['KeyW'],sec:4.5},roll:'aim',bare:true},
  {name:'bamboo',cut:[.6,3.1],stage:35,walk:{keys:['KeyW'],sec:4.5,turn:-6},roll:'aim',bare:true},{name:'harbour',cut:[.8,4],stage:30,orbit:[232,220],sec:5},
];
