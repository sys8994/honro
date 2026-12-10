# HONRO ENV-A2 R2 — 작업 및 미술 검수 상태

2026-12-10 · **R2 미술 검수 후보 / 발행 미완료**. 기준 master `6d65d6c`, 작업 브랜치 `work/env-a2-r2-art-reset-20261210`, GLB 반영 커밋 [185ba18](https://github.com/sys8994/honro/commit/185ba188d68d9e5ebe35cb85d39d94273b5c40fc). 사용자가 이전 ENV-A2 미술을 반려했다. 본 보고서는 기술 완료 및 최종 미술 통과 선언이 아니다.

## R2-1 기존 판정 및 아트 디렉션

기존 P2 `cave-kit.mjs`는 직육면체 기반 건축, 균일한 matte vertex color, 비발광 material roughness .87/metallic 0이었다. 실제 소스에 사용자 지적과 일치하는 제작 한계가 있다. 이전 장면의 실물 화면을 이번 작업에서 직접 다시 보지는 못했다.

| 자산 | 판정 | R2 현황 |
| --- | --- | --- |
| cave-stone-house | 재제작 | 새 GLB; 석재 조합·낮은 겹침 지붕·기단·목문 |
| cave-lean-house | 재제작 | 새 GLB; 불균일 기둥/기단, 비대칭 처마와 뒤쪽 암체 보강 |
| cave-market | 재제작 | 새 GLB; 처짐, 수리 차양, 비대칭 보강 |
| cave-storage-door | 재제작 | 새 GLB; 불균일 문틀·판재·보강 |
| cave-timber-gateway | 재제작 | 새 GLB; 비틀린 지지목과 석재 받침 |
| cave-jar | 재제작 | 새 GLB; 옹기 연속 실루엣/입술·뚜껑 |
| cave-workbench | 재제작 | 새 GLB; 다리·덧댄 상판·작업 흔적 |
| cave-oil-lamp, cave-candle, cave-work-lamp | 재제작 | 새 GLB 3종; 기존 불꽃 좌표의 부착 방향 보존 |
| cave-stalactite, cave-stalagmite, cave-stone-column | 재제작 | 새 GLB 3종; 명시적 자연 단면 및 부속 생성물 |
| cave-flowstone, cave-moss, cave-root, cave-vine | 재제작 | 새 GLB 4종; 유석 흐름과 낮은 이끼, 분기 경로 |
| cave-fallen-rock, cave-fungi | 유지 후보 | R2 대상 외, 기존 데이터 유지; 미술 승인 아님 |
| 암단 발판/목교/난간 | 보완 | 기존 CTE의 지지·충돌 형상 유지. 동일 damp_dark_wood 공유 색·normal·roughness map 후보 적용; 기하 리워크 미완료 |
| 잠운사 cave-jamunsa | 보완/재작업 후보 | 원본 소스 확인. 전각·기단·기와 실루엣과 소켓 유지, 박스 본체·석재/목재·암벽 접점 재검수 필요 |
| 석불 cave-relief-buddha | 재조형 검토 | 원본 소스는 다층 loft 및 Gaussian 얼굴; 실제 얼굴과 암체 접합 품질 시각 검수 필요. 현 GLB 유지 |
| 묵종 cave-mukjong-hung/seated | 보완 후보 | 원본 소스에서 빈 종·부품·동일 원형 확인. 두 자세·하부 충돌 유지, 청동 산화·침착 재질 및 심연 구도 재검수 필요 |
| cave-waterwheel, cave-hoist | 보완 후보 | 원본 부품·축/도르래/하중점 소켓 확인. 반복 목재·철물 풍화 미술 및 실제 수계/작업턱 접합 후 보완 |
| cave-stone-gate-open/closed | 보완 후보 | 원본 실제 개구/상하 이동 계약 유지. 반듯한 문설주와 문짝 풍화·암체 접합 보완 |
| 그 외 P3 시설 | 유지 후보 | 실제 장에서 미술 검수 후 선별. 삭제/배치 ID 변경 없음 |

[아트 바이블](ART_BIBLE_ACT2.md)이 R2의 미술 정본이다. 자산 ID를 삭제하거나 다른 ID를 만드는 대신 반려된 모델 bytes를 후보 브랜치에서 교체했다. 원본은 기준 SHA에 보존된다.

## R2-2 실제 제작

- 실제 GLB 17, 같은 모델/UV의 간이 CPU 투영 썸네일 17. [원천](../../../experiments/environment-3d/scripts/cave-kit-r2.mjs), [생성 인벤토리](../../../experiments/environment-3d/scripts/cave-r2-inventory.json), 기존 `cave-kit.mjs` 재생성 경로 연계.
- 10개 공유 재질 계열에 96×96 base color, normal, metallic/roughness 텍스처를 정의했고 비발광 표면에 각 의미에 맞는 PBR을 사용한다. 파일마다 실제 사용 map만 내장하며 런타임 전역 material cache 통합을 만들지 않는다. 발판 목재는 같은 source의 3개 map을 기존 loader 캐시로 읽는다. 임시 파라미터를 사용자에게 노출하지 않는다.
- GLB 생성 시 정점/UV/normal count, 유한성, bufferView 정렬 및 범위, 헤더 파일 크기를 검사했다. 17/17 구조 검사 통과. 이는 Khronos validator나 실제 브라우저 렌더 결과가 아니다.
- 후보 모델 범위는 기존 중심·외곽 규격으로 맞췄다. 일부 기단은 16mm, 뿌리는 22mm 정도 기준면 아래로 내려간다. 이끼는 0.043m 두께(이전 기준 0.08m). 벽등은 기존 불꽃 [0,.303,-.29] 부근과 벽 부착 축을 보존한다. 기존 collisionRings/metadata는 변경하지 않았으며 실제 새 형상과의 접합/충돌 일치 검사는 아직 완료되지 않았다.
- 간이 모델 렌더에서 지붕 판재 방향, 지붕 겹침, 벽등 축 오류를 발견/수정했다. 모든 오브젝트 후보를 간이 렌더로 확인했지만 실제 CTE 화면, PBR 조명, 정상맵 반사, 접촉 그림자, 현장 텍스처 크기/반복은 검증되지 않았다. 일부 형상은 여전히 기초형 조합이 보이며 art bible 최종 수락 보류.
- 실제 소스/기술 경계: 현 환경에서 로컬 Git DNS 및 Blender 접근 불가. GitHub API로 후보를 커밋했다. 직접 조형은 코드로 명시적으로 저작한 메시이며 수작업 Blender 조각은 아니다. texture map은 공용 결정론적 저작; 주요 랜드마크의 실제 재작업은 미수행.

## R2-3 대표 장면

기존 `createEnvA2FinalLab`에 요청의 5구역이 있다. 이번 작업에서는 지형·배치·게임 시스템을 변경하지 않았다.

| 장면 | 결과 |
| --- | --- |
| 동굴 입구 | 실제 화면 미검증 |
| 자연 공동 + 수계 | 실제 화면 미검증 |
| 동굴 마을 암단 구역 | 독립 민가/장터 간이 메시 렌더 후보 확인; CTE 장면 미검증 |
| 잠운사/석불 | 기존 모델 유지, 실제 미술 및 재작업 미완료 |
| 묵종 + 심연 | 기존 모델 유지, 실제 미술 및 재작업 미완료 |

후속 필수: 기존 런타임의 textured GLTFLoader·카탈로그 썸네일·wall/ceiling 부착·HPX hull/개구/소켓, 기존 장면의 실제 미술 카메라, 발판 외형과 조명의 정합을 확인한다. 실제 비교에서 필요하면 핵심 민가 지형 적응 형상·석불/묵종 등 랜드마크 재조형 및 표면을 더 보완한다. **R2-3 미완료로 master 병합/Pages 배포 보류**. CI 실행 및 성공은 해당 run의 실제 결과로 기록한다.
