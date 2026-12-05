# 스토리 정본과 원고·원천의 역할

[세계관·인물·정보 공개 정본](../STORY_CANON.md)에 현재 유효한 사실과 막별 인과를 직접 통합했다. [보이스 v2](HONRO_NARRATIVE_VOICE_GUIDE_v2.0.md)는 반응·복선·말투까지, [이야기 연결 규칙](../STORY_WRITING.md)은 안내/서술·큐·저장 경계를 소유한다. 새 작업은 이 본문과 해당 장의 승인 원고·실제 이벤트를 함께 읽는다.

## 원고·제작 원천

- 실제 승인 원고는 shared/data/narrative-current.json, shared/data/reviewed/act23-v4-ch*.json, shared/data/act4/reviewed.json 및 5·6막 소유 모듈에 있다. 행 ID·조건·화자·목격·분기·중단/재개를 보존한다. 파일이 있다는 것과 현재 Full 3D 진입점에서 실행됨을 구별한다.
- 원 사용자 [바이블](HONRO_FULL_STORY_BIBLE_v1.0.md)과 [개정 명세](HONRO_ACT2_ACT3_REVISION_AGENT_SPEC_v1.0.md)는 아래 바이트 검증을 유지한 역사적 입력이다. v4, 자유 경로 revision3, 피날레 및 수색 결정으로 바뀐 비살상·순차·담허 생사 미정 등을 현행 지침으로 병렬 적용하지 않는다.
- v4-planning/honro-v4-source-extracted.md는 사용자 v4 원문이다. 같은 폴더의 초안과 Phase A/B는 당시 제안·검수·이행 근거이며 승인 원고와 혼동하지 않는다. 아직 장별 검토가 남은 원천을 일괄 폐기하지 않는다.
- [6막 제작 계약](../planning/act6-finale-20261125/HONRO-ACT6-FINALE-REVISED.ko.md)은 상세 전투·지형·인수증의 담당 원천이다. 새 서사 정본은 현재 사실을 직접 서술하되 이 세부 제작 계약을 대체하지 않는다.

## 현재 구현 확인과 열린 차이

정식 3D 지도는 CTE 01–10이다. 11–60의 기존 서사·지도·원고·제작 자료는 후속 Full 3D 제작과 이전 저장을 위해 보존한다. 과거 Game/Workshop 검수 보고서는 해당 SHA 당시의 기록이다. 현재 구현 완료 증거로 재사용하지 않는다.

25/27은 5/4 도착점·두 동행과 자유 순서/진목·걷기·점프를 보존한다. 기존 Continue의 맵·목표·대사 payload/쪽·큐는 소급 교체하지 않고 새 판본은 명시적으로 참여한다. 18의 비살상은 옛 실행 계약이며 유헌 사망은 v4의 채택된 후속 설계다. 4막 priorDeaths:2와 막내 사망/큰애 실종의 차이, 현재 04-2 villageThread 앵커 누락은 서사 정본의 열린 항목에 기록했다.

## 첨부 출처와 바이트 검증 상태

Library에서 두 문서 전체(457/375줄, `has_more=false`)와 마지막 절까지 읽었다. 최초 저장은 full read 텍스트에 마지막 LF를 복원한 전사본이었다. 이 executor의 signed transfer는 실패했으나, 2026-10-14 최종 통합 때 부모 작업이 현재 Library flow로 실제 materialize한 원본의 크기·SHA256·말미 LF를 전달했고 아래 저장 파일과 모두 일치함을 대조했다. **원본 바이트 해시 검증 완료**이며 사용자 원문은 수정하지 않았다. 이 기록은 이 executor의 다운로드가 성공했다는 뜻은 아니다.

| 문서 | Library ID | 크기 | 원본 대조 SHA256 |
|---|---|---:|---|
| 개정 명세 | `libfile_54eb012141d88191b04b81a67fa30452` | 40253 | `4f18bb975531123aab80fd991cc25c08f0e55cc68f21cb2c99c87f227ef2267f` |
| 전체 바이블 | `libfile_111ce0f1b90c8191bd5de30dbd9bfe2f` | 34196 | `baf1948863cf5439d5bc3875eeb70320f1b4a1cc6aff1beebca04517201f6127` |

원본과 저장 파일의 마지막 개행은 개정 명세 LF2개, 바이블 LF1개다. Library read 텍스트는 각각 실제 원본보다1바이트 짧았다. 최초의 후보 LF 복원이 원본과 일치함을 최종 해시 대조로 확인했으며 문서 본문·개행을 다시 고치지 않았다.
