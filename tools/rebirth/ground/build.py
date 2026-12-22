"""rebuild the ground set: python build.py [rocks] [cover] [--fetch]
every stage is its own process with its own checks; about an hour on four shared cores, 3 GB of memory.
The stones follow the collision rings of topview/src/cte/solid-scenery.mjs (HULL in grid.py)."""
import os, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__)); want = [a for a in sys.argv[1:] if not a.startswith('-')] or ['cover', 'rocks']
COVER = ['grass_cards.py', 'cone_card.py', 'atlas_cover.py', 'wood.py', 'cover.py']
ROCKS = ['rocks_boulders.py boulders_a', 'rocks_boulders.py boulders_b', 'rocks_boulders.py slabs', 'rocks_outcrops.py outcrops_a', 'rocks_outcrops.py outcrops_b', 'rocks_field.py', 'rock_detail.py', 'rocks.py']      # rocks_field takes its leaves from the cover atlas
for line in (['fetch.py'] if '--fetch' in sys.argv else []) + (COVER if 'cover' in want else []) + (ROCKS if 'rocks' in want else []):
    print('==', line, flush=True); a = line.split(); subprocess.run([sys.executable, os.path.join(HERE, a[0])] + a[1:], check=True, env={**os.environ, 'OMP_NUM_THREADS': '2', 'OPENBLAS_NUM_THREADS': '2'})
