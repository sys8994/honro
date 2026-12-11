# 소단 사용자 얼굴 기본값과 목·입 표면 수정

2026-12-11 KST. 사용자가 직접 편집한 JSON을 새 HCE 기본 얼굴로 채택하고, 첨부 측면 스크린샷에서 지적한 목 뒤 깨짐과 입 주변의 쭈글한 표면을 수정한다.

## 결과와 사용

공식 [캐릭터 에디터](https://sys8994.github.io/honro/topview/face-editor/)의 새 기본 후보는 `sodan-f03-user-r2`이다. 첫 방문에서 **사용자가 편집한 31개 파라미터를 숫자 그대로** 적용한다. 얼굴형·눈·코·입의 인상을 새로 피팅하지 않는다. 헤더는 `소단 · 사용자 기본 얼굴`이다.

`파라미터와 잠금`의 **사용자 기본 얼굴** 버튼으로 같은 기본값에 돌아갈 수 있다. 잠근 값은 유지하며 변경은 되돌릴 수 있는 이력으로 남는다. **값 초기화**는 기존 의미대로 선택 부위의 잠금이 풀린 값을 0으로 만든다. 0은 이번 목·입 표면 교정을 적용한 R6 원천이며, 사용자 기본값과 구별된다.

기존 [R6 편집과 자동 저장](https://sys8994.github.io/honro/topview/face-editor/?sodan=r6), [V7–V10](https://sys8994.github.io/honro/topview/face-editor/?sodan=v7), [R3](https://sys8994.github.io/honro/topview/face-editor/?sodan=legacy)는 별도 경로로 보존한다. 이번 변경은 HCE 편집 후보와 기본값의 갱신이다. 게임 캐릭터 manifest의 외형 승격은 포함하지 않는다.

## 입력과 정본

| 항목 | 기록 |
|---|---|
| 사용자 원본 | `honro-hce-20261211-074331203-3.json` |
| 원본 4인 JSON SHA-256 | `6df414087fb7578a7a6f5e2d90d125020f83cf1dfb19b181c9136cfc303a699c` |
| 보존한 소단 세션 | `art/characters3d/sodan/f03-r6/user-face-20261211.json` — 31개 값, 97개 이력 |
| 소단 세션 SHA-256 | `3444e7c2c6894c2650ada11cbb2a6966145c9d4baa8cd7a478aad460368abb30` |
| 원래 R6 원천 | `art/characters3d/sodan/f03-r6/sodan-r6-face-r7-body.glb` |
| 원래 R6 SHA-256 | `b79ba13dd414b13219742bb81d7eb1570e5b8917e8d77512fb9ee8fa6a8adc55` |
| 표면 교정 원천 | `art/characters3d/sodan/f03-r6/sodan-user-surface-r2.glb` |
| 에디터 후보 | `topview/face-editor/candidates/sodan-f03-user-r2.glb` |
| 원천·후보 공통 SHA-256 | `ac8d8ce2724e33e2bafbce4144810908ec0e16aa4bfcc42915e733685011050b` |
| 원천·후보 크기 | 9,450,928 bytes |
| 사용자 기본값 적용 GLB SHA-256 | `1ac1071ad664e95647d7745c57bcf775e01a6f3ab5c55bd9a1eeb3b20075fa57` |
| 사용자 기본값 적용 GLB 크기 | 9,450,828 bytes |
| 새 basis hash | `bdbf4512951e0c0a21dc82a6f42b504b56c2748a7916f990cd3bc1bc89e68c63` |
| 기존 R6 basis hash | `b0eab245b4f463de7d4c3dac282992f593c325f697bd38efb26cba33f9208c3b` |
| 작업 기반 master | `60682920dceb2e1ae28cf91cab2e269dd75e2519` |

사용자 값은 별도 `sodan-user-preset.mjs`에 보존하고 표면 교정 기저에 적용한다. 따라서 편집 수치의 의미가 유지되며, 기본 얼굴을 영점에 굽거나 기존 JSON에 이중으로 적용하지 않는다. 다른 세 인물의 기본값과 저장 내용은 유지한다.

## 목 뒤: 실제 접힘과 경계 틈

문제 부위는 연결 피부 mesh 4 / primitive 3의 `F03_NapeSkin_Match`이다. 37행 × 13열 패치의 두 구간에서 높이 순서가 뒤집혀 **12개 삼각형이 접혔다.** 해당 패치는 단색이고 텍스처가 없으므로, 스크린샷의 가로줄은 이미지가 아니라 기하와 법선 문제였다.

세로 방향의 접힘을 펴고, 얼굴과 만나는 경계의 앞뒤 깊이는 보존했다. 귀 뒤 헤어라인 아래의 큰 삼각 틈은 패치 상단을 최대 **3.5 mm** 연장하고 인접 피부로 변위를 완만하게 이어 닫았다. 아래 깃 연결 행과 본·목 자세는 고정했다. 1차 교정에서 작은 인접 삼각형의 반전을 발견해 경계 깊이 보존과 변위 감쇠로 보완했다. 이어 실제 에디터의 강한 조명에서 잔여 가로 음영이 남는 것을 발견했다. normal map 제거·단색 재질에서도 같은 띠가 보여 정점 법선의 행별 급변으로 원인을 좁혔다. 최종 v3는 위치를 더 바꾸지 않고 패치의 세로 법선을 정리하고 귀 뒤 3개 링으로 변화를 완만하게 이어준다. 초기 Blender 조명만으로는 이 잔띠를 충분히 확인하지 못했으므로, 최종 합격 근거는 실제 Chrome 화면이다.

| 검수 | 결과 |
|---|---|
| 목 뒤 접힌 삼각형 | 12 → 0 |
| 새 인접 피부 삼각형 반전 | 0 |
| 목 아래 경계 13쌍 / 얼굴 경계 77쌍 | 위치·법선 오차 0 |
| 위치 수정 | 패치 468개, 귀 뒤 피부와 복제 경계 209개 |
| 최대 변위 | 5.661 mm — 접힘 교정과 상단 연장이 겹치는 귀 뒤 끝부분 |
| 얼굴 전면 | 목 교정에 의한 위치 변경 없음 |

## 입 주변: 국소 굴곡과 법선

같은 GLB를 텍스처 포함, 무광 clay, normal map 강도 0으로 나누어 보았다. normal map을 끄더라도 인중 아래와 입꼬리·아랫입술 아래의 굴곡이 남아, **원본 R6의 국소 형상과 법선이 주원인**으로 판단했다.

닫힌 입선과 중심을 보호하고 주변 피부의 깊이만 국소적으로 평활화했다. 해당 영역의 법선을 정리했으며, 얼굴 전체 형태를 바꾸거나 이미지 기반 미형 목적함수를 사용하지 않았다. 사용자 `mouthHeight=1`을 비롯한 입력값은 모두 유지한다.

| 검수 | 결과 |
|---|---|
| 위치 수정 | 얼굴 4,388개 중 입 주변 288개 |
| 최대·평균 변위 | 0.7225 mm / 해당 영역 0.0878 mm |
| 원천의 수평·수직 위치 변경 | 0 |
| 입 수정에 의한 삼각형 반전 | 0 |
| 텍스처·normal map·UV 수정 | 없음 |

정면·사선의 텍스처 및 clay 비교에서 인중의 잔굴곡과 아랫입술 아래 급한 음영이 완화되는 것을 확인했다. 입술의 주된 형태와 사용자가 선택한 얼굴 인상은 유지한다. 실제 Chrome 단색 검수에서 입꼬리 바깥의 좁은 사선 띠를 추가 확인해 해당 주변 법선 270개만 정리했다. 이 후속 작업의 위치 변경은 0이며 입선·입술 중심·코·광대 상부·턱 윤곽은 보호한다.

## 편집·원천·모션 호환

GLB 전체를 Blender에서 재내보내지 않고 허용한 피부 POSITION/NORMAL 배열과 위치 bounds만 수정했다. **30개 메시 구조, 인덱스, UV, 색·재질·이미지, 스킨 웨이트, 67개 본, 소켓과 52개 애니메이션을 보존**했다. 보호 BIN 영역의 변경은 0 bytes다. Blender는 같은 카메라·조명의 시각 검수에 사용했다.

기존 R6 JSON은 원래 후보 ID·자산 hash·basis hash를 먼저 검증하고 새 기저 정보만 이관한다. **31개 값, 97개 이력, 커서, 잠금과 seed는 그대로**다. 새 자동 저장 키는 `four-characters-sodan-f03-user-r2`이며, 기존 R6 키는 `?sodan=r6`에서 그대로 읽는다. 새 기본값으로 처음 들어올 때 기존 저장의 다른 세 인물만 이관한다.

재현 명령:

```bash
python tools/character-pipeline/repair-sodan-user-surface.py \
  art/characters3d/sodan/f03-r6/sodan-r6-face-r7-body.glb \
  /tmp/sodan-user-surface-r2.glb --report /tmp/sodan-surface-report.json

node tools/character-pipeline/bake-character.mjs \
  art/characters3d/sodan/f03-r6/user-face-20261211.json \
  --output /tmp/sodan-user-final
```

수정 도구는 원본 SHA를 검사하고 접힘·새 삼각형 반전·보호 데이터 오염을 거부한다. 기존 사용자 JSON을 CLI로 베이크할 때도 같은 이관과 얼굴 평가를 사용한다.

## 검증과 발행

- 관련 Node 검사 **20/20 통과**: F03 6개, 사용자 기본값·저장 5개, 기존 V7 회귀 9개. 실제 기하 반응, 경계, 보호 BIN, preview/export와 Idle·BellRite·Spirit 포즈 정합을 포함한다.
- 실제 첨부 4인 JSON의 `--hero sodan` 출력과 보존한 소단 세션의 출력이 **9,450,828 bytes 전체 동일**하다.
- 브라우저용 `loadBasis`와 CLI `localBasis`의 새 기본·기존 R6 식별이 일치하고 캐시는 모드별로 분리된다.
- 공식 **`npm run build` 통과**. 직전 성공 Pages `6068292`의 실제 발행 근거를 등록했다. 활성 런타임 모듈 변경은 없으며, 보존 기간이 끝난 생성물 8개만 정식 보존 도구가 정리했다. 무관한 CTE 재생성 패킷 4개는 기존 master 내용으로 유지했다.
- 로컬 컨테이너에 Chrome 실행 파일이 없어 실제 WebGL·다운로드 검수는 GitHub Actions Chrome에서 수행한다. 사전 브라우저 검사와 최종 Pages 결과는 발행 완료 후 아래에 기록한다.

최종 발행 확인: **사전 브라우저 검수 대기**. 이 상태를 배포 완료로 해석하지 않는다.

## R3 후속 국소 수정 (2026-12-11)

R2 실제 검수에서 목 접합 정점 색·법선·스킨 웨이트는 일치하지만 재질 roughness가 얼굴 경계의 210–226/255에 비해 0.62로 낮고, 턱·입 바깥 표면의 국소 굴곡이 남았다. R3는 목 패치 roughness만 217/255로 맞추고, 입선·입술 중심·코·턱의 X/Y 및 접합점을 보호하면서 전면 피부 깊이를 제한적으로 평활화한다. 정점 법선은 가상 weld 후 실제 연결 그래프에서만 확산한다. 사용자 31개 수치, 원본 R6, R2, 97개 편집 이력과 모든 모션을 유지한다. 기존 R2 저장은 hash 검증 후 새 기저로 이관한다. 게임 manifest는 승격하지 않는다.

원격 대용량 GLB 업로드 오류로 R2 원천과 작은 정본 sparse patch를 함께 보존한다. 브라우저와 CLI는 원천 SHA 검증→같은 R3 materialize→파생 SHA 검증→동일 얼굴 평가를 사용한다. 0에서 실제 R3를 내보낸다. 다른 자산에는 적용하지 않는다. R2 draft 키를 유지해 기존 저장도 이관한다.

- R3 후보: `sodan-f03-user-r3`, 파생 GLB SHA-256 `13db4b323d3ca2c225f7ed1d0d9d843f6ab4f5a9e80e44fe99bc4f40bef1bd5d`
- 재현: `node tools/character-pipeline/refine-sodan-surface-r3.mjs art/characters3d/sodan/f03-r6/sodan-user-surface-r2.glb /tmp/sodan-r3.glb`
- 생성 수치: {"changed":469,"normalChanged":457,"maxMm":0.38250000000000783,"maxAngle":11.847467177386429,"minAreaRatio":0.781714386627012,"normalNeighbourEnergyBefore":0.017216899185964467,"normalNeighbourEnergyAfter":0.01170905589566489,"scale":1,"previousRoughness":0.6200000047683716,"napeRoughness":0.8509803921568627,"protectedSharedVertices":168}
- 실제 Chrome 및 공식 발행 검수는 CI 실행 결과에서 확인하며 생성 수치 자체는 시각적 수락이 아니다.

### R3 최종 연결면 보완

첫 R3 CI [48761285073](https://github.com/sys8994/honro/actions/runs/48761285073)의 22개 검사와 실제 Chrome 검수는 성공했다. 정면 턱 표면은 개선됐지만 clay 측면에서도 목 경계가 남았다. 접합점의 법선 자체는 일치했으나 얼굴 쪽 첫 연결 삼각형의 법선 차이가 최대 약 76도였다. 세 연결 피부 primitive에서 가상 weld 후, 이음점 주변 22mm 이내의 후방 목 영역에 면적 가중 물리 거리 커널과 6회 연속화 적용. 접합 양측의 법선만 수정하고 모든 목 위치와 자세는 유지한다. 

- 최종 파생 SHA-256 `81ac9c5aa146b8c703e145dcc6b888c09e1c8d32f077fc881f876e6cc18d2ab6`
- 접합면 수치: {"seamGroups":74,"normalVertices":923,"positionChanges":0,"maxRotation":59.675286979864104,"faceBefore":{"count":124,"median":22.204467298685522,"p90":59.26212635825293,"max":76.67640648179284},"faceAfter":{"count":124,"median":2.5540166217433344,"p90":6.048877468073917,"max":18.276889153788495},"patchBefore":{"count":146,"median":7.194081486597771,"p90":14.820564235936754,"max":19.56135306054657},"patchAfter":{"count":146,"median":13.56115747765371,"p90":15.869729349844341,"max":19.667404034324505}}
- 초기 R3 preflight basis의 JSON도 같은 사용자 계수와 이력을 보존하여 이관한다.
- 정본 R2 원천을 변경하지 않으며, R3 sparse patch 재현 검사에서 모든 보호 바이트와 소재 계약을 확인한다.


## R3 피부 명암 완화 (2026-12-11)

사용자 후속 요청에 따라 이미 선택한 R3 얼굴 형상, 31개 파라미터, 기저·저장 해시, 목 접합 보정은 그대로 보존한다. 얼굴·목·노출 피부의 재질만 밝고 중립적인 저대비 톤으로 통일한다. 기존 baseColorTexture를 약한 색상 연동 emissive fill로 재사용해 눈썹·눈·입술의 색을 보존하고 얼굴 노멀맵 강도를 0.25, 피부 specularFactor를 0.35로 낮춘다. 목/노출 피부의 고정 vertex color와 같은 기준으로 fill을 맞춘다. 공통 조명·다른 세 인물·헤어/의상·게임 manifest는 수정하지 않는다. 재질의 emissive fill은 어두운 장면에서도 일정한 밝기를 유지하므로 향후 게임 외형 승격 시 실제 게임 조명에서 별도 수락한다.

원본 R2 SHA→R3 기하 SHA→피부 재질 SHA 순으로 검증한다. 새 재질 SHA-256: `2ed729223514a6b33db31023d0a86aad9ad361f98efbffb0d08d188594f609f0`. R3 형상 기저와 저장 ID는 변경하지 않는다. 브라우저 미리보기·GLB 내보내기·CLI가 동일한 material-only transform을 사용한다. 기존 R6 경로는 변경하지 않는다. 본 변경의 시각 수락 및 Pages 검증은 해당 CI 결과로 판단한다.

## 공식 인게임 얼굴 승인 (2026-12-11)

사용자가 R3 피부 명암 완화본을 소단 정식 인게임 얼굴로 채택했다. 상기 에디터 단계의 게임 manifest 미승격 조건은 이 후속 승인으로 해제한다. 얼굴/피부와 편집 이력은 보존하고 기존 인게임 모션을 연결한 승격 및 검수는 [인게임 승격 보고서](WORLD_3D_SODAN_R3_INGAME_20261211.ko.md)를 따른다.

## 2026-12-12 사용자 얼굴 정본 갱신 및 두상 접합·피부 톤 보완

사용자 첨부 `honro-hce-20261212-000434008-1.json` (전체 SHA-256 `8b2fbb39608c76d2cb6afbd783036a47817def30a6fbb47d2ae083ba335cbc93`)에서 소단 세션의 31개 파라미터와 30개 이력, cursor 29를 `art/characters3d/sodan/f03-r6/user-face-20261212.json`에 보존한다. F03 R3 기저, 기존 R6 및 다른 인물 편집 이력은 변경하지 않는다. 열린 두상 경계에는 얼굴 변형을 따라가는 새 피부 연결 primitive를 만들고, 앞얼굴과 귀 사이 UV 영역에 국소 피부색 보정을 적용한다. 아래 검증을 통과하여 정본 승격 대상으로 승인한다. 이전 기본값은 20261211 JSON에 보존한다.

### 2026-12-12 생성 및 검증 결과

- 사용자 JSON의 소단 세션은 값과 30개 이력 전체가 일치한다(정렬된 JSON SHA-256 `8f2b675fdc4995a0dbe25a05c083be19eae8c4365af554bcf38b692aeae342e8`). 기존 R3 저장 ID·basis hash 및 다른 3인의 정본은 보존한다.
- 두상 경계 177개 edge(174개·3개 두 루프)를 새 피부 삼각형 531개로 닫았다. 166개 연결 정점은 얼굴 편집 변형을 따라가며, 기존 얼굴 정점·법선 및 피부 외 자산을 유지한다. 측면 UV 138,735 픽셀을 국소 보정하고 최대 RGB 변화는 (2, 13, 17)이다. 전면 눈·입술 및 기타 영역은 보호한다.
- 에디터 후보 SHA-256 `cd3fce986779e5cb7636e1dd09412522d73f64f0ed7d54b4b4896b3429d6dfcc`; 사용자 기본값 베이크 `18c24a502d1222679eb6e3b6d8545b78624f238ebebd9d781b10931842344237`; 공식 인게임 GLB `872b77a84231ed8a7b4443a7f287db928f20d22274b28c13881a129d8b92e59e`.
- 인게임 52개 클립 및 기존 리그·root 기준을 유지하며, 몸 자세 최대 차이 1.663e-7 m. HPX 기하 샘플과 manifest를 다시 생성했다. 다른 캐릭터 manifest 값은 전부 동일하다.
- [후보 CI 48811990603](https://github.com/sys8994/honro/actions/runs/48811990603): 관련 Node 검사 34/34, 실제 Chrome WebGL 편집·기본값·JSON/GLB·저장 회귀, 공식 빌드 성공. 스크린샷은 CI artifact에 보존한다. 수동 시각 수락 및 전체 HPX 회귀는 이번 실행에서 별도 수행하지 않았다. 공개 배포 여부는 master Pages 실행 기준으로 판단한다.
- 재현: 기존 R3 피부 보정 원천을 생성한 뒤 `python tools/character-pipeline/finish-sodan-user-20261212.py <R3 피부 GLB> topview/face-editor/candidates/sodan-user-finish-20261212.glb topview/face-editor/candidates.json`, 이어 `node tools/character-pipeline/promote-sodan-user-20261212.mjs` 실행. 상세 인자는 해당 스크립트와 CI 실행 기록을 따른다.
