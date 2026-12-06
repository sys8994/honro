# Native v6 source preservation

> Full 3D 이전의 자산별 제작·출처·채택/반려 기록이다. 아래 구판 픽셀·레이어·실행 명령은 당시 판본의 재현 근거이며 현행 엔진 지침이 아니다. 현행 제작은 [정본 인덱스](../../game/docs/INDEX.md)의 CTE·미술·제작 SOP를 따른다. 채택 원천·유효한 후속 장 미술 의도는 보존한다.


The native Inkscape color trace is preserved separately in the owner's ChatGPT Library as `color-native-raw.svg` (17,419,521 bytes), saved 2026-11-17. SHA-256:

`a01596d3ed727ddee64336c892bb98a0ed063799771f5723161dfdafe31e768f`

The identical file was formerly duplicated at:
- `v6/color-native-raw.svg`
- `v6-split/color-native-raw.svg`
- `v6-grid/color-native-raw.svg`

The supported GitHub connection rejected the oversized source request. It was not split or recoded to bypass that limit. The new work branch omits those duplicate payloads; their source bytes remain in Library and the original local checkpoint `0135b7134e780e86663fc8f53f6e392070500a15`. The previous work branch was not rewritten.

To recover, download the preserved Library source using the supported Library workflow, verify the byte length and SHA-256 above, and place a local copy at the input path required by the chosen native build script. The v6 concept, trace settings and registration records remain in this directory. The selected v6-grid/tree-wide route is an integration candidate, not release approval. The build's source and runtime vector budgets remain unchanged.
