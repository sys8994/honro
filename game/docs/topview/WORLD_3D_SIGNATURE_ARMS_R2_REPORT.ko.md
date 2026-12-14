# SIGNATURE ARMS R2 — 완료 기록

- 기준: [R2 정본](WORLD_3D_SIGNATURE_ARMS_R2_PLAN.ko.md). 착수 기준 origin/master `2d7ae4a`(MOTION-FINAL 포함, 겹치는 파일 없음). 작업 브랜치 `signature-arms-r2`.
- 상태: 구현·기술 검수·공식 빌드 통과, master 통합·Pages 배포(커밋·배포 결과는 §7). **미술·체감 최종 수락은 사용자 플레이**(§6).
- R1 기록([WORLD_3D_SIGNATURE_ARMS_REPORT.ko.md](WORLD_3D_SIGNATURE_ARMS_REPORT.ko.md))은 역사 기록으로 둔다. 표현 정본은 [기예 §7.2 R2 갱신](WORLD_3D_SKILL_REDESIGN.ko.md), 담허 머리는 [태세 §14](WORLD_3D_COMBAT_STANCE_PLAN.ko.md), 제작 규칙은 [캐릭터 SOP §10.1 R2](WORLD_3D_CHARACTER_SOP.ko.md).

## 1. 증거 (원격 보존)

- **GitHub Actions artifact `signature-arms-r2-evidence`** (30.6 MB, 90일 보존, 2027-03-14 만료): <https://github.com/sys8994/honro/actions/runs/49324437028> → 페이지 하단 Artifacts. API 확인: artifact id 16773863474, expired=false.
- 같은 파일을 브랜치로도 둔다(만료 없음, 브라우저로 바로 열람): <https://github.com/sys8994/honro/tree/evidence/signature-arms-r2>. master에는 원본 캡처를 넣지 않았다.
- 구성: `fp/` 실제 게임 1인칭(허공터, 1280×720, SwiftShader) `<인물>-<기예>-{1-ready,2-charge,3-charge-<확장형>,4-release,5-after}` — 설오 A13(곡사)·담허 M01(파문)·휘겸 S09(검기)·소단 O06(주박) 각 5장, 보조로 담허 M06(호리병)·소단 O01(혼행)·O03(방울, 기본/확장). `compare/` 인물별 준비·충전·확장형·발사 시트(`ev-*.png`)와 기본형/확장형 근접 비교(`cl-<인물>-{base,<확장형>}.png`). `closeup/` 휘겸 입사(기본·충전 물결·연혈·북극성 패), 소단 부적 파지·팔찌·방울.
- 발사(4)·직후(5) 장면은 발사 순간 카메라가 투사체/전술 시점으로 넘어가는 기존 연출 그대로다(발사 연출 자체의 1인칭 정지 화면은 촬영 불가, 소단 기록과 같은 제한).

## 2. 인물별 설계 — 무엇을, 왜, 어디에, 기예와 어떻게

| 인물 | 무엇 | 왜(서사) | 어디에(구현) | 기예 연결 |
|---|---|---|---|---|
| 설오 | 손잡이 아래 R1 술 대신 바람을 읽는 짧은 깃 두 장 + 기존 붉은 매듭·옥(귀환 표식) | 사선과 바람을 먼저 읽는 실전 궁수. 신궁 전설 대신 관찰의 도구 | `dressSeolo` 깃(`feather()`), 진자 흔들림은 바람 편향(`this.wind`) | 곡사: 활 위 팔을 따라 바람결 실(`bowWind`)이 흐르고 깃이 들려 날린다. 1인칭에선 화살축이 시선과 겹쳐 화살대 바람결이 작게 보이던 R1 약점을 활에서 읽히게 보완. 절명·강궁은 R1 계승 |
| 담허 | 물음표 고리 머리 폐기 → 벼락 맞은 고목 관두: 옹이 혹, 앞으로 완만히 기운 원가지와 잘린 끝, 뒤로 부러진 줄기 끝·가시, 결 따라 내려오는 그을린 자국 | 혈통·권위가 아닌 오래 수행한 법맥. 장식 대신 재질과 흔적 | `damheo-staff.mjs` `staffHeadLine()`·`scorch()`. GLB·소켓·`Held` 100% 가중 불변, `StaffFork`는 원가지 끝 아래 나무 표면(테스트 <6 mm) | 파문 결 빛이 머리 원가지 끝에서 응축(발점 일치). 호리병 봉인 주사색과 확장형 부적 주사가 같은 붉은 먹 언어 |
| 휘겸 | 守心 폐기 → 날 길이 약 67%(코등이 위 .112~.662 m, 양면) 성좌 입사: 운문 두 획, 금빛 북극성, 북두칠성(첫 별 금빛), 소성좌 셋, 금빛 고리별, 끝으로 가늘어지는 자오선. 어두운 홈 안 은선 | 지워진 방계 왕가의 잔향을 사인검의 천문·벽사 계보로 절제. 한자·가짜 문자 없음 | `hwigyeom-blade` 위 `SignatureHwigyeomInlay` 띠: 뼈 공간 스킨에 광선으로 표면 높이를 찾아 +0.35 mm 밀착, 48×2400 캔버스 텍스처 | 검기: 코등이 쪽 별부터 날끝으로 차례로 깨어나 칼날 백색화와 합류, 발사 뒤 은빛 잔향(`inlayGlow` uFlow). 연혈: 문양을 따라 검붉은 맥박 |
| 소단 | 방울을 낡은 무광 황동(어깨 쪽 검고 녹 얼룩) 껍질로, 입구 위 끊긴 고리·이은 고리 띠 음각. 팔찌는 손목 단면 맞춤 세 바퀴. 부적은 검지·중지 사이 | 혼을 소유하지 않고 붙들어 보내는 영매. 끊긴 고리=보낸 혼, 이은 고리=돌아올 길 | `bellShell()`(Held 스킨 복제, 매끈 법선 +0.6 mm), `wristFit()`, `paperHold`(PaperCast 아래 고정 노드 `Paper`) | 혼행·주박 실이 팔찌 원판→손가락→혼불·부적 순서로 흐름. 방울 기예 빛은 입구 띠 고리 문양에서만(`bellMask`) |

계획 대비 축소: 설오 깍지·가죽 보호대, 담허 삼베 감개·청동 띠의 신규 조형은 하지 않았다(R1 손잡이 감개 유지). 1인칭에서 가장 가까운 활 윗팔·관두·칼날·방울에 미술 예산을 썼다(LESS DETAIL).

## 3. 외형 확장(looks) 시스템

- 위치: `topview/src/signature-arms.mjs` — `lookSlots`(인물별 부착 슬롯: `bow.upper`, `bow.grip`, `staff.crown`, `hilt.pommel`, `bell.tassel` 등), `pieceBuilders`(조각 지오메트리 공유 캐시), `signatureLooks`(외형 키 → 슬롯 조각·문양 레이어·기운 프로필), `resolveLook(kind,key)`(모르는 키·다른 인물 키는 `<인물>.base`로), `SignatureArms.setLook(key)` / `clearLook()`.
- 키는 외형 전용 이름(`seolo.homeward`)이며 게임 itemId·장착·스탯·저장·UI·규칙과 연결하지 않았다. 정상 게임 기본값은 항상 R2 기본형. 별도 장비 엔진·꾸미기 UI 없음.
- 확장형 1종씩: 설오 `seolo.homeward`(귀로의 깃 — 위 팔에 두 번째 깃 매듭, 곡사 바람결 초록빛·잔향 1.8배), 담허 `damheo.storm`(뇌격 부적 — 관두에 붉은 주사 부적, 결 빛 청회색 박동), 휘겸 `hwigyeom.polestar`(북극성 — 입사에 금선·금점 레이어, 칼자루 끝 패, 잔향 .75), 소단 `soulplaque`(혼패 — 방울 아래 끈과 작은 패·술, 방울 빛 연보라 1.25배).
- 계약(테스트로 확인): 같은 입력에서 기본형/확장형의 빛 세기 시간열·발사 시점이 같고 색만 다름, 뼈 변환 불변, 배우별 독립, 같은 키 재적용 무변화, 해제 시 추가 노드 0·기본 조각 복구, dispose 정리.
- 향후 아이템 연동 진입점: 매핑 표(itemId → 외형 키)를 둔 쪽에서 `entry.signature.setLook(key)`만 호출. 이번 과업에선 의도적으로 연결하지 않음.

## 4. R1 결함 재검수 결과 (실제 1인칭 + 수치)

| 결함 | 원인 | 조치 | 결과 |
|---|---|---|---|
| 소단 부적 손가락 관통 | 부적 판 위치가 손바닥을 통과(최대 10.4 mm) | `Paper`(트랙 없는 고정 자식)를 검지·중지 사이로 재배치, 글씨 거울상은 y축 180° | 전 클립 최대 2.4 mm 접촉(CurseDraw/Curse), 발사 소켓 불변 |
| 소단 팔찌 손목 관통·소매 정합 | 원형 고리가 실제 손목 단면과 불일치 | 스킨 단면 24방향 최대 반경 + 4.2 mm 여유로 고리 생성 | Summon·LandHard 1.1 mm(끈 안쪽 면만, 실 중심은 피부 밖), 나머지 0. 렌즈 좁은 소매와 겹침 없음 |
| 소단 기운 경로 경유점 순서 | 실이 원판→대상→손가락 순으로 꺾임 | 원판→손가락(중지 뿌리/검지 둘째 마디)→대상 | 테스트 추가 |
| 담허 호리병 봉인지 1인칭 | R1에서 반대면 | MOTION-FINAL 새 파지에서 1인칭 보이는 면으로 확인(M06 충전 캡처) | 추가 변경 불필요 |
| 설오 곡사 1인칭 가시성 | 화살축 바람결이 시선과 겹쳐 작음 | 활 윗팔 바람결 실 + 깃 바람 편향 | A13 충전 캡처에서 활에서 읽힘 |
| (추가) 휘겸 입사 뒷면 누락·광택에 묻힘 | 이중 감기 뒤집힘으로 뒷면 컬링, 밝은 강철에서 은선 대비 부족 | 단일 감기, 어두운 홈 외곽선·별 확대·띠 폭 확대 | 근접 양면 확인 |

## 5. 검사

- `node --test topview/tests/signature-arms.test.mjs`: 9/9 통과(R2 유물·입사 범위·관두·부적 파지·looks 계약·기운 동일성·실 경로 추가).
- `npm run test:full3d`: 794 중 785 통과, 9 실패 — 전부 착수 전 기준(11건)에 있던 지형/CTE/타이틀 실패(경사 fitting, F5 Extension socket, Pine Gate HMAP, world3d-art/elevation/terrain 파일). 신규 실패 0.
- `npm run audit:motion`(부적 재배치 후): 1249 소견, 심각도 3 이상 21, 실패 0, 관절 범위 초과 0, 프레임당 45° 초과 손 회전 0.
- `npm run build`: 통과. Linux 환경 드리프트(index.html, cte-act1-01/02/05/06/07 패킷, dss-title-naru 해시·native.json 그 경로)만 바뀌어 되돌림. signature-arms는 네이티브 모듈이라 번들 산출물 변화 없음.
- HCE·얼굴 에디터는 같은 `dressSignatureArms`를 호출해 기본형을 그대로 보여 준다(확장형은 게임 런타임 전용).

## 6. 사용자 판단 남은 항목

- 미술 수락: 관두 실루엣의 무게감, 성좌 입사의 밝기(1인칭 준비 자세에선 칼날이 거의 옆면이라 충전·근접에서 주로 읽힘), 방울 황동 톤, 깃 크기.
- 팔찌는 손목에서 약간 헐겁게 보임(관통 0을 우선).
- 발사 순간 1인칭 정지 화면은 카메라 전환 때문에 캡처 불가 — 플레이로 확인 필요.

## 7. 통합·배포

- 최신 origin/master `a5a8a0d`(전술 카메라·CTE-A 포함, 겹치는 파일 없음)로 재정렬 후 비강제 push: master `2e49c54`. 재정렬 뒤 관련 테스트(signature-arms·sodan-tool-vfx·hand-reach·equipment-motion·camera-arm·hce-damheo) 40/40, 실제 게임 1인칭 담허 M01·설오 A13 충전 재촬영 정상.
- [pages build and deployment](https://github.com/sys8994/honro/actions/runs/49327458736) 성공, [Verify public topview campaign](https://github.com/sys8994/honro/actions/runs/49327462314) 성공.
