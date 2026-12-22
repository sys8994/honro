"""rebuild the ground set: python build.py [rocks] [cover] [--fetch]   (every stage is its own process; about 20 min on 4 shared cores, 3 GB)"""
import os, subprocess, sys
HERE = os.path.dirname(os.path.abspath(__file__)); want = [a for a in sys.argv[1:] if not a.startswith('-')] or ['rocks', 'cover']
ROCKS = ['rocks_boulders.py boulders_a', 'rocks_paint.py boulders_a RB_rock_boulder 900,260,78', 'rocks_boulders.py boulders_b', 'rocks_paint.py boulders_b RB_rock_slab 900,260,78',
         'rocks_field.py', 'rocks_field_finish.py', 'rocks_cliffs.py', 'rocks_cliffs.py finish', 'rocks.py']
COVER = ['grass_cards.py', 'cone_card.py', 'atlas_cover.py', 'wood.py', 'cover.py']
for line in (['fetch.py'] if '--fetch' in sys.argv else []) + (ROCKS if 'rocks' in want else []) + (COVER if 'cover' in want else []):
    print('==', line, flush=True); a = line.split(); subprocess.run([sys.executable, os.path.join(HERE, a[0])] + a[1:], check=True)
