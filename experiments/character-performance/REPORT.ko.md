# 혼로 연목 실시간 3D 성능 검증

> 역사 원자료: 2026-11-29의 2D 전장/3D 배우 아틀라스 비교다. 현재 Full 3D는 별도 WorldActors 렌더 경로다. [현행 성능 규격](../../game/docs/topview/WORLD_3D_PERF_VEG_PLAN.ko.md#11-전투진입캐릭터-성능의-공통-측정-계약)이 측정·자원·품질 원칙을 직접 계승한다. 아래 구판 도구/worker/CPU skinning의 재현은 고정44424 원문과 Git 이력에서 수행한다.

2026-11-29 구판 24인 조깅 실험의 프레임 p95는 250.0 → 100.0 ms였다. 당시에는 포즈 아틀라스 발행과 화면 렌더 시계가 달랐다. 같은 모델·화질·배치를 동결하고 프레임과 자세 갱신 비용을 분리하는 방법을 계승한다. 이 수치로 Full 3D의 실기 성능을 추정하지 않는다.

[당시 실험과 반려 이유](https://github.com/sys8994/honro/blob/c3265642db188e4639b1ff3f92f4cc6fa4910c90/experiments/character-performance/REPORT.ko.md) · [현행 RPO 비교와 출고 비용](../../game/docs/topview/WORLD_3D_CHARACTER_ROLLOUT_PLAN.ko.md#1막-종결-기준)
