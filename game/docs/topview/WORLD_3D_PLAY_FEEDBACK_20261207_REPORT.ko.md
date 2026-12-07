# 2026-12-07 플레이 제보 후속 수정

기준은 `35e1bad6f967a785db15d2ddd804e04048985612`다. 기존 39개 수정과 12월 6일 후속 수정은 유지한다. 기존 독립 worktree/`codex/full3d-fix-20261206`에서 작업했고 공용 checkout은 변경하지 않았다. 병행 master의 최신 얼굴·생태·접지 마찰 변경을 먼저 계승했다. 이번 작업은 아래 9개 제보의 구현과 영향 검사이며, 기존 39개를 재구현하거나 전수 재검수한 기록이 아니다.

## 항목별 결과

| 요청 | 실제 구현 | 필수 기술 확인 | 사용자 플레이 확인 |
| --- | --- | --- | --- |
| extension 미니맵 제외 | `minimap-frame.mjs`, `install.mjs`: CTE `playBounds`만 래스터/표식/시야/클릭 좌표에 사용. 바깥 배우·목표 표식 제외 | 실제 1장 패킷 크롭 치수·좌표 왕복 통과. 실제 화면 확인 | 미니맵 가독성 |
| HUD 버튼 동시 등장 | `ui-shell.mjs`, `panel-art.css`: 전체 컨트롤 등록·첫 HUD 갱신 뒤 패널 전체를 0.5초 이동. 준비 전 패널 숨김 | 실제 주막→출정→전투에서 0/250/500ms의 6개 컨트롤 존재·표시 및 패널과 동일 변위 확인. page error 없음 | 전환의 감각적 완성도 |
| 설오 손 검수·수정 | `seolo-hands.mjs`, `seolo-archery.mjs`, `cutscene-poses.mjs`: 과접힌 손가락과 손목 완화, bind pose 기반 활손 그립, 기존 역순 복구. 실제 자세에서 발사 소켓 재표본화 | 실제 GLB의 조준 -60~80° 관절/접점/복구, Low Ready·착석·발 접점, 예측/실발사 일치 통과. 아래 대표 시각 검수 참조 | 손 실루엣의 미술적 자연스러움, 동작 전체의 감각적 수락 |
| 대화 시선 | `ui2-rest.mjs`: 실제 대화 참여자/화자에 따라 상대 머리를 주시. 설오는 몸통·목·머리에 분산, 진입/복귀 완화 | 실제 주막 대사 중 주시 방향·상대 방향 내적 0.99993. 착석 손목 편차 좌18.30°/우35.00°. 화면 직접 확인 | 시선·몸짓의 연기 품질 |
| 포격 시점 | `world3d-view.mjs`, `tactical-camera.mjs`: 고도각과 무관한 arm 길이/50° FOV, 구면 궤도와 부드러운 pitch 제한. 실제 줌에 따라 지면 여유 보호 | 양 어깨, arm 3/4.25/6/8m, 고도각 -60~80° 전 범위 거리·FOV·연속성·지면 여유 검사. 기존 가로/세로 프레이밍 검사 통과 | 카메라·조작감 |
| 몬스터 비공격/이동 | `shared/engine/src/engine.ts`, `topview/src/engine.mjs`: 선택한 대상을 발동까지 유지, 즉시 닿는 적 우선, 실제 타격 가능 시 경로 종료, 무관한 배우 접지로 준비 공격 취소하지 않음 | 실제 엔진 재현 전 피해0→수정 후 선택 대상95 피해. 실제 CTE 지형의 0.85/1.3/3m 거리에서 접근·준비·물기 후 각각26 피해. AI 집중32개 통과 | 다양한 교전의 자연스러움·밸런스 |
| 격퇴시 충격량 +30% | `hpx-attacks.mjs`, `skillRedesignData.ts`: A05 질량 계수20.88→27.144, 설명2.6배. 과거 적 기예 LA05 유지 | 실제 벡터 충격량 XYZ 각각1.3배. 기존 실제 발사 속도별 검사 기대값을 요청된 새 수치로 갱신하고 재검사 | 넉백의 체감 강도 |
| 물소리 | 실제 물 루프 원천 `title-naru/final.hmap.json`: river gain0.09→0.04(약 -7dB). DSS 재빌드 | 저작 원천/생성 패킷 반영. canopy0.045 및 다른 효과음·BGM 게인 유지 | 실제 청취 볼륨. 이번 변경은 현재 물 루프 소비자인 나루 장면의 믹스에 적용 |
| 도착 원/판정 확대 | `arrival-radius.mjs`, `install.mjs`, `world3d-overlay.mjs`, `act2.js`, `act3-objectives.js`, `act5.js`: 기본 최소240 또는 기존 반경1.5배. 도착 목표 원에 해당 반경 전달 | 실제 1장 지형에서 기존120 바깥의 1.7m 지지면 접근 수락, 공중0.5m 거부, 확대 반경 바깥 거부. 기존 층/지면/차폐/합류 조건 유지 | 원의 크기·도착 편의성 |

## 손과 궁술의 증거 범위

GLB·blend·얼굴·체형·스킨 가중치·본 길이는 수정하지 않았다. 이전 Hold의 손목 편차 약47°/65°, 일부 PIP 접힘128~162°를 실제 본에서 재현했다. 보정 후 접점 IK와 소켓을 함께 갱신했다. 활손 손가락 회전은 같은 손바닥 힌지를 공유하며, 복구 검사는 수정한 본의 position/quaternion/scale 성분이 원본으로 정확히 돌아오는지 확인한다.

공개 손 자료는 [MakeHuman basemesh](https://raw.githubusercontent.com/makehumancommunity/makehuman/master/makehuman/data/3dobjs/base.obj)를 실제 내려받아 Blender 4.3.2로 손바닥/손등을 렌더하고 대조했다. [공식 라이선스 설명](https://static.makehumancommunity.org/makehuman/faq/are_makehuman_files_free.html)을 확인했다. 파일 SHA-256은 `8e761e6624b8f54536409135d1636da63b32486a90d4897f84e121d144f6fb4c`다. 게임 메시 교체나 궁술 모션의 권위 자료로 사용하지 않았다.

실제 Hold/Walk 샘플의 25°·80°·저각 조준, Low Ready, 반대편 당김손/활손을 렌더했다. 최종 프레임과 MakeHuman 손은 독립 검토자도 직접 열람했다. 명백한 역관절·손/팔 분리·활손과 손잡이 사이 틈을 발견하지 못했다. 다만 당김손의 세밀한 훅/잠금과 옷에 가린 Low Ready 반대손은 이미지로 확정하지 않았다. 수치 접점 검사는 통과했으며, 정지 프레임 결과를 정상속도 전체 모션 합격으로 보고하지 않는다. 메시의 각진 세부 형상과 연기/미술의 최종 수락은 사용자 플레이 영역이다.

## 검사와 보존

- 기능·AI·궁술 집중 검사 52개 통과. 후속 카메라 확대 줌 검사와 실제 도착 지지면 검사는 변경된 범위만 다시 실행했다.
- 기존 카메라 검사8개 통과. 저장·기예·실발사·접촉 물리 관련45개 중44개가 최초 통과했고, 1개는 요청 전 A05 충격량을 기대하던 검사였다. 해당 기대값을 새30% 증가 수치로 고친 뒤 재검사했다. 이를 물리 회귀나 최초부터 전부 통과한 기록으로 바꾸지 않는다.
- 최종 공식 `npm run build`와 TypeScript 통과. 생성물 이후 발사/충격량 관련23개 재검사도 전부 통과했다. 빌드는43개 native 발행 그래프/143개 보호 파일의 무결성을 확인했다. 과거 CTE/HTE 및 광범위 AI 기준 실패를 이번 작업으로 해결했다고 주장하지 않는다.
- 기존 5초 의사결정 감시와 실제 낙하/비행/충격량을 보존했다. 저장 스키마는 추가하지 않았으며 이전 `aiAim.targetId`는 읽기 호환만 유지한다.
- 원시 프레임·JSON·로그·공개 참고 OBJ는 `_local/play-feedback-20261207/`에만 두고 Git에는 넣지 않는다. 잘못된 클립 선택/중간 그립 후보의 이미지는 최종 증거에서 제외했다. 최종 손 이미지는 `verified-*`, `contact-*`다.
- 기술 검수/사용자 플레이 분리, 열린 클라이언트의 발행 자산 해시/7일·최신2개 보존, 공용 checkout 보호를 유지한다. 실제 성공 master35e1bad6의 Pages 근거를 등록한 뒤 빌드했다. 미발행 후보를 성공 발행으로 등록하지 않았다.

## 발행

이 보고서와 변경 소스를 포함한 master 커밋을 기존 GitHub Pages로 발행한다. 최종 판본은 해당 커밋의 [Pages 실행](https://github.com/sys8994/honro/actions/workflows/pages/pages-build-deployment)과 [공개 byte·정상 부팅 검사](https://github.com/sys8994/honro/actions/workflows/topview-public.yml)로 식별하며, 완료 응답에 실제 성공 결과를 기록한다. 배포 성공을 전체 장 클리어·실기 성능·실음향 검수로 확대하지 않는다.

정식 게임: https://sys8994.github.io/honro/

맵에디터: https://sys8994.github.io/honro/topview/editor/ (게임의 설정 → 기록·관리 → 검수 모드 → 맵에디터 열기에서도 진입)

## 재제보 6건의 재현·수정 (2026-12-07)

앞선 HUD 검사는 실제 HUD 내부의 버튼 동기화까지만 확인해, 그 이전에 노출되는 휴식터 배경을 놓쳤다. 미니맵의 crop 검사도 실제 지형 래스터의 좌표 불일치를 놓쳤다. 출정은 일반 대화와 다른 시선 분기였고, 앞선 두 배우 AI 입력은 전체 1장 산비탈의 정체를 재현하지 못했다. 위의 과거 결과를 이 결함들까지 검수한 기록으로 확대하지 않는다.

이번에는 `e6c1f4a2`의 일반 native 1장 전투를 재현 입력으로 확보했다. 병행 master의 GT 그룹 행동과 배우별 완료 소유권(`3b249f68`), 후속 HLS 승인 기획(`4ff9ce56`, 미구현 계획)을 통합·보존했다. 공용 checkout은 변경하지 않았다.

| 재제보 | 확인한 원인과 실제 변경 | 최종 기술·화면 확인 |
| --- | --- | --- |
| HUD 전에 빈 녹색 상자 | `ui2-rest.mjs`가 HUD 등장 전에 3D canvas를 줄여 휴식터 바탕을 노출했다. 실제 canvas는 전체 화면을 유지하고 `field-viewport.mjs`의 가상 영역·투영 변환으로 native 배우의 화면 좌표를 보존한다. 기존 실제 HUD의 버튼 동시 0.5초 진입은 유지 | 마지막 출정 frame의 canvas 640×480, 빈 바탕 없음. 실제 HUD 애니메이션125ms 지점에서 버튼을 포함한 패널을 직접 열람. 가로/세로·분수 inset·중간 진행률의 투영 및 역변환 검사5개 통과 |
| 미니맵 절반 공백 | `install.mjs`가 native crop 안에 지형만 옛64×44 atlas 좌표로 그렸다. 삼각형·절벽은 실제 chapter `spatial.toLegacy`, CTE 장식은 `map.cell`로 변환 | 실제 미니맵100×85 캡처 직접 확인. 기존 빈 배경색 픽셀0개. extension 제외와 배우·목표·클릭 좌표 유지 |
| 출발 인사 시 주모를 안 봄 | 출정 분기에도 실제 주모 머리로 목·머리 시선을 적용하고 걸음 시작에 완화. 기립의 몸통·양손·활 접점은 그대로 유지 | 실제 기립2.43초 화면 직접 확인. 머리 주시축과 주모 방향 내적0.9999058 |
| 도착 전 주막 음악이 다시 들림 | `bgm.ts`에서 outgoing 트랙 선택 전에 scene gain을1로 복구하던 순서와 outgoing gain 공유가 원인. 트랙 선택 후 incoming gain 복구, outgoing의 기존 감쇠 유지 | 실제 BgmPlayer 수정 전 volume0→0.35 재현, 수정 후 전환 중0 유지. 실제 출정의 HTMLMediaElement volume setter 기록도 outgoing 전부0. 일반 crossfade 및 묵종 duck 검사 통과. 실기 음향 분위기 수락과는 구별 |
| 적 이동·공격 정체 | 긴 초기 검색192→32노드로 연결된 부분 경로를 먼저 소비. HPX 몸체의 실제 산비탈 접촉이 있는데 sole ground만 없어 조향을 막던 busy 판정을 해당 tick·해당 결정 배우에 한해 수정 | 전체 native 배우가 있는 실제 01 지형의 산개가 수정 전 두 번째 턴부터 같은 발점에 고정됨을 재현. 수정 후 두 산개 각각6턴 접근·실제 물기(별도 재현 피해26/24), `enemyStall`0. 최신 GT의 동시 두 산개·공유4ms 예산·6라운드도 실제 피해/완료 통과. 일반 브라우저 방어 입력 뒤 두 비행 적이 각각3.78m 이동하는 화면 직접 확인 |
| 풀파워에서 반복적으로 춤춤 | `world3d-actors.mjs`가 순환 Hold phase를 조준 합성 강도로도 사용해 자세가 반복적으로 풀렸다. `seolo-launch.mjs`의 공통 Hold phase0.35와 실제 draw 진행률의 합성 강도를 분리 | 실제 GLB의 전체 WorldActors 갱신을7초 실행해 안정화 뒤6초의 머리·골반·양손·양발 변위<1e-7m. 실제 세로390×844·고도-6°·power1에서 네 연속 표본의 최대 본 변위0m, 화면 직접 확인. 기존 소켓·Release·취소/복구 검사 통과 |

검사는 최종 GT 통합 후 AI·HPX·궁술·플레이 피드백73개가 통과했다. 이후 실제 CTE 재현 검사에 동시 GT 조건을 추가해 해당 검사를 다시 통과했고, 마지막 viewport 변경의5개 검사 및 공식 빌드·TypeScript도 통과했다. 중복 실행을 새로운 독립 검사 수로 합산하지 않는다. 발행 무결성은46개 native 그래프·149개 보호 파일을 확인했다. 최신 문서 전용 master의 실행 자산은 보호 등록된 성공 판본3b249f68과 같으며, 미발행 후보를 성공 발행으로 등록하지 않았다.

초기 수동 group 상태 치환 브라우저 검사는 이동을 확인하지 못했다. 이를 PASS로 바꾸지 않았고, 최종 브라우저 증거는 일반 `defend()` 입력·정상 그룹 편성으로 얻었다. 실제 다중 턴 물기 증거는 동일 native 입력·지형을 사용하는 엔진 검사다. 음향 duck 최초 실행의 로컬 보고서 디렉터리 누락도 실제 엔진 실패와 구별하고 디렉터리 생성 후 재실행했다.

원시 증거는 `_local/play-feedback-recheck-20261207/`에 보존한다. 직접 열람한 최종 캡처는 `final-before-hud.png`, `final-hud-entering.png`, `final-minimap.png`, `after-farewell-rise.png`, `after-full-power-0.png`/`after-full-power-3.png`, `final-ai-moving.png`다. 최종 JSON·로그는 같은 경로의 `final-handoff-ai.json`, `after-departure.json`, `native-group-regression.log`, `integrated-focused.log`, `viewport-final.log`, `audio-final.log`, `audio-duck-retry.log`, `build-final.log`, `typecheck.log`다. Git에는 원시 캡처 대신 필수 회귀 입력인 압축된 fresh battle fixture와 기존 테스트 확장만 추가했다.

이번6건의 재현 범위에서 알려진 객관 결함은 수정했다. 모든 스테이지·모든 적 상황이나 기존 광범위 AI/CTE/HTE 기준 실패를 해결했다고 주장하지 않는다. SwiftShader 렌더는 해당 화면·자세·실제 이동 확인용이며 실기 정상속도·전체 장 클리어·최종 미술/음향 수락을 대신하지 않는다. 기존39개와 이전 유효 증거는 유지한다.
