// What people here call each piece of the valley, how hard it has become, and the
// places where nothing follows you in. Shared by the map, the songs and the packs.

// [id, name, x, y, level, song (the chapter whose stage songs belong here), pull]
export const regions=[
  ['yeonmok','연목고개',80,358,3,1],['yeonmok-north','연목고개 북쪽',74,300,4,1],
  ['slash','빈 화전골',52,215,4,2],['kiln','숯가마골',36,160,5,2],['beacon','봉수대 능선',62,100,6,5],['hives','벌통골',112,124,5,2],
  ['bier-road','큰내 행렬길',160,235,4,2],['river-west','큰내 아랫녘',176,330,4,2],['river-foot','빨래터 물가',178,395,5,3],
  ['stores','강가 창고',262,378,5,3],['ferry-road','창고 북길',303,330,6,3],
  ['grove','성황고개',214,205,5,4],['gate','산마을',276,250,6,4],['cross','갈림길',285,178,6,4],
  ['falls','폭포골',215,95,7,5],['hunter','사냥꾼 숲',306,112,7,6],['standing','선바위 등',298,45,8,6],
  ['gorge','벼랑길',378,55,8,6],['moor','억새벌',368,168,8,7],
  ['market','아랫장터',342,288,7,7],['paddies','다랑논',348,360,8,8],['landing','강가 나루',340,408,8,8],
  ['doldang','돌당골',435,232,9,7],['gorge-foot','벼랑 아랫길',468,110,9,6],
  ['bier','상엿집 길',425,360,10,8],['mill','물방앗간 길',496,315,10,8],
  ['pines','솔숲',556,325,11,9],['graves','묵은 묘',600,318,12,9],['marsh','갈대늪',578,382,11,9],['mouth','강어귀',590,424,11,9],
  ['temple','빈 절터',512,125,11,9],['fort','무너진 산성',549,72,12,10],['bamboo','대숲',592,45,13,10],['dragon','용소',600,103,13,10],
  ['mere','거울못 별채',545,200,12,9],['east-pass','동쪽 고개',622,236,13,10],
];
export function regionAt(x,y){
  let best=null,near=Infinity;
  for(const r of regions){const d=Math.hypot(x-r[2],y-r[3]);if(d<near){near=d;best=r;}}
  return {id:best[0],name:best[1],level:best[4],song:best[5]};
}

// Rest: a lamp that stays lit. {until}: the story has to make it safe first.
// `r` is how far nothing hostile comes and the main theme plays.
export const rests=[
  {id:'inn',name:'고갯마루 주막',x:87,y:389,r:17},
  {id:'lone',name:'외딴집',x:143,y:372,r:12},
  {id:'slash',name:'빈 화전마을',x:59,y:218,r:15},
  {id:'old-inn',name:'옛 주막터',x:240,y:176,r:12},
  {id:'stores',name:'강가 창고 마당',x:246,y:378,r:15,until:'stores-safe'},
  {id:'village',name:'산마을',x:277,y:243,r:34,until:'gate-saved',town:true},
  {id:'market',name:'아랫장터',x:342,y:290,r:25,town:true},
  {id:'hunter',name:'사냥꾼 움막',x:308,y:105,r:12},
  {id:'well',name:'우물집',x:348,y:211,r:12},
  {id:'landing',name:'강가 나루',x:338,y:408,r:12},
  {id:'doldang',name:'돌당골 세 집',x:452,y:245,r:20,until:'doldang-safe',town:true},
  {id:'mill',name:'물방앗간',x:452,y:297,r:12},
  {id:'temple',name:'빈 절터',x:512,y:120,r:14},
  {id:'fisher',name:'어부집',x:549,y:413,r:12},
  {id:'annex',name:'거울못 별채',x:542,y:196,r:18,until:'sodan-met'},
];

// Places worth a detour. Nothing is handed out for finding one; each only has its own thing.
export const sights=[
  ['kiln','숯가마',36,166],['beacon','봉수대',62,111],['ridge-end','벼랑 끝 소나무',107,37],['hives','벌통',112,121],['rock-house','바위굴 살림',123,95],
  ['dolmens','고인돌 밭',96,246],['tarn','산못',36,250],['wash','빨래터',176,392],['grove','성황나무',212,213],['standing','선바위',298,43],
  ['mireuk','돌미륵',304,135],['altar','억새벌 제단',364,177],['fold','빈 목장',384,150],['falls','봉명폭포',226,98],['bier-house','상엿집',439,352],
  ['graves','묵은 묘',600,320],['isle','당산섬',590,403],['wreck','뒤집힌 배',619,424],['fort','무너진 산성',549,71],['bamboo','대숲 바둑판',591,43],
  ['dragon','용소',600,101],['hollow','솔숲 빈터',557,331],['paddies','다랑논',350,360],['cross','네 갈래 길',284,180],
].map(([id,name,x,y])=>({id,name,x,y}));
