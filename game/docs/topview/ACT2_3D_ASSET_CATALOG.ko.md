# ACT2 3D 애셋 카탈로그 — ENV-A2 P2

상태: 작업 브랜치 구현 후보. 공식 2막 맵 제작 및 P3 미착수. 지역 태그는 분류이며 혼용 제한이 아니다.

## 신규 제작 GLB (19)

원천: `experiments/environment-3d/scripts/cave-kit.mjs`. 모델: `topview/assets/world3d/props/<ID>.glb`. 썸네일: 같은 모델의 투영을 사용하는 `props/cave-thumbnails/<ID>.svg`. 공용 카탈로그: `topview/editable/terrain/doodads.json`. 공유 vertex-color 재질, 독립 이미지 텍스처 없음. 크기는 GLB의 가로·깊이·높이(m), 삼각형 수는 생성 시 값.

| ID | 이름 | W×D×H | Tri | 부착 | 물리 |
|---|---|---:|---:|---|---|
| `cave-fallen-rock` | 동굴 낙석 | 1.64 × 1.07 × 0.85 | 52 | floor | rock |
| `cave-stalagmite` | 석순 | 1.18 × 0.90 × 1.88 | 104 | floor | rock |
| `cave-stone-column` | 석주 | 1.73 × 1.27 × 3.65 | 136 | floor | rock |
| `cave-fungi` | 동굴 버섯 군락 | 0.57 × 0.50 × 0.42 | 530 | floor | 장식 |
| `cave-stone-house` | 암단 석조 민가 | 3.32 × 2.47 × 2.38 | 380 | floor | stone |
| `cave-timber-gateway` | 굴 입구 목조 보강 · 장식 | 3.31 × 0.63 × 3.17 | 96 | floor | 장식 |
| `cave-jar` | 저장 항아리 | 0.92 × 0.90 × 1.01 | 340 | floor | stone |
| `cave-oil-lamp` | 호롱불 | 0.30 × 0.30 × 0.39 | 228 | floor | 장식 |
| `cave-workbench` | 석공 작업대 | 1.72 × 0.83 × 1.03 | 108 | floor | wood |
| `cave-candle` | 작은 법등 · 촛불 | 0.28 × 0.27 × 0.38 | 156 | floor | 장식 |
| `cave-stalactite` | 종유석 군집 | 0.99 × 0.56 × 1.55 | 180 | ceiling | 장식 |
| `cave-flowstone` | 암벽 유석 | 1.08 × 1.48 × 0.28 | 300 | wall | 장식 |
| `cave-moss` | 암반 이끼 군락 | 0.75 × 0.62 × 0.08 | 418 | any | 장식 |
| `cave-root` | 천장 뿌리 | 0.70 × 0.54 × 1.35 | 476 | ceiling | 장식 |
| `cave-vine` | 암벽 덩굴 | 0.81 × 1.28 × 0.09 | 608 | wall | 장식 |
| `cave-lean-house` | 암벽 기대 민가 | 2.95 × 2.10 × 2.31 | 168 | floor | wood |
| `cave-market` | 암단 소형 장터 · 차양 장식 | 2.90 × 1.89 × 2.17 | 108 | floor | 장식 |
| `cave-storage-door` | 저장굴 닫힌 목문 | 1.63 × 0.35 × 1.86 | 144 | floor | wood |
| `cave-work-lamp` | 암벽 걸이 작업등 | 0.25 × 0.72 × 0.47 | 88 | wall | 장식 |

## 공유 애셋과 저작 방식

기존 카탈로그에서 확인한 재사용 후보: `rock_small`, `rock_large`, `schist`, `bedrock-slab`, `fern`, `mountain-grass`, `stone_lantern`, `pier`, `palisade`, `cargo_crate`, `cargo_sack`, `cargo_basket`, `firewood-stack`, `stone-offering-altar`, `ruin_gate`. P1의 석회암·습윤 암반·풍화 판석·퇴적토 및 암반 profile, 기존 CTE 계단·교량·경사면을 사용한다. 자연 개구는 실제 지형을 깎고 목조 보강은 가장자리에 배치한다. 장식형 굴 입구·차양은 실제 통행을 만들지 않으며 저장굴 닫힌 목문은 고형물이다. 돌문 외형·목재 발판·난간·풀/고사리는 공유 애셋/CTE 우선; 새 파생 모델은 아직 제작하지 않았다.

## 배치

Object의 동굴 지역 태그를 고르면 한국어 이름과 썸네일로 검색한다. 종유석·뿌리는 실제 천장, 유석·덩굴·작업등은 실제 벽, 이끼는 임의 표면을 클릭한다. 면 법선으로 자동 정렬한다. 등불은 발광 재질과 가까운 4개 이하의 공유 광원 슬롯을 사용한다. 고형물은 기존 HPX 경로에서 이동·투사체를 동일하게 차단한다. GLB 메시/썸네일은 생성 및 저장했으며 개별 게임 카메라 미술 승인과 최종 배치 검증은 아래 보고서에서 추적한다.

## P3 확장

전문 수문/인양장치·잠운사·거대 석불·묵종은 이 파일에 이어 추가한다. 기존 ID, 계약 및 P2 실사용 결과를 보존한다.


### P2-R 부착 사용 계약 (기술 검사 통과, 미술·실제 부착 UI 검수 대기)

벽/천장 장식은 실제 표면을 클릭해 배치하고 한 개씩 Ctrl+드래그 및 복제 대상 표면으로 옮긴다. 속성에서 표면 법선 기준 회전·크기를 조정한다. 다중 이동/복제와 평면 변환은 안전하게 거부한다. 지형 수정 후 지지면이 사라지면 해당 편집은 취소한다. CI 48497012712에서 56/56 검사 및 P2 재질 편집·GLB 로딩·저장/재열기·F5 통과. 부착 UI의 이동/복제/회전 및 실물 게임 렌더 품질은 별도 미검증이다. master 발행 전이며 P3 애셋은 포함하지 않는다.
