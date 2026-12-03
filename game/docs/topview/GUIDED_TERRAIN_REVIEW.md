# 탑뷰 지형 저작 전환과 실제 화면 검수

복원 기준은 [894bdbe7](https://github.com/sys8994/honro/commit/894bdbe7dd8f5f4e442c775204bc0fd96ac5eef9)이며 `backup/topview-pre-authoring-894bdbe7`에 보존했다. 제작 절차와 명령의 기준은 [탑뷰 지도 저작 표준](PRODUCTION_SOP.md)이다.

## 캠페인 화면

같은 시작 상태, 1280×800, 카메라 1.19배다. 각 그림의 왼쪽은 복원 기준, 오른쪽은 이식판이고 아랫줄은 같은 영역의 확대다.

| 장 | 실제 화면 | 플레이에 연결되는 지형 |
|---|---|---|
| 2장 강 건너 상여길 | [감시대와 첫 다리 전후](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/guided-terrain/comparison-2.jpg) | 북안 고지·감시대 비탈, 남안의 행렬과 두 건널목. 이전 회색 중첩면을 고도 경계와 남쪽 계곡으로 교체했다. |
| 5장 폭포 틈의 한 발 | [수원과 의식 사선 전후](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/guided-terrain/comparison-5.jpg) | 6단, 312px 낙차. 상류와 하단 수역이 낙수 폭 전체를 받는다. 동굴에 매듭을 두고, 닫힌 때와 진을 붙든 때의 양쪽 낙수와 중앙 사선을 확인했다. |
| 10장 소단 | [신수 제단 전후](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/guided-terrain/comparison-10.jpg) | 신수의 뿌리터를 한 단 올리고 실제 석계를 냈다. 두 수신처·제단·동쪽 외문을 기존 사건과 연결했다. |

## 바꾼 소유권

기존 1장은 Tiled 파일, 2~10장은 `fields.py`의 제어점이 원천이었다. 후자의 컴파일러가 씨드로 장식을 뿌렸고, 걸을 수 없는 폴리곤·육안으로 보이는 절벽·별도 폭포 원화가 서로 다른 정보에 의존했다. 다리 투영과 상판 폭도 Python과 브라우저에서 별도로 해석했다. 횡스크롤 Map Workshop는 기존 캠페인 모델에 연결돼 있어서 이 탑뷰 런타임의 베이크와 충돌을 동시에 편집할 수 없었다.

Tiled의 지면 투영 도형을 장별 원천으로 채택했다. 구역을 그리고 레벨을 지정하면 컴파일러가 이웃 높이·닫힌 고리·면·연결부 절개와 보행 데이터를 계산한다. 암면 이미지는 높이·재질의 조합을 전부 새로 그리지 않고, 기존 화강암 원화에서 실제 능선·암면·발치 표본을 잘라 조합한다. 상판은 기존 목교의 2:1 직교축을 사용하고 앞 난간은 배우의 발점 깊이로 그린다. 심연에서는 먼 계곡만 별도로 패닝한다. 캠페인의 생명력, 기술, 발사, 피해, 의식·호위·승패, HUD와 저장소를 계승했다. 기존 두 갈래 폭포의 정교한 애니메이션은 특정 장 번호를 검사하던 렌더러에서 재사용 가능한 동굴형 소켓으로 옮겼다.

| 맵 | 높이 | 물체 | 구조적 연결 | 별도 배우/증원 발점 |
|---|---|---:|---|---|
| 독립 시험장 | 심연, 0·1·2·4 | 10 | 비탈·계단·다리 각 1, 4단 폭포 | 10 / 1 |
| 2장 | 심연, 0·1·2 | 138 | 비탈 1, 다리 2 | 10 / 1 |
| 5장 | 0·1·6 | 93 | 의식 폭포 1 | 16 / 3 |
| 10장 | 심연, 0·1 | 183 | 제단 계단 1 | 16 / 1 |

배우 발점 열은 이름 붙은 사건 Anchor에 이미 연결된 배우를 제외한 수다. 5장 솔숲 증원과 하단 짐승의 기존 출현점을 새 기초·바위에 그대로 놓으면 반경 검사를 통과하지 않아 같은 서사 구역 안에서 발점을 옮겼다. 산문 그림의 빈 개구와 지지를 구분해 양쪽 기둥의 실제 기초만 차단한다.

## 조사한 선례와 설계에 반영한 점

- StarEdit의 등각 브러시·Doodad 배치 경험과 ScmDraft 2의 별도 Terrain/Doodads 레이어를 비교했다. ISOM은 지형 연결 의도, MTXM은 맵의 타일 인덱스, CV5는 타일 그룹 및 Doodad 배치 정보, VF4는 미니타일의 보행·고저 등 속성을 다룬다. 혼로는 원천, 조합, 최종 충돌의 책임을 구분하고 투영된 자유 윤곽을 유지했다. [ScmDraft 2 제작자 조작 설명](https://stormcoast-fortress.net/cntt/software/scmdraft/Commands/) · [Chkdraft의 CHK 구조](https://github.com/TheNitesWhoSay/Chkdraft/blob/master/src/mapping_core/chk.h) · [타일·Doodad 및 보행 플래그 구현](https://github.com/TheNitesWhoSay/Chkdraft/blob/master/src/mapping_core/sc.h)
- StarCraft II의 Cliff Brush와 Add/Remove Ramp가 같은 경계를 고치는 방식을 차용했다. 혼로의 한 단은 화면의 인간 크기에서 산출하며 2단 이상 수직 낙차도 허용한다. [Terrain Layer 지침](https://s2editor-guides.readthedocs.io/New_Tutorials/02_Terrain_Editor/020_Terrain_Layer/)
- Tiled Terrain Sets/Wang 조합과 Automapping은 인접 셀에 맞는 표면 전이에 적합하다. 혼로의 대각 수로, 넓은 기초, 비스듬한 연결부는 셀 중심 검사로 보장하기 어려워 공식 TMJ 객체·Custom Properties·스크립팅 API와 면적 기반 검증을 결합했다. [Terrain Sets](https://doc.mapeditor.org/en/stable/manual/terrains/) · [Automapping](https://doc.mapeditor.org/en/stable/manual/automapping/) · [Custom Properties](https://doc.mapeditor.org/en/stable/manual/custom-properties/) · [에디터 확장](https://doc.mapeditor.org/en/stable/manual/scripting/)
- Diablo II의 DS1 장소 프리셋과 DT1 타일 체계는 저작 단위와 그림 조각을 분리하는 비교 사례다. 아리앗산 정상의 개방된 산정이라는 장소성을 참고해, 혼로에서는 심연 마스크 내부에만 채도·대비를 낮춘 계곡을 두었다. 패럴랙스는 이번 혼로 구현의 선택이다. [DS1 형식 구현](https://pkg.go.dev/github.com/OpenDiablo2/OpenDiablo2/d2common/d2fileformats/d2ds1) · [DT1 형식 구현](https://pkg.go.dev/github.com/OpenDiablo2/OpenDiablo2/d2common/d2fileformats/d2dt1) · [Blizzard의 5막 퀘스트](https://classic.battle.net/diablo2exp/quests/act5.shtml)

## 인게임 제작 라운드

실제 앱에서 장을 띄워 캡처했다. 카메라를 수치로 맞춘 그림과 패드·키·발사 입력 시험은 구분했다. 의식 대조는 동행을 두 발점에 배치한 다음 원본 상호작용을 사용했다.

| 회 | 관측과 조치 | 다음 확인 |
|---|---|---|
| 1 | [시험장 최초 화면](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/guided-terrain/01-lab.jpg)에서 절벽 앞면이 회색 직각 띠로 끊겼다. 감시대 단의 꺾임을 다시 그리고 암벽 전용 표본을 추출했다. | 계단 절개와 건물 접지 |
| 2 | [같은 카메라의 계단](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/guided-terrain/02-stairs.jpg)에서 열린 통로와 층 구분을 확인했다. 평탄면과 앞면의 재질 위계를 나누고 계단 옆면을 어둡게 했다. | 긴 암면에서 재질 반복 |
| 3 | [시험장 폭포](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/guided-terrain/03-falls.jpg)와 [다른 시각](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/guided-terrain/03-falls-next.jpg)에서 물은 움직였으나 균일한 커튼, 암면 반복과 곧은 상단선이 눈에 띄었다. 이후 상단·벽면·발치를 분리하고 물줄기별 프레임을 겹쳤다. | 큰 낙차에서 물줄기 사이 이음 |
| 4 | [6단에 적용한 초기 의식장](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/guided-terrain/04-falls.jpg)에서 취수구와 소는 연결됐지만 원래 바위매듭이 놓일 동굴의 형태가 사라졌다. 기존 동굴 원화와 낙수 프레임을 소켓 라이브러리로 옮겼다. | 진을 세웠을 때 실제 표적을 가리는지 |
| 5 | [다시 그린 낙수](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/guided-terrain/05-native-waterfall-closed.jpg)에서 낙수 세부가 살아났고, 중앙 높이에는 틈이 보였다. 물길진의 입술을 실제 북서–남동 방향으로 놓고 매듭·가림 순서를 맞췄다. | 닫힘/열림에 같은 실탄이 다르게 반응하는지 |
| 6 | [실제 의식으로 열린 중앙](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/guided-terrain/06-native-waterfall-held.jpg)을 판독했다. 동굴과 매듭을 분리해 그리고 앞쪽 물만 배우 위에 그린다. [닫힌 연속 프레임](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/guided-terrain/06-native-closed-running.webp) · [열린 연속 프레임](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/guided-terrain/06-native-held-running.webp) | 일반 낙수 모듈에서도 높이 변경이 가능한지 |
| 7 | Tiled에서 수원·지대를 3→4단으로 저장했다. [높아진 일반 폭포](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/guided-terrain/07-raised.jpg)와 [우클릭 계단 도착](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/guided-terrain/07-raised.json)을 확인했다. 클릭 왕복 오차는 0이었다. 망루를 수면으로 옮긴 복사본에서는 [에디터가 물체를 선택하고 거부](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/guided-terrain/editor-negative.jpg)했다. | 암벽 질감의 반복과 장별 장소 차이 |
| 최종 | [계단 이동과 HUD 발사](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/guided-terrain/final-input.json), [패닝 전](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/guided-terrain/final-void.jpg)·[후](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/guided-terrain/final-void-pan.jpg)에서 카메라 오프셋과 마스크를 확인했다. 2·5·10장에 공터·기슭·신수 뿌리터의 표면 재질과 실제 생성자의 출현점을 명시했다. | 다른 장의 구조는 해당 장의 이전 시 별도로 검수 |

## 자동 검사와 플레이 범위

- 생성기 검사 17개. 수상 기초, 산문·다리·절벽 점유, 허용되지 않은 접지/높이, 없는 수원과 낙수구, 잘못된 계단과 증원, 호위길 단절, 투사체 정책, 연결부 제거와 높이 재생성을 검사한다. 망루 하나를 시험장 강 위에 옮긴 뒤 실제 `npm run build`가 종료 코드 1을 반환했다. 원천 복원 후 정상 빌드했다. [빌드 실패 기록](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/guided-terrain/negative-build.json)
- 공통 JS 지형·투영 10개와 신규 실맵 검사 9개. 실제 엔진의 20단위 반경으로 7개 연결부를 양방향 이동하고, 두 폭포에서 발점과 탄 통과를 검사했다.
- 2장에서는 호위 경로와 강 건너 첫 공중 적에 대한 예측·실탄 명중을 확인했다. 5장은 담허의 이탈 시 다시 닫힘, 닫힌 화살 피해 0, 열린 매듭 피해 80을 확인했다. 10장은 두 수신처, 소단과 동쪽 외문, 1막 끝 장면을 기존 장 소유 조건으로 재현했다. [장별 제어 사례](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/guided-terrain/final-missions-desktop-missions.json)
- 세 장 모두 타이틀에서 장을 시작해 이동·발사 후 같은 일반 전투 저장을 다시 열었다. 각 장은 선행 장을 해제한 격리 프로필에서 시작한다. [PC 입력과 재개](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/guided-terrain/final-input-desktop.json) · [모바일 터치 에뮬레이션과 재개](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/guided-terrain/final-input-touch.json)

## 남은 범위

수십 장에 대한 미술 품질은 아직 표본 밖이다. 특히 노출이 긴 암면에서 같은 화강암 재질의 반복이 보이고, 후면 절벽에서는 얇은 상단 경계만 보인다. 다음 산지에서 두 번째 암질과 후면 실루엣 조합을 비교하는 편이 좋다. Tiled의 정지 미리보기와 런타임의 배우·물·가림은 별도로 확인해야 한다. 층 아래를 걸어 들어가는 터널 등 XY 하나에 두 보행면이 겹치는 구조는 현재 모델 범위 밖이다. 1막 전 구간 연속 완주, 실기기 성능, 모든 기술·장비 조합은 이번 검수에서 측정하지 않았다.
