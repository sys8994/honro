import {facePaint} from './face-paint.mjs';
import {faceLandmarks} from './surface-order.mjs';

// Coordinates in the atlas and the modelling controls are Blender metres:
// X left/right, Y depth (negative is forward), Z up.
export const EVALUATOR_VERSION = 'HCE/4.0';
export const heroes = {seolo:'설오', hwigyeom:'휘겸', damheo:'담허', sodan:'소단'};
export const groups = {
  all:'전신 전체', headAll:'머리 전체', clothes:'의복 전체', face:'얼굴·턱·목', brow:'미간·눈썹·수염', eye:'눈매', nose:'코', mouth:'입',
  hair:'헤어·댕기', body:'체형·골격', upper:'상의·소매', lower:'하의·신발',
  equipment:'장비·장신구', color:'색상·스타일'
};
const groupSets = {headAll:['face','eye','nose','mouth','hair','brow'], clothes:['upper','lower']};
export const inScope = (active, group) => active.includes('all') || active.some(id => id === group || groupSets[id]?.includes(group));
const clothingRoles = {
  'Q3 | Joined shoulder and wrap shell':'jacket',
  'Q3 | Rear ivory return':'panel',
  'Q3 | Fitted quiver cross-strap':'strap',
  'Robe | inner chest beneath the wrap':'jacket',
  'Robe | woven waist and shoulders':'jacket'
};
export const roleOf = name => {
  if(Object.hasOwn(clothingRoles,name))return clothingRoles[name];
  if (/Face Fit \| eye [lr]|^Eye/.test(name)) return 'iris';
  if (/eyebrow/.test(name)) return 'brow';
  if (/head and neck|face and (continuous )?neck/.test(name)) return 'face';
  if (/cheek scar/.test(name)) return 'scar';
  if (/chin beard/.test(name)) return 'beard';
  if (/^Beard \| moustache/.test(name)) return 'mustache';
  if (/^Beard \| sideburn/.test(name)) return 'sideburn';
  if (/hat cords/.test(name)) return 'hatCord';
  if (/\/ (gat|hat rim)$|forehead wrap edge/.test(name)) return 'hat';
  if (/ribbon|Binding return|Rear loose ends/.test(name)) return 'ribbon';
  if (/Tied crown|tied knot|folded knot/.test(name)) return 'knot';
  if (/temple hairline/.test(name)) return 'hairline';
  if (/sweep|return|temple|side lock|nape lock/i.test(name) && /Q3v2|Groom|Face Fit/.test(name)) return 'locks';
  if (/Q3v2|Groom|\/ hair$/.test(name)) return 'hair';
  if (/SeoloBow(String)?$/.test(name)) return 'bow';
  if (/SeoloArrow/.test(name)) return 'arrow';
  if (/SeoloQuiver/.test(name)) return 'quiver';
  if (/hwando|scabbard/.test(name)) return 'sword';
  if (/^Staff/.test(name)) return 'staff';
  if (/^Gourd/.test(name)) return 'gourd';
  if (/^Hand bell|^Bell/.test(name)) return 'bell';
  if (/^Talisman|Totem|^Rite/.test(name)) return 'paper';
  if (/ornament|buckle|Sash ties/.test(name)) return 'ornament';
  if (/Boot|Outsole|ankle wraps|\/ boots$/.test(name)) return 'boots';
  if (/^Hands|original hands|\/ hands$/.test(name)) return 'hands';
  if (/cuff|forearm wrap|wrist guard/i.test(name)) return 'cuff';
  if (/sleeve/i.test(name)) return 'sleeve';
  if (/belt|girdle|wine binding|sash tail/i.test(name)) return 'belt';
  if (/trousers/i.test(name)) return 'trousers';
  if (/panel|wrap|overlap|underfold|rear fold|rear return|outer spread|underlap/i.test(name) &&
      !/collar|neck to waist|underlap$/.test(name) || /coat panel|long opposite wrap|Offset ivory inner front/.test(name)) return 'panel';
  if (/collar|overlap from neck|underlap|throat fold/.test(name)) return 'collar';
  if (/\/ jacket$/.test(name)) return 'jacket';
  return null;
};

const smooth = (x, a, b) => { const t = Math.max(0, Math.min(1, (x-a)/(b-a))); return t*t*(3-2*t); };
const gauss = (x, center, width) => Math.exp(-(((x-center)/width)**2));
const center = (p,i) => (p.min[i]+p.max[i])*.5;
const span = (p,i) => Math.max(.001,p.max[i]-p.min[i]);
const relative = (p,i,x) => (x-p.min[i])/span(p,i);
const headRoles=['face','iris','brow','beard','mustache','sideburn','hair','locks','knot','ribbon','hat','hatCord','scar'];
const outfit=['jacket','collar','sleeve','cuff','belt','panel','trousers','boots','strap'];
const props=['bow','arrow','quiver','sword','staff','gourd','bell','paper','ornament'];
export const inspection = {beard:['facialHair'],hair:['hair','locks','knot','ribbon','hairline'],hat:['hat','hatCord'],outfit, props};

const g = (x,y,z,c,d,w,h,k) => gauss(x,c,w)*gauss(z,d,h)*smooth(-y,k-.035,k+.012);
const field = (axis, callback) => (xyz, part, profile) => {
  const delta = [0,0,0];
  delta[axis] = callback(xyz, part, profile);
  return delta;
};
const sx = cb => field(0,cb), sy = cb => field(1,cb), sz = cb => field(2,cb);

export function characterCatalog(data, seoloFace) {
  const parts = data.parts.map(part => ({...part, role: roleOf(part.name)}));
  const face = parts.find(p=>p.role==='face');
  const height=data.height??face.max[2];
  const eye = parts.find(p=>p.role==='iris' && center(p,0)>0);
  const ex = center(eye,0), ez = center(eye,2), ey = center(eye,1);
  const {jaw,mouth,nose,chin}=faceLandmarks[data.characterId];
  const front = y => smooth(-y,-ey-.046,-ey+.007);
  const neckSpan=data.surface?.neck??[face.min[2]+.010,ez-.091];
  const neck = z => smooth(z,...neckSpan);
  const orbital = (x,y,z)=> Math.hypot(Math.abs(x)-ex,y-ey,z-ez);
  const guard = (x,y,z)=>smooth(orbital(x,y,z),.013,.029);
  const skin = ['face','brow','scar','beard','mustache','sideburn','hairline'];
  const nodes = Object.fromEntries(data.nodes.flatMap((n,i)=>n.matrix && n.name ? [[n.name,{...n,index:i,
    point:[n.matrix[12],-n.matrix[14],n.matrix[13]]}]] : []));
  const controls = [];
  const add = (id,label,group,roles,delta,detail=false,match) => {
    const targets = parts.map(p=>roles.includes(p.role)&&(!match||match(p)));
    if (targets.some(Boolean)) controls.push({id,label,group,targets,delta,detail,variationScale:detail?.55:.85});
  };
  const local = (id,label,group,roles,axis,weight,detail=true,match) =>
    add(id,label,group,roles,field(axis,weight),detail,match);
  const describe = (mm, subgroup) => Object.assign(controls.at(-1),{mm,subgroup});

  function surface(id,label,group,type,detail=true,roles,mm){
    const subgroup=type==='eyePaint'?'눈 주변과 음영':
      type==='eye'?(/Opening|Canthus|Tilt|Lid/.test(id)?'개안과 눈꺼풀':/eye|iris|pupil/i.test(id)?'안구와 홍채':'눈 주변과 음영'):
      group==='lower'&&/^(upperSkirt|hipSection|knee|hemSection)/.test(id)?'높이별 의복 단면':
      group==='lower'?'자락과 여유':group==='hair'?'두피와 헤어라인':null;
    controls.push({id,label,group,surface:type,detail,roles,mm,subgroup,variationScale:detail?.47:.69});
  }
  if(seoloFace) {
    const section = {head:'face', cheek:'face', jaw:'face'};
    controls.push(...seoloFace.controls.filter(c=>c.group!=='eye').map(c=>({...c,group:section[c.group]??c.group,legacy:true,detail:true})));
  }
  function headDim(id,label,axis,amount){
    local(id,label,'face',headRoles.filter(role=>!['iris','hair','locks','knot','ribbon'].includes(role)),axis,(p,part)=>{
      const origin = [0,.015,ez][axis];
      return amount*(p[axis]-origin)*neck(p[2])*(part.role==='hatCord'?.78:1);
    },false);
    controls.at(-1).head=true;
  }
  headDim('headWidth','두상 폭',0,.145); headDim('headHeight','두상 높이',2,.165); headDim('headDepth','두상 깊이',1,.14);
  local('faceWidth','얼굴 폭','face',skin,0,([x,y,z])=>x*.17*front(y)*neck(z)*guard(x,y,z),false);
  const patch = (id,label,group,axis,amplitude,at,width,height,extent=0,eligible=skin) => {
    if (controls.some(c=>c.id===id)) return;
    local(id,label,group,eligible,axis,([x,y,z])=>{
      const side=axis===0?Math.sign(x):1;
      const range=data.characterId==='sodan'||data.characterId==='damheo'?1.42:1.20;
      return range*amplitude*side*g(Math.abs(x),y,z,extent,at,width,height,-ey)*neck(z)*guard(x,y,z);
    },true);
  };
  patch('forehead','이마 돌출','face',1,-.006,ez+.045,.045,.026);
  patch('templeWidth','관자 폭','face',0,.005,ez+.006,.024,.032,.074);
  patch('malarWidth','광대 폭','face',0,.006,ez-.025,.022,.018,.05);
  patch('malarHeight','광대 높이','face',2,.005,ez-.024,.019,.022,.053);
  patch('malarDepth','광대 돌출','face',1,-.007,ez-.025,.021,.021,.052);
  patch('lowerCheek','볼살','face',1,-.007,ez-.055,.023,.028,.049);
  patch('jawWidth','아래턱 폭','face',0,.008,jaw,.021,.026,.047);
  patch('jawAngle','턱각 너비','face',0,.007,jaw+.009,.013,.020,.058);
  patch('chinHeight','턱끝 길이','face',2,-.008,chin,.024,.020);
  patch('chinDepth','턱끝 돌출','face',1,-.008,chin,.023,.021);
  const ear = (x,y,z)=>smooth(Math.abs(x),.061,.079)*gauss(y,-.010,.035)*gauss(z,ez-.020,.045)*neck(z);
  add('earSize','귀 크기','face',['face'],([x,y,z])=>{
    const weight=ear(x,y,z)*.24;
    return [(x-Math.sign(x)*.064)*weight,(y+.01)*weight,(z-ez+.02)*weight];
  },true);
  local('earHeight','귀 높이','face',['face'],2,([x,y,z])=>.009*ear(x,y,z));
  patch('chinWidth','턱끝 폭','face',0,.006,chin,.016,.016,.018);
  patch('middleFaceLength','중안부 길이','face',2,.009,(ez+mouth)/2,.066,.028);
  patch('lowerFaceLength','하안부 길이','face',2,-.008,(jaw+chin)/2,.055,.019);
  patch('upperFaceLength','상안부 길이','face',2,.009,ez+.044,.069,.033);
  const medialAt = ez+.024;
  const medial = (x,z)=>gauss(x,0,.016)*gauss(z,medialAt,.022);
  const innerBrow = (x)=>1-smooth(Math.abs(x),.014,.040);
  const browPlane = (x,y,z)=>medial(x,z)*front(y)*smooth(z,ez+.006,ez+.022);
  add('glabellaTension','미간 긴장도','brow',['face','brow'],([x,y,z],part)=>{
    const side = Math.sign(x);
    if (part.role==='brow') {
      const weight = innerBrow(x);
      return [-side*.0042*weight,0,-.0060*weight];
    }
    const weight = browPlane(x,y,z);
    return [-x*.22*weight,-.0062*weight,-.0035*weight];
  });
  describe('안쪽 눈썹 최대 ±6mm · 미간 돌출 ±6.2mm','미간과 눈썹 안쪽');
  local('glabellaWidth','미간 피부 폭','brow',['face','brow'],0,([x,y,z])=>x*.42*browPlane(x,y,z));
  describe('미간 너비 최대 ±42%','미간과 눈썹 안쪽');
  local('glabellaProjection','미간 돌출','brow',['face','brow'],1,([x,y,z])=>-.007*browPlane(x,y,z));
  describe('최대 ±7mm','미간과 눈썹 안쪽');
  for (const [id,label,axis,delta] of [
    ['medialBrowHeight','눈썹 안쪽 높이',2,([x])=>.008*innerBrow(x)],
    ['lateralBrowHeight','눈썹 바깥쪽 높이',2,([x])=>.008*(1-innerBrow(x))],
    ['medialBrowConvergence','눈썹 안쪽 수렴',0,([x])=>-Math.sign(x)*.005*innerBrow(x)],
    ['medialBrowAngle','눈썹 안쪽 기울기',2,([x])=>(Math.abs(x)-.028)*.53*innerBrow(x)],
    ['lateralBrowAngle','눈썹 바깥쪽 기울기',2,([x])=>(Math.abs(x)-.041)*.52*(1-innerBrow(x))]
  ]) {
    local(id,label,'brow',['brow'],axis,delta);
    describe('높이 최대 ±8mm · 수렴 최대 ±5mm','미간과 눈썹 안쪽');
  }
  local('faceLength','얼굴 길이','face',skin,2,([x,y,z])=>(z-ez)*.17*front(y)*smooth(z,chin-.035,chin)*guard(x,y,z),false);
  describe('얼굴 중심에서 최대 ±17%');
  const jawBand=(x,y,z)=>gauss(Math.abs(x),.041,.034)*gauss(z,jaw,.026)*smooth(-y,.020,.087);
  add('jawDefinition','턱선 선명도','face',skin,([x,y,z])=>{
    const edge=jawBand(x,y,z), below=gauss(z,chin-.025,.021)*smooth(-y,.020,.086)*gauss(x,0,.052);
    return [-x*.08*below,.0065*below-.0034*edge,-.0025*edge+.003*below];
  });
  describe('턱 가장자리 최대 ±3.4mm · 턱 밑 최대 ±6.5mm');
  local('chinShape','턱끝 뾰족함·둥글기','face',skin,0,([x,y,z])=>-.34*x*gauss(z,chin,.016)*gauss(x,0,.021)*front(y));
  describe('턱끝 국소 폭 최대 ±34%','턱끝과 윤곽');
  const underside=(x,y,z)=>gauss(x,0,.048)*gauss(z,chin-.014,.025)*smooth(-y,.022,.083);
  const neckProfile=(x,z)=>gauss(z,chin-.066,.048)*(1-smooth(Math.abs(x),.060,.106))*
    (1-smooth(z,chin-.021,chin+.007));
  const neckRoles=['face','collar','jacket'];
  add('submentalVolume','턱 밑 볼륨','face',neckRoles,([x,y,z])=>{
    const w=underside(x,y,z);
    return [x*.10*w,-.013*w,-.007*w];
  });
  describe('턱 밑 앞뒤 최대 ±13mm · 높이 ±7mm');
  add('neckAngle','턱과 목의 연결 각도','face',neckRoles,([x,y,z])=>{
    const w=neckProfile(x,z), under=underside(x,y,z);
    const towardFront=smooth(-y,.004,.063);
    return [0,.012*w*towardFront,-.003*under+.005*w*towardFront];
  });
  describe('앞목 깊이 최대 ±12mm');
  add('neckVolume','목 굵기','face',neckRoles,([x,y,z])=>{
    const w=neckProfile(x,z);
    return [.22*x*w,.23*(y+.007)*w,0];
  });
  describe('목 가로 ±22% · 앞뒤 ±23%');
  for (const [id,label,axis,f] of [
    ['neckGirth','목 좌우 폭',0,([x,,z])=>.25*x*neckProfile(x,z)],
    ['neckDepth','목 앞뒤 두께',1,([x,y,z])=>.30*(y+.007)*neckProfile(x,z)],
    ['neckFront','앞목 돌출',1,([x,y,z])=>-.011*neckProfile(x,z)*smooth(-y,.006,.067)],
    ['neckBack','뒷목 돌출',1,([x,y,z])=>.011*neckProfile(x,z)*smooth(y,-.024,.046)],
    ['neckNape','목덜미와 어깨 전이',2,([x,y,z])=>.010*gauss(z,chin-.098,.028)*smooth(y,-.025,.044)*(1-smooth(Math.abs(x),.044,.102))],
    ['submentalCurve','턱 밑 곡률',2,([x,y,z])=>.008*underside(x,y,z)],
    ['submentalHeight','턱 밑 위치',2,([x,y,z])=>.009*gauss(z,chin-.023,.035)*smooth(-y,.018,.077)*gauss(x,0,.045)]
  ]) {
    local(id,label,'face',neckRoles,axis,f);
    describe('±1cm 안팎의 국소 변화','턱 밑과 목 경계');
  }

  for(const [id,label,range,detail] of [
    ['eyeOpeningWidth','개안 가로 폭','±30%',false],['eyeOpeningHeight','개안 세로 높이','±48%',false],
    ['eyeSize','안구 크기','±21%',false],['eyeDepth','안구 깊이','±4.4mm',true],['eyeSpacing','눈 사이 간격','한쪽 ±5.8mm',true],
    ['innerCanthus','눈 앞머리 위치','안구 반경 × ±0.22',true],['outerCanthus','눈꼬리 위치','안구 반경 × ±0.22',true],
    ['innerTilt','눈 앞머리 각','안구 반경 × ±0.22',true],['outerLid','눈꼬리 각','안구 반경 × ±0.25',true],
    ['upperLid','윗눈꺼풀 높이','안구 반경 × ±0.28',true],['lowerLid','아랫눈꺼풀 높이','안구 반경 × ±0.28',true],
    ['upperLidCurve','윗눈꺼풀 곡선','안구 반경 × ±0.16',true],['lowerLidCurve','아랫눈꺼풀 곡선','안구 반경 × ±0.16',true],
    ['irisDiameter','홍채 크기','±29%',true],['pupilDiameter','동공 크기','±28%',true],
    ['lidThickness','눈꺼풀 두께','최대 ±3.5mm',true],['lidCrease','눈꺼풀 접힘','최대 ±2.9mm',true],
    ['underEyeVolume','눈밑 볼륨','최대 ±3.8mm',true],['orbitDepth','안와 깊이','최대 ±3.8mm',true],
    ['browRidge','눈썹뼈','최대 ±3.4mm',true]
  ])surface(id,label,'eye','eye',detail,['face','iris'],range);
  surface('underEyeShade','눈밑 음영','eye','eyePaint',true,['face'],'선형 색 밝기 ±0.044');
  surface('lidShade','눈꺼풀 음영','eye','eyePaint',true,['face'],'선형 색 밝기 ±0.040');
  patch('noseWidth','콧방울 폭','nose',0,.0038,nose,.012,.013,.010);
  patch('noseBridge','콧대 돌출','nose',1,-.005,ez-.007,.010,.014);
  patch('noseTipDepth','코끝 돌출','nose',1,-.007,nose+.004,.013,.013);
  patch('noseLength','코 길이','nose',2,-.004,nose,.013,.014);
  patch('mouthWidth','입 너비','mouth',0,.004,mouth,.012,.012,.018);
  patch('mouthDepth','입 돌출','mouth',1,-.008,mouth,.028,.021);
  patch('mouthHeight','입 높이','mouth',2,.005,mouth,.029,.017);
  patch('mouthCorner','입꼬리 높이','mouth',2,.003,mouth,.007,.009,.021);
  patch('philtrum','인중 길이','mouth',2,-.003,mouth+.018,.012,.006);
  patch('upperLip','윗입술 돌출','mouth',1,-.0035,mouth+.004,.019,.0045);
  patch('lipRoll','아랫입술 돌출','mouth',1,-.0035,mouth-.006,.019,.006);
  patch('lipFullness','입술 두께','mouth',2,.0042,mouth+.005,.022,.008);
  patch('lipBow','윗입술 산','mouth',2,.0031,mouth+.005,.005,.008,.008);


  const hair = ['hair','locks','knot','ribbon'];
  for(const [id,label,range,detail] of [
    ['hairHeight','정수리 머리 볼륨','최대 ±19mm · 휘겸 ±25mm',false],
    ['hairWidth','옆머리 부피','최대 ±9mm · 휘겸 ±14mm',false],
    ['hairVolume','옆·뒷머리 두께','최대 +12mm · 두피 여유 유지',true],
    ['hairline','헤어라인','최대 ±0.15rad',true],['templeHairline','관자·귀 헤어라인','최대 ±0.14rad',true],
    ['napeHairline','목덜미 헤어라인','최대 ±0.16rad',true],['parting','가르마 위치','최대 ±0.32rad',true],
    ['fringeVolume','앞머리 볼륨','최대 ±13mm',true],['napeVolume','뒷머리 볼륨','최대 ±13mm',true],
    ['scalpFit','두피 밀착','최대 ±5mm',true]
  ])surface(id,label,'hair','hair',detail,['hair','locks'],range);
  surface('grainContrast','머릿결 명암','hair','hairPaint',true,['hair','locks','knot'],'텍스처 위 다발 명암 대비 ±66%');
  local('fringeClearance','앞머리 얼굴 간격','hair',['locks'],1,([x,y,z])=>-.014*front(y)*(1-smooth(z,ez+.08,ez+.15)));
  for(const [i,part] of parts.entries())if(part.role==='locks'){
    const tip=(z)=>1-smooth(relative(part,2,z),.30,.91);
    const match=p=>p===part;
    const first=controls.length;
    const name=part.name.split(' | ').at(-1);
    const label=/sweep|forward/i.test(name)?'앞머리':/return/i.test(name)?'이마 덮개':
      /nape/i.test(name)?'목덜미 다발':'관자·구레나룻';
    local('lockLength'+i,label+' 길이','hair',['locks'],2,([, ,z])=>-.018*tip(z),true,match);
    local('lockWidth'+i,label+' 폭','hair',['locks'],0,([x,,z])=>.26*(x-center(part,0))*tip(z),true,match);
    local('lockBend'+i,label+' 끝 방향','hair',['locks'],0,([,,z])=>.030*tip(z)**2,true,match);
    local('lockLift'+i,label+' 끝 깊이','hair',['locks'],1,([,,z])=>.026*tip(z)**2,true,match);
    for(const c of controls.slice(first))c.subgroup=label;
  }
  const partScale = (id,label,group,roles,axis,amount,detail=true) => local(id,label,group,roles,axis,
    (p,part)=>amount*(p[axis]-center(part,axis)),detail);
  for(const [id,label,axis] of [['Width','폭',0],['Depth','깊이',1],['Height','높이',2]]){
    partScale('knot'+id,'묶은 머리 '+label,'hair',['knot','ribbon'],axis,.22);
  }
  local('knotPosition','묶은 머리 위치','hair',['knot','ribbon'],2,()=>.012);
  local('knotTilt','묶은 머리 기울기','hair',['knot','ribbon'],1,([,,z],p)=>.24*(z-center(p,2)));
  local('ribbonLength','댕기·끈 길이','hair',['ribbon'],2,([,,z],p)=>-.32*(p.max[2]-z));
  partScale('ribbonWidth','댕기·끈 폭','hair',['ribbon'],0,.24);
  local('ribbonCurve','댕기·끈 곡률','hair',['ribbon'],1,([,,z],p)=>.025*(1-relative(p,2,z))**2);

  const paint=facePaint(data.characterId,[ex,ey,ez]);
  const painted = (id,label,detail=true) => controls.push({
    id,label,group:'brow',targets:parts.map(p=>p.role==='face'),paint:true,detail,variationScale:.55
  });
  const brows=[
    ['browHeight','눈썹 높이',2,()=>.008,false],
    ['browLength','눈썹 길이',0,([x],p)=>.17*(x-center(p,0))],
    ['browThickness','눈썹 두께',2,([,,z],p)=>.37*(z-center(p,2))],
    ['browAngle','눈썹 각도',2,([x])=>.24*(Math.abs(x)-ex)],
    ['browCurve','눈썹 곡률',2,([x])=>.003*(1-gauss(Math.abs(x),ex,.014))],
    ['browGap','눈썹 간격',0,([x])=>Math.sign(x)*.005]
  ];
  for(const [id,label,axis,weight,detail] of brows) local(id,label,'brow',['brow'],axis,weight,detail);
  if(data.characterId==='seolo')local('scarLength','뺨 흉터 길이','brow',['scar'],2,([,,z],p)=>.11*(z-center(p,2)));
  const beardZones=[['mustache','콧수염','mustache'],['chin','턱수염','beard'],['side','구레나룻','sideburn']]
    .filter(([, ,role])=>paint||parts.some(p=>p.role===role));
  for(const [zone,label,role] of beardZones) {
    for(const [axis,suffix,amount] of [[2,'길이',-.012],[0,'폭',.25],[1,'두께',-.0035]]){
      if(paint) painted(zone+axis,label+' '+(axis===1?'밀도·두께':suffix));
      else {
        local(zone+axis,label+' '+suffix,'brow',[role],axis,([x,,z],part)=>{
          const tip=1-smooth(relative(part,2,z),.10,.87);
          return axis===0?(x-center(part,0))*amount:amount*tip;
        });
        describe('표면에 붙은 뿌리를 기준으로 조정',label);
        if(axis===1) {
          const control = controls.at(-1);
          control.label=label+' 밀도·두께';
          control.color=true;
          control.tone='Density';
          control.mask=([,,z],part)=>.6+.4*(1-smooth(relative(part,2,z),.25,.98));
        }
      }
    }
    if(!paint){
      local(zone+'Curve',label+' 곡률','brow',[role],0,([x,,z],part)=>
        (x-center(part,0))*.40*(1-smooth(relative(part,2,z),.0,.90))**2);
      describe('끝의 굽힘 최대 ±40%',label);
    }
  }
  const stain=(xyz,part,_rgb,zone,params)=>{
    if(beardZones.some(([key,,role])=>key===zone&&role===part.role))return 1;
    return part.role==='face' ? paint?.coverage(zone,xyz,params)??0 : 0;
  };
  const shades=[
    ['hair','머리',['hair','locks','knot','hairline'],null],
    ['brow','눈썹',['brow'],null],
    ['beard','수염',paint?['face']:beardZones.map(([, ,role])=>role),paint?'beard':null]
  ];
  for(const [id,label,roles,zone] of shades){
    const targets=parts.map(p=>roles.includes(p.role));
    if(!targets.some(Boolean))continue;
    for(const [key,name] of [['Lightness','명도'],['Gray','회백색·백발']]){
      controls.push({id:id+key,label:label+' '+name,group:id==='hair'?'hair':'brow',
        detail:key==='Lightness',subgroup:'연령과 명암',targets,color:true,variationScale:.42,
        tone:key,mask:zone?(xyz,part,rgb,params)=>Math.min(1,beardZones.reduce((sum,[name])=>
          sum+stain(xyz,part,rgb,name,params),0)):null});
    }
  }
  for (const [id,label] of [['wrinkleStrength','전체 주름'],['glabellaCrease','미간 주름'],
    ['foreheadCrease','이마 주름'],['orbitalCrease','눈가·눈밑 주름'],['smileCrease','팔자 주름']]) {
    surface(id,label,'brow','wrinkles',id!=='wrinkleStrength',['face'],'피부 위 국소 명암');
    controls.at(-1).subgroup='연령과 명암';
  }

  const rig = (id,label,kind,detail=false)=>controls.push({id,label,group:'body',rig:kind,detail,variationScale:.48});
  rig('stature','신장','height'); rig('legRatio','다리 비례','legRatio'); rig('shoulderSpan','어깨 관절 간격','shoulder');
  rig('torsoLength','몸통 길이','torso',true); rig('neckLength','목 길이','neck',true);
  rig('upperArmLength','상완 길이','upperArm',true); rig('forearmLength','전완 길이','forearm',true);
  rig('thighLength','허벅지 길이','thigh',true); rig('shinLength','종아리 길이','shin',true);
  const torso = ['jacket','collar','belt','strap','ornament'];
  for (const [id,label,axis,amount,at,width] of [
    ['chest','흉곽 둘레',0,.22,.79,.12],
    ['hip','골반 폭',0,.18,.53,.10],['torsoDepth','몸통 깊이',1,.19,.72,.20]
  ]) local(id,label,'body',torso.concat(['panel','trousers']),axis,
    (p)=>amount*p[axis]*gauss(p[2]/height,at,width),false);
  const difference=(a,b)=>a.map((v,i)=>v-b[i]);
  const dot=(a,b)=>a.reduce((sum,v,i)=>sum+v*b[i],0);
  const unit=a=>a.map(v=>v/Math.hypot(...a));
  const handFrames=['l','r'].map(side=>{
    const wrist=nodes['hand_'+side].point;
    const length=unit(difference(nodes['middle_01_'+side].point,wrist));
    const spread=difference(nodes['index_01_'+side].point,nodes['pinky_01_'+side].point);
    const width=unit(spread.map((v,i)=>v-dot(spread,length)*length[i]));
    const anchors=(side==='l'?['SeoloGripContact','SheathPalm']:['SeoloDrawContact','SwordPalm'])
      .map(name=>nodes[name]?.point).filter(Boolean);
    return {wrist,length,width,anchors};
  });
  const handShape=(point,scale)=>{
    const {wrist,length,width,anchors}=handFrames[point[0]>=0?0:1];
    const q=difference(point,wrist), along=dot(q,length), across=dot(q,width);
    // Keep the cuff seam and the loaded interior of the grip in place.
    const palm=1-smooth(Math.abs(across),.013,.036);
    const grip=palm*smooth(along,.025,.052)*(1-smooth(along,.108,.143));
    const pin=anchors.reduce((weight,a)=>weight*smooth(Math.hypot(...difference(point,a)),.009,.030),1);
    const blend=smooth(along,.025,.062)*(1-.96*grip)*pin;
    return q.map((v,i)=>blend*(scale?.16*(v-length[i]*along)+.11*length[i]*along:
      .20*width[i]*across+.21*(v-length[i]*along-width[i]*across)));
  };
  add('handSize','손 크기·손가락 길이','body',['hands'],point=>handShape(point,true));
  add('handDepth','손 너비·둘레','body',['hands'],point=>handShape(point,false));
  local('footSize','발 길이','body',['boots'],1,([x,y,z],p)=>.19*(y-center(p,1)));
  partScale('footWidth','신발·발 폭','body',['boots'],0,.19);
  for(const [id,label,z] of [['upperArmGirth','상완 둘레',.79],['forearmGirth','전완 둘레',.67]])
    local(id,label,'body',['sleeve','cuff'],1,([,y,h],p)=>.26*(y-center(p,1))*gauss(h/height,z,.09));
  for(const [id,label,z] of [['thighGirth','허벅지 둘레',.44],['calfGirth','종아리 둘레',.19]])
    local(id,label,'body',['trousers'],0,([x,,h],p)=>.33*(x-(p.min[0]*p.max[0]>0?center(p,0):Math.sign(x)*.14))*gauss(h/height,z,.13));

  const lower=z=>1-smooth(z/height,.52,.68);
  const hem=(z,p)=>(1-smooth(relative(p,2,z),.08,.89))*lower(z);
  const sleeve=['sleeve','cuff'];
  const common=['jacket','collar','strap','belt','panel','trousers','ornament'];
  const cloth=(id,label,group,range,roles=common,detail=true)=>surface(id,label,group,'cloth',detail,roles,range);
  cloth('waist','허리 좌우 폭','body','±7.8%');
  cloth('waistDepth','허리 앞뒤 깊이','upper','±9.5%');
  cloth('jacketWidth','상의 전체 폭','upper','최대 ±18%',common,false);
  cloth('jacketDepth','상의 앞뒤 여유','upper','최대 ±26%',common,false);
  cloth('beltHeight','허리띠·허리 연결 높이','upper','최대 ±32mm');
  cloth('beltWidth','허리띠 폭','upper','최대 ±19%',['belt','ornament']);
  cloth('sleeveVolume','소매 볼륨','upper','앞뒤 ±27%',sleeve,false);
  for(const [id,label] of [['sleeveUpperDepth','상완'],['sleeveElbowDepth','팔꿈치'],['sleeveWristDepth','손목']])
    cloth(id,label+' 소매 앞뒤 단면','upper','±30%',sleeve);
  local('shoulderLine','어깨선 높이','upper',['jacket','sleeve'],2,([x,y,z])=>.023*gauss(z/height,.82,.10)*gauss(Math.abs(x),.18,.12));
  local('jacketFront','앞섶 볼륨','upper',['jacket','collar'],1,([x,y,z])=>-.022*smooth(-y,.05,.15)*gauss(z/height,.72,.16));
  local('jacketBack','등판 볼륨','upper',['jacket'],1,([x,y,z])=>.025*smooth(y,.034,.13)*gauss(z/height,.73,.16));
  local('collarWidth','옷깃 폭·여밈','upper',['collar'],0,([x,y,z])=>x*.26*front(y)*gauss(z/height,.79,.16));
  local('sleeveLength','소매 길이','upper',sleeve,0,([x,,z])=>Math.sign(x)*.023*smooth(Math.abs(x),.16,.43));
  for(const [id,label,x] of [['sleeveUpper','상완 소매',.20],['sleeveElbow','팔꿈치 소매',.32],['sleeveWrist','손목 소매·소맷단',.44]])
    local(id,label,'upper',sleeve,2,([side,y,z],p)=>.29*(z-center(p,2))*gauss(Math.abs(side),x,.085));
  for(const [side,label] of [[1,'왼쪽'],[-1,'오른쪽']])
    local('sleeveSide'+(side+1),label+' 소매 앞뒤 여유','upper',sleeve,1,([x,y],p)=>Math.sign(x)===side?.23*(y-center(p,1)):0);
  const lowerCloth=['panel','trousers'];
  cloth('lowerWidth','하의 전체 좌우 폭','lower','최대 ±36%',lowerCloth,false);
  cloth('lowerDepth','하의 전체 앞뒤 폭','lower','최대 ±50%',lowerCloth,false);
  cloth('lowerFrontDepth','하의 앞쪽 부피','lower','최대 ±32%',lowerCloth);
  cloth('lowerBackDepth','하의 뒤쪽 부피','lower','최대 ±32%',lowerCloth);
  for(const [prefix,label] of [['upperSkirt','허리 바로 아래'],['hipSection','골반·허벅지'],['knee','무릎'],['hemSection','밑단']]){
    cloth(prefix+'Width',label+' 좌우 폭','lower','최대 ±48%',lowerCloth);
    cloth(prefix+'Depth',label+' 앞뒤 깊이','lower','최대 ±62%',lowerCloth);
  }
  for(const [id,label,range] of [
    ['coatLength','자락 길이','최대 ±112mm'],['coatOpening','자락 열림','최대 ±41mm'],
    ['skirtFlare','자락 퍼짐','최대 ±27%'],['skirtDrape','주름 깊이','최대 ±35mm'],
    ['panelfront','앞 자락 퍼짐·곡률','최대 ±55mm'],['panelback','뒤 자락 퍼짐·곡률','최대 ±55mm'],
    ['panelleft','왼쪽 자락 퍼짐·곡률','최대 ±52mm'],['panelright','오른쪽 자락 퍼짐·곡률','최대 ±52mm']
  ])cloth(id,label,'lower',range,['panel']);
  cloth('handClearance','오른손 옆 하의 여유','lower','최대 ±52mm',lowerCloth);
  for(const [id,label,z] of [['thighCloth','허벅지 바지통',.46],['kneeCloth','무릎 바지통',.30],['calfCloth','종아리 바지통',.17]])
    local(id,label,'lower',['trousers'],0,([x,y,h],p)=>.40*(x-Math.sign(x)*.13)*gauss(h/height,z,.11)*lower(h));
  for(const [id,label,s] of [['front','앞',-1],['back','뒤',1]])
    local('trouser'+id,'바지 '+label+' 여유','lower',['trousers'],1,([x,y,z],p)=>s*.033*smooth(s*y,0,.105)*smooth(z,.08,.19)*lower(z));
  local('trouserSide','바지 옆 여유','lower',['trousers'],0,([x,y,z])=>Math.sign(x)*.025*smooth(Math.abs(x),.13,.25)*smooth(z,.09,.22)*lower(z));
  local('hemWidth','밑단·발목 폭','lower',['panel','trousers','boots'],0,([x,y,z],p)=>
    p.role==='panel'?.13*x*hem(z,p):.18*(x-Math.sign(x)*.17)*(1-smooth(z,.10,.27)));
  local('bootHeight','신발 목 높이','lower',['boots'],2,([x,y,z],p)=>.035*smooth(z,.025,Math.min(.20,p.max[2])));

  const color = (id,label,roles,zone,detail=false) => {
    const targets=parts.map(p=>roles.includes(p.role));
    if(targets.some(Boolean)) controls.push({id,label,group:'color',targets,detail,color:true,variationScale:.50,
      mask:zone?(xyz,p,rgb,params)=>stain(xyz,p,rgb,zone,params):null});
  };
  color('skinColor','피부 색조',['face','hands']); color('irisColor','홍채 색조',['iris']);
  color('hairColor','머리 색조',hair);
  color('browColor','눈썹 색조',['brow']);
  for(const [zone,label,role] of beardZones)color(zone+'Color',label+' 색조',paint?['face']:[role],zone,true);
  for(const [id,label,roles] of [['lining','상의',['jacket','collar']],['sleeve','소매',['sleeve','cuff']],['panel','자락',['panel']],
    ['pants','바지',['trousers']],['belt','허리띠',['belt']],['boots','신발',['boots']],['hat','모자',['hat','hatCord']],
    ['trim','댕기·장식',['ribbon','ornament']]])color(id+'Color',label+' 색조',roles,null,true);
  if(parts.some(p=>p.role==='ornament'))controls.push({id:'hideOrnament',label:'허리 장식 숨김',group:'equipment',
    discrete:true,detail:true,variationScale:.20});
  const equipment = addEquipment({data,parts,nodes,controls,add,local,partScale,color});
  const primary = new Set(['lowerCheek','eyeSpacing','outerLid','noseWidth','noseLength','noseTipDepth',
    'mouthWidth','mouthDepth','lipFullness','mouthCorner','hairVolume','waist','coatLength','upperSkirtWidth','hatDepth']);
  for(const control of controls) {
    if (!primary.has(control.id)) continue;
    control.detail=false;
    control.variationScale=Math.max(.69,control.variationScale);
  }
  return {parts, nodes, controls, equipment, face, eye, height, paint};
}

function addEquipment({data,parts,nodes,controls,add,local,partScale,color}) {
  const ID = data.characterId;
  const specs = {
    seolo: [
      ['bow','활·시위','SeoloBowGrip', ['SeoloBowUp','SeoloBowDown','SeoloBowShelf','SeoloBowForward'],2,.14],
      ['arrow','화살','SeoloArrowNock',['SeoloArrowTip'],1,.16],
      ['quiver','화살통','SeoloQuiverSocket',['SeoloQuiverSocket'],2,.12],
      ['ornament','매듭 장식','SeoloCharmSocket',['SeoloCharmSocket'],2,.15]
    ],
    hwigyeom: [['sword','검·검집','SwordGrip',['SwordTip','SwordEdge','SwordHeel','SheathMouth','SheathHold'],null,.14],
      ['ornament','허리 장신구',null,[],2,.18]],
    damheo: [['staff','지팡이','StaffGrip',['StaffFoot','StaffFork'],2,.13],['gourd','호리병','Gourd',['GourdMouth'],2,.20],
      ['paper','토템','TotemRelease',['TotemRelease'],2,.20]],
    sodan: [['bell','방울','BellGrip',['BellLip','BellClapper','BellTassel'],2,.22],
      ['paper','부적','PaperCast',['PaperCast','PaperStow'],2,.19]]
  }[ID];
  const result = new Map();
  for (const [role,label,anchor,markers,long,amount] of specs) {
    if(!parts.some(p=>p.role===role))continue;
    const part = parts.find(p=>p.role===role);
    const origin=nodes[anchor]?.point??part.min.map((x,i)=>(x+part.max[i])/2);
    // The hwando tip sits on the curve. Blade and sheath sections use
    // the straighter shared insertion axis from hwigyeom_equipment.py.
    const axis = role==='sword'?[.49,.77,-.37]:origin.map((_,i)=>Number(i===long));
    const length = Math.hypot(...axis);
    const unit = axis.map(x=>x/length);
    const anchorNodes = [...markers, ...role==='quiver'||role==='ornament'?[anchor]:[]].filter(n=>nodes[n]);
    const calc=(xyz, params, name)=>{
      const pivot=role==='paper'&&/PaperStow|belt paper|hanging paper/.test(name??'')?
        nodes.PaperStow?.point??origin:origin;
      const q=xyz.map((v,i)=>v-pivot[i]);
      const along=q.reduce((sum,v,i)=>sum+v*unit[i],0);
      const cross=q.map((v,i)=>v-along*unit[i]);
      const broad=params[role+'Width']??0;
      const bend=params[role+'Curve']??0;
      const detail=params[role+'Detail']??0;
      const lengthEdit=params[role+'Length']??0;
      // A ground tool scales with the support arm's height and reach.
      // Keep the editor's independent length change local to the shaft.
      const fit=role==='staff'?.086*(params.stature??0)+.042*(params.legRatio??0)+
        .036*((params.thighLength??0)+(params.shinLength??0))+.036*(params.torsoLength??0)-
        .027*((params.upperArmLength??0)+(params.forearmLength??0)):0;
      const axial=role==='staff'?lengthEdit*.089+fit:lengthEdit*amount;
      const move=params[role+'Position']??0, tilt=params[role+'Tilt']??0;
      const transverse=role==='sword'?0:1;
      const bowCurve=smooth(Math.abs(along),.06,role==='bow'?.49:.60);
      const section=role==='gourd'?gauss(along,-.10,.105):role==='bell'?gauss(along,-.14,.045):
        role==='bow'?gauss(along,0,.095):role==='staff'?smooth(along,.19,.46):gauss(along,0,.095);
      const neck=params.gourdNeck??0;
      const lip=params.bellLip??0;
      const clapper=params.bellClapper??0;
      const gourdUpper=smooth(along,-.111,-.079)*(1-smooth(along,-.035,-.006));
      const gourdLower=1-smooth(along,-.144,-.098);
      const volume=role==='gourd'?.30*(gourdUpper*(params.gourdUpper??0)+gourdLower*(params.gourdLower??0)):0;
      return q.map((v,i)=>unit[i]*along*axial+cross[i]*broad*(i===0?.20:.14)+
        (i===transverse?bend*.025*bowCurve:0)+cross[i]*(section*.27*detail+volume)+
        (i===1?-.023*move-tilt*.14*q[2]:i===2?.014*move+tilt*.14*q[1]:0)+
        (role==='gourd'&&i===2?neck*.022*gauss(along,0,.040):0)+
        (role==='bell'&&i<2?lip*cross[i]*.30*gauss(along,-.15,.022):0)+
        (role==='bell'&&i===2?clapper*.020*gauss(along,-.12,.045):0));
    };
    const surface=(point,part,params)=>{
      if(part.name!=='SeoloBowString')return calc(point,params,part.name);
      const end=nodes[point[2]>origin[2]?'SeoloBowUp':'SeoloBowDown'].point;
      const weight=Math.min(1,Math.abs((point[2]-origin[2])/(end[2]-origin[2])));
      return calc(end,params).map(v=>v*weight);
    };
    const followInMotion=['bow','arrow','quiver','sword','staff','gourd','bell'].includes(role);
    const mark=id=>{controls.find(c=>c.id===id).contact=true;};
    for(const [key,suffix,detail] of [['Length','길이',false],['Width','폭·두께',false],['Curve','곡률',true],
      ['Detail',role==='bow'?'손잡이 두께':role==='bell'?'입구 벌어짐':role==='staff'?'가지 폭':role==='gourd'?'몸통 부피':role==='sword'?'검·검집 단면':'끝 부피',true]]) {
      const id=role+key;
      add(id,label+' '+suffix,'equipment',[role],(point,p)=>surface(point,p,{[id]:1}),detail);
      if(anchorNodes.length&&followInMotion)mark(id);
    }
    if(['quiver','ornament','gourd','paper'].includes(role)){
      for(const [key,suffix] of [['Position','장착 위치'],['Tilt','착용 각도']]){
        const id=role+key;
        add(id,label+' '+suffix,'equipment',[role],(point,p)=>surface(point,p,{[id]:1}),true);
        if(anchorNodes.length&&followInMotion)mark(id);
      }
    }
    if(role==='sword'){
      const edge=[-unit[0]*unit[2],-unit[1]*unit[2],1-unit[2]*unit[2]];
      const width=edge.map(v=>v/Math.hypot(...edge));
      const depth=[width[1]*unit[2]-width[2]*unit[1],width[2]*unit[0]-width[0]*unit[2],width[0]*unit[1]-width[1]*unit[0]];
      const project=(point,axis)=>axis.reduce((sum,v,i)=>sum+v*(point[i]-origin[i]),0);
      for(const [id,suffix] of [['swordGrip','검 손잡이 둘레'],['swordGuard','검 코등이 폭']]){
        add(id,suffix,'equipment',[role],point=>{
          const s=project(point,unit);
          const hand=(1-smooth(s,.030,.064))*(1-gauss(s,0,.024));
          const guard=smooth(s,.042,.072)*(1-smooth(s,.078,.087));
          const w=(id==='swordGrip'?hand:guard)*.22;
          return width.map((v,i)=>w*(v*project(point,width)+depth[i]*project(point,depth)));
        },true,p=>/hwando/.test(p.name));
      }
      // Stations and octagonal outer/cavity sections from weapon_meshes.
      const shell=[[.086,.043,.015,.008],[.111,.043,.016,.008],[.139,.039,.014,.006],
        [.569,.029,.014,.012],[.608,.029,.014,.016],[.757,.025,.013,.030],[.791,.025,.013,.037],[.827,.021,.011,.043]];
      for(const [id,suffix,direction] of [['sheathWidth','검집 외곽 폭',width],
        ['sheathDepth','검집 외곽 두께',depth],['sheathMouth','검집 입구 외곽',null]]){
        add(id,suffix,'equipment',[role],point=>{
          const s=project(point,unit);
          const next=shell.findIndex(row=>row[0]>=s);
          const i=next<0?shell.length-1:Math.max(1,next);
          const a=shell[i-1], b=shell[i];
          const t=Math.max(0,Math.min(1,(s-a[0])/(b[0]-a[0])));
          const [,w,d,c]=a.map((v,i)=>v+(b[i]-v)*t);
          const x=project(point,width)-c, y=project(point,depth);
          const u=Math.abs(x/w), v=Math.abs(y/d);
          const radial=Math.max(u+v*.414214,v+u*.414214);
          const goodSurface=smooth(radial,.92,1)*(1-gauss(s,.237,.035));
          // The two rims meet at the same axial station. The outer wall
          // can shrink only within its clearance over the unchanged cavity.
          const rim=(1-smooth(s,.092,.153));
          const mask=direction?1-rim:rim;
          const change=.085*goodSurface*mask;
          return width.map((v,i)=>change*((direction===depth?0:x*v)+(direction===width?0:y*depth[i])));
        },true,p=>/scabbard/.test(p.name));
      }
    }
    if(role==='gourd'){
      for(const [id,label] of [['gourdUpper','호리병 위 볼륨'],['gourdLower','호리병 아래 볼륨']])
        add(id,label,'equipment',[role],p=>calc(p,{[id]:1}),true,p=>/waist/.test(p.name));
      add('gourdNeck','호리병 목·입구 높이','equipment',[role],p=>calc(p,{gourdNeck:1}),true,p=>/waist/.test(p.name));
      mark('gourdNeck');
      local('gourdTie','호리병 끈 길이','equipment',[role],2,([,,z],p)=>-.28*(p.max[2]-z),true,p=>/tie/.test(p.name));
    }
    if(role==='bell'){
      add('bellLip','방울 입구 지름','equipment',[role],p=>calc(p,{bellLip:1}),true,p=>/brass/.test(p.name));
      add('bellClapper','방울 추 위치','equipment',[role],p=>calc(p,{bellClapper:1}),true,p=>/clapper/.test(p.name));
      local('bellTassel','방울 술 길이','equipment',[role],2,([,,z],p)=>-.40*(p.max[2]-z),true,p=>/tassel/.test(p.name));
    }
    if(role==='staff')local('staffBranch','지팡이 짧은 가지 폭','equipment',[role],0,([x],p)=>.33*(x-center(p,0)),true,p=>/shorter branch/.test(p.name));
    color(role+'Color',label+' 색조',[role],null,true);
    result.set(role,{origin,calc,surface,markers:anchorNodes});
  }
  const hat=['hat','hatCord'];
  local('hatDiameter','갓 챙 지름','equipment',hat,0,([x,y,z])=>x*.22*smooth(Math.abs(x),.095,.29),false);
  local('hatDepth','갓 챙 앞뒤 폭','equipment',hat,1,([x,y,z])=>y*.22*smooth(Math.hypot(x,y),.10,.28));
  local('hatAngle','갓 챙 경사','equipment',['hat'],2,([x,y,z])=>.044*smooth(Math.hypot(x,y),.11,.30));
  partScale('hatThickness','갓 챙 두께','equipment',['hat'],2,.11);
  local('hatCrown','갓 관 높이','equipment',['hat'],2,([x,y,z],p)=>.032*smooth(z,p.min[2]+.06,p.max[2]));
  local('hatPosition','갓 착용 높이','equipment',hat,2,()=>.015);
  local('hatTilt','갓 착용 각도','equipment',hat,2,([x,y,z])=>.10*(y+.025));
  local('hatCord','갓끈 길이','equipment',['hatCord'],2,([x,y,z],p)=>-.033*(1-relative(p,2,z)));
  return result;
}
