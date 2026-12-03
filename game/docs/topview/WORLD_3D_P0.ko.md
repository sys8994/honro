# 1막 Full 3D 긴급 보완

비교 기준은 SKILL-Q2와 MAP-CS를 함께 운영 반영한 `61af0d396`이다. 이 문서는 P0 브랜치의 확인 범위와 증거를 정리한다.

## 후속 P0 · 8장 적 공격 개시 멈춤

- 최신 운영 기준 `a27b38240`의 8장 실제 지도와 초기 42개체, 충돌 삼각형 142,514개를 불러왔다. 원래 위치의 들린 상두꾼 `s8-4`를 공격 턴에 두고 설오를 가까운 합법 지지면으로 옮겨 교전 조건을 재현했다. 재현에 사용한 전투는 테스트 브라우저에서 격리했다.
- 능선에서 사선이 막히면 적 행동이 곡소리와 상여추에 방위각 셋과 충전량 다섯을 각각 시험했다. 시도하는 기예가 바뀔 때 마지막 결과 하나만 보관하던 캐시는 무효화됐다. 다가가는 동안 같은 후보를 다시 검사하는 이 루프가 기존 4ms 계획 예산을 우회했다. 16.5초 측정에서 29틱 동안 870개를 계산했고 최장 한 틱은 792ms였다. 이 재현 구간에는 실제 탄이 하나도 발사되지 않았다. 지도와 개체 규모가 예측 단가를 높였고 멈춤의 직접 원인은 발사 전 동기 예측이었다.
- 미리보기와 동일한 120Hz XYZ 시뮬레이션을 네 스텝 단위로 나눠 기존 프레임 계획 예산에서 재개한다. 상대·전투 상태 또는 이동 위치가 의미 있게 달라지면 사선을 다시 평가한다. 적 행동 순위와 NPC 동행의 예측도 같은 방식을 사용한다. 지면에 있는 배우의 충돌체는 검사용 복제본 안에서 상태가 같은 동안 재사용한다. 키보드 이동이나 우클릭 경로를 따라가는 동안에는 조준 상태나 충전에 들어갈 때 다시 궤적을 그린다.
- 데스크톱 Ctrl+드래그 및 두 손가락 팬에서 pitch의 부호를 바꿨다. 인게임 컷씬의 자막 전용 DOM에는 초상 슬롯이 없었다. 일반 대사가 사용하는 승인 초상과 인물별 변형을 같은 경로에서 선택해 컷씬에 나타낸다. 장면 속 발언자 표식도 표시한다.
- 표준 빌드, 엔진 타입 검사, 집중 Node 검사 25건과 데스크톱·터치 카메라 조작을 통과했다. 네 주인공의 액티브 64종을 충전·경지·판정이 포함된 시나리오 124개로 실행해 모두 검사를 통과했다. 이는 지정한 조건에서의 판정 검수다. 실제 장의 모든 위치·조합이나 사용자 PC의 프레임 횟수는 측정하지 못했다.

| 실제 8장 지형의 통제 교전 | 기존 최장 틱 | 수정 후 최장 틱 / p95 | 수정 후 발사 |
| --- | ---: | ---: | --- |
| 능선 접근, 사선 차단 | 792ms | 31.5ms / 9.2ms | 사선 탐색 후 다음 턴 진행 |
| 가까운 동쪽 | 349ms | 25.2ms / 6.7ms | 곡소리, 첫 접촉 `s8-26` |
| 가까운 남쪽 | 25.8ms | 7.0ms / 0.9ms | 상여추, 설오 접촉 |
| 가까운 서쪽 | 24.5ms | 6.1ms / 4.2ms | 상여추, 설오 접촉 |

수정 후 능선 조건에서 예측 210개를 계산하고 467틱에 대상의 턴을 마쳤다. 초기 재현과 후속 대조에서 수정 전 최장 틱은 동시 부하에 따라 792–1,415.9ms였다. 표의 수치는 Cloud SwiftShader에서 JavaScript 틱을 계측한 값이다. 렌더 프레임 시간, 하드웨어 GPU, 브라우저 GC를 별도로 분리하지 않았다. 대기 상태에서 따로 측정한 평사 예측 함수는 8장 중앙값이 26.45ms에서 14.1ms로 줄었다. 조준·충전 중 각도나 충전량이 바뀌는 경우 여전히 새 예측을 실행한다.

기존의 컷씬과 일반 대사를 다시 열어 초상이 디코딩됐고, 880×530과 390×844에서 이름·본문·이동 버튼을 확인했다. [컷씬 가로](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/p0-evidence/hitch-cinematic.jpg) · [컷씬 세로](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/p0-evidence/hitch-cinematic-mobile.jpg) · [일반 대사](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/p0-evidence/hitch-native-dialog.jpg) · [비교 측정](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/p0-evidence/hitch-performance.json)

같은 8장의 전체 42개체를 유지한 상태에서 네 직업의 64개 기예를 34·62·86%로 예측하고 62%로 발사했다. 모든 발사가 처리되고 비행 상태가 종료됐다. 일반 몬스터 11개 계열의 현행 기예 19개도 연목의 격리 전장에서 발사·접촉 20건으로 검수했다. 들린 사람의 평사·관통시는 저장 이행을 거친 실제 적 ID로 발사했다. [64개 기예의 상세 시간](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/p0-evidence/hitch-player-scan.json)

1–10장에 들어가 초기 적 185개체의 명부를 대조했다. 처음 나타나는 서로 다른 행동 구성 21개를 해당 장의 실제 지형에서 실행했고, 모두 공격과 피해 처리 후 턴을 종료했다. 10장 소단의 세 기예도 각각 사용해 총 22개 초기 적 기예를 확인했다. 7장의 충돌은 삼각형 167,060개로 8장보다 많았다. 장간 차이는 충돌 계산량에 영향을 주며, 막힌 사선을 한 틱에 반복한 동기 계산이 8장 재현의 멈춤을 일으켰다. 증원과 위치 및 장비 조합 전체는 미검증이다. [장별 적 명부와 실행 결과](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/p0-evidence/hitch-ai-act1.json)

| 전체 명부에서 별도로 재현된 병목 | 수정 전 | 수정 후 |
| --- | ---: | ---: |
| 소단 `O02` 발사 호출 | 648.4ms | 1.2ms |
| 소단 `O05` 발사 호출 | 211.8ms | 0.8ms |
| 설오 칠성추혼 비행 틱 p95 | 297.7ms | 25.7ms |
| 소단 만혼귀결 비행 틱 p95 | 27.2ms | 2.3ms |
| 휘겸 쇄진돌격의 문제 착지 조건 | 1,456틱 / 12.13초 | 107틱 / 0.89초 |

- 메아리 소환체가 있을 때만 혼 기예의 합류점을 예측한다. 합류점을 쓰는 메아리는 같은 방식으로 예측하고 발사한다. 지형의 긴 사선 질의는 지나갈 수 있는 그리드 셀을 좁히고, 유도탄의 차폐 여부는 첫 접촉에서 판정한다. 위치와 자세가 그대로인 배우의 피격체를 같은 전투 인스턴스에서 재사용한다. 8장 실제 충돌 데이터의 광선과 구체 스윕 840개에서 기존과 같은 접촉 452개 및 최초 접촉 좌표·법선을 얻었다.
- 쇄진돌격은 부적합한 착지 뒤 수평 이동을 멈추고 낙하를 시작했지만 지면 추종이 매 스텝 수직 속도를 0으로 다시 만들었다. 유효한 지지면으로 착지하거나 기존 발점으로 복귀하도록 고쳤다. 게임에서 직접 재생한 상여추는 설오의 HP를 31 깎았다. [실제 8장 피격 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/p0-evidence/hitch-mourner-live.jpg)
- 위 수치는 Cloud 브라우저의 CPU 시간 표본이다. 칠성추혼의 분열 후 사선 질의는 남은 비용이 크며, 일부 조준 기예도 각도가 새로 들어올 때 긴 예측 표본이 남았다. 저장과 XYZ 충돌을 유지하면서 진행했으며, 모든 조합이나 하드웨어 GPU·모바일 실기 성능은 미측정이다.

재현은 로컬에서 게임을 정적 서빙한 뒤 아래 명령으로 실행한다. 기준 커밋을 로컬에 보존했다면 `--reference a27b38240`을 추가해 원래 경로를 호출한다.

```sh
CHROMIUM=/usr/bin/chromium python topview/tests/world3d_enemy_performance.py \
  --base 'http://localhost:8000/?artCasters=off' --skills --out _local/reports/chapter8
```

## UI와 조작

- 전투는 기존 compact HUD 마크업과 기본 배치를 사용한다. 390×844에서 4인·4슬롯 HUD 높이 171px과 전장 673px, 667×333에서 HUD 106px과 전장 227px를 측정했다. 일반 대사의 기본 초상 크기를 복원했고, 인게임 컷씬은 실제로 말하는 3D 인물의 발밑 고리와 머리 위 표식으로 표시한다. [세로 HUD](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/p0-evidence/hud-portrait.jpg) · [짧은 가로 HUD](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/p0-evidence/hud-short.jpg) · [대사 초상](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/p0-evidence/dialogue-portrait.jpg)
- 쉼터와 오른쪽 정비창을 유지하고, 데스크톱 정비창에서도 기예 계열 하나씩 표시한다. 960×620에서 같은 541px 정비창 안의 계열 네 열(각 120px)이 한 목록(511px)으로 바뀌었다. 계열 탭을 전환하고 목록에서 실제 XYZ 시연을 재생했다. [전](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/p0-evidence/camp-tree-before.jpg) · [후](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/p0-evidence/camp-tree-after.jpg)
- 마우스 이동 표식은 포인터 이벤트마다 화면 좌표를 받는다. 길찾기는 전투 업데이트에서 기존 95ms 제한으로 진행한다. 멈춰 있는 마우스를 비교해 목적지 도착 뒤 버튼을 떼도 경로를 다시 보내지 않는다. [우클릭 이동 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/p0-evidence/right-hold.jpg) · [포인터·이동 검수](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/p0-evidence/controls.json) Ctrl+드래그와 두 손가락 드래그 방향을 함께 반전했다.
- 쉼터의 인물 클릭 영역은 머리에서 발까지 투영하고 이름은 발 아래에 배치한다. 인물에는 은은한 발광, 모닥불에는 국소광을 사용한다. 휠 줌 범위는 0.86–1.24배다. 테스트에서 설오의 클릭 영역 높이는 219px에서 확대 후 243px로 변했다. [쉼터](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/p0-evidence/rest-hover-after.jpg) · [2장 컷씬](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/p0-evidence/cast-after.jpg)

## 전투와 저장

- 공중 적의 직접 투사체 피격체를 횡방향으로 0.26m, 위로 0.25m, 아래로 0.18m 넓혔다. 예측과 실발사는 같은 스윕을 사용하며 지도 차폐를 검사한다. 근접과 범위 기예의 독립 고도 계약은 유지한다. Q2 실제 판정 31건을 통과했다.
- XYZ 전투의 일반 적 인지·추격 범위를 늘리고, 우선 기예가 도달하지 않으면 현재 기력과 실제 탄도로 쓸 수 있는 다른 기예를 검토한다. 작성된 적 패턴과 턴 인원 제한을 유지한다. 검토판에서 적의 실제 준비, XYZ 발사와 피해를 검증했다. [공중 접촉과 적 공격 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/p0-evidence/combat-contact.json)
- 보이는 생존 적의 체력바를 경계 활성화와 분리했다. 화면에 들어온 증원도 같은 규칙을 사용한다.
- 현재 장을 정상 로드한 뒤 저장에 맞는 물리 판본이 없음을 확인하면 기존 지도 변경 재시작 루틴을 호출한다. 성장·장착·이전 클리어는 보존한다. 현재 자산의 HTTP/디코딩 실패는 기존 재시도 경로가 담당한다. 2장 정상 저장은 발사 횟수 47에서 재개했고, 무효 판본은 같은 장의 0에서 XP 126과 1장 클리어를 유지한 채 시작했다. 현행 패킷 HTTP 503에서는 저장 원본을 유지했다. [저장 확인](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/p0-evidence/chapter2-save.json)

## 조형과 지형

- 담허의 겉옷·안감·옆감·바지에 낮은 채도의 밝은 회색 계열을 적용했다. 승인 Blender 원본에서 다시 내보냈고 GLB에서 정점색 영역 21,789바이트만 달라진 것을 확인했다. 쉼터의 앉은 하체는 고정 Idle 프레임과 재사용한 관절 자세를 사용한다. 실제 4장 쉼터의 대기 자세에서 네 하체 관절의 회전 편차가 3.054rad에서 0.000014rad 이하로 줄었다. [앉은 자세 전](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/p0-evidence/damheo-seat-before.jpg) · [후](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/p0-evidence/damheo-seat-after.jpg) · [표본](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/p0-evidence/damheo-seat.json)
- 백산과 연실은 2장용 개별 Blender 메시, 리그와 GLB를 사용한다. 백산은 기존 보조 인물 이미지의 두건·넓은 짧은 갈색 겹옷·자연스러운 팔다리, 연실은 승인 초상화의 흰 윗옷·갈색 옷깃과 치마·묶은 머리를 기준으로 삼았다. `experiments/act1-monsters/scripts/creatures.py`에서 빌드하고 `register.py baeksan yeonsil`로 등록한다. 독립 A/B 검수는 변경본의 백산·연실 원화 일치와 인게임 가독성에 통과를 부여했다. 백산의 좌우 발 간격과 소매 대비는 개선 여지가 있다. 이 정지 비교에서 담허의 장비와 세 인물의 모션은 미검증이다. [동일 카메라 전](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/p0-evidence/ch2-cast-before.jpg) · [후](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/p0-evidence/ch2-cast-after.jpg) 담허의 염색은 `experiments/party-3d/scripts/damheo_cloth.py`와 기존 캐릭터 리그 내보내기를 사용한다.
- 평면 투영의 면적 0.015㎡ 이상 열린 홀을 1–10장의 컴파일 패킷에서 검사했다. 2장의 문제는 평면이 비어 있는 형태보다 수직 절벽 면 누락이었다. 4–10장이 쓰는 경계 복구를 1–3장의 공통 3D 베이크에도 적용했다. 2장에서 물가의 16.09m에 해당하는 세 절벽 경계를 복구했다. 11개 관련 이동·지형 검사와 신규 세 위치 충돌 검사에 통과했다. 1·3장에서는 같은 종류의 누락을 찾지 못했다. [2장 절벽 전](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/p0-evidence/river-cliff-before.jpg) · [후](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/p0-evidence/river-cliff-after.jpg)
- 허공터의 실제 메뉴로 들어가 `yeonmok-world3d-map3.json.gz` HTTP 200, 캠페인과 동일한 연목 고도 판본 `3af7e9d0ca3d680b`, 물가 수련 표적 3곳과 앱 무오류를 확인했다. 검은 선이 보이는 물가 구역의 화면 광선 1,716건은 모두 강둑·지면·물 표면에 닿았다. [인게임 물가](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/p0-evidence/practice-river.jpg) · [로드·좌표 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/p0-evidence/practice-packet.json)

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
- 같은 뷰포트의 로컬 계측에서 평사 예측을 16회씩 호출했다. 1장(배우 9, 충돌 삼각형 14,812)의 중앙값은 5.9ms, 8장(배우 42, 142,514)은 26.45ms였다. 이 중 투사체 시뮬레이션은 3.8ms와 22.5ms, 전투 복제는 0.5ms와 1.65ms였다. 각 장의 사선과 스텝 수는 달랐다. [예측 함수 분해 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/p0-evidence/preview-cost.json)
- 계측은 테스트 브라우저에만 삽입했다. [기준 데이터](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/p0-evidence/stage8-before-profile.json) · [그림자 끈 진단](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/p0-evidence/stage8-shadow-off.json) 8장 입력 지연을 하드웨어에서 재현할 때는 동일 장면에서 전체 프레임, guideMs, 실제 GPU 시간, 첫 발사·피격 전후를 별도로 봐야 한다.

## 출시 전 회귀

- 표준 빌드, 타입 검사, 터치 및 데스크톱 자유 카메라, 5장 컷씬 정상·건너뛰기·새로고침 복귀를 확인했다. [회전 후 실발사](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/p0-evidence/camera-shot.jpg) · [데스크톱](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/p0-evidence/camera-desktop.json) · [터치](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/p0-evidence/camera-touch.json) SKILL-Q2·MAP-CS 통합판 공개 검수는 2–10장 개별 진입을 통과했다. 해당 기준선의 5·10장 터치 검사는 기존 대사창 버튼만 찾다가 새 컷씬의 건너뛰기를 누르지 못했다. 검사에서 실제 컷씬 건너뛰기 버튼도 찾아 탭하도록 고친 뒤 5·10장의 이동, 발사 1회와 브라우저 재개를 로컬에서 각각 통과했다. [기준선 공개 검사](https://github.com/sys8994/honro/actions/runs/46631422713/job/142586655263) · [5·10장 터치 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/p0-evidence/chapter5-10-touch.json)

런타임 `7d921a0c9`의 master 통합과 Pages 배포를 완료했다. [운영 주소](https://sys8994.github.io/honro/) · [Pages](https://github.com/sys8994/honro/actions/runs/46638475446) · [공개 브라우저 검수](https://github.com/sys8994/honro/actions/runs/46638478062/job/142611123452)

공개 브라우저 검사에서 HUD 복원이 허공터 메뉴에도 영향을 준 것을 확인했다. 복원한 헤더에는 이전 커스텀 CSS 위치 변수가 없어서 수련 도구가 일시정지 버튼을 덮었다. 수련 도구를 현재 헤더의 아래쪽에 배치했다. 수정 뒤 로컬 데스크톱과 터치 브라우저에서 명중·재수련·일시정지·설정·타이틀 복귀·캠페인 저장 격리를 통과했다. 데스크톱은 기예 카드 84개와 중단했던 XYZ 비행도 확인했다. [터치 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/p0-evidence/practice-touch-arena.jpg) · [검사 결과](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/experiments/world-3d/p0-evidence/practice-touch.json)
