# 담허 donor R1 — 얼굴 전면 개선 후보 (2026-12-11)

**상태: 검수 후보. 사용자 미술 미승인, HCE 에디터·게임 manifest 미반영.** 소단 F03의 Donor Adaptation 절차([지침](../../../../game/docs/topview/WORLD_3D_CHARACTER_DONOR_ADAPTATION.ko.md))를 담허에 적용했다.

## 원천과 권리

| 항목 | 값 |
|---|---|
| 얼굴 donor | [Mint — East Asian Man Head](https://mint.gg/free-3d-models/east-asian-man-head) |
| 라이선스 | 공개 페이지가 **CC0 1.0 Universal** 명시(2026-12-11 확인, 가입·표기 불요, 수정·재배포 허용, 텍스처 포함) |
| 원본 GLB | 1,363,328 bytes, SHA-256 `deb1173369cd5b089fa4403ae03342167f7b3c27352eed7f974bb93742766341` (19,348 tris, 2048² diffuse/normal/ORM) |
| 몸·복식·장비·리그·모션 | 기존 `art/characters3d/hce-r3/damheo.blend` (62본, 50 클립, 소켓) 그대로 |
| 후보 GLB | `damheo-donor-r1.glb`, SHA-256 `9976913463095c5aa45b5baeffba512a5bc7042f26c8917fa681bbda1d6fc29d` |

Mint의 같은 계열 `Old Man Head`(서양 80대 인상)와 `Middle Aged Man Head`도 검토했으나, 담허 원화의 동아시아 인상·“지나치게 노쇠하지 않음” 조건에 맞춰 젊은 동아시아 남성 두상을 미형 기저로 삼고 나이를 텍스처로 올렸다.

## 제작 내용

1. **정렬·접합**: donor를 0.158배, 눈 중점을 기존 담허 눈 위치(동공 간 64mm)에 맞춤. 셔츠·목 하단 삭제 후 목 링을 4차 푸리에 반경으로 정규화하고 옷깃 안(1.305m)까지 5단 연장. 가중치는 얼굴=기존 피부에서 전이, 목 연장부=높이 기반 head/neck_01/spine_03 혼합.
2. **두개골**: donor의 두꺼운 헬멧형 머리 볼륨과 앞머리 이중막을 타원 두개골(이마 보정)로 투영·평활. 상투 머리에 맞는 둥근 두상.
3. **얼굴형(원화 기준, 가우시안 변위 최대 7.5mm)**: 하관 길이, 꺼진 볼, 광대, 눈썹뼈, 깊은 눈, 코 길이, 턱각, 관자놀이, 입꼬리 처짐.
4. **나이 표현은 메시가 아닌 텍스처**: 새 UV(AgedUV)에 donor 색·노멀을 재표본화하고, 3D 위치 함수로 높이맵을 만들어 탄젠트 노멀로 합성. 이마 끊긴 가로주름, 미간 세로주름, 눈가 잔주름, 눈밑 처짐·애교살 접힘, 윗눈꺼풀 처짐, 깊은 팔자·마리오네트 주름, 입술 세로줄, 목 주름, 모공. 색은 손 정점색과 맞춘 그을린 피부, 채도 저하, 얼룩·검버섯, 눈두덩 그늘, 입술·볼 홍조 제거. 주름 골에는 거칠기 상승.
5. **머리·수염**: 정수리 상투(꼬인 쪽머리 + 갈색 노끈), 상투 쪽으로 빗어 넘긴 회백 머릿결 페인팅·노멀, 회색 눈썹, 늘어진 콧수염·턱수염·수염자국 페인팅, 늘어지는 염소수염 메시. 기존 HCE 머리·수염 조각과 구 얼굴 메시는 제거.

## 검증

- 내보내기: 애니메이션 50개(원본 NLA 트랙과 이름 일치), 스킨 1, 이미지 3(JPEG). 재현 스크립트 재실행 시 텍스처 바이트 동일.
- 대표 포즈(Idle·Cast·Hurt·Talk) Blender 렌더에서 머리·목 분리나 찢어짐 없음.
- **미검증**: 실제 게임 엔진/브라우저 캡처(스크린샷의 게임 시점은 Blender 근사), HPX actor geometry·소켓 재표본화, HCE 슬라이더 어댑터. 몸·소켓은 변경하지 않았지만 head 메시 교체이므로 승격 시 `sample_caster`/`sample-actor-geometry` 재실행 필요.

## 알려진 한계

- 관자놀이 앞쪽에 donor 머리 경계의 옅은 선, 귀 뒤 머리 텍스처의 작은 자국.
- 목 앞 연장부의 약한 세로 셰이딩 결(대부분 옷깃에 가려짐).
- 염소수염·상투는 단순 메시(LESS DETAIL). 형태 취향은 사용자 검수 대상.

## 재현

Blender 5.3 Python 모듈(`pip install bpy`), numpy, Pillow.

```sh
HONRO_REPO=$(pwd) DONOR_DIR=/tmp/donor SCRATCH=/tmp/damheo-donor \
  bash tools/character-pipeline/damheo_donor_r1/run.sh
```
