// What a face can say, in the few muscles that carry it. Sides may differ:
// a pair is [the figure's right, left]. Heights and corners: + is up.
// browIn browOut knit · lid (+ closes, - opens wide) lower · corner stretch
// cheek sneer · open press round wide · down (the gaze falls), stray (looks for a thought),
// search (for a way out), fixed (does not let go): see gaze.mjs
export const expressions={
  calm:{corner:.14,lid:.05,browOut:.05},
  warm:{corner:.72,cheek:.55,lower:.42,stretch:.45,browOut:.14,browIn:.30},
  laugh:{corner:.9,cheek:1,lower:.8,open:.42,stretch:.8,wide:.4,browOut:.3,browIn:.38,lid:.22},
  wry:{corner:[.15,.85],cheek:[.1,.5],lower:[.15,.45],browOut:[0,.35],lid:.10},
  focus:{browIn:-.45,knit:.62,lid:.16,lower:.42,press:.35,corner:-.06,fixed:.9},
  strain:{browIn:-.75,knit:1,browOut:.1,lid:.26,lower:.85,cheek:.5,stretch:.7,corner:-.35,press:.75,fixed:.8},
  shout:{browIn:-.8,knit:.9,browOut:.3,lid:-.16,lower:.3,open:.80,stretch:.35,sneer:.7,cheek:.35,fixed:.9},
  pain:{browIn:.35,browOut:-.25,knit:1,lid:.62,lower:.95,cheek:.85,open:.26,stretch:.8,wide:.5,corner:-.45,sneer:.4},
  worry:{browIn:.85,browOut:-.15,knit:.55,lid:-.08,corner:-.32,press:.15,search:.2,down:.15},
  sad:{browIn:.95,browOut:-.45,knit:.35,lid:.26,corner:-.62,down:.55},
  grief:{browIn:1.1,browOut:-.5,knit:.85,lid:.50,lower:.65,corner:-1,press:.45,cheek:.25,down:.7,fixed:.2},
  anger:{browIn:-1,browOut:.35,knit:1,lid:-.10,lower:.6,corner:-.45,press:.6,sneer:.55,fixed:.85},
  resolve:{browIn:-.35,browOut:.10,knit:.42,lid:.02,lower:.25,corner:-.04,press:.42,fixed:.5},
  fear:{browIn:1,browOut:.45,knit:.6,lid:-.38,open:.20,stretch:.55,corner:-.35,search:1},
  surprise:{browIn:1,browOut:1,lid:-.44,open:.30,round:.35,fixed:.8},
  tired:{browIn:.35,browOut:-.35,lid:.34,corner:-.24,down:.30},
  sleep:{lid:1,browOut:-.1,corner:.02,open:.04},
  alert:{browIn:.10,browOut:.35,knit:.25,lid:-.28,press:.12,fixed:.35,search:.3},
  listen:{browIn:.28,browOut:.22,lid:-.03,corner:.10,fixed:.2},
  doubt:{browIn:[-.35,.35],browOut:[-.1,.85],knit:.35,lid:[.22,.02],lower:[.35,.1],corner:[-.28,.02],stray:.35},
  think:{browIn:.2,browOut:[.05,.4],knit:.35,lid:.10,corner:-.08,press:.25,down:.5,stray:1},
  dead:{lid:.78,open:.14,corner:-.05},
};

// How far each of them lets a feeling show, and what the face returns to. No
// face at rest is even: each has a brow that rides higher, a mouth that leans.
// gain: a heavy brow or a moustache swallows small movements, so those faces
// move further to say the same thing.
const natures={
  seolo:{rest:{browIn:[.70,.54],browOut:[.04,-.22],corner:[.08,.22],lid:[-.18,-.11]},show:.95,gain:{browIn:1.9,browOut:1.8,knit:.6,corner:1.5,lid:1.3,press:1.5}},
  hwigyeom:{rest:{browIn:[.98,1.18],browOut:[-.02,.34],corner:[.42,.60],lid:[-.02,-.10],knit:-.55},show:1,gain:{browIn:1.45,browOut:1.35,corner:2.1}},
  sodan:{rest:{browIn:[.02,.10],browOut:[.18,-.02],corner:[.10,.20]},show:1.05},
  damheo:{rest:{browIn:[.18,.02],browOut:[.16,-.12],lid:[.04,.15],corner:[.40,.24]},show:1,gain:{browIn:1.4,browOut:1.4,corner:2.2}},
  mourner:{rest:{browIn:.7,corner:-.4},show:.8},possessed:{rest:{lid:-.25,browIn:-.2},show:1},
};
export const natureOf=(kind,rest)=>natures[kind]??{rest:rest??{},show:1};

// The portrait chosen for a line already names its feeling.
const portraits={
  'emotion.concern':'worry','emotion.anger':'anger','emotion.sorrow':'sad','emotion.relief':'warm','emotion.resolve':'resolve',
  'action.aim':'focus','action.channel':'focus','action.guard':'alert','action.listen':'listen',
  'scene.holding_threads':'strain','scene.failing_grip':'pain',
};
// Otherwise the words do. First match wins: what is cried before what is asked.
const wording=[
  [/(하하|허허|후후|껄껄|흐흐|헤헤|킥킥)/,'laugh'],
  [/(아악|크윽|윽|으윽|커헉|아파|아프[다네군구요])/,'pain'],
  [/(살려 ?(줘|주|달)|도와 ?(줘(?!서)|주세요|주시오|주십)|(?<!안 )무서[워운웠]|두려[워웠]|도망(쳐|가)|피해!)/,'fear'],
  [/(미안|죄송|잘못했|그립|(?<!쏴 )보고 ?싶었|(?<!적혀 |다수가 )죽었[다어는소네]|잃었|(?<!기)울었|눈물|못 찾았|못 돌아|돌아오지 (않|못)|가여|불쌍)/,'sad'],
  [/(이놈|네놈|닥쳐|감히|용서 ?못|비켜(라|!)|꺼져|죽일 ?(놈|테)|권리가|빌어먹|제기랄|젠장|괘씸)/,'anger'],
  [/(고맙|고마워|감사|다행|잘했|반갑|좋구나|좋네|좋지|무사하시(군|다)|무사했|맛있|어서 ?오|어서 ?들|웃더|웃었|길 잘)/,'warm'],
  [/(걱정|괜찮(아|으|니|나|소)|조심|다쳤|다친|무사하오|무사하십|위험|갇혔|갇힌|쓰러지|쓰러졌|피가|못 올라)/,'worry'],
  [/(지키|막겠|가겠|하겠|반드시|끝내|맡겨|가자|갑시다|물러서지)/,'resolve'],
  [/(피곤|졸리|지쳤|지친|잠이|쉬고 ?싶)/,'tired'],
  [/(설마|정말[^.…!]{0,4}\?|거짓|수상|이상하|그럴 ?리)/,'doubt'],
  [/(글쎄|모르겠|기억|생각)/,'think'],
  [/(뭐라|뭐야|아니,|어떻게).*[!?]/,'surprise'],
  [/(옵니다|온다|달려들|놈들|멈추시오|멈춰|저기 |저쪽|소리가 ?(나|들)|발자국|울고 있|웁니다)/,'alert'],
  [/([는은]군|로군|겠군|구먼|구나|네그려|을까|일까|었나 봐|는지)/,'think'],
];
const read=new Map();
export function expressionOf(text,portrait){
  if(portraits[portrait])return portraits[portrait];
  if(!text)return null;
  if(!read.has(text)){
    if(read.size>200)read.clear();
    read.set(text,wording.find(([words])=>words.test(text))?.[1]??(/!/.test(text)?'alert':/…|\.\.\./.test(text)?'think':/\?/.test(text)?'listen':null));
  }
  return read.get(text);
}
// The one who hears it answers in kind.
const answers={laugh:'warm',warm:'warm',pain:'worry',fear:'worry',sad:'sad',grief:'sad',anger:'alert',worry:'listen',resolve:'resolve',surprise:'alert',tired:'worry'};
export const answerTo=name=>answers[name]??'listen';

// What a staged body is doing tells its face. Names of cutscene-poses.mjs.
const gestures={beckon:'warm',embrace:'warm',testify:'resolve',resolve:'resolve',point:'alert',pointFar:'alert',shade:'think',bowLow:'sad',bowHead:'sad',
  staffSet:'focus',release:'focus',inspect:'think',reach:'worry',recover:'pain',brace:'strain',guard:'alert',exhausted:'tired'};
export const gestureFace=pose=>gestures[pose]??null;

// By the fire: what each is busy with, and the mood of the house.
const pastimes={nap:'sleep',watch:'think',flame:'focus',tree:'listen',mark:'think',leaves:'warm',inspect:'think',bell:'listen',listen:'listen',scan:'alert',eat:'warm',
  company:'warm',stretch:'tired',warm:'warm',host:'listen',road:'think',bow:'focus',stone:'wry',fire:'think'};
const houses={guard:[['alert',.55]],grief:[['sad',.7]],journey:[],calm:[['warm',.22]]};
export function restMood(action,mood){
  const busy=pastimes[action];
  return busy?[[busy,busy==='sleep'?1:.72]]:houses[mood]??[];
}

// On the way up from the inn (rebirth/m1/walk.mjs): a face for each picture.
const pictures={yard:[['calm',1]],knot:[['worry',.6]],gorge:[['calm',.6]],hollow:[['alert',.6]],call:[['alert',.8]],deer:[['doubt',.95]],brow:[['focus',.75]]};
export const walkMood=scene=>pictures[scene]??[];

// In the field and nobody striking: what is at stake shows, and so do wounds.
// `threat`: nearest wakeful enemy of this one, in engine units.
export function fieldMood(u,{threat=Infinity,folk=false,turn=false}={}){
  const life=u.maxHp>0?u.hp/u.maxHp:1,mix=[];
  if(u.dead)return null;
  if((u.stun||0)>0)return {mix:[['pain',.5],['tired',.5]],focus:0};
  const near=1-smooth(threat,420,1500);
  if(u.side===1)mix.push(...(u.awake?[['anger',.42+.3*near]]:[]));
  else if(folk)mix.push(['worry',.25+.35*near],['fear',.55*near]);
  else mix.push(['alert',.18+.3*near],['resolve',(turn?.45:.22)+.15*near]);
  if(life<.62)mix.push(['tired',.5*(1-smooth(life,.3,.62))],['pain',.6*(1-smooth(life,.1,.38))]);
  return {mix,focus:.25+.4*near};
}

const smooth=(x,a,b)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
// In the field the body says most of it. Returns [expression, weight] pairs.
export function bodyFace(subject,aim){
  const {clip='',phase=0}=subject;
  if(clip==='Death'){const gone=smooth(phase,.35,.85);return {mix:[['pain',1-gone],['dead',gone]],still:phase>.5};}
  if(/^(Hurt|Stagger|Knock|Fall|Launch|Tumble)/.test(clip)){const ease=smooth(phase,.35,.95);return {mix:[['pain',1-ease],['anger',ease*.55]],quick:true};}
  if(aim||clip==='Draw'||clip==='Hold')return {mix:[['focus',1]],focus:1};
  if(/^(Prepare|Charge|Windup|Raise|Gather|Aim|Ready)/.test(clip))return {mix:[['focus',1-.5*phase],['strain',.5*phase]],focus:1};
  if(clip==='Release')return {mix:[['strain',1-smooth(phase,.1,.6)],['focus',smooth(phase,.1,.6)]],focus:1,quick:true};
  if(/(Attack|Slash|Strike|Thrust|Swing|Smash|Throw|Cast|Cut|Blow|Rush|Sweep|Lunge)/.test(clip)){
    const hit=smooth(phase,.15,.4)*(1-smooth(phase,.55,.85));return {mix:[['shout',hit],['focus',1-hit]],focus:1,quick:true};
  }
  if(/^(Leap|Jump|Dash|Blink|Flight)/.test(clip))return {mix:[['strain',.6],['alert',.4]],focus:.7};
  if(clip==='Run'||clip==='Recover'||clip==='Brace'||clip==='Land')return {mix:[['resolve',.8]],focus:.55};
  return null;
}
