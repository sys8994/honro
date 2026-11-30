"""Preserve failing public browser details in the GitHub Actions annotations."""
from collections import deque
from pathlib import Path
import subprocess
import sys


if __name__ == '__main__':
    test, *args = sys.argv[1:]
    command = [sys.executable, '-u', test, *args]
    tail = deque(maxlen=23)
    with subprocess.Popen(command, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True) as run:
        for line in run.stdout:
            print(line, end='', flush=True)
            if line.strip():
                tail.append(line)
    if run.returncode:
        details = ''.join(tail)[-4600:].strip().replace('%', '%25').replace('\r', '%0D').replace('\n', '%0A')
        print(f'::error title={Path(test).name} on Pages::{details}', flush=True)
    raise SystemExit(run.returncode)
