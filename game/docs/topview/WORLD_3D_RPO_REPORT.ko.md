# HONRO RPO · 그래픽 품질을 유지하는 비용 최적화

2026-12-14 · 진행 중 · [실행 정본](WORLD_3D_RPO_PLAN.ko.md)

## 범위와 조건

- 최신 master `aadde82`(Signature Arms 포함)에서 `codex/rpo-cost` 분기. CTE-A `7e12fef`는 A1 격리 작업. 발행 패킷·형상·삼각분할·캐릭터/HCE·모션 원본·저장 revision과 HPX 판정을 유지한다.
- 동일 Cloud Chromium, SwiftShader, 4 CPU 할당, 412×880 CSS, DPR .75, 309×660 월드, 터치, 모션 축소, 기본 그림자와 장별 기본 입장 카메라. Android·하드웨어 GPU 없음. 디버그 기본 프로필과 동행·장비, 편법 전투 없음. 환경 애니메이션 RNG 미고정. 새 브라우저 3회로 나눠 타이틀 버튼 등장 직후 03→05→03→05→03→(정비 빙호→허공터→복귀)×3→01 순서. 입력 시작부터 ready를 관측한 RAF까지와 Renderer 첫 제출을 분리한다. 적응 해상도 구간 제외. 05는 장 최초 방문이며 공용 자산은 03에서 준비된 상태다.
- 로컬 `bash _local/rpo/repeat.sh 3211 before`와 후보 3212. 기준 소스는 Git 기준판에서 동결, topview/src의 같은 지점에만 로컬 계측 삽입. gzip 스트림→문자열→JSON.parse, index, scene, 모델, draw, texStorage2D와 업로드 API 벽시계. 네트워크는 로컬 HTTP Resource Timing. 중첩 구간을 합하지 않는다. JS usedSize와 backingStorageSize는 CDP Runtime.getHeapUsage 약 120 ms 표본 최대와 강제 GC 후 값을 별도 기록. 10진 MB, 피크는 하한. OS RSS·GPU 실점유와 다르다.
- 03과 05의 압축 해제 JSON은 57.02/70.83 MB, 그중 collision 31.50/34.48 MB. 229401/282348면을 매번 일괄 객체화한다. 첫 쌍 post-GC 581 MB, backing 147 MB. 모델 11개와 모션 4팩 중복. 재진입은 CPU 적중 뒤에도 GL 생성과 첫 draw가 대부분이다. 다음 행동은 지연 충돌면, 공용 자산 및 GL 교체 비교다.

## 충돌 인덱스

- 출고된 불변 캠페인 패킷의 XYZ·삼각형 ID를 그대로 참조한다. 셀은 순번을 들고 첫 조회 때 해당 면을 한 번만 구체화한다. 겹친 셀은 같은 객체와 sweep edge 캐시를 공유한다. 공면 edge 비트, 부동소수점, 삽입·동률 순서, 기존 판정 함수를 유지했다. 편집·허공터·선행 sweep 경로는 기존대로다.
- `node --expose-gc _local/rpo/parity.mjs`. 03·05·01 각각 RNG seed 32, 1200개 임의 지점 support/spans, solidAt, 반경 0/.18 sweep, occlusion, freeSegments, 전면 ID·법선·공면 비트까지 SHA-256 동일. 총 731776면. Node post-GC 인덱스 단독 증가분 274→26, 349→43, 264→26 MB. 넓게 흩어진 첫 질의 뒤 282→150, 352→160, 275→112 MB. 첫 질의 1200묶음은 548→499, 292→330, 369→350 ms로 분산·최초 생성 비용이 있다. 전체 인덱스 준비는 같은 표본 1895→1139, 1564→1161, 1332→903 ms. 관련 단위 9건 통과.
