"""Rebuild the registered companion paintings (legacy command)."""
import argparse
from pathlib import Path
import runpy

if __name__ == '__main__':
    companions = ('damheo', 'hwigyeom', 'sodan')
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('names', nargs='*')
    names = parser.parse_args().names or companions
    pack = runpy.run_path(str(Path(__file__).with_name('pack-dimetric.py')))['party']
    for name in names:
        if name not in companions:
            parser.error(f'Unknown companion {name}')
        pack(name)
