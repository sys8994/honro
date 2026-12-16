# 소단 V7 — 얼굴·두상·헤어 리파인먼트 (2026-12-09)

**상태: 실제 GLB 제작 완료 / 시각 검수 후보 / 미술 승인·HPX 통합 미검증.** 정식 인게임 모델은 교체하지 않았다. 당시 계획한 다음 얼굴 개선 작업은 V7을 출발점으로 삼되 V6를 비교 기준으로 보존한다.

## 입력과 목표

- V6: [GLB](../v6/sodan-original-materials-v6.glb), [V6 인계](../v6/README.ko.md). 원천 master commit 49a0f3050b1891eaf9e14439c0daed9b0b49ea4c.
- V6 SHA-256: 3fff8364882b966e9b55aee581f6feda71b6ba25531f665a217a8ba1a9a80172. 작업 환경에서는 보관된 V5와 V6 재질 생성 레시피로 복원 후 이 해시와 일치함을 검증했다. 이후 V6만으로 V7 재현 가능.
- 실제 원화 확인: art/portraits/approved-v1/sodan.png, tools/party-forge/references/260916_소단_캐릭터시트.png.
- 사용자의 요청 범위: 기존 V6의 미형 및 전체 인체와의 조화를 보존하면서 눈·코·입·두상·머리카락을 한 차례 더 개선. 몸통, 복식, 장비 재제작이나 donor 교체는 하지 않는다.

## 작업 방법 및 경과

1. V6의 실제 정면·사선·측면과 전신 렌더를 원화와 비교했다. 코의 측면 돌출, 상대적으로 강한 눈매, 대칭적인 V자 가르마, 얼굴 측면 윤곽과 묶은 머리의 형태를 우선 개선 대상으로 선정했다.
2. [tune_v7.js](tune_v7.js)는 V6 메시의 bind-space 위치를 제한된 연속 변형으로 수정한다. 얼굴·눈 주변·눈썹·속눈썹·목의 대응 영역에 공통 변형을 사용하되 구강 내부에는 별도 후퇴, 헤어에는 별도의 연속 변형을 적용한다. 법선은 변형 Jacobian의 cofactor로 갱신한다. 기존 자체 제작 홍채 텍스처는 유지하고 baseColorFactor만 [0.79,0.75,0.72,1]로 어둡게 조정한다. 입술과 턱·광대, 두상은 보수적으로 조정한다. 눈 크기 및 전신 비례의 큰 변화는 피했다.
3. 첫 후보 렌더 후 검증에서 앞머리 삼각형 하나의 법선이 기존 방향으로부터 90도 이상 회전한 것이 확인되었다. 긴 앞머리 변형 강도를 낮추어 최종 V7을 재생성했다. 최종 검사에서 그러한 삼각형과 새로 면적이 90% 이상 감소한 비퇴화 삼각형은 모두 0건. 이는 전역 자기교차 부재를 증명하지 않는다.
4. 실제 GLB CPU raster 비교: 얼굴 0°, +40°, +90°, -40°; Idle 전신 0°, 40°, 90°, 180°; Idle 1.0s, BellRite 0.5s, Spirit 0.5s의 대표 자세. 동일 투영·광원으로 V6/V7을 비교했다. 전신 비례와 목 접합에서 육안상 뚜렷한 신규 불균형은 없었다. 변화는 의도적으로 작고 코 돌출 및 가르마 변화가 가장 두드러진다. 얼굴은 여전히 양식화되어 있으며 입 주변/피부의 평면적 인상, 머리카락과 귀 경계의 각진 부분, 기존 복식의 관통 문제는 남는다.
5. 이번 작업은 원화 기반 제한적 수동 설계·수치 변형 및 렌더 비교이며, 다중 이미지 역문제의 최적화 solver를 완성하거나 자동으로 미형을 입증한 작업이 아니다.

## 결과

- [sodan-face-refined-v7.glb](sodan-face-refined-v7.glb), 2,513,184 bytes, SHA-256 ce57221c8bfb7facd0e02a703f8951f4d5c7677e992de6ec0bd1224021ae53f1, Git blob SHA-1 20ed8277bd6f9fd750e9a8e8e6ac7b1b373e0588.
- [validation.json](validation.json): 실제 검사 결과. Accessor 2,973개 중 2,949개 데이터 완전 동일, 얼굴/헤어/상부 목 위치·법선 24개 변경. 14개 primitive 정의, 18,160 triangles, 52 animations, 67 joints, 노드/스킨/애니메이션/UV/인덱스/스킨 가중치 및 9개 내장 이미지 보존. 몸통 및 하단 목 closure 데이터 불변.
- bind-space 측정: 코끝 최대 Z 0.141663 → 0.133350; 한쪽 공막 X/Y extent 각각 약 -0.97%/-3.61%; 헤어 총 폭 약 -1.35%, 상단 Y 동일. 단위는 bind-space이며 얼굴 닮음 점수나 실제 mm가 아니다.
- 라이선스: V6의 CC0 Vita 유래 형상과 자체 제작 9개 이미지를 그대로 사용. 신규 외부 모델/텍스처/의존 이미지 없음. 상세 출처 및 재배포 기록은 V6 인계 문서 참조.
- 검사 한계: Blender import 및 편집 원천 .blend, 실제 HPX/게임 렌더, 전수 포즈 충돌·자기교차 검사, 사용자 미술 승인 미실시. 현재 후보를 게임용으로 승격하지 말 것.

## 재현 및 다음 세션

이 디렉터리에서 Node.js 및 Python 환경(numpy, scipy, pillow, numba)으로:
```sh
node tune_v7.js ../v6/sodan-original-materials-v6.glb sodan-face-refined-v7.glb
python validate_v7.py ../v6/sodan-original-materials-v6.glb sodan-face-refined-v7.glb
python render_review_v7.py ../v6/sodan-original-materials-v6.glb sodan-face-refined-v7.glb
```
검증 스크립트는 validation-v7.json을 생성한다. 렌더 스크립트는 face-comparison.jpg, body-comparison.jpg, pose-comparison.jpg를 생성한다(위 V6, 아래 V7). 이번 세션의 JPEG 원본은 대화에 첨부했으며 저장소에는 직접 업로드하지 않았다. 저장소의 GLB와 재현 스크립트로 다시 생성할 수 있다. 작업 환경의 비교 JPEG SHA-256은 순서대로 52c4e4239c2e42af9125f5b14d5698e6f0316c52fc2616ca0497dc2a88fe290a, 92bd588d153123b123cb5db36fe8c3c2282b9e6ba3dfbc89e8a5edfe50d9aee5, fca48c7839e4de6d25d4774765f901efb238f8b9096f43507d33055c04884244 (환경에 따라 JPEG 인코딩 결과는 달라질 수 있음).

다음 작업에서는 V7 정면/측면/전신을 직접 보고 사용자가 미술적 방향을 승인하는지 판단한다. 불필요한 전신 재생성 금지. 승인 후 Blender 편집 원천과 HPX/게임 연동, 기존 복식 문제는 별도 단계에서 검증한다.
