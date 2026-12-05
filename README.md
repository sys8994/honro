# HONRO · Full 3D

[정식 게임](https://sys8994.github.io/honro/) · [개발 정본](game/docs/INDEX.md) · [개발 지침](AGENTS.md)

현재 정식 캠페인은 1막 열 장이다. **길을 열다**에서 오프닝과 주막을 거쳐 출정한다. 일반·디버그는 같은 지도와 게임 규칙을 사용하며 저장을 격리한다. 후속 2~6막의 서사·기예·지도·원화는 [유효한 후속 기획](game/docs/INDEX.md#유효한-후속-기획)과 제작 원천으로 보존한다.

## 로컬 실행과 제작

Node.js와 Python을 준비하고 저장소 루트에서 실행한다. PowerShell에서는 `npm.cmd`를 사용할 수 있다.

```sh
npm ci --ignore-scripts
npm --prefix game ci
npm run build
python -m http.server 8000
```

게임은 `http://localhost:8000/`, CTE 맵에디터는 `http://localhost:8000/topview/editor/`에서 연다. 지도 원천은 `topview/editable/cte/act1-*/final.hmap.json`과 `campaign.json`이다. 에디터의 JSON 저장·공통 컴파일·F5 Playtest는 [지도 저작 SOP](game/docs/topview/WORLD_3D_MAP_DRAFT_SOP.ko.md)를 따른다. 캐릭터와 모션 원천은 [캐릭터 SOP](game/docs/topview/WORLD_3D_CHARACTER_SOP.ko.md)에서 찾는다.

게임 소스는 `topview/src/`, `shared/engine/src/`, `shared/runtime/`, `shared/map/`, 설정·스타일은 `game/config/`, `game/src/`에 있다. 생성된 HTML과 해시 번들은 `topview/build.mjs`로 갱신한다. 기존 `web/`에는 현행 어댑터·데이터·미술·음향과 열린 클라이언트가 사용하는 성공 발행 자산이 있다. [발행 보존 절차](game/docs/RELEASE_OPERATION_GUARD.md#열린-클라이언트의-지연-로딩-자산-보존) 없이 삭제하지 않는다.

## 검증과 발행

변경 범위에 맞는 `topview/tests/` 검사와 실제 정식 진입을 확인한다. 엔진 타입 검사는 `npm run typecheck`, 전체 현행 검사 선택 실행은 `npm run test:full3d`다. 실패를 숨기기 위해 수락 기준을 낮추지 않는다. 실제 GPU·모바일 기기·음향 출력의 검증과 소프트웨어 브라우저의 자동 검증은 구별한다.

최신 원격과 병행 작업을 확인하고 일반 Git 커밋으로 master에 반영한다. 기존 GitHub Pages의 배포 성공과 공개 주소의 실제 바이트·동작을 확인한다. [배포·정리 SOP](game/docs/RELEASE_OPERATION_GUARD.md)와 [정리 결과](game/docs/REPO_HYGIENE_20261205.md)에 구체적인 확인 범위가 있다. 임시 증거는 `_local/` 또는 Actions artifact에 두고 목적을 달성한 중간 출력은 제거한다.

구형 횡스크롤·평면 탑뷰·HTE·Workshop 및 격리 파일럿의 실행 경로는 폐기했다. [퇴역 이전 트리](https://github.com/sys8994/honro/tree/44424c083cd3664c15bc21e29cffa67f4ff52626)에서 당시 소스와 보고서를 복구할 수 있다. 구판을 실행하는 것은 현재 개발·검수의 전제가 아니다.

## 음악과 라이선스

[배경음 목록·막별 재생](assets/bgm/README.md) · [음악 청취](tools/bgm-title-review.html) · [효과음 출처·가공·라이선스](shared/assets/sfx/weapons-v3/SOURCES.txt) · [설오 활 소리 출처](shared/assets/sfx/bowstring-v4/manifest.json)

화살 명중음은 Will Leamon의 **Fleshy Fight Sounds**, OGA-BY 3.0 파생본이다. 설오 활 소리는 saturdaysoundguy의 **Longbow Release 1**, CC0 파생본이다. 세부 가공과 권리는 각 원천 고지를 유지한다.
