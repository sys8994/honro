"""Rebuild topview/assets/rebirth/flora/{pine,shrubs}.glb from sources.

/home/user/bvenv/bin/python build.py            everything (several minutes on a busy CPU)
/home/user/bvenv/bin/python build.py --meshes   geometry only, reusing the baked textures in $REBIRTH_SRC/work/flora/tex
"""
import os, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
STEPS = ['pine.py', 'shrubs.py'] if '--meshes' in sys.argv else ['bark_tex.py', 'needle_atlas.py', 'leaf_atlas.py', 'pine.py', 'shrubs.py']
for step in STEPS:      # one process per step keeps bpy's memory small
    print('==', step, flush=True); subprocess.run([sys.executable, os.path.join(HERE, step)], check=True)
