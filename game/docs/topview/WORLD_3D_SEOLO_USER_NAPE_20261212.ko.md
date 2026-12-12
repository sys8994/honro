# 설오 사용자 기본 얼굴 및 후두부 교정 (2026-12-12)

사용자 HCE JSON `honro-hce-20261212-085234050-1.json`의 설오 최종 history cursor 50과 parameters 일치를 확인했다. 원본 basis SHA-256 `dfd8399b50050739db7b60abad12d5d79eef9581437305c10c4d1c7f04b6d57d`. 34개 계수(28개 비영값)를 [사용자 계수 정본](../../../art/characters3d/seolo/user-face-20261212.json)에 원값 그대로 보존했다. 기존 R6 평가기로 bake한 SHA-256 `ebbb585531c8417b5d6b840c765c7ab702b54df7d7eae07f954ae9494119c98a`. 뒷머리 수정에서 전면 얼굴 6,983개 정점은 이 사용자 bake와 정확히 동일하다.

## 후두부
R6의 cap 끝은 1.56093m, donor 피부 텍스처에도 1.51m 부근까지 검은 hair patch와 U자형 굴곡이 있었다. rear cap을 기존 곡면을 따라 다시 표본화(중앙 끝 1.59410m, +33.18mm)하고, 원본 후면 텍스처의 머리 색과 노멀을 인접 목 피부 기반으로 보정했다. 기존 피부의 굴곡은 제한적 posterior surface fit과 법선으로 정리했다. 국소 삼각형 면적 비 하한 hair 0.5326, skin 0.2453, 신규 방향 반전 없음. 나머지 버퍼뷰와 모든 리그/42개 클립 보존. [출고 영수증](../../../art/characters3d/seolo/release-user-nape-20261212.json).

## 공통 기본값
게임과 HCE는 같은 `topview/assets/characters3d/seolo.glb`를 사용한다. 사용자 편집값은 새 모델에 bake되었으므로 현재 HCE의 0은 사용자 편집을 포함하는 새 외형이다. 원본 값과 예전 R6 GLB/기저는 `?seolo=r6`에서 복원 가능. 이전 자동저장은 원본 hash별로 유지하며 다른 인물 세션은 이관한다. 새 얼굴에 이전 값을 중복 적용하지 않는다. 다른 인물의 모델·계수는 바꾸지 않았다.

검수: [격리 CI 48902953152](https://github.com/sys8994/honro/actions/runs/48902953152) 성공. 32개 HCE 테스트, 실제 Chrome 기본값/슬라이더/내보내기/초기화/CLI 동일성, 공식 build, 기존 대비 게임 회귀 신규 실패 없음, 실제 WebGL 검수. 최신 master `40b9a7e10fa70e8d4c3ca013537beb849d43ed3f`의 모션 작업과 독립적이며 생성 파일 해시 동일. 통합 빌드 후 발행. 실제 사용자 미술 수락과 장치별 체감은 사용자 플레이 검수.
