"""Reproduce the ART-3 color candidates from the pinned, graded CC0 scans."""

import argparse
import hashlib
from io import BytesIO
import json
from pathlib import Path
import subprocess

from PIL import Image


ROOT = Path(__file__).resolve().parents[3]
LIBRARY = Path("experiments/world-3d/m15b-local/materials")
WORLD = ROOT / "topview/assets/world3d"
ROLES = {"forest":"pine-litter", "track":"packed-earth", "granite":"weathered-rock",
         "leaf":"leaf-litter"}
WEIGHTS = {"balanced":(.26,.29,.20), "scan":(.10,.12,.08)}


def read_library(path):
    file = LIBRARY / path
    if (ROOT / file).is_file():
        return (ROOT / file).read_bytes()
    return subprocess.check_output(["git","show",f"HEAD:{file.as_posix()}"],cwd=ROOT)


def main():
    cli = argparse.ArgumentParser(description=__doc__)
    cli.add_argument("--profile",choices=WEIGHTS,required=True)
    cli.add_argument("--out",type=Path,default=WORLD / "art3")
    args = cli.parse_args()
    args.out.mkdir(parents=True,exist_ok=True)
    material_manifest = json.loads(read_library("runtime.json"))
    weights = dict(zip(ROLES,WEIGHTS[args.profile]))
    for role,scan in ROLES.items():
        key = f"runtime/{scan}/512/color.webp"
        data = read_library(key)
        assert hashlib.sha256(data).hexdigest() == material_manifest[key]["sha256"], key
        with Image.open(BytesIO(data)) as original:
            candidate = original.convert("RGB")
        if role in weights:
            with Image.open(WORLD / "materials" / f"{role}-color.webp") as painted:
                candidate = Image.blend(candidate,painted.convert("RGB"),weights[role])
        prefix = f"{args.profile}-" if role != "leaf" else ""
        path = args.out / f"{prefix}{role}-color.webp"
        candidate.save(path,format="WEBP",lossless=True,method=6)
        print(path.name,hashlib.sha256(path.read_bytes()).hexdigest())


if __name__ == "__main__":
    main()
