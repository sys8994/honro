---
name: honro-character-refinement
description: 혼로의 주인공·보스·NPC·몬스터를 제작하거나 형상·리그·모션·HCE·HPX 접점을 수정하고 출고판을 검수한다.
---

# 혼로 캐릭터 제작과 자가검수

[캐릭터 SOP 빠른 시작](../../../game/docs/topview/WORLD_3D_CHARACTER_SOP.ko.md#빠른-시작과-우선순위)이 현행 공정·비용·명령의 정본이다. 이 Skill은 작업 경로를 고른다. 과거 사례의 수치와 후보 반복 횟수를 새 작업에 부과하지 않는다.

1. 1막은 [종결 기준](../../../game/docs/topview/WORLD_3D_CHARACTER_ROLLOUT_PLAN.ko.md#1막-종결-기준)을 참조한다. 2막 이후는 스토리·게임 기획 재검토까지 보류한다. 재개 시 구형 장 목록을 그대로 실행하지 않는다. 최신 origin/master와 AGENTS, 실제 장의 ID·등장 조건, 승인 원화·시트, 출고 manifest·GLB·팩·HPX profile을 연다. 기존 기록에 보호 대상, 재사용할 배우와 원천, 검수할 사건, 진행 상태를 남긴다. 단순 수정이면 변경 부위와 연결된 경로에 집중한다.
2. SOP 역할표에서 화면 비중과 운동 계열을 정한다. 공용 모델 → 재질·복식 변형 → 체형·동작 조정 → 독자 리그 순으로 필요한 지점까지 투자한다. 사족·비행·비인간은 해당 지지·이동 방식으로 검사한다. 물리와 기본 오류 반려 조건은 모든 등급에 같다.
   - 경량 인간형이면 [공용 인체와 검사](../../../game/docs/topview/WORLD_3D_CHARACTER_SOP.ko.md#경량-인간형-몬스터와-공용-검수)를 먼저 쓴다. `act1_npc.py`와 `act1_hostiles.py`의 겹옷·손·지지발을 공유한다. 원종과 실제 배역·발동·중단을 대조하고 `node tools/motion-audit/light.mjs`로 바인드·스킨·전환을 검사한다. 기준 변경 시 정상·오염 표본을 모두 검증한다. 작은 실루엣과 복잡한 관통은 직접 본다.
   - 비인간형은 [계열별 제작과 접지](../../../game/docs/topview/WORLD_3D_CHARACTER_SOP.ko.md#비인간형-연결과-접지)와 [몬스터 연출](../../../game/docs/MONSTER_ART_PIPELINE.md#현재-full-3d-제작)을 적용한다. 승인 시트와 실제 배우 원천을 구별하고 구판·신판의 무효과 전신과 옆·뒤 실루엣을 대조한다. 실제 생성·합체·해제까지 추적하고 Blender 면 연결과 출고 GLB 감사, 사망 시 몸통 지지, 재개 시 잔해·효과·부착물 일치를 점검한다. [사족형·비행형](../../../game/docs/MONSTER_ART_PIPELINE.md#사족보행형과-비행형)은 `beasts.py`를 참조한다. 환경 고정물과 자세를 가진 구조물을 구분하고 인간형 한계는 이식하지 않는다.
3. [원천 조사](references/SOURCES.ko.md)와 실제 저작권 고지를 대조한다. 인간형은 [Donor Adaptation](../../../game/docs/topview/WORLD_3D_CHARACTER_DONOR_ADAPTATION.ko.md)과 [형상](references/SHAPE_FITTING.ko.md)을 적용한다. 사용자 편집 기저·승인 JSON·표정·고유 인상을 지킨다. HCE와 게임의 실제 판본, 옆머리·목 뒤·어깨, 손과 겹옷의 변형을 확인한다. [품질](references/QUALITY.ko.md)과 SOP §7·12의 HAND-LITE와 품질 보존 최적화를 따른다.
4. [Motion Reference](references/MOTION_REFERENCE.ko.md)와 [MOTION-P0](../../../game/docs/topview/WORLD_3D_MOTION_P0_ANATOMY.ko.md)로 원천·전사·출고 팩·게임의 같은 사건을 비교한다. 완성 여부는 [렌더 비교](../../../tools/motion-audit/review.mjs)로 여러 방향의 연속 장면을 보고 정한다. 먼저 망가진 단계에서 고친다. 발 통과와 체중 이동, 장비 접촉, 취소·회수와 가속·감속을 함께 본다. 저작은 오프라인에서 끝내고 HPX 상태·판정·저장과 원래의 정상 모션을 보호한다.
5. [독립 검수](references/REVIEW.ko.md)를 적용한다. 실제 출고품 생성 → 원화·기존판과 같은 방향의 실물 렌더 비교 → 변경 동작의 1배속·인접 프레임 확인 → 원인 분리 → 수정 → 같은 시각·카메라 재검수를 반복한다. 독립 검수자는 허용될 때 활용한다. 두 차례 같은 원인에 진전이 없으면 원천·기저·해결 층을 바꾼다. 해부학과 접촉 실패는 취향으로 넘기지 않는다.
   - [§12 역할별 예산과 1막 재현](../../../game/docs/topview/WORLD_3D_CHARACTER_SOP.ko.md#12-품질-보존-최적화-루프)을 적용한다. 원본을 동결하고 단면·붓결·관절 경계를 조정해 GLB 스킨 정점과 그림자 포함 제출량을 줄인다. 기존 17종 전용 고정 입력과 신규 원천을 구분한다. 주인공은 감량 GLB와 일치하는 접지 메타데이터로 팩을 굽고 `bake.mjs --check`로 재현한다. R5 최종 시점과 스킨 행렬, 근접 편집 양끝, HPX 접촉을 확인한다. 전장 교차 측정은 정적 깊이 재사용과 동적 그림자 갱신 횟수까지 맞춘다.
6. SOP 출고 명령과 관련 회귀를 실행한다. 지원하는 실제 장, 편집기, 배포판의 해시와 동작을 확인한다. 전후 증거, 실제로 본 범위와 미검증 사항을 구별한다. 자산만 준비된 상태와 게임 출고를 구분한다.
