# 혼로 실행 구조

정식 진입은 루트 `index.html` 하나다. `topview/src/boot.mjs`가 타이틀 DSS와 `topview/generated/native.json`의 module 목록을 불러온다. 앱은 `shared/runtime/main.js`, 3D 연결은 `topview/src/install.mjs`가 소유한다. 일반·디버그는 같은 구현과 CTE 지도를 사용하며 프로필만 격리한다.

## 실행과 데이터

- `game/engine/build.mjs`는 공개 코어와 실제 require 그래프의 TypeScript 모듈만 팩토리로 포함한다. `Engine`의 공유 규칙을 `spatialEngine`과 `WorldCombatEngine`이 연결하고 HPX가 실제 물리 상태를 소유한다. 별도의 횡스크롤/평면 전장 솔버는 출고 경로가 아니다.
- `shared/build.mjs`는 현행 캠페인 model/author 순서와 BGM·밸런스·녹음·UI 미술의 실제 원천을 제공한다. `topview/build.mjs`는 소스 그룹, 코어, 실제 서사 카탈로그, 정식 HTML과 CTE 패킷을 만든다. `refreshGameData`는 곡/60장 악곡표·밸런스·6개 SFX bank·기예/장비 아이콘·초상 변형·휴식 배경·여정 지도의10등록을 갱신한다. 여정1~5막은 `shared/assets/journey-maps/v1/manifest.json`을 읽으며 5막 UI 정보 때문에 구형 전장 생성기를 불러오지 않는다. 기예 아이콘은 기존 checksum/256px/승인 검사를 재사용한다. 원천이 같으면 기존 패킷/URL/앱 바이트를 유지하며 바뀌면 새 내용 주소와 이전 발행 보존을 적용한다. BGM blob은 MP3와 일치해야 하며 중복 bank ID·변조된 불변 자산은 쓰기 전에 거부한다. 보존한 web의 다른 공통 호환 데이터·메뉴·초상·라이브러리는 기존 등록 순서로 사용한다.
- 스타일도 `topview/build.mjs`가 `game/src/`와 두 vendor CSS의 실제 원천을 읽어 기존 순서의 `web/styles/` 해시 자산을 갱신한다. `fonts.css`의 subset은 원본 바이트를 재사용해 `web/fonts/`의 같은 내용 주소로 연결한다. `title-runtime.css`는 공통 타이틀 바탕이며 `title.css`는 inline DSS 보정이다. 첫 화면은 바탕+보정을, 전체 CSS는 기존 바탕만 사용해 두 활성 cascade와 실제 배치를 보존한다. 공통 원천을 중복 작성하지 않는다. 스타일이 바뀌면 기존 발행·중간 빌드 보존 규칙으로 이전 파일을 기록하고 기존 만료 도구로 정리한다. 빌드 자체를 성공 발행으로 등록하지 않는다.
- `topview/editable/cte/act1-*/final.hmap.json`과 `campaign.json`이 1막의 공식 지도와 사건 배치 원천이다. 전장은 `topview/src/cte/`와 같은 compiler·HPX·3D 장면을 사용한다. 지도 저장 규격은 [HMAP](MAP_SCHEMA.md), 설계·저작은 [지도 SOP](game/docs/topview/WORLD_3D_MAP_DRAFT_SOP.ko.md)를 따른다.
- 구형 Project v6는 캠페인의 배우·스토리·임무와 저장 이행에 쓰이는 내부 콘텐츠 원천이다. `shared/map/{schema,geometry,compiler,units}.js` 및 terrain-domain/bounds는 해당 소비자가 존재한다. 현재 CTE 저작에 옛 픽셀 지형/좌표를 적용하지 않는다.

## 작성·실행·표시의 소유권

정비·메뉴의 기예 이미지/초상/여정/햅틱/정산 코드도 `shared/runtime/` 및 vendor 원천에서 읽는다. 기존 web 템플릿의 등록 순서와 구성요소 사이 yield를 유지한다. 예전 생성 번들만 수정하거나 원천 수정이 적용되지 않는 상태로 두지 않는다. 공통 벡터 라이브러리·호환 데이터와 실제 게임 UI 코드를 구별한다. 전체화면 입력은 shared/runtime/fullscreen-input.js, 환경 벡터는 기존 tools/environment/vector-kit-runtime.mjs와 그 실제 저작 모듈, 벡터 rig는 shared/runtime/party-rig.js, 초상/표시 adapter는 shared/assets/rebuild-game-adapter.mjs를 정상 Native 빌드가 직접 읽는다. 기존 IIFE/등록 순서·각 묶음의 yield를 유지하고 새 내용 주소를 생성한다. party-alias의 고정 자산 등록 및 과거 성공 web 파일은 실제 소비/발행 계약에 따라 별도로 보존한다.

작성 원천을 컴파일해 전투 사본을 만든다. 전투가 원본 HMAP을 덮어쓰지 않는다. CTE 편집·저장·컴파일·F5는 같은 지도·배우·물리 계약을 사용한다. 편집기의 undo/redo와 JSON 왕복에서 안정 ID, 원천 좌표와 미지 확장 필드를 보존한다. 시험 전투는 정식 프로필을 변경하지 않으며 종료 시 편집 상태로 돌아간다.

HPX의 contact/motion/action receipt가 실제 이동·접촉·공격을 결정한다. 캐릭터와 VFX는 이를 표시하며 렌더 callback, FPS, culling·LOD로 피해나 저장 상태를 변경하지 않는다. 월드 geometry와 부착·지지면은 공통 원천을 사용한다. 현재 렌더 비용은 3D 장면에서 측정하며 퇴역 Canvas 캐시 성능 숫자를 적용하지 않는다.

`profile-store.js`는 저장 실패·이행·읽기/쓰기의 공통 소유자, `main.js`는 앱 흐름·화면·입력의 소유자다. `story.js`는 대사/장면 진행, objectives/ObjectiveGuide는 실제 목표와 표시를 구분한다. 서로 다른 상태를 거대 함수로 합치지 않는다. 캠프의 keyed DOM과 skill-images의 이미지/관찰 캐시는 각자의 수명 안에서 관리한다. [저장 계약](game/docs/CAMPAIGN_CONTINUITY.md)

## 발행과 퇴역

현재 생성물과 열린 클라이언트가 읽는 이전 성공 발행 자산은 다르다. `web/`와 Native의 보호 그래프는 실제 성공 시각 기준 최근 7일 전체와 최소 최신 두 세대를 보존한다. 보존 파일을 현재 로딩 목록에 추가하지 않는다. [발행·만료](game/docs/RELEASE_OPERATION_GUARD.md#열린-클라이언트의-지연-로딩-자산-보존)

구형 Workshop API·Stage View·iframe Playtest·RC 빌드는 퇴역했다. [이전 아키텍처와 구현](https://github.com/sys8994/honro/tree/44424c083cd3664c15bc21e29cffa67f4ff52626)에서 복구할 수 있다. 고유 제작 원천과 이전 저장의 파싱/이행은 유지하며 구판 게임을 현재 트리에서 계속 실행할 의무는 없다.
