"""Install the rebuilt motion GLB into the ephemeral evidence checkout."""
from argparse import ArgumentParser
from hashlib import sha256
import json
from pathlib import Path
import shutil


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--model", type=Path, required=True)
    parser.add_argument("--blend", type=Path, required=True)
    parser.add_argument("--repo", type=Path, required=True)
    parser.add_argument("--expected", default="")
    args = parser.parse_args()
    asset = args.repo / "topview/assets/characters3d/seolo.glb"
    manifest = asset.with_name("manifest.json")
    model_hash = sha256(args.model.read_bytes()).hexdigest()
    if (args.expected and model_hash != args.expected):
        raise ValueError(f"Rebuilt GLB {model_hash} differs from the reviewed pilot {args.expected}")
    data = json.loads(manifest.read_bytes())
    data["seolo"].update(
        variant="seolo-motion-v3-evidence",
        sha256=sha256(args.blend.read_bytes()).hexdigest(),
        glbSha256=model_hash,
    )
    shutil.copyfile(args.model, asset)
    manifest.write_text(json.dumps(data, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(model_hash)
