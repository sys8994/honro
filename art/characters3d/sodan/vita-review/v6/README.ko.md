# 소단 V6 — HONRO 자체 제작 텍스처 / CC0 형상 기반 검수 후보

2026-12-09. 사용자 요청에 따라 V5에 남아 있던 외부 VRoid 텍스처를 완전히 제거하고 독립적으로 제작한 텍스처/재질로 교체했다. **V6를 이후 소단 미술 작업의 권장 출발점으로 사용한다.** 인게임 정본과는 별개이며 사용자 미승인 검수 후보이다.

## 결과물

- [sodan-original-materials-v6.glb](sodan-original-materials-v6.glb) — 단일 GLB, 2,513,312 bytes, SHA-256 `3fff8364882b966e9b55aee581f6feda71b6ba25531f665a217a8ba1a9a80172`.
- [얼굴 정면/40°/측면](v6-face.jpg), [Idle 전신 4방향](v6-body.jpg), [Idle/BellRite/Spirit 포즈](v6-poses.jpg). 실제 V6 GLB의 CPU raster 진단 이미지. Blender나 게임 화면은 아니다.
- [재질 제작 코드](retexture_v6.py), [검수 렌더 코드](render_review.py), [검증 결과](validation.json).

## 외부 의존성 제거 및 권리의 구분

Vita는 VRoid Studio의 구버전 공식 샘플 β Ver AvatarSample_3이다. 공식 문서는 이 특정 샘플의 CC0를 명시한다. 기존 Vita donor 얼굴 및 눈/입/목의 geometry·UV는 해당 CC0 형상에서 유래하며, V3~V5에서 수정한 형상을 그대로 보존한다. 이것은 VRoid 계열 형상을 아예 쓰지 않는 새 얼굴 제작이 아니다. 대신 VRoid Studio 프로그램, 일반 프리셋 및 외부 텍스처 없이 V6의 재질 생성 및 사용이 가능하다.

- 공식 라이선스: https://vroid.pixiv.help/hc/en-us/articles/360014900113
- 원천: https://github.com/madjin/vrm-samples/blob/e16eb187100149a315ad92c3c9968f1d5baa6c7d/vroid/beta/Vita.vrm (blob 1d0e68333e7cee8f3df13b036aa55dc00a63282a). V2의 VRM metadata CC0와 출처 기록은 [이전 브랜치 README](https://github.com/sys8994/honro/blob/1b72358946343840a3839de2ee6086039b83c2b1/art/characters3d/sodan/donor-v2-vita/README.md).
- 일반 preset은 특정 CC0 샘플과 권리 조건이 다를 수 있다: https://vroid.com/en/studio/guidelines. 기존 작업에서 별도로 사용했던 VRoid 기본 얼굴/홍채 텍스처 등 정확한 재배포 조건을 확인하기 어려운 데이터를 비롯하여 외부 donor 이미지 전부를 V6에서 제거했다. 기존 V4의 자체 제작 머리카락 텍스처도 새로 생성했다.
- 원본 텍스처의 픽셀·알파 마스크를 읽어 합성/추적/변형하지 않았다. 기존 UV 및 3D 정점은 CC0 형상을 유지하는 데 사용했다. 모든 이미지 버퍼뷰를 버리고 새 PNG 9장을 작성했다. 기존 이미지 payload가 최종 BIN 어디에도 남아 있지 않음을 확인했다.
- 새 텍스처 9장: 치아/구강, 공막, 아이라인, 속눈썹, 눈썹, 갈색 홍채, 반사광, 얼굴 피부, 검은 머릿결. 피부는 실제 UV 삼각형의 위치를 바탕으로 자체 계산한 볼·눈·코·입술의 색 변화, 홍채는 동공/방사형 섬유/limbal ring/반사광, 눈썹과 눈가는 직접 설계한 곡선·알파 마스크, 머리카락은 고정 seed의 수치적 섬유 패턴이다. 목/절단면 단색도 얼굴색과 조정했다.
- 기존 HONRO 복식, 리그, 장비, 모션은 V5에서 그대로 계승한다. 각 원천은 기존 SOURCES 및 V2~V5 기록을 참조한다. 신규 외부 에셋 의존성은 추가하지 않았다.
- 이 범위에서 이전의 텍스처 출처 불확실성은 제거했다. 프로젝트 전체에 대한 법률 감사나 모든 외부 자산의 신규 라이선스 인증을 의미하지 않는다. 기존 V2 브랜치/커밋 및 V3~V5 개인 ZIP은 역사적 재현 기록으로 별도 존재하며, 이번에는 Git 이력을 재작성하거나 브랜치를 삭제하지 않았다. 예전 모델/텍스처를 새 후보로 재배포하지 말 것.

## 검증과 한계

V5에서 V6까지 2,973개 accessor의 실제 데이터가 완전히 동일하다. 52 애니메이션·67 관절·18,160 triangles, 노드/소켓/transform/skin/animation 정의 및 모든 메시 primitive 속성이 보존되었다. GLB를 다시 열어 기존 이미지 9개 제거, 새 이미지 9개 내장, 사용하지 않는 버퍼뷰 제거, 원본 이미지 payload 미잔존을 확인했다.

얼굴/전신/대표 자세 CPU raster를 생성했다. 정면·40°·측면에서 피부/눈/눈썹/입술의 인상 차이를 관찰하여 한 차례 보정했다. V5의 원화 유사성/복식 관통 등 기존 미술·기술 결함은 여전히 남는다. 사용자 미술 승인, 실제 Blender 편집 원천 재구성/가져오기, HCE/HPX 및 실제 게임 카메라·PBR 확인은 미실시. 실제 game GLB 또는 .blend를 바꾸지 않았다.

## 재현

Python 3, numpy, scipy, Pillow (CPU 렌더에 numba 추가). 정확한 V5 GLB (SHA-256 `b18960696c7658ca089bfbb95091e336fb89235486171f058a13fd3f3c5d1ef1`)가 담긴 개인 Library의 V5 ZIP은 역사적 입력일 뿐 V6 사용에 필요하지 않다. 재현에만 필요하다.

```sh
python retexture_v6.py /path/to/sodan-vita-fit-v5.glb sodan-original-materials-v6.glb
python render_review.py /path/to/sodan-vita-fit-v5.glb sodan-original-materials-v6.glb
```

재현 코드가 만드는 local-face-comparison.jpg는 로컬 비교용으로만 유지한다(V5 렌더 포함). 공개 검수 이미지에는 V6만 포함한다. PNG 인코딩 라이브러리 버전에 따라 재생성 파일 해시가 달라질 수 있으나, 커밋된 V6 바이너리는 검증 JSON의 해시로 고정한다.
