# HONRO — Sodan Vita V5 / 검수 후보 (미승인)

## Input and scope
- V4 input: user-supplied `sodan-vita-fit-v4.glb` (SHA-256 in validation.json). V3 branch found in repository: `art/sodan-vita-fit-v3`; no V4-specific branch found in the Vita branch search. No repository writes or canonical asset replacement.
- References visually inspected from master: `art/portraits/approved-v1/sodan.png`, `tools/party-forge/references/260916_소단_캐릭터시트.png`; stature and design from `art/characters3d/sodan/character.json`.
- Face: locally move eyes/eyebrows inward, enlarge eye geometry, adjust local forehead/upper-face depth/width. Original mouth, ear, neck, hair streams and all texture bytes are preserved. Other face surface changes are tapered. No new face donor. The chosen magnitude is an unapproved artistic decision, not an automatically measured portrait fit.
- Body/garments: remove old V4 clothing triangles; build new torso envelope, diagonal collar, upper/inner sleeves, forearm wraps, trousers, wrapped legs, shoe, multi-panel skirt, waistband, hanging ties, waist pouch and brass clasp using new independent cross-section/pattern meshes. Retain V4 skeleton, hand meshes, hair ribbon, bell and paper. Fit to existing rig; no separate complete naked/anatomical base mesh, no cloth simulation, no new animation.
- Structural validation: 52 animations, 67 joints, 6284 sampler arrays unchanged byte-for-byte, all node transforms and inverse bind matrices unchanged, 18,160 triangles, zero detected zero-area triangles, normalized skin weights. The original V4 count is 13,867 triangles (+31.0%).
- Geometry metrics: eye-white bilateral centroid separation -14.6%, average width +10.5%, height +19%; brow centroid separation -13.3%. These are mesh measurements, not visual similarity scores. Forehead recess is a tapered displacement, with maximum requested bind-space coefficient 0.014 (not a measured visual depth change).
- Review images: V4 (top) vs V5 (bottom), same cameras; `motion-samples.jpg` shows additional sampled animation poses. They are CPU triangle rasterizations of the skinned GLB-equivalent geometry, not Blender or game screenshots. The source reproduces the output. 

## Known limitations / do not ship
- Body silhouette and clothing construction are different from V4, but still simplified/stylized; collar drape, hairline, texture/detail and panel edges are not equivalent to approved painting. Some seams show uneven overlap.
- Motion sampling shows remaining garment intersections (notably legs through skirt during crouched Curse/Summon, and inner/outer sleeves in some poses). These are **not** art or animation approval. Existing animations and rig are preserved, but game/HCE/HPX integration and Blender import are unverified. Stature target inherited from V4 with newly shaped footwear; final exact measured standing height not independently revalidated.
- Existing V4 donor texture license limitations remain; see original V4/V3 packages. Do not publish publicly or replace canonical asset without approval.

## Reproduction
1. In `source/`, use the included V4 GLB and scripts. Python dependencies: numpy, scipy, pillow, numba.
2. `python rebuild_v5.py`
3. `python validate_v5.py`
4. `python render_motion_samples.py`
Output is written to `source/v5/`.
