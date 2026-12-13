# 담허 donor R3 출고 기록 · 2026-12-13

기준 master `1eb89bf`. 사용자가 5차 수정본(후보 브랜치 `candidate/damheo-donor-r3` `9b2abe5`)을 승인하고 "인게임 및 얼굴에디터 디폴트로 하고, 마스터 배포"를 지시했다. 제작 경위·검수 이력·5차 피쳐 분석은 [donor R3 기록](../../../art/characters3d/damheo/donor-r3/README.ko.md)에 있다.

| 항목 | 이전 출고 | 이번 출고 |
|---|---|---|
| 게임 GLB | `49c63cd1…`, 1.0 MB, 11,926 tris, 메시 1개(meshopt) | `086a8ba3…`, 7.7 MB, 46,010 tris, 메시 36개, 텍스처 7장(압축 없음) |
| 얼굴 에디터 | 별도 R3 편집 GLB `57e9308c…` (게임과 불일치, 이행 부채) | 게임과 **같은 URL·SHA-256** |
| 골격·동작 | 62본, 50클립 | 같은 62본·50클립. 왼팔·손가락·`Held`만 지팡이 쥐는 자세로 다시 계산(48클립) |

[출고 영수증](../../../art/characters3d/damheo/release-donor-r3.json) · [도너(CC0)](../../../art/characters3d/damheo/european-man-head.glb) · [제작 스크립트](../../../tools/character-pipeline/damheo_donor_r3/run.sh)

## 게임

- manifest의 `damheo`는 영수증을 원천으로 가리킨다. 소켓과 발 표식은 `sample_caster.mjs`로 새 GLB에서 다시 뽑았다. 대기 자세의 지팡이가 앞으로 나왔으므로 `stowed.staffFork/Grip/Foot`이 바뀌었다(지팡이 기예 발사점과 왼손 IK 목표가 보이는 지팡이를 따른다). 발 표식(뒤꿈치·발끝)은 새 장화 밑창 기준으로 최대 5 mm 옮겨졌다. 시전 궤적은 1 mm 미만 차이. 보행 보폭·정지·접지·달리기 표는 다리 동작이 같으므로 이전 값을 유지했다.
- 발사점이 약 17 cm 옮겨져 MP02 미리보기 시나리오(기파 두 번 명중)가 빗나갔다. 기파 시연 힘을 .51 → .50으로 맞췄다. 기예 판정·HPX 규칙은 바꾸지 않았다.
- `actor-geometry-data.mjs`를 다시 생성했다. 사망 자세 접지 표본이 0.1 mm 이내로 바뀌었다.

## 얼굴 에디터

- [`damheo-runtime.mjs`](../../../topview/face-editor/damheo-runtime.mjs)와 [`damheo-runtime-view.mjs`](../../../topview/face-editor/damheo-runtime-view.mjs)가 출고 GLB의 머리·턱수염·잔머리·상투 끈 네 곡면을 직접 변형한다. 설오 런타임 기저와 같은 방식(실제 좌표의 가우스 장, 야코비안 법선, 접힘 차단)이며 머리 위치에 맞춰 옮겼다. 제어 35개: 얼굴형 10, 눈 7, 눈썹·턱수염 6, 코 4, 입 5, 헤어 3(잔머리 볼륨·앞머리 길이·상투 높이). 턱 아래 수염은 턱과 함께 움직인다.
- 0이 인게임 담허 그대로다. 0 상태의 GLB 저장은 출고 파일과 바이트 단위로 같다. 미리보기와 GLB 저장은 같은 평가기를 쓴다.
- 이전 R3 편집 모델은 `?hero=damheo&damheo=legacy`와 "원화 · 파일 옵션"의 링크로 연다. 기존 자동 저장은 원래 범위에 그대로 남기고, 새 담허는 별도 저장 범위(`…:damheo-<hash>`)를 쓴다. 처음 열 때 다른 세 인물의 저장값만 이어받고 담허는 출고 얼굴에서 시작한다(의미가 다른 기저로 계수를 옮기지 않음).
- [`check-hce-game-defaults.mjs`](../../../topview/tools/check-hce-game-defaults.mjs)의 담허 예외를 지우고 동일 GLB·0 출력·클립·이전 편집 파일 보존을 검사한다.

## 검증

- 타입 검사, 공식 build(기본값 동기화 검사 포함), `build-actor-geometry --check` 통과.
- `npm run audit:motion`: 실패 0건. 담허 LandHard 골반 항목(이전 sev 3.64)이 기준 아래로 내려가 검수 목록에서 지웠다.
- `node --test topview/tests/*.test.mjs`: 같은 컨테이너의 master `1eb89bf` 기준판과 실패 목록을 비교해 새 실패 없음(기준판 실패는 SwiftShader·환경 관련 기존 항목). 새 테스트 [hce-damheo-runtime](../../../topview/tests/hce-damheo-runtime.test.mjs): 출고 바이트 일치, 35개 제어 양방향 응답과 접힘 없음, 리그·클립·텍스처 보존, 턱–수염 동행, three.js 미리보기와 GLB 출력 일치.
- 실제 브라우저: HCE에서 담허 기본 저장 = 출고 해시, 슬라이더 3종 변경 후 저장 해시 변경, 초기화 후 출고 해시 복귀, 이전 R3 모델 열림, 페이지 오류 0. 게임 허공터에서 담허 로드·기파 3D 시연·전술 카메라 확인, 오류 0. [브라우저 검사](../../../topview/tests/hce-damheo-runtime-browser.py)
- 원천 재현: 레포 경로에서 `run.sh`를 빈 폴더로 다시 돌려 정점·UV·스킨·애니메이션·텍스처가 같고 머리 인덱스의 삼각형 168개 순서만 다름을 확인했다.

## 남은 것

- 미술·실기 체감은 사용자 검수 대상이다. 7.7 MB 텍스처 모델은 설오(7.5 MB)·소단(8.9 MB)과 같은 규모다.
- 해부학 재저작 목록(GourdDraw·Plant·PlantDraw·Fall·JumpStart·AirLoop·Rest*)은 이번 범위가 아니다.
