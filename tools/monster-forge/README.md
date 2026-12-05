# HONRO Monster Forge 원천

후속 콘텐츠의 편집 가능한 벡터 제작 원천이다. [몬스터 제작 정본](../../game/docs/MONSTER_ART_PIPELINE.md)이 조형·budget·검수 기준을 소유한다. 정식 Full 3D 모델은 캐릭터 SOP와 GLB 원천을 사용한다.

```powershell
node tools/monster-forge/build.mjs
```

`recipes.mjs`, `species.mjs`, `act3-species.mjs`, `redesign.mjs`, `recommended-redesign.mjs` 및 인계 원천을 편집한다. 생성 SVG·rig/animation JSON·source runtime 묶음과 metrics를 손으로 수정하지 않는다. 원래 리그·피벗·모션·최초 비교 해시를 보존하며 선택된 source budget을 검사한다.

이 명령은 퇴역한 두 게임 HTML·Workshop·공방을 다시 빌드하지 않는다. 제거된 `test:monsters`/`lab.mjs`를 요구하지 않으며 전체 verify를 매 미술 수정의 의무로 추가하지 않는다. 중간 캡처는 `_local/`에서 사용 후 정리한다.
