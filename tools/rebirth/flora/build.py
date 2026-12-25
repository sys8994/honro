"""Rebuild topview/assets/rebirth/flora/{pine,pine_tall,shrubs}.glb from sources.

/home/user/bvenv/bin/python build.py              everything (about a quarter of an hour on a busy CPU)
/home/user/bvenv/bin/python build.py --meshes     geometry and lod cards only, reusing the baked textures in $REBIRTH_SRC/work/flora/tex
/home/user/bvenv/bin/python build.py leaf_atlas tuft_cards shrubs     just these steps, in the order below
"""
import os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
STEPS = ['bark_tex', 'needle_atlas', 'leaf_atlas', 'tuft_cards', 'pine', 'pine_tall', 'shrubs']      # leaf_atlas clears the tuft cells: always follow it with tuft_cards
want = [a for a in sys.argv[1:] if not a.startswith('--')] or (STEPS[4:] if '--meshes' in sys.argv else STEPS)
assert set(want) <= set(STEPS), want
for step in [s for s in STEPS if s in want]:      # one process per step keeps bpy's memory small
    print('==', step, flush=True); subprocess.run([sys.executable, os.path.join(HERE, step + '.py')], check=True)
