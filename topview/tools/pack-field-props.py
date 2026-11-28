"""Encode in-game prop textures from the art masters without resizing or changing alpha."""
from pathlib import Path
import subprocess
from PIL import Image, ImageChops

root = Path(__file__).resolve().parents[1]
props = root / "assets" / "props"
paths = subprocess.check_output(["node", Path(__file__).with_name("list-field-textures.mjs")], text=True)
# The waterfall is authored directly into WebP. Encode the raster PNG masters.
names = {Path(p).stem for p in paths.splitlines() if p.startswith("props/") and (props / (Path(p).stem + ".png")).is_file()}

# The visible RGB channels change by at most one 8-bit code value. Writing the
# quantized RGB with lossless WebP retains the entire independently authored alpha.
lut = [3 * ((v + 1) // 3) for v in range(256)]
source_bytes = runtime_bytes = 0
for name in sorted(names):
    src = props / (name + ".png")
    dst = src.with_suffix(".webp")
    image = Image.open(src).convert("RGBA")
    r, g, b, a = image.split()
    Image.merge("RGBA", (r.point(lut), g.point(lut), b.point(lut), a)).save(dst, lossless=True, method=6, format="WEBP")
    decoded = Image.open(dst).convert("RGBA")
    assert image.size == decoded.size and not ImageChops.difference(a, decoded.getchannel("A")).getbbox(), name
    mask = a.point(lambda v: 255 if v else 0)
    for error in ImageChops.difference(image.convert("RGB"), decoded.convert("RGB")).split():
        assert max(ImageChops.multiply(error, mask).getextrema()) <= 1, name
    source_bytes += src.stat().st_size
    runtime_bytes += dst.stat().st_size
print(f"{len(names)} props, {source_bytes:,} PNG bytes -> {runtime_bytes:,} WebP bytes")
