"""Verify GLB package lengths, triangle counts and embedded texture data."""
import argparse
import hashlib
import io
import json
import struct
from pathlib import Path

from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
MODEL_ORDER = ("cliff", "pine", "shrine", "rock", "bridge", "river", "ground", "seolo")


def read_glb(path):
    raw = path.read_bytes()
    assert struct.unpack_from("<4sII", raw) == (b"glTF", 2, len(raw)), path
    json_size, json_header = struct.unpack_from("<I4s", raw, 12)
    assert json_header == b"JSON", path
    doc = json.loads(raw[20:20 + json_size])
    offset = 20 + json_size
    bin_size, bin_header = struct.unpack_from("<I4s", raw, offset)
    assert bin_header == b"BIN\0" and offset + 8 + bin_size == len(raw), path
    binary = raw[offset + 8:]
    for view in doc["bufferViews"]:
        assert view.get("byteOffset", 0) + view["byteLength"] <= len(binary), path
    return doc, binary


def inventory(asset, runtime, originals, loose):
    path = runtime / f"{asset}.glb"
    document, binary = read_glb(path)
    primitives = [primitive for mesh in document["meshes"] for primitive in mesh["primitives"]]
    assert all(p.get("mode", 4) == 4 for p in primitives), path
    counts = [document["accessors"][p.get("indices", p["attributes"]["POSITION"])]["count"] for p in primitives]
    assert counts and all(count % 3 == 0 for count in counts), path
    images = []
    for i, image in enumerate(document.get("images", [])):
        view = document["bufferViews"][image["bufferView"]]
        begin = view.get("byteOffset", 0)
        data = binary[begin:begin + view["byteLength"]]
        with Image.open(io.BytesIO(data)) as texture:
            texture.load()
            width, height = texture.size
        info = {"name": image.get("name", str(i)), "width": width, "height": height,
                "encodedBytes": len(data), "sha256": hashlib.sha256(data).hexdigest()}
        images.append(info)
        if loose and asset in {"pine", "rock"}:
            assert image["mimeType"] == "image/png", path
            (loose / f"{asset}-{i + 1}.png").write_bytes(data)
    model = originals / f"{asset}.blend"
    if asset != "seolo":
        assert model.stat().st_size > 0, model
    return {"glbBytes": path.stat().st_size, "blendBytes": model.stat().st_size if model.exists() else None,
            "triangles": sum(counts) // 3, "meshPrimitives": len(primitives),
            "materials": len(document.get("materials", [])), "textures": images,
            "sha256": hashlib.sha256(path.read_bytes()).hexdigest()}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, default=ROOT / "evidence/asset-inventory.json")
    parser.add_argument("--loose", action="store_true", help="Reproduce loose copies of the nature texture PNGs")
    args = parser.parse_args()
    loose = ROOT / "assets/textures" if args.loose else None
    assets = {asset: inventory(asset, ROOT / "assets/runtime", ROOT / "models", loose) for asset in MODEL_ORDER}
    args.out.write_text(json.dumps(assets, indent=2, ensure_ascii=False) + "\n")


if __name__ == "__main__":
    main()
