# HCE — 소단 V7 편집 기준 이관 (2026-12-09)

상태: 구현 및 실제 모델 수치/브라우저 사전 검수 통과. master 통합 및 Pages 공개 검수 단계. 기준 master 69afe0e0dc0831c89969ad3c887ae10b372d15bd.
정본: [HCE](WORLD_3D_HCE_PLAN.ko.md), [캐릭터 SOP](WORLD_3D_CHARACTER_SOP.ko.md), [V7 인계](../../../art/characters3d/sodan/vita-review/v7/README.ko.md).

## 목적 및 범위
- 기존 HCE의 소단 기본 후보를 실제 V7 GLB(원본 SHA-256 ce57221c8bfb7facd0e02a703f8951f4d5c7677e992de6ec0bd1224021ae53f1, Git blob 20ed8277bd6f9fd750e9a8e8e6ac7b1b373e0588)로 교체한다. 신규 방문은 소단 V7 직접 조정 및 얼굴 프레임으로 시작한다. 다른 3인과 게임용 4인 자산은 그대로 둔다.
- V7은 기존 HCE R3의 2개 primitive와 달리 단일 스킨 14개 primitive(얼굴, 눈, 입, 목, 헤어 및 몸통)로 구성되어 있다. 이전 정점/부품 매핑, rig/contact 및 눈/헤어 surface-order 기저를 직접 재사용하지 않는다.
- V7 bind-space에서 얼굴 폭/높이/깊이, 광대, 턱, 눈 크기·개안·눈매·간격, 눈썹, 코, 입, 목의 상부, 머리 볼륨·가르마·앞머리·묶은 머리 등을 연속 변형한다. 부착된 눈/눈썹/속눈썹/구강과 피부가 같은 좌표 변형을 공유하도록 한다. 몸통 및 목 하단 closure, 인덱스/UV/스킨/리그/52개 모션/9개 내장 텍스처와 원래 재질은 유지한다. 새 토폴로지에서 검증되지 않은 전신·복식·장비 조절은 숨긴다.
- HCE 기존 슬라이더/숫자 입력/잠금/선택 이력/탐색/모션/카메라/JSON을 재사용. V7 기준 0 = 원본. 기존 R3 소단 JSON은 자동 재해석하지 않는다. 기존 R3 편집과 파일을 별도 모드에서 열 수 있도록 하고 V7 자동 저장을 별도 키에 보관한다. 다른 세 캐릭터 편집은 계속 가능하다.
- V7 GLB를 Pages의 공개 HCE 경로에 원본 blob 그대로 둔다. 후보 ID·asset hash·기저 hash로 저장/재로드를 엄격히 구분한다. V7 저장 JSON의 CLI GLB 베이크는 동일한 변형 함수를 사용한다. 승인된 Blender 편집 원천은 아직 없으므로 V7에 기존 R3 .blend를 연결하거나 Blender round-trip을 완료했다고 주장하지 않는다.
- V7은 미술 편집 후보일 뿐 정식 HPX/게임 자산 승격하지 않는다.

## 실행 순서 / Gate
1. 실제 GLB 메타데이터·accessor·primitive 검토, 기존 HCE 구조 및 발행 제외 경로 확인.
2. V7 전용 수치 평가기와 HCE 뷰어/저장/베이크 연결. 기존 R3과 신규 후보의 구분·실제 기본 경로 확인.
3. 실제 GLB에 대해 zero byte-identical, 각 조절 양끝 실제 정점 변위, 연속 변형 및 삼각형 방향/면적, 비편집 데이터/52 모션/67 본/9 이미지 보존, JSON round-trip과 대표 편집 조합을 검사. 기존 3인과 구 R3 검수는 별도로 보호.
4. 관련 검사/공식 빌드 및 정식 HCE 진입/편집/저장 확인 후 최신 master 비강제 통합과 Pages 확인. 미실행·실패는 명시. 사용자 미술 수락은 별도.

## 경과
- G1 조사: 원격 master 및 V7 실제 GLB 읽기, 2,513,184 bytes / 14 primitives / 52 animations / 67 joints 확인. 기존 HCE R3 및 Pages 설정은 art 원천을 제외하고 topview/face-editor를 공개함. 로컬 컨테이너에서 github.com DNS 접근이 불가능하므로 GitHub 연결을 사용한다. 구현/배포 검증 아직 미실행.

- G2 구현: 7bfa1e6a에서 V7 원본 blob 공개 위치 등록, V7 전용 37개 형상 제어, 실시간 뷰어, 기본 직접 조정, JSON/자동저장 분리, 브라우저 GLB 및 CLI GLB 저장, 기존 R3 링크와 기존 3인 경로 유지. 정식 게임용 캐릭터 미변경.
- G3 실행 증거: GitHub에서 실제 GLB와 구현 JS를 가져와 JS 실행 환경에서 74개 단일 극값 및 2개 복합 조합 검사. 실패 0, 신규 삼각형 반전 0, 비퇴화 삼각형 최소 면적비 0.5156427833, zero bake 원본 바이트 동일. 편집 GLB의 animations/skins/nodes/materials/images 메타데이터 유지. vendored Three.js r179 GLTFLoader(헤드리스 텍스처 대체)로 원본 및 편집 GLB 실제 로드: 14개 primitive/52개 클립, 복합 편집 프리뷰와 재로드 position/normal 최대 차이 0, Idle/BellRite/Spirit 표본 스킨 정점 월드 좌표 최대 차이 0. 전체 형상 관통 검사/실제 텍스처 렌더/사용자 미술 수락의 증거는 아님.
- G3 회귀 자동화: topview/tests/hce-sodan-v7.test.mjs, hce-sodan-v7-browser.py, 전용 Actions preflight. 브라우저/CI 실행 결과 및 Pages는 실제 상태 확인 후 별도 기록한다.
- G4 사전 검수: [Actions 48207274946](https://github.com/sys8994/honro/actions/runs/48207274946), commit e8ba40908a818cb169a7492ea513e2e76cd3f9db, 전체 성공. Node 실제 GLB 37개 극값/복합 조합, 비편집 바이너리 보존, 실로더 및 3개 자세 출고 일치, JSON 4인/구버전 분리 테스트 성공. Chromium localhost 실제 UI 기본 소단 V7/직접 조정, 슬라이더 편집, JSON/GLB 다운로드, 새로고침 자동저장, 원본 초기화 바이트 해시, JSON 불러오기, 4인 전환, 구 R3 접근 테스트 성공. 공개 Pages는 별도 확인 대상. 이 변경은 독립 정적 HCE 및 그 검수/CLI/문서만 수정하며 본게임 생성 번들·자산에는 변경이 없다.
