"""Rebuild the native village cast, including their painted fallen poses."""
from pathlib import Path
import runpy

if __name__ == '__main__':
    pack = runpy.run_path(str(Path(__file__).with_name('pack-dimetric.py')))['family']
    for group in ('labor', 'family', 'hamlet'):
        pack(group)
