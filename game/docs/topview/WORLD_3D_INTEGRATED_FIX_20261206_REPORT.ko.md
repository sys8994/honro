# Full 3D 통합 수정 기술 마감 — 2026-12-06

최신 사용자 검수 개정에 따라 원래37개와추가2개, 총39개 요구를 유지한다. 주관적 미술·조작감·밸런스·실음향·전체장클리어·실기체감은 사용자 플레이 검수이며 AI 미완료 기능으로 계산하지 않는다. 알려진 객관 결함은 고쳐 검증하고, 과거 FAIL/미실행을 PASS로 바꾸지 않는다.

## 현재 통합과 검수 범위

독립 `codex/full3d-fix-20261206`에서 중단원천b0ee001을 보존한 뒤 최신 정리c000935/2074c32를6fa9bae/801aa76으로 통합했다. 공용주checkout의파일/index/삭제·타세션작업은변경하지않았다. master에서퇴역한경로를되살리지않았고 cameraState API도삭제유지했다. 필요한회귀는현행원천과master보존실제7장저장fixture로이행했다.

이번추가구현은UI-01/CAM-04가림,AI-03실시간감시 및생성gzip의동일payload바이트보존뿐이다. **39/39 기술 마감. 기존38개 기능검수 결과를 재사용하고 OPS-01의 공식 build·발행 무결성·master 통합·Pages 배포 및 공개 부팅을 완료했다. 주관적 플레이 검수는 사용자에게 이관한다.** PHY-07정량을기존fixture2조건으로보완했고PHY-13새최적화/고부하matrix는수행하지않았다. 기존216개·물리·저장·실제브라우저증거는유효한불변경로에서재사용한다.

## 39개별 판정

아래PASS는명시한기능범위의판정이며전체기기·전체스테이지를실행했다는뜻이아니다. 발행상태는OPS-01과마지막절에별도로기록한다.

| ID | 구현 완료 여부 / 주요 원천 | 필수 기능 검수 | 남은 객관 결함 | 사용자 플레이 검수 |
| --- | --- | --- | --- | --- |
| BUG-01 | 완료 · `shared/runtime/main.js` · `shared/runtime/rest-journey.js` | PASS(기존증거 재사용+최종영향회귀): 실제 일반02→01→02, 일반·debug10→09→10, offline03 retry/title 5조건 기능 확인. 실패UI 최종2조건 재확인. 저장값 보존. | 확인된수정범위결함없음 | 전체장패배/재도전의플레이경험 |
| BUG-02 | 완료 · `topview/src/hpx-world.mjs` · `topview/src/hpx-body.mjs` | PASS(기존증거 재사용+최종영향회귀): seed1234567 tick14/59 관통 FAIL을 고쳐 회귀 통과. 실제01 교량984입력 중 유효960/초기제약24, skin초과0. | 확인된수정범위결함없음 | 실제지형이동중추가제보 |
| PHY-01 | 완료 · `topview/src/install.mjs` · `topview/src/engine.mjs` | PASS(기존증거 재사용+최종영향회귀): PC8/세로4/가로4 기능 확인. 실제05/08·F5 두 장과 run5 normal01 MOVE→Space 이륙/착지→AIM 발사 관측. | 확인된수정범위결함없음 | 실기키/터치조작감 |
| PHY-02 | 완료 · `topview/src/hpx-parameters.mjs` · `topview/src/hpx-body.mjs` | PASS(기존증거 재사용+최종영향회귀): 4인 목표높이1.38/1.20/1.56/1.26m 회귀, 실제 Space 이륙·착지 관측. | 확인된수정범위결함없음 | 구렁·턱탈출/착지체감 |
| PHY-03 | 완료 · `topview/src/actor-geometry.mjs` · `topview/src/actor-geometry-data.mjs` | PASS(기존증거 재사용+최종영향회귀): 실제32 Death GLB 샘플/모델 원천 회귀. warden822 skinned vertex의 해당 두 평면에서 음수정점0. | 확인된수정범위결함없음 | 여러방향사망의시각품질 |
| PHY-04 | 완료 · `topview/src/hpx-parameters.mjs` · `topview/src/hpx-world.mjs` | PASS(기존증거 재사용+최종영향회귀): 재질별 마찰·한계경사·SI 정지거리·공중사망체 회귀 통과. | 확인된수정범위결함없음 | 접지/넉백밸런스 |
| PHY-05 | 완료 · `topview/src/hpx-parameters.mjs` · `topview/src/hpx-world.mjs` | PASS(기존증거 재사용+최종영향회귀): 가속·제동·반전·경사·waypoint 회귀 통과. requested/achieved receipts 비교. | 확인된수정범위결함없음 | 가속·정지·반전체감 |
| PHY-06 | 완료 · `topview/src/actor-geometry.mjs` · `topview/src/hpx-parameters.mjs` | PASS(기존증거 재사용+최종영향회귀): 실제 profile/identity·질량/스케일·사망 후 물성 회귀 통과. | 확인된수정범위결함없음 | 외형/피격감 |
| PHY-07 | 완료 · `topview/src/hpx-attacks.mjs` · `topview/tests/full3d-combat-fix.test.mjs` | PASS: 기존O04접지수치 재사용, 실제crow39kg/grip1.17 A01/A05 생존/치명에서XYZ Δv=J/m와복귀/낙하/마찰정착 확인. 새2+인접3 회귀PASS. 주관재밸런싱없음. | 확인된수정범위결함없음 | 넉백거리의체감밸런스 |
| PHY-08 | 완료 · `topview/src/hpx-attacks.mjs` · `topview/src/world3d-combat.mjs` | PASS(기존증거 재사용+최종영향회귀): 128active+36분기417hurt/313J, 84compat95hurt/80J의 수식 위반0. direct5계통21회귀·descendant/중간Continue5회귀. 초기NO_HIT3은 보존. | 확인된수정범위결함없음 | 실전타격/넉백체감 |
| PHY-09 | 완료 · `topview/src/hpx-world.mjs` · `topview/src/hpx-body.mjs` | PASS(기존증거 재사용+최종영향회귀): 최종27조합 residual0/busyfalse. 구revision1/누락 저장4조건60tick 복구·중복J/reward0. 집중접촉56회귀 통과. | 없음(현행bootstrap 접촉10/10 PASS) | 전투템포/정상플레이경험 |
| PHY-10 | 완료 · `topview/assets/characters3d/manifest.json` · `topview/src/actor-geometry-data.mjs` | PASS(기존증거 재사용+최종영향회귀): 모델/alias coverage·실제 GLB/hull/소켓·하체/발/차폐 회귀 통과. | 확인된수정범위결함없음 | 모델/하체공격체감 |
| PHY-11 | 완료 · `topview/src/character-motion.mjs` · `topview/src/world3d-actors.mjs` | PASS(기존증거 재사용+최종영향회귀): 15/30/60Hz·culling·midjump Continue 6조건91tick/5receipt·실제 GLB TRS/소켓 exact parity. | 확인된수정범위결함없음 | 모션/실음향몰입 |
| PHY-12 | 완료 · `game/engine/build.mjs` · `game/src/guide.css` | PASS(기존증거 재사용+최종영향회귀): 공식 build·current/previousFiles/보호1714파일 길이/SHA一致, 최신 literal graph145파일 존재. | 확인된수정범위결함없음 | 일반플레이경험 |
| PHY-13 | 완료 · `topview/src/hpx-world.mjs` · `topview/src/cte/movement.mjs` | PASS(기존근거재사용): 고정08 rev2 물리P95 .602~.946ms. HPX관련5원천SHA동일. 최신공통엔진/AI는기능회귀로확인하며새합본timing이라고보고하지않음. 추가최적화없음. | 확인된수정범위결함없음 | 실기체감성능 |
| AI-01 | 완료 · `topview/src/engine.mjs` · `topview/src/world3d-combat.mjs` | PASS(기존증거 재사용+최종영향회귀): 실제74행동/12기본종/14identity. 가까운 조건p95 8.3→4.5sim초, 먼 조건10.067→11.3sim초 악화도 기록. 37종 검수로 부풀리지 않음. | 확인된수정범위결함없음 | 접근/걷기/공격선택체감 |
| AI-02 | 완료 · `shared/engine/src/movementBudget.mjs` · `shared/engine/src/movementBudget.d.mts` | PASS(기존증거 재사용+최종영향회귀): frozen 실제core+신adapter 새전투/Continue3조건·증원 확인. actual 이동비용 감소 관측. | 확인된수정범위결함없음 | 이동거리밸런스 |
| CAM-01 | 완료 · `topview/src/tactical-camera.mjs` · `topview/src/world3d-view.mjs` | PASS(기존증거 재사용+최종영향회귀): 실제03 clear/partial/full PNG 직접 열람, HP픽셀96/96/0. 별도quiet ray batch P95 .610~5.580ms. | 확인된수정범위결함없음 | 체력바가독성체감 |
| CAM-02 | 완료 · `topview/src/tactical-camera.mjs` · `topview/src/world3d-view.mjs` | PASS(기존증거 재사용+최종영향회귀): −30/0/40/60/80도×3viewport 15PNG 직접 열람. pitch31/13/−11/−23/−35도. | 확인된수정범위결함없음 | 포격조작감 |
| CAM-03 | 완료 · `topview/src/tactical-camera.mjs` · `topview/src/perspective.mjs` | PASS(기존증거 재사용+최종영향회귀): run4 eyeJump56.898m/guide해제후1.996593m FAIL→수정후run5 eye/target약1.4e−13m, viewport/FOV/zoom/aspect차0, 실제head .025846px. | 확인된수정범위결함없음 | 가까운구도/수동줌/연출 |
| UI-01 | 완료 · `topview/panel-art.css` · `topview/typography.css` | PASS: 대표960PC 실제CSS/원present A/B에서card y128~206→60~138, 실제head203.995 가림해소. font/lineheight 동일·닫기1/전달0·JS오류0. | 확인된수정범위결함없음 | 대사가독성과몰입 |
| UI-02 | 완료 · `topview/maintenance.css` · `topview/src/ui-shell.mjs` | PASS(기존증거 재사용+최종영향회귀): 4인×84선택×3viewport=252변경, 위치drift0px/innerborder0. 실제3화면 직접 열람. | 확인된수정범위결함없음 | 실기선택편의 |
| UI-03 | 완료 · `game/src/presentation.css` · `game/src/guide.css` | PASS(기존증거 재사용+최종영향회귀): 실제03 3화면 직접 열람. active311tuple/14speaker 분류, 역사19원문/무초상 shell 보존. | 확인된수정범위결함없음 | 서사연출선호 |
| REST-01 | 완료 · `topview/editable/cte/act1-03/final.hmap.json` · `topview/editable/cte/act1-04/final.hmap.json` | PASS(기존증거 재사용+최종영향회귀): battle 정점 변화0·09/10 동형. 실제7camp×3viewport 21PNG 직접 열람, 명백한 blank/exploded 없음. | 확인된수정범위결함없음 | 자연지형미술 |
| REST-02 | 완료 · `topview/src/rest-layout.mjs` · `topview/src/ui2-rest.mjs` | PASS(기존증거 재사용+최종영향회귀): 21조건 전체body/이름/talk/소품 교차0·최소12px,171trial/실제기능63. 원168/171+3timeout FAIL과 같은Source 단독재확인28/28 분리 보존. | 확인된수정범위결함없음 | 공간구성/분위기 |
| REST-03 | 완료 · `shared/runtime/rest-journey.js` · `shared/runtime/main.js` | PASS(기존증거 재사용+최종영향회귀): 실제03 모달/취소/같은저장 재개,02·10 실패 재출발, offline retry/title·성장/장착/원장 보존. owning휴식14/14·전환15/15. | 확인된수정범위결함없음 | 출정플레이경험 |
| REST-04 | 완료 · `shared/data/narrative-current.json` · `shared/runtime/story.js` | PASS: run5 실제01 렌즈eye/target약1.4e−13m·viewport/zoom/FOV/aspect차0·modelhead차.025846px 및MOVE/Space/AIM기능 관측. liveEntry4회귀 현행native원천으로이행PASS. | 확인된수정범위결함없음 | 연속컷씬/기립/밤/음향의감각수락 |
| SK-01 | 완료 · `topview/src/world3d-combat.mjs` · `shared/engine/src/world.ts` | PASS(기존증거 재사용+최종영향회귀): actual stag0→90(rank1)/253(rank8). native UI child10·HP130손실/J4·preview해제 관측. | 확인된수정범위결함없음 | 실전밸런스 |
| SK-02 | 완료 · `shared/engine/src/eaterMechanics.ts` · `shared/engine/src/skillRedesignData.ts` | PASS(기존증거 재사용+최종영향회귀): 경계/벽/보스/HP전달 회귀. 실제UI power.2561513에2포획/R258legacy. 처음power1 두 miss 보존. 피해/J0 명시 유지. | 확인된수정범위결함없음 | 먹귀프레이밍/체감범위 |
| SK-03 | 완료 · `topview/src/flight.mjs` · `topview/src/world3d-combat.mjs` | PASS(기존증거 재사용+최종영향회귀): 64active 중56각도형 min/default/max168실제launch, 비각도8 의미 명시. 실제UI 대표사격 관측. | 확인된수정범위결함없음 | 고저차조준조작감 |
| SK-04 | 완료 · `topview/src/hpx-parameters.mjs` · `topview/src/hpx-world.mjs` | PASS(기존증거 재사용+최종영향회귀): 정상 종료/취소/사망 물성복원·돌격 회귀 통과. | 확인된수정범위결함없음 | 돌격/제동체감 |
| SK-05 | 완료 · `topview/src/world3d-skill-geometry.mjs` · `topview/src/world3d-overlay.mjs` | PASS(기존증거 재사용+최종영향회귀): M04/M05/M09/O16/M11·진목 범위/lifecycle 회귀와 native대표 UI preview해제 관측. | 확인된수정범위결함없음 | 예고/VFX가독성 |
| SK-06 | 완료 · `shared/engine/src/mageGeometry.ts` · `shared/engine/src/skillMechanics.ts` | PASS(기존증거 재사용+최종영향회귀): 실제UI N1 흰곡선/직선·HP130손실/J0·preview해제. 실제App 구저장 cancel exact/confirm 성장·장착·완료·원장 보존, 저장7/7. | 확인된수정범위결함없음 | 반사/음향연출 |
| SK-07 | 완료 · `shared/engine/src/totemBehavior.ts` · `shared/engine/src/skillMechanics.ts` | PASS(기존증거 재사용+최종영향회귀): 40경지 효과·축지·만료/저장 수식/이행 회귀 통과. | 확인된수정범위결함없음 | 진목효용밸런스 |
| SK-08 | 완료 · `topview/src/actor-geometry.mjs` · `topview/src/character-motion.mjs` | PASS(기존증거 재사용+최종영향회귀): 전향 후 원모델/물성·새저장/Continue·시체 회귀 통과. | 확인된수정범위결함없음 | 전향/시체화면품질 |
| SK-09 | 완료 · `topview/src/hpx-world.mjs` · `topview/src/world3d-vfx-lodged.mjs` | PASS(기존증거 재사용+최종영향회귀): 실제 부착·잔부·시체·화살 공존·Continue 회귀 통과. 기존동작 확인 항목. | 확인된수정범위결함없음 | 종이/시체시각품질 |
| OPS-01 | 구현 완료 · `topview/build.mjs` · `game/engine/build.mjs` | 통합2074c32 포함. 공식build/TypeScript/발행9회귀PASS. 활성파일엄격해시·과거2주소실제바이트보존, master0f737875/Pages47592761920·공개검수47592763048 PASS(117경로사전/사후동일·정상타이틀부팅). 공용checkout·index·타세션프로세스수정없음. | 없음(확인된2과거주소는명시적호환기록으로정합) | 배포후전체진행/클리어경험 |
| CAM-04 | 완료 · `topview/src/tactical-camera.mjs` · `topview/src/world3d-overlay.mjs` | PASS: 링/턴센터의기존PC·가로·세로 증거 재사용. 실제barkrect를화살표cover에포함·등장/숨김cache갱신. arrowbox145.5~178.5와card60~138 비중첩. camera11+viewport4 PASS. | 확인된수정범위결함없음 | 표식의강조정도 |
| AI-03 | 완료 · `topview/src/engine.mjs` · `shared/runtime/main.js` | PASS: 기존suite26/26. 전경실시간/시뮬5초중먼저감지·pause/owner경계·실제진행interval중복청구방지. 유효사면drift→review→실제다음actor, 정상긴낙하/committed공격/volley·receipt/저장보존. | 확인된수정범위결함없음 | 실전AI턴템포 |

## 핵심 근거와 한계

- UI가림: `camera-ui-resume-after-merge.md/json`. 대표DOM1조건의before/after2PNG를직접열람했다. 실제3D/전체오프닝/기기matrix/영상은추가실행하지않았다. 첫fixture override오류는원FAIL로그로보존했다.
- AI: `ai-wall-after.log`26/26. 5초는AI무진행intent종료요청이며정상물리review를삭제해5초내다음턴을강제하지않는다. 전경의첫eligible rAF에서관찰한다. 의도적으로solid안에묻은INVALID_INITIAL_POSE를정상제품FAIL로확대하거나새solver를만들지않았다.
- PHY07: `phy07-airborne-arrow-quantitative-summary.json`. power.6 실제crow39kg의A01/A05 |J|107.952659/219.926400N·s, |Δv|2.768017/5.639138m/s. 생존/치명수평peak .227402/1.532710m와.490025/4.600588m. 모든8형전수실피격이나주관밸런스PASS는아니다.
- PHY13: `performance-08-slope-rev2-summary.json`의기존측정과5원천SHA동일성을재사용한다. 현재합본renderer/frame/heap새측정을했다고보고하지않는다.
- 저장: 기존실제02/10실패복귀·offline03 retry/title·05/08/F5·growth/gear/ledger보존증거를재사용한다. 현재save7/7과story4/4는삭제legacyApp하네스를복원하지않고현재install/Story/native엔진을실행했다.
- 관찰사항: 과거02첫진입의소나무가림은지속기술결함으로확정하지못했고먹귀일부프레임밖장면도있다. 이번에전체플레이를반복하지않았으며구도·연출체감의사용자확인사항으로남긴다. 리깅/모델매칭·접촉·기능의명백한결함과구분한다.
- 원문SHA `480712aa182161192f6d755cb9c7de5fb754f97b4e593922284056b0361edd9d`. [중간점검](WORLD_3D_INTEGRATED_FIX_20261206_INTERIM_AUDIT.ko.md)은중단당시판정으로보존하며새검수정책이과거결과를소급PASS로바꾸지않는다. 상세원천/실행/원FAIL은 `_local/reports/full3d-fix-20261206/`의WORKLOG와담당장부/원시로그에보존한다.

## 이전 발행 차단 기록 (3d6d8f69 당시)

이 절은 차단 당시의 원기록이며 현재 상태는 마지막 최종 발행 확인을 따른다. 당시 FAIL을 소급 변경하지 않는다.

AGENTS,현행장제작/교전수락/배포SOP,캐릭터/MAP-REST/V4/UI3B/HPX/AI정본을최소개정했다. Pages workflow는매push오프닝/전체출정/모바일/preview/장비를반복하던기본gate를공개바이트attestation+기존runner의`--boot-only` 정상타이틀부팅으로축소했다. 전체시나리오용기존도구는필요할때선택하며실행사실을꾸미지않는다.

최종 기능검수는23파일 일괄에서216개 실제시험PASS/실행전오류1파일이었다. 삭제된game/tests/helpers의존을현재core/world registry/공식08 packet으로이행하고그파일만10/10 PASS를확인했다. 기존실제접촉/경사/구저장본문은유지했으며최종고유226조건범위를충족했다. 새생성writer2회귀PASS,TypeScript exit0,관련JS/Python구문과diffcheck PASS다. 전체회귀를중복실행하지않았다. 로그는 `integrated-technical-final.log`, `hpx-death-contact-current-bootstrap.log`, `write-generated-final.log`, `typecheck-technical-final.log`다.

공식build는두번실행했다. 처음에는DSS gzip이동일한payload를다른압축바이트로생성해보호검사가실패했다. 실제압축해제바이트동등을확인해원바이트를유지하고 `writeGenerated`에동일JSON gzip의기존바이트보존을구현했다. 그회귀2개는통과했고다음build에서gzip충돌은해소됐다. 원FAIL을지우거나PASS로바꾸지않는다.

다음공식build의발행보존단계는 **최신origin/master2074c32에도동일하게존재하는현재활성자산**의기록불일치에서실패했다. 기존Pages배포47587403076/2074c32의success도조회했으나그사실이콘텐츠주소/보존기록의정합을대신하지않는다.

| 최신master 활성자산 | 보존기록의크기/해시접두 | 실제크기/해시접두 |
| --- | --- | --- |
| `topview/generated/act1-camp.d94a34441d26eb95.mjs` | 66808B / d94a34441d26eb95 | 66762B / a4780d7b41313789 |
| `topview/generated/native-main.44f12a1e0251852a.mjs` | 117519B / 44f12a1e0251852a | 116216B / d39c0091c3b5abbc |

두파일의현재바이트는우리작업에서변경한것이아니며최신master와exact일치한다. `Expired native path changed`가실제오류다. 보호검사를비활성화하거나타세션자산을옛바이트로덮어쓰거나삭제하지않았다. 성공발행등록도filename/contenthash검증을하므로잘못된기록을억지로등록하지않았다. 정확한행정대조는 `release-blocking-assets.json`,원build실패는 `build-technical-final.log`/`build-technical-final-retry.log`에있다.

**통합 조건:** 정리/발행 담당이두기존발행자산의원천·파일명·실제바이트·보존기록을기존열린클라이언트보호와함께정합시켜야한다. 그결과를독립worktree에통합한뒤공식build/보존검사와최신판부팅을다시확인하면된다. 이목적으로전체기예/전체장플레이를재실행하지않는다. 이작업은master에push하지않고작업브랜치로보존한다. 배포후최신판확인은아직실행하지않았으며기존운영판성공과우리후보의발행을혼동하지않는다.

로컬후보 타이틀boot-only는PASS(exit0), screen=title/consoleErrors0/pageErrors0/lastError없음/crash없음을확인했다. 실제전체오프닝/출정·영상·기기matrix는실행하지않았다. 첫boot-only검사는존재하지않는newGame selector를넣은검수오류로timeout이었다. 정식title-markup의현재첫메뉴버튼을읽도록교정해한번재확인했고원실패/Source는보존했다. 이것은공개판부팅PASS가아니다.

## 최종 정합·발행 (최신 사용자 지시)

기준은 정리 master2074c322와 기능 최종판3d6d8f69이며 착수 시 origin/master도2074c322로 확인했다. 기존 게임/모션/입력/저장 기능은3d6d8f69를계승한다. 이후발견한Pages배포경계의engine.mjs import1곳을수정했으며이동력함수본문은동일원천에서생성해기능을바꾸지않았다. 기존 고유226조건을 재실행하지 않고 이 범위의 유효 증거를 재사용한다. 이전 차단/FAIL은 위 당시 기록으로 유지하며 아래 해소 근거와 구분한다.

P0 이력: d94a 주소는1c1ca2b7,44f1 주소는0cd064b5에서 이미 이름과다른바이트로기록됐다. 주소 도입 이후 정리commit29개의 Pages 이력을 조회해 성공 발행은c000935(47585941389),c696f12(47586890905),2074c32(47587403076) 세건임을 확인했다. 각 deploy job은해당pages_build_version과Reported success를제공하며세Git source의두파일바이트는exact동일했다. 공개검수47587403905의88경로사전/사후대조는c696f12/2074c32와matched였다. 해당전체검수는failure이며그실패를PASS로바꾸지않았다.

정상 콘텐츠 주소로의 새 출력은공식builder가이미생성한 `act1-camp.5ea858b48baec9db.mjs`/`native-main.79078fc8b5759416.mjs`를사용한다. 현재/과거 boot.mjs는이두역할을native.modules에서시작필수목록으로한번씩읽는다. 기존불일치두URL은실제공개바이트그대로보존하고 `files[].addressing=native-address-mutation-20261206`으로정상주소와구분했다. 기존CLI `--history`로입증된3사실을등록했으며동일graph중복제거후최신2074사실을보존한다. 고정2경로·정확바이트/출처/시각/근거만허용하고활성·미래발행에는예외가없다. 기존7일/최신2선택·변조실패·전체계획검증후삭제를유지한다. 임의기록수정/검사비활성화/옛생성파일덮어쓰기나정리소스복원은없다.

공식 `npm run build` exit0: native 보호43graph/139파일·복원0·만료0. 활성그래프의모든콘텐츠주소와보호파일의실제길이/SHA를기존도구에서대조했다. TypeScript exit0, native/web retention 및생성writer9시험PASS/skip0. 새음수회귀는미입증source/time/evidence·다른경로/바이트·활성불일치·호환파일변조를거부하고실패시manifest무변경,반복멱등성과기존만료를검증한다. 로그: `final-reconcile-build-public-deps.log`, `final-reconcile-typecheck.log`, `final-reconcile-retention-tests-v2.log`, `final-reconcile-web-test-v3.log`.

P1 계승 확인에서현행기능누락은없었다. skillVisuals.ts의퇴역Canvas guide API는제거상태를유지하며현행예고는world3d-overlay→flight→world3d-projectiles가소유한다. 현재쓰는drawAimDirection/drawInkGeometry/guideStroke는보존했다. 삭제app-regression-helpers는되살리지않고Story4의실제native엔진·Story/Barks/Objectives/Framing fixture와save7의현재install/보존7장저장DATA로계승했다. campaign-transition/rest-hub의옛15/14조건은정리전역사근거이며현재main/rest-journey의중복가드·practice/일반/debug분리·확인/재개소유권,현재save/Story/rest-view-owner/실제02·10복구·offline근거를재사용한다. dialogue-speaker의character/guide/narration/document분류는현재Story 공통shell·portrait와기존311tuple/14speaker근거로계승했다. 새native검사가옛모든다막App조합과동일하다고주장하지않는다. rest-destination-recovery의rest/출발목적지분리도현재소유자와실제복구근거가있다. 삭제된5test나구형App/카메라/Canvas/MAP3·HTE실행경로를복원하지않았다. 기준부터남아있던CTE·HTE·7장주민격리차이는이번신규회귀로계산하거나수정범위를확대하지않았다.

기술/사용자검수분리의AGENTS·제작/교전/배포정본개정은유지한다. 정식Pages뒤현재판byte대조와타이틀boot-only만실행하며전체장/전기기·영상/음향검수를반복하지않는다. 발행SHA·CI·부팅실제결과는아래에기록했다.

발행검토중두개의국소의존성검사도보완했다. 역사graph cache는manifest/index가같아도sourceSha별로의존blob을읽도록했다. 격리Git회귀에서동일manifest의다른commit이chunk를변조한경우등록을거부하고원manifest를보존한다. web 교차graph는core번들의내부CJS require("./movementBudget.mjs")를외부URL로오인하던부분만구분했다. 실제relative자산및web경로보존은유지하며합성파일을만들지않았다. native/web의최종graph검사에서도추가해시불일치는없었다.

배포파일경계점검에서engine.mjs가Pages제외shared/의공통이동력ESM을직접import하던1곳을발견했다. topview/build가동일공통원천을공개 `topview/src/movement-budget.mjs`로생성하고adapter는이경로를읽도록수정했다. 함수/상수중복저작이아니며shared원천은유지한다. 현재공개모듈본문의원천exact일치/배포경로·일반예산·구저장이행·실제frozen core의3회Continue만집중검사했다(`final-reconcile-movement-deps-tests.log`). 기존226전체를다시돌리지않았다. 공개byte검수에도새모듈과보호된두과거주소를포함했다.

## 최종 발행 확인 · OPS-01 종료

실행판 commit은 **0f7378754081aadeda5ca896eb3ab728956b554f**다. 최신origin/master2074c32와작업브랜치3d6d8f69를계승한독립worktree에서공식builder/타입검사·필요한발행/의존회귀를통과한뒤feature와master에일반nonforce push했다. 공용checkout의파일/index/타세션프로세스는수정하지않았다.

- [Pages build/deploy47592761920](https://github.com/sys8994/honro/actions/runs/47592761920/job/145903089917): build/deploy 모두success.
- [공개검수47592763048](https://github.com/sys8994/honro/actions/runs/47592763048/job/145902696486): success. 2026-12-06T01:24:40.536Z 사전/01:25:05.559Z 사후에 checkout/deployed_sha 모두0f737875, deployment8318796297, **117경로 matched**. 현재정식파일·새공개이동력모듈과보호된두과거불일치주소를포함한다.
- 정상주소의 `--boot-only`는타이틀준비·입력가능버튼·페이지/콘솔/앱오류없음을확인했고success. 전체오프닝/전투/기기matrix/영상/음향을다시실행하지않았다. 퇴역실행URL의404도success.
- 새공식build는정상콘텐츠주소의활성그래프23파일과보호43graph/139파일을검증했다. 현행기능226근거재사용,발행관련9시험·이동력공개경로/현재예산/구저장/frozen-core Continue4조건PASS,TypeScript exit0. 세이브/기예·물리공식을추가변경하지않았다.

현재 39개 모두 구현 및 요구된 기술 수락이 완료됐으며 확인된 수정 범위의 객관 결함은 없다. 재미·밸런스·조작감·미술/공간·카메라/연출·실음향·전체진행·실기체감은표의사용자플레이검수로남긴다. 이전CTE/HTE/7장주민격리baseline차이는이번신규회귀나39개미완료로다시세지않았다.

이 결과를 기록하는 후속 문서 커밋은 실행판0f737875와 공개 게임 파일이 동일하다. 중간점검/과거 실패와 원시 증거는 보존한다. 기존독립worktree와작업브랜치를유지하며이후정상릴리스에서도현재CLI의7일/최신2 보존규칙을계속적용한다.
