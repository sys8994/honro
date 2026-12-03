# MR-MAP 실제 저작 및 검수 보고 (2026-12-03)

**범위:** 01,03~09의 실제 Extension 후보 저작/기술 검수 완료. 02,10 직접 연결 정책. 공통 MAP-REST 실행기, 신규 아트, 실제 캠페인 수락 및 운영 배포는 미완. 기존 01/02 승인 CTE2, CTE3 기믹·사건·배치 원천을 유지한다. master 0d55975a에서 MAP-REST/SOP/기존 doodad catalog가 최초 확인 ba2fc3b3와 동일함을 재확인. 병렬 UI/ART 작업과 임의 병합하지 않았다.

## 재현 및 수락 근거
- 실제 저작: `author_rest.mjs`; 외곽 전용 scatter/검수 `polish_rest.mjs`; 실제 브라우저 `capture_rest.py`, `capture_rest_framed.py` (후자는 카메라 pose 설정만 브라우저 검사 중 임시 후킹, 운영 editor/runtime 변경 없음).
- 실제 [초기 실행](https://github.com/sys8994/honro/actions/runs/47082919174), [01/09 재시도](https://github.com/sys8994/honro/actions/runs/47083745014), [외곽 마감](https://github.com/sys8994/honro/actions/runs/47085068588). 마지막 실행 8개 장 및 collector 모두 success.
- `topview/editable/cte/act1-NN`에 final.hmap.json/final.receipt.json, rest-assessment.mapplan.json, rest-authoring.receipt.json, pre-rest.final.* 보존. 원본 plan/draft와 campaign.json 기존 ID 원천 유지. 확장 이후 검사용 plan은 별도. `topview/evidence/mr-map/NN`에 실제 화면과 검수 로그. 02는 원천 변경 없음 및 direct.json. 
- 모든 8개 장 실제 CTE strict, 기존 Plan assess, 6×6m 지지·건조/보행 가능, 실제 출발 경로 양방향 검사. 전투 높이/재질/void/기존 entity/Play Bounds/수계/구조 원천 비교 통과. 외곽 보완은 기존 terrain 전체를 보호하고 새 영역의 ecology만 국소 추가, 기존 entity와 지형은 보완 전후 동일. 외곽 추가 자연물 130개씩; 09/10에는 동일한 객체 공유. 프레임 성능 최종 수락은 아직 하지 않음. 마지막 browser editorIssues/pageErrors 모두 [].
- 01/03/09 확장 후 F5 진입 및 07 외곽 마감 후 F5 진입 실제 확인. F5는 캠페인 통합 수락이 아님.

| 장 | 휴식터 중심 world XYZ(m) | 접근 길이(m) | 고정 소품 | 외곽 자연물 추가 | 최종 패킷 revision | 실제 HMAP |
|---|---|---:|---:|---:|---|---|
| 01 | -3.8, 46.8, -0.717 | 12.29 | 11 | 130 | cte1-37198fd48d2b726d | [원천](../../../../../topview/editable/cte/act1-01/final.hmap.json) |
| 03 | -6, 34, 4.058 | 13.92 | 5 | 130 | cte1-50335b3091b332c1 | [원천](../../../../../topview/editable/cte/act1-03/final.hmap.json) |
| 04 | 49, 87.5, 0.89 | 28.91 | 5 | 130 | cte1-7e1f27d37457f3a0 | [원천](../../../../../topview/editable/cte/act1-04/final.hmap.json) |
| 05 | 16, 89.5, 2.153 | 17.04 | 5 | 130 | cte1-a40815f53ee2d4a8 | [원천](../../../../../topview/editable/cte/act1-05/final.hmap.json) |
| 06 | -6, 58, 2.314 | 17.77 | 5 | 130 | cte1-5e23fb8d138a8ed0 | [원천](../../../../../topview/editable/cte/act1-06/final.hmap.json) |
| 07 | -6, 110, 4.127 | 15.61 | 5 | 130 | cte1-6a333077406ab028 | [원천](../../../../../topview/editable/cte/act1-07/final.hmap.json) |
| 08 | 142, 89, 3.993 | 21.40 | 5 | 130 | cte1-7d15f3c0b9980f65 | [원천](../../../../../topview/editable/cte/act1-08/final.hmap.json) |
| 09 | -6, 87, 3.999 | 18.96 | 5 | 130 | cte1-a530dc4577c8c316 | [원천](../../../../../topview/editable/cte/act1-09/final.hmap.json) |
| 10 | direct, 09 동일 외곽 | — | 공유 | 130 | cte1-809a2d4de9ca5515 | [원천](../../../../../topview/editable/cte/act1-10/final.hmap.json) |
| 02 | direct, 원천 그대로 | — | — | — | 기존 | 원본 |

## 01 시그니처
- 주막 마당 Z=-0.717; departure (-1,46.8,-0.717) → canonical start (11.2,46.8,0.183). 실제 길이 12.29m/상승 0.90m/총 하강 0.011m; 1.2m/s 가정 10.242초. 실제 연속 재생 시간/연출 검증 아님. 
- hut/shed 등 실제 소품 11개, 장승/울타리 경계와 숲. 기존 여성 주민과 설오 preview는 검사용 임시 map만 사용; canonical 전투 배우 중복 생성 금지. 새 평상 2개와 생활 처마등 2~3개 필요. 소켓 XYZ/지면은 01 rest-authoring.receipt.json의 sockets에 있으며 새 GLB 실제 footprint/가림/접지는 배치 후 검수 필요. 따뜻한 빛·모닥불·주모 행동/대사/분위기 전환 및 timeline은 아직 미구현. 원본 연속 재생 없음. 미술 수락 보류: 실제 주막 식별성이 부족하고 일부 검수 각도에서 지붕/수목에 배우가 가려짐; 정식 휴식 카메라로 재검수. 일반 휴식터 가운데 빈 영역은 공통 자동 배치 공간.
- [01 실제 3D 마당/배우 테스트](https://github.com/sys8994/honro/blob/pilot/act1-cte3-production/topview/evidence/mr-map/01/11-tavern-actor-framed.jpg) · [경계](https://github.com/sys8994/honro/blob/pilot/act1-cte3-production/topview/evidence/mr-map/01/13-tavern-border.jpg). 편집기 테스트 영상/화면에 원본 전투 시작 배우와 별도 임시 배우가 같이 표시될 수 있으며 실제 runtime 중복 배치를 의미하지 않음.

## 남은 수락 및 인계
- 07 전장 이전 실패 해결: seed 129173, 세 교량 필수 이동 경로, 적 22 및 spawn 8, strict/F5 통과. 선택 shed 하나 경사 제한으로 미배치. `topview/evidence/cte3/07/technical.json`.
- 09/10 sharedParity=true, 개별 playBounds/배우 원천 보존. 10 restActive=false 정책 기록; 02 원천 그대로. 실제 direct transition 시험은 런타임 통합 후.
- [MR_MAP_HANDOFF.ko.md](MR_MAP_HANDOFF.ko.md) 계약 제안 및 고정 소유권. runtime 신규 field/API 정의하지 않음. 기존 HMAP Location ID rest-act1-NN 및 저작 receipt를 MR-1가 승인 schema/API로 연결하도록 인계. 실제 다른 세션의 수락/상호 합의 확인 전에는 합의 완료로 표시하지 않음.
- MR-1/ART/Story: 실물 부족 자산(평상·처마등·주모 동작/복식), 실내 아닌 실제 전면/마당의 분위기, 대사 row 및 flag migration, 휴식/정비/모닥불/과녁/이정표/동행 자동 배치, 실제 준비/보행/카메라·비동기·저장·skip·직접 연결/연속 영상 및 성능 수락. 맵 쪽 중복 구현 금지.
- 기존 CTE3 05 물막과 주박목/굴 사격 실제 기믹, 03~10 캠페인 adapter·사건/컷씬/승패/장간 전환·구판 저장 수락 조건 유지. 현재 후보 **master 병합/운영 배포 금지**. 최신 master 통합 및 전체 캠페인 수락을 먼저 완료.
