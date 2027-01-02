# 2·3막 지도 도구

폴더 이름은 처음 만든 막을 따른다. 21~30장은 `act3-01`~`act3-10`에 같은 도구로 짓는다. 장 하나를 스크립트 하나로 적는다. 좌표는 세계 미터다. x는 동쪽, y는 남쪽, z는 위.
집과 숲, 벽은 그 장소가 요구하는 데 세운다. 배우를 가리는 것은 [카메라가 푼다](../../../../AGENTS.md#terrain). 길과 표식은 그 바닥만 차지한다.

## 실행

```
export NODE_PATH=/opt/node22/lib/node_modules          # 실제 화면을 볼 때만 필요하다
D=topview/editable/cte/act2-01
node $D/build.mjs --into /tmp/shots                    # 짓고, 검사하고, form.png까지 약 20~30초
node $D/build.mjs --into /tmp/shots --shots start,exit:far:180 --look act2-01
node topview/editable/cte/act2-kit/view.mjs act2-01 --at start /tmp/start.png                 # 전술 화면
node topview/editable/cte/act2-kit/view.mjs act2-01 --at gate --mode eye --yaw 90 /tmp/eye.png # 눈높이
node topview/editable/cte/act2-kit/view.mjs act2-01 --eye 20,84,4 --target 64,46,9 /tmp/wide.png
node topview/editable/cte/act2-kit/view.mjs act2-01 --shots shots.json x.png                  # 한 번 열고 여러 장
node topview/editable/cte/act2-kit/preview.mjs act2-01 /tmp/form.png
node topview/editable/cte/act2-kit/check.mjs act2-01 --walk start,hall,exit
```

| 옵션 | 뜻 |
|---|---|
| `--dry` | 파일을 쓰지 않는다 |
| `--no-preview` | form.png를 만들지 않는다 |
| `--look act2-03` | 다른 장의 빛을 빌린다. `morning` 같은 1막 이름도 된다 |
| `--flags gate-open` | 깃발이 선 뒤의 세계 |
| `--mode` | `tactical`(기본) `eye` `far` |

`shots.json`은 `[{"out":"a.png","at":"start"},{"out":"b.png","eye":[20,84,4],"target":[64,46,9],"fov":60}]`이다.
출력의 `arm`이 16.3보다 짧으면 벽이나 천장이 카메라를 막은 것이다. 11 m 아래면 방을 넓히거나 자리를 옮긴다.

`form.png`는 왼쪽 위부터 평면도(길·이름), 지붕을 걷은 남동쪽과 남서쪽, 출발점에서 본 모습이다.
큰 형태는 여기서 고치고, 실제 화면은 형태가 선 뒤에 본다.

## 가장 작은 장

```js
import {chapter} from '../act2-kit/kit.mjs';
const k=chapter({stage:11,title:'빈 골짜기',size:[96,96],play:[12,16,84,84]});

// 큰 덩어리: 손으로 놓은 높이를 매끈하게 잇는다. 네 모서리와 가장자리를 먼저 정한다.
k.mass([[2,2,28],[48,2,34],[94,2,30],[2,50,16],[94,50,15],[2,94,8],[94,94,7],[48,94,1.4],[48,34,12],[48,46,2]]);
k.bluff([[10,42],[30,40],[60,40],[84,38]],{lift:6,reach:8});
k.beck('beck',[[47,8,20,1.6],[48,37,12,2],[48.6,41,2,3],[48,49,2,5,5,.9],[46,56,2,3],[45,60,.6,2.8],[43,94,.6,3]]);
k.trail('road',[[74,78,2.4,2.2],[62,68,1.9],[53,64.4,1.8]]).trail('climb',[[37.5,64,1.8],[26,58,4],[20,46,9],[27,34,13]]);
k.shelf('yard',[74,78,2.4],5).shelf('ledge',[29,32,13.4],4.5);
k.walked([[74,78],[66,74],[58,70]]);   // 땅을 깎지 않고 밟혀 다져진 자국만 남긴다
k.bridge('foot-bridge',[52,64.4,1.8],[38,64,1.8]);
k.outcrops({count:8});
k.twin('gate',['cave-stone-gate-closed','cave-stone-gate-open'],[26,37],{face:[21,45],flag:'gate-open'});
k.woods().brush().scree().bank().cover();

k.anchors({start:[74,78],ford:[56,66],exit:[30,31]}).trigger('exit',3);
k.actor('foe-1',[27,60],{kind:'hound',role:'first',level:10}).actor('keeper',[60,69],{kind:'npc',role:'keeper'});
k.rest([84,90,2],{heading:[74,78]});
k.walk('start','ford','exit');
await k.build();
```

`build()`는 이 폴더의 `final.hmap.json`과 `campaign.json`을 쓴다. 폴더는 `stage`가 정한다(11 → act2-01).
시험 지도는 `chapter({...,mapId:'act2-91-g2',out:'/tmp/x.hmap.json'})`로 다른 곳에 쓴다.

## 땅

| 부름 | 하는 일 |
|---|---|
| `mass([[x,y,z],…])` | 큰 높이. 30점 안팎이면 충분하다. 길과 선반의 높이도 함께 들어간다 |
| `ridge([[x,y,높이,반폭],…],{foot,broken})` | 등줄기를 얹는다 |
| `bluff([[x,y],…],{lift,soft,reach,wander,uneven})` | 절벽. 선의 진행 방향 왼쪽이 높다. 서에서 동으로 그으면 북쪽이 높다 |
| `trail(id,[[x,y,z,반폭],…],{half,shoulder,paved})` | 길. 27도를 넘으면 스스로 고르게 편다 |
| `shelf(id,[x,y,z],반지름)` 또는 `{half:[w,h]}` `{shape}` | 평평한 자리. 높은 가장자리는 바위로 부서진다. `lip`은 비탈의 폭 |
| `beck(id,[[x,y,수위,반폭,둑,깊이],…])` | 물. 수위가 같은 줄은 소, 달라지는 줄 사이는 폭포다. 2 m 안에서 떨어지면 곧은 폭포가 된다 |
| `pond(id,{shape,level,depth})` | 흐르지 않는 물 |
| `bridge(id,[x,y,z],[x,y,z],{style,width})` | 끝마다 평평한 턱을 만들고 아래 땅을 낮춘다. 양식은 `timber` `seop` `granite` `cave-timber` `cave-slab` `cave-stone` `cave-platform`. 두 끝의 높이가 달라도 된다 |
| `chasm(id,{shape,fall:36,run:6.5,open})` | 벽이 보이며 떨어지는 심연. `open:false`면 바닥이 남는다. `except:[도형]`은 파지 않을 곳이다 |
| `form((x,y,z,c)=>z)` | 순수 함수로 형태를 더한다. `c`에 `noise fbm ridged smooth lerp nearest curve way`가 있다 |
| `touch((x,y,z,{way,wet,deep})=>z)` | 마지막에 높이를 고친다 |
| `paint((x,y,{slope,way,wet,core,inside,z},지금)=>재질)` | `grass dirt path rock limestone-dry rock-wet cave-sediment slate-weathered` |
| `grain({relief,swell,rib,bed,layer})` | 산세, 기복, 골, 층리의 세기 |

`shape`은 원 `[x,y,r]`, 줄 `{line:[[x,y,r],…]}`, 다각형 `{polygon:[[x,y],…]}`의 목록이다. 서로 부드럽게 이어진다.

## 지하

`chapter({cave:true,…})`로 시작한다.

```js
k.cave('hall',{floor:0,wall:30,shape:[{line:[[28,74,16],[52,60,26],[84,36,15]]},[30,48,17]],
  roof:{neck:4.6,hall:8.6,domes:[[52,58,14,17]],press:[{line:[[34,66],[40,60]],half:2.6,clear:4.8}],skylights:[{at:[47,48],r:5,long:1.35}],teeth:36,pillars:5}});
k.gallery('eyrie',{shape:[{line:[[88,40,2.6],[80,42,2.2],[69,34,2.6]]}],z:10.5,thick:1.5});
k.tunnel('gap',[[77,53,4],[80,47,4.6],[83,40,5.6]],{half:2,height:4.4});
k.hang({on:'hall-roof',count:22}).mount('lamp','cave-work-lamp',[40,30,4]);
```

- 방은 길과 선반이 닿는 곳까지 저절로 넓어진다. 방 밖으로 나가는 길에는 `{outside:true}`를 준다.
- 남쪽 벽은 저절로 낮은 바위턱이 되고 11 m 뒤에서 올라선다. 카메라가 거기 떠 있다. `lens`가 그 거리다.
- **천장은 걷는 바닥을 따라 오르내린다.** `neck`은 좁은 데의 머리 위 높이, `hall`은 넓은 데의 높이다. 그 위에 `domes:[[x,y,반지름,높이]]`로 부풀리고 `press:[{line|at,half|r,clear}]`로 누른다. 높이는 모두 바닥에서 잰다. 4~5 m로 누른 길목에서는 높이 쏠 수 없고, 12 m가 넘는 반구 아래에서는 쏠 수 있다. 지키는 바닥은 언제나 2.2 m 넘게 비운다.
- `skylights:[{at,r,long}]`은 구멍, `open:[도형]`은 굴이 끝나 하늘이 열리는 곳, `teeth`는 고드름, `pillars`는 천장이 낮은 곳에 저절로 서는 기둥 수, `columns:[[x,y,r]]`은 손으로 세우는 기둥이다. 키가 2.2 m를 넘는 물건 위에서는 천장이 비켜 오른다. 천장에 박히는 물건은 `prop(…,{roof:false})`.
- 굴 바닥은 저절로 거칠다: 갈라진 판, 등성이, 더미, 웅덩이. `grain({broken:0~1})`이 세기다. 표식, 인물, 다리 끝, `shelf`는 저절로 고르고, 더 고를 자리는 `calm([x,y,r]…)`. 끊기면 안 되는 길은 `trail`로 적는다.
- `gallery`의 윗면은 정확히 `z`다. 이어질 땅의 `shelf`와 같은 높이로 두고 2 m쯤 겹친다. 아래로 지나려면 땅이 `z`보다 4.5 m 넘게 낮아야 한다.
- `tunnel`은 등성이를 가르고 뚜껑을 덮는다. 위로도 걸을 수 있다. 뚜껑이 옆으로 덮는 폭은 `skirt`(3.4)다. 넓은 굴에 좁은 굴을 이을 때는 좁은 쪽을 넓은 쪽의 벽에서 끝낸다.
- 몸체는 32개까지다. 천장 하나가 2개, 갤러리와 터널과 바위가 1개씩 쓴다.
- 천창 바로 아래 땅에는 `skylight` 표식이 저절로 놓인다(둘째부터 `skylight-2`). 장의 빛이 이 이름을 찾는다. 심연 위의 천창에는 놓이지 않는다.

## 바위와 물건

- `crag(id,[x,y],[반x,반y,반z],{kind:'wall'|'spire'|'shelf',yaw,lean,rise})`는 손으로 놓는 바위, `outcrops({count,size,where})`는 급한 면을 찾아 스스로 앉는 바위다.
- `prop(id,asset,[x,y],{face:[x,y],yaw,scale,axes,tint})`는 땅을 저절로 고른 뒤 세운다. `pad:false`면 고르지 않는다. 갤러리 위에는 `on:'eyrie'`를 준다.
- `twin(id,[앞,뒤],[x,y],{flag})`는 같은 자리의 두 모습이다. 한 물건만 나타나거나 사라지면 `prop(…,{state:{flag:'bell',is:true}})`.
- `work(id,[x,y],z,{부분:[자산,상태,{lift}]},{face,stand})`는 여러 부분이 한 축을 나누는 큰 물건이다. 부분마다 움직이거나 깃발에 따라 바뀐다. 이어 붙인 성벽처럼 서로 맞닿는 여러 `work`는 `{part:'town-wall'}`로 한 몸이라고 적는다. `stand:true`는 뛰어서 설 수 있는 윗면, `floor:true`는 바위처럼 걸어 다니는 바닥(성벽 길, 계단, 선창)이다.
- `veil(id,…)`은 화살을 끌거나 드는 물막, `bend(id,[x,y],{r,z,pull,vanish})`는 화살이 휘는 둘레다. 전투와 조준선이 같은 값을 읽는다.
- `mount(id,asset,[x,y,z])`는 가장 가까운 벽이나 천장에, `hang({of,count,on,where})`은 여럿을 단다.
- `woods brush scree bank cover cavern fungi`에 `{density:.6,where…}`를 준다. 새 배합은 `scatter({id,of:{자산:무게},step,density:(x,y,a)=>0..1,way:[.6,99],slope:[0,38],wet,wall,roofed,limit})`.
  `a`에는 `z slope way wet deep wall roofed inside`가 있다. 심기는 길과 표식의 바닥, 물건, 물, 바위를 스스로 피한다. 21~30장은 카메라 쪽이라고 덜 심지 않는다. 2·4막의 `sightline`은 그 막을 다시 지을 때 걷어낸다.

## 이야기 자리

- `anchor(id,[x,y,z],{on})` `anchors({…})`. 층이 겹치면 `z`를 적는다. 문자열을 주면 별칭이다.
- `actor(id,at,{kind,level,role,look,name,elite,scale})`, `spawn(…)`. `at`은 좌표나 표식 이름. 싸우는 이는 `level`이 필요하다.
- `place('p-archer','start')` `trigger(id,m)` `location(id,이름,[x,y],[w,h])`.
- `rest([x,y,z],{heading,name,departure})`는 `playBounds` 밖의 8×8 m 마당과 `rest-act2-NN`을 만든다.
- 그 밖의 열쇠는 `chapter({campaign:{behaviors,…}})`로 준다. `campaign.json`에 손으로 적은 다른 열쇠는 다시 지어도 남는다.
- `walk('start','hall','exit')`에 적은 길은 실제 이동 규칙으로 걸어 본다. 문이 닫혀 막히면 열린 뒤로도 걸어 본다.

## 성과 집을 지을 때 (3막)

- 여러 `work`를 이어 큰 집과 성벽을 세운다. 걸어 오르는 성벽 길과 계단은 `floor:true`다. `stand:true`만 주면 뛰어올라야 하고 계단처럼 걷지 못한다.
- 부분의 상태는 깃발 조건으로만 적는다. `'static'` 같은 문자열을 주면 움직이는 물건으로 여긴다.
- `veil(…,{drift})`는 위로 드는 대신 옆으로 미는 물이다(25장).
- 두 패로 갈라지는 장은 쉼터에 `practice:false`를 준다. 허공터는 네 사람이 있어야 선다.
- 진행 파일(`shared/data/act3/NN.json`)에서 효과가 부르는 사람은 모두 `units`에 있어야 한다. `gone`과 `clear`는 지도의 역할 이름이나 `spawn` 이름을 받는다.
- 장의 빛 모듈에서 스스로 움직이는 물건은 `traits.moving:[id]`로 묶음 그리기에서 빼고 `ctx.moving(id)`로 받는다. 대사와 컷씬이 열린 동안에도 `ctx.time`은 간다.

## 알림 읽기

| 알림 | 고치기 |
|---|---|
| `길 … 경사` | 점 사이를 벌리거나 두 끝의 높이 차를 줄인다 |
| `물 … dry-seed` | 수위가 바닥보다 낮다. 괄호의 바닥 높이를 본다 |
| `지켜야 할 바닥을 2.2 m 안쪽으로 덮습니다` | 지붕이나 갤러리가 길에 너무 낮다. `press`의 `clear`나 `z`를 올린다 |
| `subdivision budget exceeded` | 천장에 방만큼 높은 면이 섰다. 반구를 넓히거나 이웃 높이 차를 줄인다 |
| `디딜 면이 없습니다` | 심연 위이거나 `z`가 다른 층이다 |
| `걸어서 이어지지 않습니다` | form.png에서 끊긴 자리를 본다. 35도까지 걷는다 |
| `전술 화면이 좁은 자리` | 남쪽 벽이나 낮은 천장이 가깝다. 알려 줄 뿐이며 지형을 고칠 까닭은 아니다 |
| `아직 없는 자산` | 그 물건만 빼고 짓는다. 자산이 등록되면 다시 짓는다 |
| `뺀 것 …` | 심은 것 가운데 서지 못한 수와 까닭이다. 고칠 필요는 없다 |

한도는 면 24.5만, 묶음 6 MB다. 넘으면 `cell:1`로 바꾸거나 `teeth`와 심기의 `limit`를 줄인다.
