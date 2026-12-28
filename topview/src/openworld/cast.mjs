// Who stands where, and from which part of the journey on. Everyone is one person in one
// place: the three who were not chosen walk the same road on their own feet.
import {fromStage as f} from './atlas.mjs';
import {dwellers} from './finds.mjs';

export const others={archer:'seolo',mage:'damheo',knight:'hwigyeom',occultist:'sodan'};
/** [id, name, body, [[since, x, y] …]]: since '' is the start, no place means elsewhere. */
const at=(stage,x,y)=>{const [a,b]=f(stage,x,y);return [a,b];};
export const cast=[
  ['p-seolo','설오','seolo',[['',90.2,386.4],['wood',...at(2,65.4,88.4)],['ledger-near',...at(3,58.2,43.8)],['ledger',279.8,230.2],['gatesaved',...at(5,57,53.4)],['cleat',...at(6,52.6,46.6)],['stretcher',...at(7,68.2,31)],
    ['doldangsaved',...at(8,60.2,11.6)],['biersaved',...at(9,46.6,64)],['receivers',...at(9,41,22.6)],['sodan',...at(10,76.6,45.2)],['release',617.4,234.6],['ending',545.4,198.2]]],
  ['p-damheo','담허','damheo',[['',null],['wooded-near',...at(2,67.7,91)],['shoulder',...at(3,19.6,37)],['ledger',274.4,230.6],['gatesaved',...at(5,54,55.4)],['cleat',...at(6,47.6,49.2)],['stretcher',...at(7,66,29.4)],
    ['doldangsaved',...at(8,57.4,13)],['biersaved',...at(9,44,66.4)],['receivers',...at(9,39.4,23.8)],['sodan',...at(10,79,49.6)],['release',620.6,231.4],['ending',540.2,199]]],
  ['p-hwigyeom','휘겸','hwigyeom',[['',null],['shoulder',...at(3,17.4,38.2)],['ledger',277.2,226.4],['gatesaved',null],['cleat',...at(6,51.4,45.4)],['stretcher',...at(7,70.4,29)],
    ['doldangsaved',...at(8,62.4,13.4)],['biersaved',...at(9,48.6,67.6)],['receivers',...at(9,42.8,24.4)],['sodan',...at(10,83.8,48.4)],['release',621.8,234.8],['ending',543.6,202.4]]],
  ['p-sodan','소단','sodan',[['',null],['biersaved-near',...at(9,37.4,19.8)],['siege',...at(10,80.6,44.8)],['release',618.6,231.2],['ending',541.6,195.6]]],
  // 고개와 행렬
  ['jumo','주막주인','jumo',[['',85.6,386.2]]],
  ['woodcutter','나무꾼','woodcutter',[['',...at(1,28.8,-18.2)],['wooded',90.6,389.6]]],
  ['bier-car','상여','funeral_bier',[['',...at(2,66.2,93)],['shoulder',...at(2,45,16.4)],['ledger',null]]],
  ['yeonsil','연실','yeonsil',[['',...at(2,66.05,94.35)],['shoulder',...at(2,47.6,14)],['ledger',335.6,410.6]]],
  ['bearer-1','상두꾼','npc_porter',[['',...at(2,65.2,91.6)],['shoulder',...at(2,43.6,14.4)],['ledger',null]]],
  ['bearer-2','상두꾼','npc_townsman',[['',...at(2,67,95.6)],['shoulder',...at(2,47.4,18)],['ledger',null]]],
  // 나루
  ['boatman','나루 사공','npc_boatman',[['',...at(3,20.4,40)],['ledger',341,411.4]]],
  // 산마을
  ['chunrye','춘례','village_healer',[['',...at(4,54,32.9)],['gatesaved',279.4,241.6]]],
  ['pandol','판돌','folk-grandfather',[['',...at(4,49.6,31.4)]]],
  ['bun-mother','분이 엄마','folk-mother',[['',null],['door1',283.4,246.2]]],
  ['gate-granny','할머니','folk-grandmother',[['',null],['door2',274.6,247.2]]],
  ['gate-porter','짐꾼','npc_porter',[['',null],['door3',271.6,240.4]]],
  // 나무다리
  ['nowi','노위','nowi',[['',...at(6,50.5,48.8)],['stretcher',...at(6,73.6,47)],['doldangsaved',344.6,284.4]]],
  ['litter','들것','field_stretcher',[['',...at(6,49.4,47.2)],['stretcher',...at(6,74.8,48.6)],['doldangsaved',null]]],
  // 돌당골
  ['deoksu','덕수','folk-deoksu',[['',...at(7,34,86.4)],['doldangsaved',456.4,243]]],
  ['woli','월이','folk-woli',[['',...at(7,79.6,62.8)],['doldangsaved',450.6,248.4]]],
  ['chilbok','칠복','folk-chilbok',[['',...at(7,46.2,30.6)],['doldangsaved',448.4,241.4]]],
  ['makdong','막동','folk-boy',[['',...at(7,55.8,52.6)],['doldangsaved',452,250]]],
  ...dwellers.map(([id,name,body,x,y,rows])=>[id,name,body,rows[0][0]?[['',null],[rows[0][0],x,y]]:[['',x,y]]]),
];
/** Those who say something of their own when spoken to: person → rows of [since, lines]. */
export const smalltalk={
  jumo:[['',[['주막주인','등은 길가에 셋이에요. 두 번째 것은 심지가 짧으니 좀 돋워 주고.']]],['wooded',[['주막주인','저 양반이 국을 세 그릇이나 먹었어요. 밥은 안 먹고 국만.'],['나무꾼','국이 맛있다고 했잖소.'],['주막주인','아무 말도 안 했잖아요!']]],
    [ 'felled:꿀에 취한 멧돼지',[['주막주인','벌치기네 꿀이에요? 세상에. 국에는 못 넣고, 떡에 찍어 드릴게.']]],['release',[['주막주인','고개에 불이 다 켜져 있어요. 이제는 내가 안 켜도 누가 켜 놔요.']]]],
  woodcutter:[['wooded',[['나무꾼','숯가마 쪽 샛길로 가면 봉수대가 나오오. 벼랑이 험하니 해 있을 때 가시오.']]],['gatesaved',[['나무꾼','산마을 문이 열렸다지? 짐말 새로 구하러 장터에 가 봐야겠소.']]]],
  yeonsil:[['ledger',[['연실','배는 묶어 뒀어요. 물이 잔잔해지면 띄우려고요. 아버지 노가 손에 아직 커요.']]],['biersaved',[['연실','그 상여에 아버지가 아니셨다고요. ……다행이에요. 배고픈 분이었다면, 물가에 밥 한 그릇 놓을게요.']]],['release',[['연실','삯이요? 얘기 하나요. 긴 걸로.']]]],
  boatman:[['ferry',[['나루 사공','저 장승, 홍만 형님이 새로 깎아 세운 거요. 물에서 올라오는 걸 막으라고.']]],['ledger',[['나루 사공','형님 장부 봤소? 글씨를 모르셔서 금으로 그으셨지. 사람 하나에 한 줄. 아이는 짧게.']]]],
  chunrye:[['gatesaved',[['춘례','주먹밥 싸 놨어요. 짜다고 하지 마세요. 땀 흘리는 사람 거예요.']]],['release',[['춘례','집집마다 줄을 걷었어요. 처마가 허전하네. 풍경이라도 달까 봐요.']]]],
  pandol:[['gatesaved',[['판돌','문설주 금은 못 지우네. 돌아온 걸 내 눈으로 봐야 지우지. 북쪽으로 가거든 짚신 한 켤레 신은 아이를 보게.']]],['release',[['판돌','자네 나갈 때도 금을 그어 놓겠네. 와서 지우게.']]]],
  'bun-mother':[['gatesaved',[['분이 엄마','업고 뛰려고 띠를 세 번이나 고쳐 맸는데, 안 뛰어도 됐네요.']]]],
  'gate-granny':[['gatesaved',[['할머니','부지깽이? 아직 들고 있지. 밤은 안 지났으니까.']]]],
  'gate-porter':[['gatesaved',[['짐꾼','궤짝이 그대로 있소! 안에 든 건 짚신뿐이오만.']]]],
  nowi:[['doldangsaved',[['노위','들것에 있던 이는 장터 국밥집에 뉘었소. 국물을 넘기더이다.']]]],
  deoksu:[['doldangsaved',[['덕수','손이 말을 들으니 뭐부터 했는지 아시오? 코를 긁었소. 이틀 만에.']]],['release',[['덕수','막동이 팽이를 마저 깎고 있소. 이번엔 둥글게.']]]],
  woli:[['doldangsaved',[['월이','막동이가 자면서도 제 손을 잡고 있어요. 떨리나 보려고요.']]]],
  chilbok:[['doldangsaved',[['칠복','상엿집 말뚝은 내가 박은 거요. 양쪽 끝에 하나씩. 빼기 힘들 거요. 잘 박았거든.']]]],
  makdong:[['doldangsaved',[['막동','장승을 어른들이 다 같이 돌렸어요. 저는 구령 했어요.']]],['release',[['막동','곶감 하나 남겨 왔어요? ……진짜? 반으로 나눠요. 아니, 누나 큰 거.']]]],
  ...Object.fromEntries(dwellers.map(([id,,,,,rows])=>[id,rows])),
};
