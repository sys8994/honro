# HONRO RPO · 그래픽 품질을 유지하는 비용 최적화

2026-12-14 · 진행 중 · [실행 정본](WORLD_3D_RPO_PLAN.ko.md)

## 범위와 조건

- 최신 master `aadde82`(Signature Arms 포함)에서 `codex/rpo-cost` 분기. CTE-A `7e12fef`는 A1 격리 작업. 발행 패킷·형상·삼각분할·캐릭터/HCE·모션 원본·저장 revision과 HPX 판정을 유지한다.
- 동일 Cloud Chromium, SwiftShader, 4 CPU 할당, 412×880 CSS, DPR .75, 309×660 월드, 터치, 모션 축소, 기본 그림자와 장별 기본 입장 카메라. Android·하드웨어 GPU 없음. 디버그 기본 프로필과 동행·장비, 편법 전투 없음. 환경 애니메이션 RNG 미고정. 새 브라우저 3회로 나눠 타이틀 버튼 등장 직후 03→05→03→05→03→(정비 빙호→허공터→복귀)×3→01 순서. 입력 시작부터 ready를 관측한 RAF까지와 Renderer 첫 제출을 분리한다. 적응 해상도 구간 제외. 05는 장 최초 방문이며 공용 자산은 03에서 준비된 상태다.
- 로컬 `bash _local/rpo/repeat.sh 3211 before`와 후보 3212. 기준 소스는 Git 기준판에서 동결, topview/src의 같은 지점에만 로컬 계측 삽입. gzip 스트림→문자열→JSON.parse, index, scene, 모델, draw, texStorage2D와 업로드 API 벽시계. 네트워크는 로컬 HTTP Resource Timing. 중첩 구간을 합하지 않는다. JS usedSize와 backingStorageSize는 CDP Runtime.getHeapUsage 약 120 ms 표본 최대와 강제 GC 후 값을 별도 기록. 10진 MB, 피크는 하한. OS RSS·GPU 실점유와 다르다.
- 03과 05의 압축 해제 JSON은 57.02/70.83 MB, 그중 collision 31.50/34.48 MB. 229401/282348면을 매번 일괄 객체화한다. 첫 쌍 post-GC 581 MB, backing 147 MB. 모델 11개와 모션 4팩 중복. 재진입은 CPU 적중 뒤에도 GL 생성과 첫 draw가 대부분이다. 다음 행동은 지연 충돌면, 공용 자산 및 GL 교체 비교다.
