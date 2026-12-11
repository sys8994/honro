# 소단 R3 피부 톤 개선본의 인게임 승격 (2026-12-11)

사용자가 검수 이미지의 최신 소단 얼굴을 공식 인게임 얼굴로 채택하고 master 배포를 승인했다. 승인 근거는 `43e38453714fb21a9c96ee5b85cd909553a58874` 및 [Chrome 사전 검수 48789824001](https://github.com/sys8994/honro/actions/runs/48789824001)이다.

- 승인된 HCE GLB: 9,451,276 bytes, SHA-256 `d267a716b903c4f0e8f1afe074fa945edb3b7eee068a0a089da1d77f83927201`. 원천 R2 → R3 → 피부 재질 → 사용자 31개 계수를 적용해 동일 바이트를 재현한다.
- 기존 정식 모델 경로 `topview/assets/characters3d/sodan.glb`에서 소단 보스·동료·NPC가 공유하도록 승격한다. 얼굴 에디터의 JSON/자동 저장 및 다른 인물은 변경하지 않는다.
- 새 GLB는 66,652 tris로 기존 12,041 tris보다 크다. 클립은 52개, 본은 67개. 모션 길이가 기존과 약 1프레임 다르므로 manifest의 클립 길이, 시전 소켓, 발 접점, 사망 proxy를 실제 GLB에서 샘플링한다. 기존 HPX 체급·피해·이동 규칙 및 저장 스키마는 변경하지 않는다.
- 얼굴 donor: [Mint Young Woman Head](https://mint.gg/free-3d-models/young-woman-head), 공개 페이지가 CC0 1.0 Universal로 명시함(2026-12-11 조회). 기존 F03 원천 및 혼로의 몸·장비·모션 출처를 유지한다.
- 기존 피부 emissive fill이 어두운 조명에서 밝게 보일 수 있으며, 실기 렌더링 비용과 감각 품질은 사용자 플레이 검수로 남긴다.

재현: `node tools/character-pipeline/promote-sodan-user-r3.mjs`. 기존 소단 자산과 manifest를 원격 master 기준으로 대조하고, 승인 SHA를 검증한 뒤 실제 소켓과 사망 자세를 다시 추출한다.

**상태: 승격 준비.** 인게임 관련 회귀·공식 빌드·배포 성공 증거가 확보되기 전에는 이 문서를 구현/배포 완료로 해석하지 않는다.
