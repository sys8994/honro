import {height,rites} from './land.mjs';
import {dist,offset} from './atlas.mjs';
import {freePoint} from './contact.mjs';

// On the old roads, three night-watchers used to signal one another. There
// is no prescribed order. The remaining shots are recorded even if one leaves.
const signs=[
  [{x:7,z:10},{x:-9,z:-6}],
  [{x:-10,z:-1},{x:9,z:9}],
  [{x:-7,z:-10},{x:11,z:-1}]
];
export const altars=rites.map((a,i)=>({...a,y:height(a.x,a.z),index:i,key:'rite',label:a.name+' 살피기'}));
export const lanterns=signs.flatMap((pair,i)=>pair.map((d,j)=>({
  ...freePoint(offset(rites[i],d.x,d.z)),key:'shot',index:i*2+j,watch:i,
  label:'길잡이 등',h:2.1,r:.66,asset:'pass_lamp'
})));
export const visit=[
  [['','당집 문살에 갈아 끼운 심지가 한 줌 꽂혀 있다. 그 밑에 기름 먹은 종이 한 장.'],
   ['','“집에 먼저 가게. 양쪽 등은 내가 켜 놓지.”'],
   ['설오','산 아래서 불이 보이면, 그때 길을 나선 모양이구나.']],
  [['','돌 틈에 끼인 화살촉에 까맣게 탄 무명이 감겨 있다.'],
   ['설오','강 건너 등에 불을 옮겼군. 물 불어 못 건너는 날에도 서로 안부는 물었겠어.']],
  [['','종 밑동에는 손톱만 한 등잔 둘이 새겨져 있다. 글씨가 군데군데 파였다.'],
   ['','“……두 불이 다 보이거든 한 번만 쳐 주게. 아기가 겨우 잠들었네.”']]
];
export const homecoming=[
  ['주모','아까 솥을 닦다 보니 건너편 불이 들어와 있더군요. 그 먼 델 돌아오셨어요?'],
  ['설오','예. 마지막 불을 켜니까 종이 한 번 울리던데, 여기까지 들렸습니까?'],
  ['주모','들렸지요. 하마터면 저도 대답할 뻔했네. 어릴 적엔 바가지로 솥전을 쳐서 대답했거든요.'],
  ['설오','……지금이라도 한 번 쳐 주시지요.'],
  ['','주모가 나무 바가지를 뒤집어 솥전을 톡, 두드렸다.'],
  ['주모','돌아올 적엔 그리 맨손으로 불 옮기지 말고 이걸 쓰세요. 우리 아버지가 팔에 묶고 다니시던 겁니다.']
];
export const reply={...freePoint({x:-151,z:134}),key:'homecoming',label:'주모에게 종소리 전하기'};
export const newWatch=()=>({seen:[],lit:[],home:false});
export function localTask(s){
  const w=s.watch;
  if(w.home)return [];
  if(w.lit.length===6)return s.progress>0?[reply]:[];
  const here=altars.find(a=>dist(a,s.p)<32);
  if(!here)return [];
  if(!w.seen.includes(here.index))return [here];
  return lanterns.filter(t=>t.watch===here.index&&!w.lit.includes(t.index));
}
export function light(g,t){
  const w=g.s.watch;
  if(w.lit.includes(t.index))return;
  w.lit.push(t.index);g.gain(16);g.fx('torch',t);
  if(w.lit.length===6){
    g.note('고갯주막에 종소리 전하기');g.fx('bell',t);
  }else if(w.lit.includes(t.index^1)){
    g.note(rites[t.watch].name+'에 불이 들었다');g.fx('find',t);
  }
  g.refresh();g.save();
}
export function awaken(g,t){
  const w=g.s.watch;
  if(t.key==='homecoming'){
    w.home=true;g.s.items.push(4);g.reward='야경꾼의 팔찌를 얻었다';g.say('homecoming',0);g.gain(58);
  }else{
    w.seen.push(t.index);g.say('rite',t.index);
    const group=[['hound','stag','stag_lord'],['drowned','ghost','boar'],['shade','warden','crow']][t.index];
    group.forEach((kind,j)=>{
      const p=freePoint(offset(t,[7,-10,8][j],[9,7,-9][j]));
      g.spawn('rite'+t.index+'-'+j,p,kind,t.index+2);
    });
  }
  g.fx('bell',t);g.save();
}
