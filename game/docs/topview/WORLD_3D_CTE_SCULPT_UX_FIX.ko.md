# CTE-X 자유 3D 조형 입력 정상화
기준 master: e9852f67c30a3a8b9a3528fca648c1e3ad6eb578. 사용자 12/12 요청: 브러시 부재, 좌클릭 무반응, 우클릭 패닝 방향/조작 불일치.

## 범위
- 기존 지형 팔레트와 엔진 유지. 실제 ray-hit 표면에 원/사각 브러시 표시, 불가 시 빨강/구체 사유.
- 일반 ground: 기존 height stroke로 밀기/당기기/다듬기. 재질/저장 포맷 유지. 일반 표면은 Z 높이 조형이며 자유 축/동굴은 명시적 3D 영역으로 작업. 체적 영역 및 한 셀 halo 보호.
- terrainBody: 최초 표면을 고정하고 경로상 실제 pick, 월드 반경 기준 샘플. 다른 body에 건너가지 않음. 독립 body는 기존 역면 보호, 혼합 region은 기존 through opt-in 및 compiler 검사. 연속 드래그는 한 history 단위, Escape 취소. 24 stamps/획 상한은 기존 recipe 및 성능 위험을 관리하기 위한 임시 정책.
- 우클릭 화면 이동(화면의 고정점이 마우스 이동 방향을 따라감), 중클릭 시선/회전. 자유 카메라 이동키 유지.
- 변경 원천: editor/viewport 및 대표 브라우저 검사. 공식 지도·패킷·게임 물리·공통 compiler 변경 금지.

## 완료 기준
1. 일반 grass 지도에서 별도 영역 없이 브러시 표시, click/drag 실제 높이 변화, 재질 불변, 취소/undo/redo.
2. 실제 독립 body에서 여러 지점 조형과 단일 history, 역면/혼합 영역 보호 유지.
3. 일반/자유 카메라 우클릭 화면 투영 이동 방향, 중클릭 시선 회전.
4. 기존 X2/X3/X5 관련 대표 GUI/엔진 검사, 정식 경로 및 저장 확인. 생성 런타임에 영향이 없는 editor 소스 변경은 기존 공개 ESM 경로 그대로 사용하며 불필요한 게임 재생성 없음.
5. 필수 검증 후 비강제 master 반영과 Pages 결과 확인. CI/실기 미실행은 미검증으로 보고.

## 검증 상태
구현 후보 단계. 테스트 실행/발행 성공을 사전에 선언하지 않는다.

## 2차 검수 기록
- [1차 CI](https://github.com/sys8994/honro/actions/runs/48810266115): syntax·공식 지도 보호 및 31/31 엔진 검사 PASS; 숨겨진 중복 메뉴 locator 및 이전 X5 공동 보기 mode 가정의 브라우저 검사 실패. 공개하지 않음.
- [2차 CI](https://github.com/sys8994/honro/actions/runs/48811060734), 후보 `9367421`: syntax·원천 보호·31/31 엔진 및 X5 GUI PASS. 신규 GUI에서 일반/자유 패닝, 중클릭 회전, 브러시 크기, 일반 지면 click/drag·재질 유지·undo/redo·cancel, 독립 body 다중 op 및 undo/redo, JSON 다운로드 값 일치까지 통과. 재수입 비교는 serializeCteMap의 정렬된 키와 삽입 순서를 JSON.stringify로 비교하여 timeout. 최종 검사는 실제 재수입 완료 안내 후 전체 parsed object 동등성으로 수정. 현재 공개 미발행.

## 최종 후보 기술 수락
- 검증 코드 `8d2e59f`, [최종 CI 48812059083](https://github.com/sys8994/honro/actions/runs/48812059083) 전체 SUCCESS. 소스 문법·공식 지도 보호·31/31 엔진·실제 신규 브라우저 조작 및 저장/재수입 전체 source 비교·X5 기존 GUI PASS.
- 일반/자유 시점 우클릭 화면 투영 방향, 중클릭 시선 변화, 직접 높이 올림/내림 및 drag 경로, 반경 단축키, 클릭 후 커서 유지, history/cancel, 독립 body 여러 op 및 다른 body/heightmap 불변, export/import를 대표 Chromium에서 검수했다.
- 맵에디터 index.html은 공개 ESM을 직접 import하므로 게임 생성 런타임/공식 캠페인 재빌드 없음. 실기 GPU 조작감, 큰 macro 지형 연속 편집 latency, 혼합 체적 영역의 모든 GUI 조합은 미측정. 일반 지형의 자유축/관통은 별도 명시적 영역 생성이 필요하며, 체적 1획 24 stamps/recipe 96 ops 제한을 보존한다.
- 최신 master와 비강제 통합 후 기존 Pages 및 공개 CTE sculpt 검사로 발행을 확인한다. 이 후보 기술 결과는 실제 발행 결과와 구분한다.
