# SIGNATURE ARMS — 작업 기록 및 완료 보고

- 기획: [WORLD_3D_SIGNATURE_ARMS_PLAN.ko.md](WORLD_3D_SIGNATURE_ARMS_PLAN.ko.md) (등록 752e254)
- 착수: 2026-12-14, 기준 origin/master `752e254`
- 작업 브랜치: `signature-arms` (독립 clone `/home/user/honro`)
- 상태: **진행 중** — 아래 체크리스트와 다음 행동으로 재개

## 1. 실행 체크리스트

- [x] 기획서·AGENTS·관련 런타임(첫 인칭 hold, 도구 VFX, 검 재형상, 지팡이 머리, 소단 소매) 대조
- [x] 공용 모듈 `topview/src/signature-arms.mjs` 1차 구현(정적 장식 + 배우별 빛·흔들림)
- [x] 게임(`world3d-actors.mjs`)·HCE(`face-editor/view.mjs`) 연결
- [ ] 실제 허공터 1인칭 대표 화면 검수(가로/세로) 및 결함 수정
- [ ] 회수·취소·재진입·기예 교체 상태 확인
- [ ] 관련 테스트·모션 감사 적용 여부·공식 빌드
- [ ] 캐릭터 SOP·기예 표현 정본·INDEX 반영
- [ ] master 통합·Pages 배포·공개판 확인

## 2. 구현 구조 (현재)

| 범위 | 위치 |
| --- | --- |
| 정적 장식(로드 시 1회, 게임·HCE 공통) | `signature-arms.mjs` `dressSignatureArms(scene, kind)` — 실제 뼈/소켓에 작은 메시를 붙이고 정점색 공유 재질 2종(무광/낡은 황동) 사용 |
| 배우별 빛·흔들림 | `SignatureArms` (entry.signature) — 가산 오버레이, 실, 촉 빛, 감쇠 진자 |
| 호출 | `world3d-actors.mjs` load(`dressSignatureArms`), createEntry, update(setPose 직후), remove |
| 1인칭 렌즈 | `userData.signatureArms==='lens'` 장식은 렌즈에서도 유지(focusView) |

## 3. 진행 기록

(갱신 중)
