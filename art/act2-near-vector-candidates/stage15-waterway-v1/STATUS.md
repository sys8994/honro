# Stage15 waterway native art candidate — ready for integration

> Full 3D 이전의 자산별 제작·출처·채택/반려 기록이다. 아래 구판 픽셀·레이어·실행 명령은 당시 판본의 재현 근거이며 현행 엔진 지침이 아니다. 현행 제작은 [정본 인덱스](../../../game/docs/INDEX.md)의 CTE·미술·제작 SOP를 따른다. 채택 원천·유효한 후속 장 미술 의도는 보존한다.


- Immutable generated concepts, exact pre-call prompts/reference hashes, canonical guides, Inkscape raw gzip, authored extraction baseline and final SVG/native JSON retained.
- RAW SVG pack105,701B → final73,391B: **30.567% reduction**. Four baked runtime assets128,221B. No raster nodes/collision additions.
- Shipping native actual-composition comparison: **PASS all four parts at1×/2×**. Same original geometry, canonical clip/contact inset, authored opaque substrate, actors/water/far layers, original protected ROIs and unchanged thresholds. Alpha error0 throughout. Prior standalone failed diagnostics remain failed and retained.
- Focused pre-author raw source-lock + separate effective-runtime parity test: **PASS**, including exact world clip and contact inset, actors/water/state/events and hidden drain ledge exclusion.
- Nine native view/state reviews: **PASS**. Evidence manifest and scope in `native-view-review.json`; full PNGs in worktree `_local/reports/stage15-final-art-preview`.
- No browser, real route clear, save-quota or Pages acceptance is claimed. Gameplay/integration owner must complete these separately.

Integrator: import `applyStage15ArtCandidate` from `tools/act2-vector-production/apply-stage15-candidate.mjs`; invoke before narrative authoring. `HONRO_ACT2_STAGE15_CANDIDATE=0` opts out. Root owns common dispatcher/runtime/codec changes. Reproduction instructions in `STAGE15_REPRODUCTION.md`.
