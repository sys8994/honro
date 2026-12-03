# 1막 강 건너 엄호와 폭포 협공

이 문서는 처음 강과 폭포를 캠페인에 연결한 판의 제작 기록이다. 현행 지형 리비전 5의 수면·원화·보행 및 촬영 결과는 [강·폭포 전장 교정](ACT1_RIVER_ART_REVIEW.md)에 있다.

## 2장 강 건너 상여길

설오는 북안에서 시작하고 담허·연실·상여꾼은 남안을 따라 나루로 향한다. 첫 까마귀가 행렬을 덮치는 구간에서 설오는 제자리에서 강을 가로질러 평사를 쏠 수 있다. 산개가 상여 가까이 붙으면 운구가 멈춘다. 북안을 따라 사격 위치를 옮기거나 서쪽 버들다리·동쪽 갈대다리로 건너 근접 엄호할 수 있다. 원래의 인물, 상여 피해·실패, 증원, 도착과 최후 습격 조건을 사용한다. 첫 만남과 캠프·습격 대사는 두 강둑의 지리를 따른다.

최초 이식판에서 첫 습격의 평사는 중간 지점 (855, 2652)의 보행 불가 수면을 지나 원래 까마귀에게 79 피해를 주었다. 이전 지형에서 획득한 일반 이어하기 저장을 로드해 이동·포격·턴을 가속 시뮬레이션한 결과 13라운드에 승리했다. [북안에서 보이는 상여와 첫 날짐승](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/river-fields/river-support.webp)

## 5장 폭포 틈의 한 발

담허가 서편 물길진에 서면 낙수 두 줄기가 좌우로 벌어진다. 설오는 남서 물굽이의 사격터에서 북동쪽 동굴의 주박목을 겨눈다. 담허가 떠나면 물길은 닫힌다. 주박목을 부순 뒤 옆의 실이 당겨지는 사건과 남은 두 적 행동은 원래 임무를 따른다. 발판 위로 뛰어오를 필요가 없다. 솔숲 보초에게는 사격터 서쪽에 별도 발점을 주었다.

최초 이식판에서 연못의 화면 투영 외접 범위는 약 481 × 481 지도 px이며 윤곽 면적은 약 99,146 지도 px²이다. 앞의 깊은 물과 양쪽·뒤의 높은 암반이 이어져 동굴의 주박목에는 보행 경로가 없다. 양쪽의 높은 절벽은 같은 화강암 면 타일 여섯 개를 겹쳐 잇고, 절벽 뒤에는 숲마루·암석·유입수가 이어진다. 가운데 낙수는 절벽·영구 낙수 원화 한 장과 물장막 한 장을 합성한다. 전면 능선은 화면에서 북서–남동 약 +45°, 물이 떨어지는 방향은 화면 수직이다. 닫힌 낙수의 중앙 낙차는 약 268 지도 px로 기준 설오(64 px)의 약 4.2배다. 기울어진 능선의 물끝은 골마다 길이를 달리해 절벽 발치의 못에 닿는다. [숲마루와 연못, 남서쪽 사격터](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/river-fields/waterfall-basin.webp)

같은 사격 발점 (4536, 2795.4)과 같은 평사·세기에서, 실제 담허가 진을 떠난 상태의 화살은 물에 쓸려 0 피해, 다시 진을 연 상태의 화살은 주박목에 80 피해를 주었다. 실제 조준 각도는 월드 기준 −54.59°, 화면 기준 −44.04°로 전면 능선과 거의 직교한다. 열렸을 때도 측면 두 점은 유체 안이었고 중앙만 마른 사선이었다. 이전 지형에서 획득한 일반 이어하기 저장은 8라운드에 승리했다. [기본 배율 닫힌 상태](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/river-fields/waterfall-closed.webp) · [같은 카메라의 열린 상태](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/river-fields/waterfall-held.webp)

## 재현과 한계

새 장의 통제 검사는 일반 캠페인 장을 열고 준비 발점을 배치한 뒤 실제 사격·진 유지·이동 충돌·승패·다음 장 진입을 검사한다. 저장 재생은 정상 이어하기로 시작해 이동·조준·사격·수비·턴을 엔진에서 가속한다. 두 종류의 결과와 저장 원본 SHA-256을 기록했다. 라운드 수는 한 재생의 결과이며 난이도 통계나 사람의 플레이 시간으로 해석할 수 없다. 비행 중 저장된 모든 가능한 투사체 배치의 결과를 재현하지는 않았다. [측정 원본](https://github.com/sys8994/honro/blob/52ebcffb1119db9fb4f454b446c9fc330f69b3c9/game/docs/topview/evidence/river-fields/results.json)

프로젝트의 정적 서버를 띄운 뒤 다음 명령을 사용한다. `EARNED`에는 이전에 정상 진행으로 생성한 chapter-2.json과 chapter-5.json이 있는 디렉터리를 지정한다.

```sh
python topview/tests/campaign_field.py --base "$BASE" --missions --chapters 2 5 --out /tmp/river-missions
python topview/tests/simulate_campaign.py --base "$BASE" --checkpoint "$EARNED/chapter-2.json" --stop-after 2 --out /tmp/river-2
python topview/tests/simulate_campaign.py --base "$BASE" --checkpoint "$EARNED/chapter-5.json" --stop-after 5 --out /tmp/river-5
python topview/tests/river_views.py --base "$BASE" --out /tmp/river-views
```

## 다른 장에서 높은 암벽 쓰기

1. `editable/act1/fields.py`의 이동 불가 윤곽에 실제 고원과 수면을 지정한다. 맞힐 수 있는 고정 과녁에는 독립 월드 좌표를 둔다.
2. `HIGH_RIDGES`에 화강암 면 타일의 지면 앵커와 배율을 등록한다. 면의 발치가 지형 윤곽을 잇도록 양 끝을 겹친다. `HEADWATERS`는 꼭대기의 물줄기다.
3. `compile-act1.py`로 지도 데이터를 만들고 `bake-campaign.py`에 바꾼 장 번호만 전달해 타일과 그림자를 굽는다. 중앙 폭포 원화를 바꾸면 `pack-fall.py`로 마른 암벽, 중립 물결, 낙수 프레임, 발치 포말을 함께 등록한다.
4. 기본 배율로 발치, 수원, 겹치는 면과 통과 가능한 사선을 확인한다. 줌을 줄여 주변 수목과 연못, 플레이어의 접근로를 한 화면에서 확인한다.
