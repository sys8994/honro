"""Rebuild the registered dry cliff, moving water, impact spray and neutral veil."""
from pathlib import Path
import runpy

if __name__ == '__main__':
    runpy.run_path(str(Path(__file__).with_name('pack-dimetric.py')))['waterfall']()
