// Coordinates in the atlas and the modelling controls are Blender metres:
// X left/right, Y depth (negative is forward), Z up.
export const heroes = {seolo:'설오', hwigyeom:'휘겸', damheo:'담허', sodan:'소단'};
export const groups = {
  all:'전신 전체', headAll:'머리 전체', clothes:'의복 전체', face:'얼굴·두상', eye:'눈매', nose:'코', mouth:'입',
  hair:'헤어·댕기', brow:'눈썹·수염', body:'체형·골격', upper:'상의·소매', lower:'하의·신발',
  equipment:'장비·장신구', color:'색상·스타일'
};
const groupSets = {headAll:['face','eye','nose','mouth','hair','brow'], clothes:['upper','lower']};
export const inScope = (active, group) => active.includes('all') || active.some(id => id === group || groupSets[id]?.includes(group));
export const roleOf = name => {
  if (/Face Fit \| eye [lr]|^Eye/.test(name)) return 'iris';
  if (/eyebrow/.test(name)) return 'brow';
  if (/head and neck|face and (continuous )?neck/.test(name)) return 'face';
  if (/cheek scar/.test(name)) return 'scar';
  if (/chin beard/.test(name)) return 'beard';
  if (/hat cords/.test(name)) return 'hatCord';
  if (/\/ (gat|hat rim)$|forehead wrap edge/.test(name)) return 'hat';
  if (/ribbon|Binding return|Rear loose ends/.test(name)) return 'ribbon';
  if (/Tied crown|tied knot|folded knot/.test(name)) return 'knot';
  if (/sweep|return|temple|side lock/.test(name) && /Q3v2|Groom|Face Fit/.test(name)) return 'locks';
  if (/Q3v2|Groom|\/ hair$/.test(name)) return 'hair';
  if (/SeoloBow(String)?$/.test(name)) return 'bow';
  if (/SeoloArrow/.test(name)) return 'arrow';
  if (/SeoloQuiver/.test(name)) return 'quiver';
  if (/quiver cross-strap/.test(name)) return 'belt';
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
  return 'jacket';
};

const smooth = (x, a, b) => { const t = Math.max(0, Math.min(1, (x-a)/(b-a))); return t*t*(3-2*t); };
const gauss = (x, center, width) => Math.exp(-(((x-center)/width)**2));
const center = (p,i) => (p.min[i]+p.max[i])*.5;
const span = (p,i) => Math.max(.001,p.max[i]-p.min[i]);
const relative = (p,i,x) => (x-p.min[i])/span(p,i);
const headRoles=['face','iris','brow','beard','hair','locks','knot','ribbon','hat','hatCord','scar'];
const outfit=['jacket','collar','sleeve','cuff','belt','panel','trousers','boots'];
const props=['bow','arrow','quiver','sword','staff','gourd','bell','paper','ornament'];
export const inspection = {hair:['hair','locks','knot','ribbon'],hat:['hat','hatCord'],outfit, props};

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
  const jaw = ez-.11, mouth = ez-.074, nose = ez-.030;
  const front = y => smooth(-y,-ey-.046,-ey+.007);
  const neck = z => smooth(z,face.min[2]+.07,ez-.10);
  const orbital = (x,y,z)=> Math.hypot(Math.abs(x)-ex,y-ey,z-ez);
  const guard = (x,y,z)=>smooth(orbital(x,y,z),.013,.029);
  const skin = ['face','brow','scar','beard'];
  const nodes = Object.fromEntries(data.nodes.flatMap((n,i)=>n.matrix && n.name ? [[n.name,{...n,index:i,
    point:[n.matrix[12],-n.matrix[14],n.matrix[13]]}]] : []));
  const controls = [];
  const add = (id,label,group,roles,delta,detail=false,match) => {
    const targets = parts.map(p=>roles.includes(p.role)&&(!match||match(p)));
    if (targets.some(Boolean)) controls.push({id,label,group,targets,delta,detail,variationScale:detail?.55:.85});
  };
  const local = (id,label,group,roles,axis,weight,detail=true,match) =>
    add(id,label,group,roles,field(axis,weight),detail,match);

  if(seoloFace) {
    const section = {head:'face', cheek:'face', jaw:'face'};
    controls.push(...seoloFace.controls.map(c=>({...c,group:section[c.group]??c.group,legacy:true,detail:true})));
  }
  const headDim = (id,label,axis,amount)=>local(id,label,'face',headRoles,axis,(p,part)=>{
    const origin = [0,.015,ez][axis];
    return amount*(p[axis]-origin)*neck(p[2])*(part.role==='hatCord'?.78:1);
  },false);
  headDim('headWidth','두상 폭',0,.10); headDim('headHeight','두상 높이',2,.10); headDim('headDepth','두상 깊이',1,.12);
  local('faceWidth','얼굴 폭','face',skin,0,([x,y,z])=>x*.08*front(y)*neck(z)*guard(x,y,z),false);
  const patch = (id,label,group,axis,amplitude,at,width,height,extent=0,eligible=skin) => {
    if (controls.some(c=>c.id===id)) return;
    local(id,label,group,eligible,axis,([x,y,z])=>{
      const side=axis===0?Math.sign(x):1;
      return amplitude*side*g(Math.abs(x),y,z,extent,at,width,height,-ey)*neck(z)*guard(x,y,z);
    },true);
  };
  patch('forehead','이마 돌출','face',1,-.006,ez+.045,.045,.026);
  patch('templeWidth','관자 폭','face',0,.005,ez+.006,.024,.032,.074);
  patch('malarWidth','광대 폭','face',0,.006,ez-.025,.022,.018,.05);
  patch('malarHeight','광대 높이','face',2,.005,ez-.024,.019,.022,.053);
  patch('malarDepth','광대 돌출','face',1,-.007,ez-.025,.021,.021,.052);
  patch('lowerCheek','볼살','face',1,-.007,ez-.055,.023,.028,.049);
  patch('jawWidth','아래턱 폭','face',0,.008,jaw+.015,.021,.026,.047);
  patch('jawAngle','턱각 너비','face',0,.007,jaw+.022,.013,.020,.058);
  patch('chinHeight','턱끝 길이','face',2,-.008,jaw,.024,.020);
  patch('chinDepth','턱끝 돌출','face',1,-.008,jaw,.023,.021);
  const ear = (x,y,z)=>smooth(Math.abs(x),.061,.079)*gauss(y,-.010,.035)*gauss(z,ez-.020,.045)*neck(z);
  add('earSize','귀 크기','face',['face'],([x,y,z])=>{
    const weight=ear(x,y,z)*.24;
    return [(x-Math.sign(x)*.064)*weight,(y+.01)*weight,(z-ez+.02)*weight];
  },true);
  local('earHeight','귀 높이','face',['face'],2,([x,y,z])=>.009*ear(x,y,z));
  const eyeMask = (part,x,y,z)=>part.role==='iris'?1:(1-smooth(orbital(x,y,z),.013,.034));
  if(!seoloFace) local('eyeSpacing','눈 사이 간격','eye',['face','iris','brow'],0,
    ([x,y,z],part)=>Math.sign(x)*.0028*eyeMask(part,x,y,z)*smooth(Math.abs(x),.003,.015),false);
  add('eyeSize','눈 크기','eye',['face','iris'],([x,y,z],part)=>{
    const w=eyeMask(part,x,y,z)*.15;
    return [(x-Math.sign(x)*ex)*w,0,(z-ez)*w];
  });
  local('eyeDepth','안구 깊이','eye',['face','iris'],1,
    ([x,y,z],part)=>.0022*eyeMask(part,x,y,z),true);
  function lid(id,label,amount,mask) {
    if(controls.some(c=>c.id===id))return;
    add(id,label,'eye',['face'],([x,y,z])=>{
      const w=(1-smooth(orbital(x,y,z),.016,.030))*mask(x,z);
      const arc=-amount*w/.015;
      return [0,(y-ey)*(Math.cos(arc)-1)-(z-ez)*Math.sin(arc),(y-ey)*Math.sin(arc)+(z-ez)*(Math.cos(arc)-1)];
    },true);
  }
  lid('outerLid','눈꼬리 높이',.0035,(x,z)=>gauss(Math.abs(x),ex+.010,.010)*gauss(z,ez,.014));
  lid('upperLid','윗눈꺼풀 높이',.0026,(x,z)=>gauss(Math.abs(x),ex,.014)*gauss(z,ez+.005,.005));
  lid('lowerLid','아랫눈꺼풀 높이',.0024,(x,z)=>gauss(Math.abs(x),ex,.014)*gauss(z,ez-.005,.006));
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

  const hair = ['hair','locks','knot','ribbon'];
  local('hairHeight','머리 높이','hair',hair,2,([x,y,z])=>.035*smooth(z,ez+.002,face.max[2]+.025),false);
  local('hairWidth','머리 폭','hair',hair,0,([x,y,z])=>.20*x*smooth(z,ez,ez+.13),false);
  local('hairVolume','옆·뒷머리 부피','hair',['hair','locks'],1,([x,y,z])=>.13*(y+.02)*smooth(z,ez-.02,ez+.12));
  local('hairline','헤어라인','hair',['hair','locks'],2,([x,y,z])=>.012*front(y)*(1-smooth(z,ez+.076,ez+.13)));
  local('parting','가르마 위치','hair',['hair','locks'],0,([x,y,z])=>.013*front(y)*gauss(x,0,.055)*gauss(z,ez+.096,.048));
  local('fringeClearance','앞머리 얼굴 간격','hair',['locks','hair'],1,([x,y,z])=>-.010*front(y)*(1-smooth(z,ez+.08,ez+.15)));
  local('scalpFit','두피 밀착','hair',['hair'],1,([x,y,z])=>.09*(y+.02)*smooth(z,ez-.03,ez+.07));
  for(const [i,part] of parts.entries())if(part.role==='locks'){
    const tip=(z)=>1-smooth(relative(part,2,z),.30,.91);
    const match=p=>p===part;
    const name=part.name.split(' | ').at(-1);
    const label=/sweep|forward/.test(name)?'앞머리':/return/.test(name)?'이마 덮개':'옆머리';
    local('lockLength'+i,label+' 길이','hair',['locks'],2,([, ,z])=>-.018*tip(z),true,match);
    local('lockWidth'+i,label+' 폭','hair',['locks'],0,([x,,z])=>.26*(x-center(part,0))*tip(z),true,match);
    local('lockBend'+i,label+' 끝 방향','hair',['locks'],0,([,,z])=>.021*tip(z)**2,true,match);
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

  // Colour paint is preserved. The dark pixels of a painted eyebrow/beard
  // are detected using the actual low-luminance sculpt region and a ramp.
  const stain = (xyz,part,rgb,zone) => {
    const [x,y,z]=xyz;
    if (part.role==='brow' && zone==='brow' || part.role==='beard' && zone==='chin') return 1;
    if(part.role!=='face')return 0;
    const luma=.2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2];
    const dark=1-smooth(luma,.11,.29);
    if(zone==='brow')return dark*g(Math.abs(x),y,z,ex,ez+.033,.024,.006,-ey);
    if(zone==='mustache')return dark*g(Math.abs(x),y,z,.016,mouth+.011,.015,.008,-ey);
    if(zone==='side')return dark*g(Math.abs(x),y,z,.056,mouth+.019,.014,.038,-ey+.02);
    return dark*g(Math.abs(x),y,z,.019,jaw-.004,.023,.026,-ey);
  };
  const browRoles=parts.some(p=>p.role==='brow')?['brow']:['face'];
  local('browHeight','눈썹 높이','brow',browRoles,2,([x,y,z],p)=>p.role==='brow'?.008:.004*gauss(z,ez+.033,.008)*front(y),false);
  partScale('browLength','눈썹 길이','brow',browRoles,0,.17);
  local('browThickness','눈썹 두께','brow',browRoles,2,([x,y,z],p)=>p.role==='brow'?.37*(z-center(p,2)):.003*gauss(z,ez+.033,.005)*front(y));
  local('browAngle','눈썹 각도','brow',browRoles,2,([x,y,z],p)=>.24*(Math.abs(x)-ex)*(p.role==='brow'?1:g(x,y,z,0,ez+.034,.065,.008,-ey)));
  local('browCurve','눈썹 곡률','brow',browRoles,2,([x,y,z],p)=>.003*(1-gauss(Math.abs(x),ex,.014))*(p.role==='brow'?1:g(x,y,z,0,ez+.034,.065,.008,-ey)));
  local('browGap','눈썹 간격','brow',browRoles,0,([x,y,z],p)=>Math.sign(x)*.005*(p.role==='brow'?1:g(x,y,z,0,ez+.034,.065,.008,-ey)));
  if(data.characterId==='seolo')local('scarLength','뺨 흉터 길이','brow',['scar'],2,([,,z],p)=>.11*(z-center(p,2)));
  const beardZones = data.characterId==='damheo'||data.characterId==='hwigyeom'?
    [['mustache','콧수염'],['chin','턱수염'],...(data.characterId==='hwigyeom'?[['side','구레나룻']]:[])]:[];
  for(const [zone,label] of beardZones) {
    const targets = parts.map(p=>p.role==='face'||zone==='chin'&&p.role==='beard');
    for(const [axis,suffix,coefficient] of [[2,'길이',-.016],[0,'폭',.007],[1,'부피·곡률',-.007]]){
      controls.push({id:zone+axis,label:label+' '+suffix,group:'brow',detail:true,variationScale:.60,targets,
        delta:(xyz,p,profile,rgb)=>{
          const out=[0,0,0], w=stain(xyz,p,rgb,zone);
          out[axis]=w*coefficient*(axis===0?Math.sign(xyz[0]):1)*(p.role==='beard'?.45+.55*(1-relative(p,2,xyz[2])):1);
          return out;
        }});
    }
  }

  const rig = (id,label,kind,detail=false)=>controls.push({id,label,group:'body',rig:kind,detail,variationScale:.48});
  rig('stature','신장','height'); rig('legRatio','다리 비례','legRatio'); rig('shoulderSpan','어깨 관절 간격','shoulder');
  rig('torsoLength','몸통 길이','torso',true); rig('neckLength','목 길이','neck',true);
  rig('upperArmLength','상완 길이','upperArm',true); rig('forearmLength','전완 길이','forearm',true);
  rig('thighLength','허벅지 길이','thigh',true); rig('shinLength','종아리 길이','shin',true);
  const torso = ['jacket','collar','belt'];
  for (const [id,label,axis,amount,at,width] of [
    ['chest','흉곽 둘레',0,.22,.79,.12],['waist','허리 폭',0,.20,.61,.09],
    ['hip','골반 폭',0,.18,.53,.10],['torsoDepth','몸통 깊이',1,.19,.72,.20]
  ]) local(id,label,'body',torso.concat(['panel','trousers']),axis,
    (p)=>amount*p[axis]*gauss(p[2]/height,at,width),false);
  local('neckGirth','목 굵기','body',['face','collar'],0,([x,,z])=>.18*x*gauss(z,face.min[2]+.025,.050));
  partScale('handSize','손 크기','body',['hands'],0,.11);
  partScale('handDepth','손 너비·둘레','body',['hands'],1,.12);
  local('footSize','발 길이','body',['boots'],1,([x,y,z],p)=>.19*(y-center(p,1)));
  partScale('footWidth','신발·발 폭','body',['boots'],0,.19);
  for(const [id,label,z] of [['upperArmGirth','상완 둘레',.79],['forearmGirth','전완 둘레',.67]])
    local(id,label,'body',['sleeve','cuff'],1,([,y,h],p)=>.26*(y-center(p,1))*gauss(h/height,z,.09));
  for(const [id,label,z] of [['thighGirth','허벅지 둘레',.44],['calfGirth','종아리 둘레',.19]])
    local(id,label,'body',['trousers'],0,([x,,h],p)=>.33*(x-(p.min[0]*p.max[0]>0?center(p,0):Math.sign(x)*.14))*gauss(h/height,z,.13));

  const upper = ['jacket','collar','sleeve','cuff'];
  local('jacketWidth','상의 전체 폭','upper',upper,0,([x,y,z])=>x*.12*(1-smooth(Math.abs(x),.20,.46)),false);
  local('jacketDepth','앞뒤 여유','upper',upper,1,([x,y,z])=>y*.20*(1-smooth(Math.abs(x),.21,.50)),false);
  local('shoulderLine','어깨선 높이','upper',['jacket','sleeve'],2,([x,y,z])=>.023*gauss(z/height,.82,.10)*gauss(Math.abs(x),.18,.12));
  local('jacketFront','앞섶 볼륨','upper',['jacket','collar'],1,([x,y,z])=>-.022*smooth(-y,.05,.15)*gauss(z/height,.72,.16));
  local('handClearance','오른손 옆 옷 여유','upper',['jacket','collar','panel','belt'],0,
    ([x,y,z])=>x<0?.046*gauss(x,-.16,.15)*gauss(z/height,.59,.13)*smooth(-y,-.07,.16):0);
  local('jacketBack','등판 볼륨','upper',['jacket'],1,([x,y,z])=>.025*smooth(y,.034,.13)*gauss(z/height,.73,.16));
  local('collarWidth','옷깃 폭·여밈','upper',['collar'],0,([x,y,z])=>x*.26*front(y)*gauss(z/height,.79,.16));
  local('beltHeight','허리띠 위치','upper',['belt','ornament'],2,([x,y,z],p)=>.021*smooth(z,center(p,2)-.10,p.max[2]));
  partScale('beltWidth','허리띠 폭','upper',['belt'],2,.16);
  const sleeve=['sleeve','cuff'];
  local('sleeveVolume','소매 볼륨','upper',sleeve,1,([,y,],p)=>.29*(y-center(p,1)),false);
  local('sleeveLength','소매 길이','upper',sleeve,0,([x,,z])=>Math.sign(x)*.023*smooth(Math.abs(x),.16,.43));
  for(const [id,label,x] of [['sleeveUpper','상완 소매',.20],['sleeveElbow','팔꿈치 소매',.32],['sleeveWrist','손목 소매·소맷단',.44]])
    local(id,label,'upper',sleeve,2,([side,y,z],p)=>.29*(z-center(p,2))*gauss(Math.abs(side),x,.085));
  for(const [side,label] of [[-1,'왼쪽'],[1,'오른쪽']])
    local('sleeveSide'+(side+1),label+' 소매 앞뒤 여유','upper',sleeve,1,([x,y],p)=>Math.sign(x)===side?.23*(y-center(p,1)):0);

  const hem = (z,p)=>1-smooth(relative(p,2,z),.08,.89);
  local('lowerWidth','하의 전체 폭','lower',['panel','trousers'],0,
    ([x,y,z],p)=>.19*(p.role==='panel'?x*hem(z,p):(x-Math.sign(x)*.12)),false);
  local('lowerDepth','하의 앞뒤 볼륨','lower',['panel','trousers'],1,
    ([x,y,z],p)=>.18*(y-center(p,1))*(p.role==='panel'?hem(z,p):1),false);
  local('coatLength','자락 길이','lower',['panel'],2,([x,y,z],p)=>-.061*hem(z,p));
  local('coatOpening','자락 열림','lower',['panel'],0,([x,y,z],p)=>Math.sign(x)*.041*hem(z,p)*smooth(-y,.01,.11));
  for(const [id,label,axis,sign] of [['front','앞',1,-1],['back','뒤',1,1],['left','왼쪽',0,-1],['right','오른쪽',0,1]])
    local('panel'+id,label+' 자락 퍼짐·곡률','lower',['panel'],axis,(point,p)=>{
      const q=point[axis]*sign;
      return sign*.044*hem(point[2],p)**2*smooth(q,.015,.15);
    });
  for(const [id,label,z] of [['thighCloth','허벅지 바지통',.46],['kneeCloth','무릎 바지통',.30],['calfCloth','종아리 바지통',.17]])
    local(id,label,'lower',['trousers'],0,([x,y,h],p)=>.40*(x-Math.sign(x)*.13)*gauss(h/height,z,.11));
  for(const [id,label,s] of [['front','앞',-1],['back','뒤',1]])
    local('trouser'+id,'바지 '+label+' 여유','lower',['trousers'],1,([x,y,z],p)=>s*.033*smooth(s*y,0,.105)*smooth(z,.08,.19));
  local('trouserSide','바지 옆 여유','lower',['trousers'],0,([x,y,z])=>Math.sign(x)*.025*smooth(Math.abs(x),.13,.25)*smooth(z,.09,.22));
  local('hemWidth','밑단·발목 폭','lower',['panel','trousers','boots'],0,([x,y,z],p)=>
    p.role==='panel'?.13*x*hem(z,p):.18*(x-Math.sign(x)*.17)*(1-smooth(z,.10,.27)));
  local('bootHeight','신발 목 높이','lower',['boots'],2,([x,y,z],p)=>.035*smooth(z,.025,Math.min(.20,p.max[2])));

  const color = (id,label,roles,zone,detail=false) => {
    const targets=parts.map(p=>roles.includes(p.role));
    if(targets.some(Boolean)) controls.push({id,label,group:'color',targets,detail,color:true,variationScale:.50,
      mask:zone?(xyz,p,rgb)=>stain(xyz,p,rgb,zone):null});
  };
  color('skinColor','피부 색조',['face','hands']); color('irisColor','홍채 색조',['iris']);
  color('hairColor','머리 색조',hair);
  color('browColor','눈썹 색조',parts.some(p=>p.role==='brow')?['brow']:['face'],
    parts.some(p=>p.role==='brow')?null:'brow');
  for(const [zone,label] of beardZones)color(zone+'Color',label+' 색조',['face','beard'],zone,true);
  for(const [id,label,roles] of [['lining','상의',['jacket','collar']],['sleeve','소매',['sleeve','cuff']],['panel','자락',['panel']],
    ['pants','바지',['trousers']],['belt','허리띠',['belt']],['boots','신발',['boots']],['hat','모자',['hat','hatCord']],
    ['trim','댕기·장식',['ribbon','ornament']]])color(id+'Color',label+' 색조',roles,null,true);
  if(parts.some(p=>p.role==='ornament'))controls.push({id:'hideOrnament',label:'허리 장식 숨김',group:'equipment',
    discrete:true,detail:true,variationScale:.20});
  const equipment = addEquipment({data,parts,nodes,controls,add,local,partScale,color});
  return {parts, nodes, controls, equipment, face, eye, height};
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
    hwigyeom: [['sword','검·검집','SwordGrip',['SwordTip','SwordEdge','SwordHeel','SheathMouth','SheathHold'],['SwordTip'],.14],
      ['ornament','허리 장신구',null,[],2,.18]],
    damheo: [['staff','지팡이','StaffGrip',['StaffFoot','StaffFork'],2,.13],['gourd','호리병','Gourd',['GourdMouth'],2,.20],
      ['paper','토템','TotemRelease',[],2,.20]],
    sodan: [['bell','방울','BellGrip',['BellLip','BellClapper','BellTassel'],2,.22],
      ['paper','부적','PaperCast',['PaperCast','PaperStow'],2,.19]]
  }[ID];
  const result = new Map();
  for (const [role,label,anchor,markers,long,amount] of specs) {
    if(!parts.some(p=>p.role===role))continue;
    const part = parts.find(p=>p.role===role);
    const origin=nodes[anchor]?.point??part.min.map((x,i)=>(x+part.max[i])/2);
    const tip=nodes[Array.isArray(long)?long[0]:'']?.point;
    const axis = tip ? tip.map((v,i)=>v-origin[i]) : origin.map((_,i)=>Number(i===long));
    const length = Math.hypot(...axis);
    const unit = axis.map(x=>x/length);
    const anchorNodes = [...markers, ...role==='quiver'||role==='ornament'?[anchor]:[]].filter(n=>nodes[n]);
    const calc=(xyz, params)=>{
      const q=xyz.map((v,i)=>v-origin[i]);
      const along=q.reduce((sum,v,i)=>sum+v*unit[i],0);
      const cross=q.map((v,i)=>v-along*unit[i]);
      const broad=params[role+'Width']??0;
      const bend=params[role+'Curve']??0;
      const detail=params[role+'Detail']??0;
      const l=params[role+'Length']??0;
      const move=params[role+'Position']??0, tilt=params[role+'Tilt']??0;
      const transverse=role==='sword'?0:1;
      const bowCurve=role==='bow'?.11+.89*smooth(Math.abs(along),.08,.49):smooth(Math.abs(along),.05,.60);
      const section=role==='gourd'?gauss(along,-.10,.105):role==='bell'?gauss(along,-.14,.045):
        role==='bow'?gauss(along,0,.095):role==='staff'?smooth(along,.19,.46):gauss(along,0,.095);
      const neck=params.gourdNeck??0;
      const lip=params.bellLip??0;
      const clapper=params.bellClapper??0;
      return q.map((v,i)=>unit[i]*along*amount*l+cross[i]*broad*(i===0?.20:.14)+
        (i===transverse?bend*.025*bowCurve:0)+cross[i]*section*.27*detail+
        (i===1?-.023*move-tilt*.14*q[2]:i===2?.014*move+tilt*.14*q[1]:0)+
        (role==='gourd'&&i===2?neck*.022*gauss(along,0,.040):0)+
        (role==='bell'&&i<2?lip*cross[i]*.30*gauss(along,-.15,.022):0)+
        (role==='bell'&&i===2?clapper*.020*gauss(along,-.12,.045):0));
    };
    for(const [key,suffix,detail] of [['Length','길이',false],['Width','폭·두께',false],['Curve','곡률',true],
      ['Detail',role==='bow'?'손잡이 두께':role==='bell'?'입구 벌어짐':role==='staff'?'가지 폭':role==='gourd'?'몸통 부피':role==='sword'?'손잡이·코등이 폭':'끝 부피',true]]) {
      const id=role+key;
      add(id,label+' '+suffix,'equipment',[role],(point)=>calc(point,{[id]:1}),detail);
    }
    if(['quiver','ornament','gourd','paper'].includes(role)){
      for(const [key,suffix] of [['Position','장착 위치'],['Tilt','착용 각도']]){
        const id=role+key;
        add(id,label+' '+suffix,'equipment',[role],point=>calc(point,{[id]:1}),true);
      }
    }
    if(role==='gourd'){
      add('gourdNeck','호리병 목·입구 높이','equipment',[role],p=>calc(p,{gourdNeck:1}),true);
      local('gourdTie','호리병 끈 길이','equipment',[role],2,([,,z],p)=>-.28*(p.max[2]-z),true,p=>/tie/.test(p.name));
    }
    if(role==='bell'){
      add('bellLip','방울 입구 지름','equipment',[role],p=>calc(p,{bellLip:1}),true,p=>/brass/.test(p.name));
      add('bellClapper','방울 추 위치','equipment',[role],p=>calc(p,{bellClapper:1}),true,p=>/clapper/.test(p.name));
      local('bellTassel','방울 술 길이','equipment',[role],2,([,,z],p)=>-.40*(p.max[2]-z),true,p=>/tassel/.test(p.name));
    }
    if(role==='staff')local('staffBranch','지팡이 짧은 가지 폭','equipment',[role],0,([x],p)=>.33*(x-center(p,0)),true,p=>/shorter branch/.test(p.name));
    color(role+'Color',label+' 색조',[role],null,true);
    result.set(role,{origin,calc,markers:anchorNodes});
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
