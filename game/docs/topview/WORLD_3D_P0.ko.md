# 1막 Full 3D 긴급 보완

비교 기준은 SKILL-Q2와 MAP-CS를 함께 운영 반영한 `61af0d396`이다. 이 문서는 P0 브랜치의 확인 범위와 증거를 정리한다.

## UI와 조작

- 전투는 기존 compact HUD 마크업과 기본 배치를 사용한다. 390×844에서 4인·4슬롯 HUD 높이 171px과 전장 673px, 667×333에서 HUD 106px과 전장 227px를 측정했다. 일반 대사의 기본 초상 크기를 복원했고, 인게임 컷씬은 실제로 말하는 3D 인물의 발밑 고리와 머리 위 표식으로 표시한다. [세로 HUD](../../../experiments/world-3d/p0-evidence/hud-portrait.jpg) · [짧은 가로 HUD](../../../experiments/world-3d/p0-evidence/hud-short.jpg) · [대사 초상](../../../experiments/world-3d/p0-evidence/dialogue-portrait.jpg)
- 쉼터와 오른쪽 정비창을 유지하고, 데스크톱 정비창에서도 기예 계열 하나씩 표시한다. 960×620에서 같은 541px 정비창 안의 계열 네 열(각 120px)이 한 목록(511px)으로 바뀌었다. 계열 탭을 전환하고 목록에서 실제 XYZ 시연을 재생했다. [전](../../../experiments/world-3d/p0-evidence/camp-tree-before.jpg) · [후](../../../experiments/world-3d/p0-evidence/camp-tree-after.jpg)
- 마우스 이동 표식은 포인터 이벤트마다 화면 좌표를 받는다. 길찾기는 전투 업데이트에서 기존 95ms 제한으로 진행한다. 멈춰 있는 마우스를 비교해 목적지 도착 뒤 버튼을 떼도 경로를 다시 보내지 않는다. [우클릭 이동 화면](../../../experiments/world-3d/p0-evidence/right-hold.jpg) · [포인터·이동 검수](../../../experiments/world-3d/p0-evidence/controls.json) Ctrl+드래그와 두 손가락 드래그 방향을 함께 반전했다.
- 쉼터의 인물 클릭 영역은 머리에서 발까지 투영하고 이름은 발 아래에 배치한다. 인물에는 은은한 발광, 모닥불에는 국소광을 사용한다. 휠 줌 범위는 0.86–1.24배다. 테스트에서 설오의 클릭 영역 높이는 219px에서 확대 후 243px로 변했다. [쉼터](../../../experiments/world-3d/p0-evidence/rest-hover-after.jpg) · [2장 컷씬](../../../experiments/world-3d/p0-evidence/cast-after.jpg)

## 전투와 저장

- 공중 적의 직접 투사체 피격체를 횡방향으로 0.26m, 위로 0.25m, 아래로 0.18m 넓혔다. 예측과 실발사는 같은 스윕을 사용하며 지도 차폐를 검사한다. 근접과 범위 기예의 독립 고도 계약은 유지한다. Q2 실제 판정 31건을 통과했다.
- XYZ 전투의 일반 적 인지·추격 범위를 늘리고, 우선 기예가 도달하지 않으면 현재 기력과 실제 탄도로 쓸 수 있는 다른 기예를 검토한다. 작성된 적 패턴과 턴 인원 제한을 유지한다. 검토판에서 적의 실제 준비, XYZ 발사와 피해를 검증했다. [공중 접촉과 적 공격 기록](../../../experiments/world-3d/p0-evidence/combat-contact.json)
- 보이는 생존 적의 체력바를 경계 활성화와 분리했다. 화면에 들어온 증원도 같은 규칙을 사용한다.
- 현재 장을 정상 로드한 뒤 저장에 맞는 물리 판본이 없음을 확인하면 기존 지도 변경 재시작 루틴을 호출한다. 성장·장착·이전 클리어는 보존한다. 현재 자산의 HTTP/디코딩 실패는 기존 재시도 경로가 담당한다. 2장 정상 저장은 발사 횟수 47에서 재개했고, 무효 판본은 같은 장의 0에서 XP 126과 1장 클리어를 유지한 채 시작했다. 현행 패킷 HTTP 503에서는 저장 원본을 유지했다. [저장 확인](../../../experiments/world-3d/p0-evidence/chapter2-save.json)

## 조형과 지형

- 담허의 겉옷·안감·옆감·바지에 낮은 채도의 밝은 회색 계열을 적용했다. 승인 Blender 원본에서 다시 내보냈고 GLB에서 정점색 영역 21,789바이트만 달라진 것을 확인했다. 쉼터의 앉은 하체는 고정 Idle 프레임과 재사용한 관절 자세를 사용한다. 실제 4장 쉼터의 대기 자세에서 네 하체 관절의 회전 편차가 3.054rad에서 0.000014rad 이하로 줄었다. [앉은 자세 전](../../../experiments/world-3d/p0-evidence/damheo-seat-before.jpg) · [후](../../../experiments/world-3d/p0-evidence/damheo-seat-after.jpg) · [표본](../../../experiments/world-3d/p0-evidence/damheo-seat.json)
- 백산과 연실은 2장용 개별 Blender 메시, 리그와 GLB를 사용한다. 백산은 기존 보조 인물 이미지의 두건·넓은 짧은 갈색 겹옷·자연스러운 팔다리, 연실은 승인 초상화의 흰 윗옷·갈색 옷깃과 치마·묶은 머리를 기준으로 삼았다. `experiments/act1-monsters/scripts/creatures.py`에서 빌드하고 `register.py baeksan yeonsil`로 등록한다. 독립 A/B 검수는 변경본의 백산·연실 원화 일치와 인게임 가독성에 통과를 부여했다. 백산의 좌우 발 간격과 소매 대비는 개선 여지가 있다. 이 정지 비교에서 담허의 장비와 세 인물의 모션은 미검증이다. [동일 카메라 전](../../../experiments/world-3d/p0-evidence/ch2-cast-before.jpg) · [후](../../../experiments/world-3d/p0-evidence/ch2-cast-after.jpg) 담허의 염색은 `experiments/party-3d/scripts/damheo_cloth.py`와 기존 캐릭터 리그 내보내기를 사용한다.
- 평면 투영의 면적 0.015㎡ 이상 열린 홀을 1–10장의 컴파일 패킷에서 검사했다. 2장의 문제는 평면이 비어 있는 형태보다 수직 절벽 면 누락이었다. 4–10장이 쓰는 경계 복구를 1–3장의 공통 3D 베이크에도 적용했다. 2장에서 물가의 16.09m에 해당하는 세 절벽 경계를 복구했다. 11개 관련 이동·지형 검사와 신규 세 위치 충돌 검사에 통과했다. 1·3장에서는 같은 종류의 누락을 찾지 못했다. [2장 절벽 전](../../../experiments/world-3d/p0-evidence/river-cliff-before.jpg) · [후](../../../experiments/world-3d/p0-evidence/river-cliff-after.jpg)
- 허공터의 실제 메뉴로 들어가 `yeonmok-world3d-map3.json.gz` HTTP 200, 캠페인과 동일한 연목 고도 판본 `3af7e9d0ca3d680b`, 물가 수련 표적 3곳과 앱 무오류를 확인했다. 검은 선이 보이는 물가 구역의 화면 광선 1,716건은 모두 강둑·지면·물 표면에 닿았다. [인게임 물가](../../../experiments/world-3d/p0-evidence/practice-river.jpg) · [로드·좌표 기록](../../../experiments/world-3d/p0-evidence/practice-packet.json)

## 8장 지연 계측

기존 운영 빌드를 Chromium ANGLE SwiftShader로 실행해 고정 뷰포트 1180×760에서 실제 대기, 패닝, 이동, 조준, 충전, 발사 입력을 계측했다. rAF 간격 37개와 CPU 함수 호출 517개를 기록했다. 발사 1회는 피격 검토 단계까지 진행했다. 아래 시간은 CPU 측 측정이며 GPU 실행 시간을 포함해 분해한 값이 아니다.

| 구간 | rAF 간격 중앙값 | 렌더 호출 CPU 중앙값 | 예측 CPU 중앙값 / 최대 |
|---|---:|---:|---:|
| 패닝 | 516.7ms | 53.3ms | 예측 호출 없음 |
| 이동 | 566.6ms | 149.6ms | 98.8 / 175.0ms |
| 조준 | 516.7ms | 22.4ms | 65.1ms (1회) |
| 충전 | 533.2ms | 135.2ms | 98.3 / 123.5ms |
| 발사 이후 | 525.0ms | 46.4ms | 예측 호출 없음 |

- 정지·조준 상태에서 메인 패스 약 187k triangles와 18 draw calls를 기록했다. 정적 그림자 갱신에서 약 421k triangles가 제출됐다. `artCasters=off`에서 그림자 제출이 0이었지만 이동과 조준의 예측 지연이 남았다. 두 번째 런의 동시 부하와 작은 표본으로 그림자 전후 FPS는 비교할 수 없다.
- `worldAimPreview`는 현재 위치·각도·충전량과 전투 입력을 묶어 결과를 캐싱한다. 패닝은 키를 유지하고, 이동·조준·충전은 키를 바꿔 같은 렌더 프레임 안에서 실제 시뮬레이션을 다시 계산한다. 평상시 `tick` 중앙값은 0.1–0.6ms였다. 발사 뒤에는 `tick` 27.2ms와 렌더 호출 448.4ms의 최대값도 있었다. 해당 스파이크의 셰이더·VFX·오디오별 분해와 하드웨어의 간헐적 재현은 미측정이다.
- 같은 뷰포트의 로컬 계측에서 평사 예측을 16회씩 호출했다. 1장(배우 9, 충돌 삼각형 14,812)의 중앙값은 5.9ms, 8장(배우 42, 142,514)은 26.45ms였다. 이 중 투사체 시뮬레이션은 3.8ms와 22.5ms, 전투 복제는 0.5ms와 1.65ms였다. 각 장의 사선과 스텝 수는 달랐다. [예측 함수 분해 기록](../../../experiments/world-3d/p0-evidence/preview-cost.json)
- 계측은 테스트 브라우저에만 삽입했다. [기준 데이터](../../../experiments/world-3d/p0-evidence/stage8-before-profile.json) · [그림자 끈 진단](../../../experiments/world-3d/p0-evidence/stage8-shadow-off.json) 8장 입력 지연을 하드웨어에서 재현할 때는 동일 장면에서 전체 프레임, guideMs, 실제 GPU 시간, 첫 발사·피격 전후를 별도로 봐야 한다.

## 출시 전 회귀

- 표준 빌드, 타입 검사, 터치 및 데스크톱 자유 카메라, 5장 컷씬 정상·건너뛰기·새로고침 복귀를 확인했다. [회전 후 실발사](../../../experiments/world-3d/p0-evidence/camera-shot.jpg) · [데스크톱](../../../experiments/world-3d/p0-evidence/camera-desktop.json) · [터치](../../../experiments/world-3d/p0-evidence/camera-touch.json) SKILL-Q2·MAP-CS 통합판 공개 검수는 2–10장 개별 진입을 통과했다. 해당 기준선의 5·10장 터치 검사는 기존 대사창 버튼만 찾다가 새 컷씬의 건너뛰기를 누르지 못했다. 검사에서 실제 컷씬 건너뛰기 버튼도 찾아 탭하도록 고친 뒤 5·10장의 이동, 발사 1회와 브라우저 재개를 로컬에서 각각 통과했다. [기준선 공개 검사](https://github.com/sys8994/honro/actions/runs/46631422713/job/142586655263) · [5·10장 터치 기록](../../../experiments/world-3d/p0-evidence/chapter5-10-touch.json)

런타임 `7d921a0c9`의 master 통합과 Pages 배포를 완료했다. [운영 주소](https://sys8994.github.io/honro/) · [Pages](https://github.com/sys8994/honro/actions/runs/46638475446) · [공개 브라우저 검수](https://github.com/sys8994/honro/actions/runs/46638478062/job/142611123452)

공개 브라우저 검사에서 HUD 복원이 허공터 메뉴에도 영향을 준 것을 확인했다. 복원한 헤더에는 이전 커스텀 CSS 위치 변수가 없어서 수련 도구가 일시정지 버튼을 덮었다. 수련 도구를 현재 헤더의 아래쪽에 배치했다. 수정 뒤 로컬 데스크톱과 터치 브라우저에서 명중·재수련·일시정지·설정·타이틀 복귀·캠페인 저장 격리를 통과했다. 데스크톱은 기예 카드 84개와 중단했던 XYZ 비행도 확인했다. [터치 화면](../../../experiments/world-3d/p0-evidence/practice-touch-arena.jpg) · [검사 결과](../../../experiments/world-3d/p0-evidence/practice-touch.json)
