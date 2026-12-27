// World metres. x is east, -z north. The yard is one place, visited twice.
export const sites = [
  [-145,135,'고갯주막'],[-86,55,'강 건너 상여길'],[23,95,'서낭나루'],
  [125,47,'북문'],[138,-64,'폭포 틈'],[47,-119,'끊어진 나무다리'],
  [-54,-90,'돌당골'],[-137,-52,'상여 곳집'],[-120,-155,'신수 마당'],[-60,-183,'동쪽 고개']
].map(([x,z,name],id)=>({x,z,name,id}));

export const heroes = [
  ['seolo','설오','장궁','불화살','멀리 날아가 터지는 불화살로 주변을 태운다.',96,36,38,1.45,6],
  ['damheo','담허','기파','반탄파','바위나 땅에 부딪치면 두 번 튕긴다. 기파가 터질 때 근처 동료의 상처를 돌본다.',90,30,29,3.4,10],
  ['hwigyeom','휘겸','검기','파진격','검기가 부딪친 곳에서 충격이 퍼진다. 무거운 적도 벼랑까지 밀어낸다.',135,44,24,2.4,15],
  ['sodan','소단','혼불','붉은 실','혼불이 닿은 곳에 실을 펼쳐 다가오는 혼을 붙들고 꿰뚫는다.',86,33,32,3,5]
].map(([kind,name,weapon,skill,tip,hp,damage,velocity,blast,force],id)=>({kind,name,weapon,skill,tip,hp,damage,velocity,blast,force,id}));

// A common species curve for the valley. Mass changes launch response, not damage.
export const species = Object.fromEntries([
  ['hound','들개',46,11,4.6,1.1,1,2.2],['boar','멧돼지',84,17,3,1.3,2,3],
  ['stag','들린 사슴',62,13,3.6,1.8,1.4,2.7],['stag_lord','산군 사슴',148,21,3.4,2.4,2.4,3.8],
  ['crow','밤까마귀',35,8,4.5,.8,.55,13],['ghost','떠도는 혼',47,10,2.2,1.6,.7,12],
  ['drowned','수몰귀',65,15,2.3,1.7,1,3],['possessed','들린 이',72,14,2.6,1.75,1.1,2.8],
  ['shade','그림자',54,14,3,1.7,.8,14],['warden','문지기',168,22,2.1,2.4,2.8,4]
].map(([kind,name,hp,damage,speed,h,mass,reach])=>[kind,{kind,name,hp,damage,speed,h,mass,reach}]));

// Local offsets, species, level. No combat perimeter or arena state.
export const bands = [
  [[6,-10,'stag',1],[10,-16,'hound',1],[4,-19,'stag_lord',1]],
  [[-5,4,'hound',1],[4,-6,'boar',1],[10,-10,'hound',1],[12,-8,'crow',1]],
  [[-8,9,'drowned',2],[3,10,'drowned',2],[-8,-4,'ghost',2],[9,1,'boar',2],[8,-9,'ghost',2]],
  [[-10,6,'hound',2],[-7,7,'boar',3],[9,-5,'stag',2],[13,1,'crow',2],[5,12,'hound',2]],
  [[-9,-7,'drowned',3],[7,-9,'drowned',3],[11,-7,'ghost',3],[-11,3,'boar',3]],
  [[9,-6,'stag',3],[5,-10,'crow',3],[-8,7,'possessed',3],[-14,4,'boar',3],[-12,9,'ghost',3]],
  [[-9,7,'hound',4],[-8,-5,'shade',4],[4,-8,'possessed',4],[7,7,'boar',4],[10,10,'crow',4]],
  [[8,4,'shade',4],[9,9,'possessed',4],[-6,9,'ghost',4],[-10,-6,'warden',5],[-11,-9,'shade',4]],
  [[9,-8,'warden',5],[-10,-5,'possessed',5],[-10,-10,'ghost',5],[4,10,'drowned',5],[8,9,'ghost',5]],
  [[12,3,'stag_lord',6],[-10,-6,'crow',5]]
];
export const offroad = [[-22,-19],[-23,14],[22,-9],[23,16],[21,-13],[21,8],[-13,-25],[-22,6],[-20,-15],[13,9]];
export const clamp=(n,a=0,b=1)=>Math.max(a,Math.min(n,b));
export const dist=(a,b)=>Math.hypot(b.x-a.x,b.z-a.z);
export const bearing=(a,b)=>Math.atan2(b.x-a.x,a.z-b.z);
export const offset=(p,x,z)=>({x:p.x+x,z:p.z+z});
export const polar=(p,yaw,d)=>offset(p,Math.sin(yaw)*d,-Math.cos(yaw)*d);
export const level=xp=>Math.min(12,1+Math.floor((Math.sqrt(1+xp/14)-1)*1.5));
export const threshold=lv=>Math.ceil(14*((lv/1.5+1)**2-1));

// A second technique opens a new use for a weapon at the first training.
export const techniques=[
  ['산개사','세 화살을 펼쳐 쏜다. 오래 당길수록 부채꼴이 좁아진다.'],
  ['축지진목','발밑과 탄착지에 진목을 놓는다. 곁에서 E로 서로 오간다. 물이나 벽에는 세울 수 없다.'],
  ['파진도약','겨눈 쪽으로 몸을 날려 착지할 때 적을 밀친다. 낙차가 크면 다칠 수 있다.'],
  ['초혼등','혼불이 닿은 자리에 등불을 불러 여덟 초 동안 적을 끌어당긴다.']
];
