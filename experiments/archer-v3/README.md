# 궁수 Ⅲ

이 폴더는 독립 검토용 캐릭터입니다. 게임과 얼굴 에디터의 기본 캐릭터는 그대로 유지됩니다.

**바로 보기** — [Archer.html](Archer.html)과 [Archer.glb](Archer.glb)를 같은 폴더에 내려받습니다. Chrome이나 Edge에서 HTML을 열고 **Archer.glb 열기**로 모델을 선택합니다. WebGL 2가 필요하며 인터넷 연결과 별도 설치 없이 작동합니다. HTTP에서 열면 같은 경로의 모델을 자동으로 읽습니다. C 또는 **사선 보기**로 얼굴 각도를 바꿉니다.

원화 두 장은 저장소에 포함하지 않습니다. 모델 생성에는 완성된 UV 텍스처를 사용합니다. 소스와 실행 파일은 이 폴더만 복사해서 사용할 수 있습니다.

## 턱선과 시선

입과 광대 주변을 유지하며 아래턱에서 턱끝까지 좁혔습니다. 모델을 정면에서 보면 왼쪽과 오른쪽 홍채가 눈매 중앙에 놓입니다. 정면은 **얼굴이 향하는 방향**입니다. 고개를 돌리면 정면 시선도 함께 돌아갑니다.

| 조작 | 동작 |
|---|---|
| 정면 또는 G | 두 눈을 중앙에 둡니다. 다른 동작을 선택해도 유지합니다. |
| 시선 패드 | 점을 드래그해 상하·좌우를 동시에 조절합니다. 두 번 누르면 정면으로 돌아옵니다. |
| 좌우·상하 슬라이더 | 각 축을 −100%부터 +100%까지 조절합니다. 두 값이 모두 0이면 정면으로 돌아옵니다. |
| 카메라 응시 | 카메라를 회전하면 두 눈이 추적합니다. 가동 범위에 도달하면 멈추고 뒤쪽에서는 정면으로 돌아옵니다. |
| 동작 연동 | 주위 살피기, 가리키기 등 각 동작의 시선을 사용합니다. |

일시정지 중에도 조절할 수 있습니다. 눈꺼풀은 상하 시선을 따라가며 눈을 감으면 보정이 사라집니다. 표정과 발화는 별도로 조절합니다. **어깨 느리게**는 고도 40°의 연사를 0.5배속으로 보여 줍니다. 집 모양 버튼으로 초기화합니다.

왼쪽 드래그는 회전, 오른쪽 드래그는 이동, 휠은 확대입니다. 뷰어 배경을 클릭한 뒤 숫자 1~4로 시점을 바꿉니다. Space로 일시정지하고 좌우 방향키로 1/60초씩 이동합니다. S는 어깨 느리게, O는 자동 회전, H는 조작부 숨기기와 복원입니다.

## 파일과 연동

- `Archer.glb`는 미터 단위이며 +Y가 위, +Z가 정면입니다. 원점은 발밑이며 신발 바닥부터 머리카락을 제외한 정수리까지 1.72m입니다. 105개 관절, 13개 스킨 메시, 171,840개 삼각형입니다.
- [Controls.md](Controls.md)에 전체 동작과 표정의 한국어 이름 및 코드가 있습니다. `source/`에 조형, 리그, 모션과 뷰어의 소스가 있습니다. `licenses/`에는 사용한 패키지의 라이선스가 있습니다.

GLB는 대기 자세로 열립니다. 파일에 들어 있는 독립 클립은 idle, walk, run, shot, hold, sit, talk입니다. 이동은 제자리 클립이며 한 주기당 걷기 1.13m, 달리기 1.89m입니다. 앉는 동작에서 의자 등 무대 소품은 뷰어 코드가 만듭니다. shot 클립의 화살은 이탈 0.1초 뒤 마지막 위치에 고정됩니다. 게임 내 나머지 비행은 외부에서 제어합니다.

**52개 동작과 22개 표정 전체**, 지면 대응, 실시간 조준, 손가락과 시위 연동, 발사 알림은 source/archer.js의 Archer가 처리합니다. GLB 단독 클립 재생 시에는 AnimationMixer를 쓸 수 있습니다. 런타임 제어 중 같은 뼈에 Mixer를 동시에 적용하면 포즈가 덮어써집니다.

### 시선 제어

아래 예시는 다음 절의 `hero`를 사용합니다. 프레임마다 원하는 모드 하나를 사용합니다. 양수 x는 정면 화면의 오른쪽, 양수 y는 위입니다. 두 눈은 함께 움직입니다. `gazeTarget`이 지정되면 `gaze`보다 우선합니다.

```js
// 기본 정면. gaze를 생략해도 같습니다.
hero.update({ action: 'idle', dt, gaze: [0, 0] })

// 직접 제어. x와 y는 각 -1~1입니다.
hero.update({ action: 'talk', dt, gaze: [0.45, -0.18], expression: 'calm' })

// 시점이 정해져 있을 때는 월드 좌표의 목표점을 보냅니다.
hero.update({ action: 'listen', dt, gazeTarget: camera.getWorldPosition(target) })

// 동작에 따라 시선을 움직입니다.
hero.update({ action: 'watch', dt, gaze: 'auto' })
```

`target`은 미리 만든 Three.js Vector3입니다. 카메라가 자세 계산 뒤에 이동한다면 그 프레임의 `hero.update`를 한 번 마친 뒤 렌더링 직전 `hero.setGaze(hero.gazeForTarget(camera.getWorldPosition(target)))`를 호출합니다. 이때 몸과 활의 위치는 다시 계산하지 않습니다. 결과 배열은 이 함수의 반환값입니다.

GLB 단독으로 제어하는 경우 Part_Iris의 lookL, lookR, lookUp, lookDn을 사용합니다. lookL은 인물 기준 왼쪽입니다. 눈꺼풀의 lidUp, lidDown 및 눈 감기와 표정의 조합은 `archer.js`의 setGaze에서 확인할 수 있습니다. 내장 클립에는 홍채를 옆으로 움직이는 트랙이 없습니다.

## Three.js r179 연동

기존 번들러가 three 패키지를 해석할 수 있다면 source 폴더에서 archer.js, poses.js, gear.js, fabric.js 네 파일을 함께 가져옵니다. 모델은 스케일 1인 씬 직속 자식으로 놓습니다. 다음은 같은 조준 입력으로 화살이 떠날 시점을 예측하고 한 번 발사하는 예입니다.

```js
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { Archer, ACTIONS, timing } from './source/archer.js'

const { scene: root } = await new GLTFLoader().loadAsync('./Archer.glb')
scene.add(root)
const hero = new Archer(root, ({ index, nock, tip, direction, speed }) => {
  console.log(index, nock, tip, direction, speed)
})
const input = {
  position: [0, 0, 0], yaw: 0, azimuth: 20, elevation: 14, draw: 0.83,
  ground: (x, z) => 0, expression: 'focus', intensity: 0.8
}
const duration = ACTIONS.fire[1]
const forecast = hero.predictRelease({
  ...input, action: 'fire', clock: duration * timing('fire')
})
let time = 0
function update(dt) {
  time = Math.min(duration, time + dt)
  return hero.update({ ...input, action: 'fire', dt, clock: time, progress: time / duration })
}
// 매 프레임 렌더링 직전에 update(경과초)를 한 번 호출합니다.
```

- 위치는 m, 속도는 m/s, 시간은 초, 각도는 도입니다. yaw는 기본 방향이고 azimuth는 조준 동작에 더하는 360° 방위입니다. 양의 방위는 +Z에서 +X로 돕니다. elevation은 −60~80, draw는 0~1입니다. ground(x,z)를 주면 position.y는 지면 기준 높이 보정량입니다. 외부에서 위치를 보낼 때는 velocity도 월드 기준으로 맞춥니다. 위치를 생략하면 속도를 적분합니다. preview를 켜면 시연용 이동 경로를 사용합니다.
- update의 반환값과 arrow()는 현재 오늬 nock, 화살촉 tip, 정규화한 direction을 월드 좌표로 제공합니다. 활시위가 앞으로 가속하는 동안 오늬도 이동합니다. 이탈 순간의 예측에는 predictRelease에 해당 순간의 clock과 예상 위치를 넣습니다. 테스트용 초속은 8 + 39 × draw m/s입니다. 초속은 시연용이고 중력 가속도는 9.81m/s²로 두었습니다.
- progress는 0~1입니다. 생략하면 dt에 따라 진행합니다. 반복 사격은 0~1, 1~2처럼 누적 진행도를 사용합니다. 새로 한 발을 시작하는 첫 프레임에만 restart를 켭니다. 취소는 cancel, 취소 후 다시 겨누기는 reaim입니다. seek를 켜면 발사 콜백 없이 자세만 확인합니다. transition은 전환 시간입니다. 동작 전환 시 0.2초 정도부터 확인합니다.
- 화살은 뷰어가 직접 날립니다. 게임이 독자적인 투사체를 생성한다면 중복 표시를 막기 위해 이탈 직후 Arrow 뼈에 연결된 화살을 별도 처리합니다. 예를 들어 update의 반환값을 state로 두고 렌더링 전에 `hero.b.Arrow.scale.setScalar(state.departed ? 0.00001 : 1)`을 적용합니다. 연속 사격의 이전 비행체, 충돌과 명중, 잔탄은 게임에서 관리합니다.
- expression은 이름 또는 가중치 객체입니다. 예를 들어 {soft: 0.4, worry: 0.3}처럼 섞을 수 있습니다. intensity, blink, speech는 0~1이고 gaze는 [좌우, 상하] 각각 −1~1입니다. viseme에는 open, purse, spread 가중치를 넣습니다. 발화는 자동 입 모양 또는 직접 제어를 사용합니다. 음성 인식과 음소 분석은 포함하지 않습니다.
- handle 동작은 오른손이 닿는 범위 안에서 월드 좌표 handle을 매 프레임 전달하면 추적합니다. 데모 소품이 불필요하면 hero.motion.props.group을 장면에서 분리합니다. 종료 시 hero.dispose()를 호출하고 게임이 소유한 GLB 자원은 게임에서 정리합니다.

## 편집과 재생성

얼굴 형상과 UV 기준점은 head.py, 피부색 보완은 pigment.cjs, 모발은 locks.py, 의상은 costume.py, 활과 손은 gear.py에서 수정합니다. contact.py가 어두운 접힘 부분을 보강합니다. 제작 스크립트는 GLB가 되기 전의 편집 원본입니다. Blender에서 따로 수정한 부분은 재생성 시 자동 병합되지 않으므로 먼저 복사본을 만듭니다.

Python 3.12, Node.js 24, npm으로 확인했습니다. source 폴더에서 다음을 실행하면 상위 폴더의 GLB와 HTML이 교체됩니다. source 안의 Archer.glb는 클립을 넣기 전 중간 파일입니다.

```sh
python -m pip install -r requirements.txt
npm ci
npm run build
npm test
```

편집용 사본도 갱신하려면 Blender를 설치한 상태에서 아래 명령을 실행합니다.

```sh
blender -b -P edit.py -- ../Archer.glb ../Archer.blend
```

브라우저 검사는 선택 사항입니다. Python Playwright와 Chromium을 준비하고 source에서 `python browser_verify.py ../Archer.html`을 실행합니다.

동작 전환 중 접촉을 측정하려면 Bash에서 `DIST=.. SRC=. node verify-transitions.mjs`를 실행합니다.

저장소용 뷰어는 source에서 `node bundle.mjs --external ../Archer.html`로 재생성합니다. 위의 npm run build는 모델을 내장한 단일 HTML을 만들므로 저장소용 뷰어가 필요할 경우 마지막에 이 명령으로 복원합니다. 모델을 새로 만들지 않고 단일 파일로 묶으려면 npm ci 이후 `node bundle.mjs ../Archer.glb ../preview.html`을 실행합니다.

## 확인한 범위

- 기본 시선은 52개 동작의 3,172개 자세와 동작 전환 624개 프레임에서 확인했습니다. 표정 22개에 눈 감기 3단계와 시선 25방향을 조합해 1,650개 상태에서 홍채와 눈꺼풀 제어값을 검사했습니다. 독립 검수자가 정면과 사선, 측면, 상하·대각선 끝점, 일시정지 조작과 카메라 회전을 별도로 확인했습니다.
- GLB를 Three.js r179로 다시 불러왔습니다. glTF Validator 오류와 경고는 0건입니다. 조준 3,828개 조건, 동작 전환 1,080개 표본, 발사 180회를 검사했습니다. 오프라인 Chromium에서 화면 크기와 조작, 발사 이벤트를 확인했습니다.
- 시선은 양안 동시 제어입니다. 고개는 목표를 향해 자동으로 돌지 않습니다. 끝까지 올리거나 내리면 눈꺼풀이 동공 일부를 덮습니다. 대화에서는 중앙에 가까운 값부터 조절하는 편이 자연스럽습니다.
- 옆이나 뒤에서 보이는 형태는 원화에서 추정했습니다. 외치는 표정을 사선에서 크게 확대하면 입꼬리 안쪽에 작은 밝은 면이 보일 수 있습니다. 옆면의 목깃 틈, 화살을 꺼낼 때의 깃과 손가락 접촉, 쓰러질 때 화살통과 허리 옷감의 일부 겹침은 남아 있습니다. 게임 통합 후의 동작과 성능은 검증 범위에 들어가지 않습니다.

## 출처

사용자가 제공한 두 원화를 참고했습니다. 모델, 인체, 모발, 리그, 애니메이션, 무대 소품을 직접 구성했습니다. 외부 3D 모델이나 모션, 외부 그림, 외부 음원은 사용하지 않았습니다. 첨부 원화의 사용 권리는 원 권리자에게 있습니다.

- [Three.js r179 및 GLTFLoader](https://github.com/mrdoob/three.js/tree/r179) / MIT. 브라우저 런타임에 포함합니다.
- [pngjs](https://github.com/pngjs/pngjs) / MIT, [esbuild](https://github.com/evanw/esbuild) / MIT. 제작용입니다.
- [NumPy](https://numpy.org/) / BSD-3-Clause, [SciPy](https://scipy.org/) / BSD-3-Clause, [Blender](https://www.blender.org/) / GPL, [Playwright](https://playwright.dev/) / Apache-2.0, [glTF Validator](https://github.com/KhronosGroup/glTF-Validator) / Apache-2.0, [FFmpeg](https://ffmpeg.org/) / LGPL 또는 GPL 빌드. [pandas](https://pandas.pydata.org/) / BSD-3-Clause, [Pillow](https://python-pillow.org/) / HPND, [ImageMagick](https://imagemagick.org/) / ImageMagick License. 제작과 검증에 사용했으며 실행 파일은 동봉하지 않습니다.
