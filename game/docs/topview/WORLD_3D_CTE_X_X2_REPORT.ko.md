# CTE-X X2 — 자유 시점 3D Sculpt 수직 실증

- 기준: X1 최종 결과 §7, master `f048676f27b53d1e9e8affc1ef35abc7fe2ca7ff`.
- 구현 브랜치: `work/cte-x2-sculpt-20261209`.
- 구현 후보: `7c3b75330d52f0c3978e75d8e2a4ec5f591e28e5`.
- 상태: **최종 기술 Gate 통과 / master 통합 / Pages 발행 및 공개 X2 실제 브라우저 확인 완료**. 사용자 미술 수락과 기술 검수를 구별한다.

## 1. 범위 및 기술 선택

`WORLD_3D_CTE_X_PLAN.ko.md`의 X2 vertical slice만 대상으로 한다. 기존 높이맵과 X1 Surface Profile을 보존하고, 선택적으로 `terrainBodies`를 추가한다. 전역 복셀화 및 별도 게임 엔진은 사용하지 않는다.

단순 정점 이동은 topology 변경이 불가능하므로 bounded local SDF + CSG + marching tetrahedra를 선정했다. 기본 primitive, local domain, metric sample interval, 순서가 고정된 sculpt operation을 원천으로 저장한다. 동일 lattice edge에서 동일 교점을 재사용하며 outward-wound 닫힌 삼각형을 발행한다. 사용자와 AI의 편집 경로는 같은 `previewTerrainSculpt` 평가기를 사용한다.

- 단위 m, 기본 간격 0.35 m (허용 0.2–0.5 m), 최대 body당 180,000 샘플/96 연산, 지도당 8 body.
- push 차집합, pull 합집합, smooth 국소 평균, 원형/사각형 단면, softness, X1 공통 seeded noise의 z-slice interpolation.
- 브러시 대상 body ID를 고정. 기존/예상 메시의 실제 삼각형 차집합으로 영향 표시. 바깥 반대 방향 법선을 갖는 변경 면이 발견되면 관통/분리 허용 플래그 없이는 전체 연산을 거부한다.
- 실제 terrain body mesh를 CTE packet collision 및 bodyRock render 표면에 동일 좌표로 발행. Z축 정렬된 위쪽 표면에 landable 표시. body solidAt은 독립 폐곡면의 oriented crossing을 사용하여 바닥/천장 사이 자유 공간을 구분한다. HPX는 기존 sweep/support를 사용한다.
- 현재 CTE 높이맵과 일반 body 사이의 범용 seam, 일반 다층 경로 탐색, 통합 카메라 가림은 X3. X4 신규 지도 유형/프리셋, X5 암반 미술, 임의 중력 및 동적 지형은 범위 밖.

## 2. 실증 지도와 사용법 (작업 브랜치)

정식 에디터 지형 팔레트의 **3D Sculpt 모드 / 3D 실증 지도**. 우클릭 드래그로 자유 시선, WASD 전후좌우, Q/E 상하, 휠 전후 이동. 기존 Height Map으로 전환 가능. 시점 바로가기: 동굴 입구/부유섬 하면. push/pull/smooth/빈 공간 지형체, camera/normal/X/Y/Z 방향, 반경/변형 거리/seed 등을 입력한다. 작업 평면의 높이를 지정하고 body primitive를 놓는다. 클릭 전 변경되는 면을 노란색으로 표시, 드래그 시 candidate를 표시, 릴리스 시 해당 candidate를 strict compile 후 저장한다. Escape는 취소, 기존 History와 Ctrl+Z/Y, 파일 export/import를 사용한다.

24×14 m 건조 scratch lab에 실제 관통 터널, 지면이 없는 void 영역에 독립 ellipsoid body를 놓는다. 유닛 spawn은 동굴 안쪽 실제 support에 지정. 높이맵에는 동굴 내부 대체용 가짜 바닥 또는 장식물 지붕을 추가하지 않는다. X1/공식 캠페인 맵의 source/packet에는 terrainBodies를 삽입하지 않는다.

AI CLI 예:
```sh
node topview/tools/cte-x2-sculpt.mjs lab /tmp/x2.hmap.json
node topview/tools/cte-x2-sculpt.mjs sculpt /tmp/x2.hmap.json /tmp/operation.json /tmp/x2-next.hmap.json
node topview/tools/cte-x2-sculpt.mjs body /tmp/x2.hmap.json /tmp/body.json /tmp/x2-body.hmap.json
```
operation.json = { targetBody, operation: { tool, center, normal, direction, radius, depth, shape, softness, randomness, variationMeters, seed, allowThrough } }. randomness/softness는 0–1. body.json = { id, center, half, options: { shape, step, margin } }. 새 경로만 쓰며 input을 덮어쓰지 않는다.

## 3. 기술 Gate 증거

| 검사 | 상태 / 증거 |
|---|---|
| 실제 X2 Node 기술 검사 | PASS 4/4 — [48274998133](https://github.com/sys8994/honro/actions/runs/48274998133), 코드 `1f43d36` |
| 결정론, watertight, seed, 반대면 보호, 실제 mesh/packet parity | PASS 동일 run. base 16,256 / tunnel 20,896 / pull 16,716 triangles |
| 실제 관통·자유 공간, 부유지형, 바닥/벽/천장 CTE collision | PASS 동일 run. collision 25,320 triangles; 내측 바닥 1.019113 m, 상부 6.4 m, 벽 y=8.717995 m, 천장 z=4.550991 m |
| 동일 body 분리/재결합 | PASS 동일 run. 추가 독립 계산에서 connected components 2→1; 최신 Node assertion 추가 |
| 실제 HPX 보행 | PASS 동일 run. (5,7,1.019113)→(8.942554,7,1.019113), 몸체 wall/ceiling sweep 최신 추가 검사 대기 |
| 기존 X1 및 Height Map 대표 검사 | PASS 18/18 동일 run |
| 실제 브라우저 조작 | FAIL 동일 run: 입구 가장자리 브러시가 반대편 보호에 걸림. `7c3b753`에서 안전 조작 위치/반경 및 camera를 수정. [재검사 48275420025](https://github.com/sys8994/honro/actions/runs/48275420025) |
| 캠페인 tracked source/packet 비교 | master 대비 Git 변경 파일에 캠페인 source/packet 없음. runtime-only build 전후 SHA-256 검사는 최신 Gate에서 실행 예정 |
| master / Pages | PASS — §6 발행 및 공개 에디터 검증 |

초기 [48273274477](https://github.com/sys8994/honro/actions/runs/48273274477), [48274485408](https://github.com/sys8994/honro/actions/runs/48274485408)는 inner floor support에서 실패했다. 0.30m slab이 0.35m lattice 사이에 사라진 것이 원인이었고, 실제 실증 shape를 1.0m 두께로 수정하여 바닥 support를 재검증했다. 이는 단순 assertion 완화가 아니다.

## 4. 명시적 한계 및 남은 검사

- 국소 고정 샘플 해상도 이하의 얇은 형상은 소실 가능. 보호는 대상 body의 실제 reverse-face diff를 기반으로 한 보수적 거부로, 일반 자유곡면 thin-shell 안전을 보장하지 않는다.
- 지정 domain 경계를 넘기는 stroke, body 전체 소거, 물/자동 수계/교량/기존 grotto와의 결합, 지도 전체 crop/resize/rotate는 이번 pilot에서 지원하지 않는다.
- 같은 Terrain Body의 연결/분리는 지원한다. 서로 다른 body ID 사이의 일반 Boolean 병합/높이맵 seam은 X3에서 검토할 범위.
- 미리보기는 bounded body 전체를 재샘플링한다. 드래그는 RAF로 묶되 GPU/대규모 CPU 최적화 및 실사용 지연은 아직 사용자 검수 전. 일반 Height Map 동작에는 해당 비용을 추가하지 않는다.
- 기본 capsule 보행 및 대표 충돌, 브라우저 실제 조작·저장/재열기, runtime-only build 및 campaign SHA 보존을 최종 Gate로 사용한다. 전 스테이지 클리어 및 반복 스크린샷을 수행하지 않는다.
- X1 보고서에 기록된 별도 HPX 공격 receipt와 HCE/Sodan clip baseline 실패를 X2 통과로 덮어쓰지 않는다.

**모든 필수 Gate가 실제로 통과할 때만 master 통합, Pages 발행, 공개 에디터 확인으로 진행한다.**

## 5. 최종 기술 Gate 및 통합

[Actions 48275420025](https://github.com/sys8994/honro/actions/runs/48275420025) — **SUCCESS**, 검증 대상 소스 `7c3b75330d52f0c3978e75d8e2a4ec5f591e28e5`, runner Node 22. X2 4/4, 기존 X1 및 Height Map 18/18, 실제 X2 및 X1 브라우저 검사 전부 PASS. 동굴 전면과 부유섬 하면 실제 pointer 조작, 대상 body 및 프리뷰 candidate 일치, 다른 body/heightmap 유지, Undo/Redo, Escape, HMAP export/reopen을 확인했다. connected components 2→1 assertion 포함. HPX 보행 최종 (8.942554,7,1.019113)m, swept actor 벽 접촉 (8.942554,8.717995,1.909113)m, 천장 접촉 (8.942554,7,4.550991)m.

`buildTopviewRuntime()`만 실행하여 20 native/adapter modules 발행 빌드 통과. 124개 추적 공식 CTE 원천/패킷의 SHA-256 목록 빌드 전후 diff 0. 기준 master 대비 Git diff에도 해당 경로 변경 0. 통합 트리에는 임시 branch-only workflow를 제외한다. 기존 X1 외부 회귀는 변경하지 않았다. 실기 사용자의 미술/성능 수락, 매우 얇은 shell 및 일반 body-to-body 접합은 이 PASS의 의미가 아니다. 공개 Pages 및 배포 바이트 검증 결과는 §6을 참조한다.

## 6. 공개판 검증 및 X2 종료 (2026-12-09 19:00 KST)

- 통합 master `e7da9b65bc4e2246130d0133dcefff9a16a81161`. 기준 master에서 15개 변경 파일, 공식 캠페인 원천/패킷 diff 0, 임시 workflow diff 0. [Pages 48276040210](https://github.com/sys8994/honro/actions/runs/48276040210) build/deploy 모두 SUCCESS.
- [공개 X2 실제 검수 48276164953](https://github.com/sys8994/honro/actions/runs/48276164953) SUCCESS: 공개 모듈 8개 byte-for-byte 일치 (editor, viewport, terrain-sculpt-lab, map, terrain-sculpt, movement, world3d-terrain, world3d-collision), 정식 [맵에디터](https://sys8994.github.io/honro/topview/editor/)에서 실제 Chromium 동굴 전면 및 부유섬 하면 pointer 조형, candidate/commit 일치, 타 body와 heightmap 불변, Undo/Redo/Escape/export/import PASS, 검수 후 주요 3개 모듈 byte 재확인 PASS.
- 기존 [종합 공개 검사 48276041441](https://github.com/sys8994/honro/actions/runs/48276041441)는 X1 보고서의 기존 `sodan-v7-bind-r2` clip 고정 assertion에서 FAIL. 전후 187개 공개 source attestation matched, DSS ready, HTTP/console/page error 없음. X2 또는 Pages 발행 실패가 아니며 기존 HCE/Sodan 담당 회귀로 남긴다. 해당 검사의 나머지 단계는 skip됐으므로 종합 PASS를 주장하지 않는다.
- 일반 카메라 가림, 범용 다층 항법, 높이맵/다른 body 간 seam 및 연결, 프리셋, 미술 고도화, 임의 중력, 동적 지형, 공식 캠페인 변경은 미착수. §4 제한 유지. smooth, 작업 평면, CLI는 코드 구현 및 공통 evaluator 경로이며 별도 실제 GUI/CLI end-to-end 증거는 이번 대표 Gate에서 확보하지 않았다. 실제 사용자 미술/조작성 및 큰 body 성능 수락은 미검수.
- X2 기술 vertical slice 종료. X3에 착수하지 않는다.
