"""Prepare matched lossless RGB WebP maps for the existing Three.js material slots."""

import hashlib
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw


ROOT = Path(__file__).resolve().parent
LOCAL = ROOT.parents[3] / "_local/material-studies/m15b"
ROLES = ("color", "normal", "rough")
SIZES = (512, 1024)
LUMA = np.array((0.2126, 0.7152, 0.0722), np.float32)
COLOR_MEDIANS = {
    "pine-litter": (97, 92, 70),
    "leaf-litter": (100, 90, 69),
    "packed-earth": (113, 94, 72),
}


def resize_linear(values, size):
    channels = [
        np.asarray(Image.fromarray(values[..., i]).resize((size, size), Image.Resampling.BOX))
        for i in range(values.shape[2])
    ]
    return np.stack(channels, axis=2)


def decode_srgb(values):
    return np.where(values <= 0.04045, values / 12.92, ((values + 0.055) / 1.055) ** 2.4)


def encode_srgb(values):
    return np.where(values <= 0.0031308, 12.92 * values, 1.055 * values ** (1.0 / 2.4) - 0.055)


def input_map(record):
    path = ROOT / record["file"]
    if hashlib.sha256(path.read_bytes()).hexdigest() != record["sha256"]:
        raise ValueError(f"Source checksum mismatch: {path}")
    with Image.open(path) as image:
        if image.size != (2048, 2048):
            raise ValueError(f"Expected archived 2K source: {path}, {image.size}")
        return np.asarray(image.convert("RGB"), dtype=np.float32) / 255.0


def runtime_map(values, role, size, config, target_rgb):
    if role == "color":
        color = resize_linear(decode_srgb(values), size)
        gray = (color @ LUMA)[..., None]
        color = gray + config["saturation"] * (color - gray)
        if target_rgb:
            median = np.median(color.reshape(-1, 3), axis=0)
            target = decode_srgb(np.asarray(target_rgb, dtype=np.float32) / 255)
            color *= target / np.maximum(median, 0.0001)
        out = encode_srgb(np.clip(color, 0, 1))
    elif role == "normal":
        normal = resize_linear(values * 2 - 1, size)
        normal[..., :2] *= config["normalStrength"]
        normal[..., 2] = np.maximum(normal[..., 2], 0.01)
        normal /= np.linalg.norm(normal, axis=2, keepdims=True)
        out = (normal + 1) * 0.5
    else:
        # Three.js reads G from the roughness sampler. Preserve that value in all RGB channels.
        out = resize_linear(values[..., 1:2], size).repeat(3, axis=2)
    return Image.fromarray(np.rint(np.clip(out, 0, 1) * 255).astype(np.uint8))


def preview(materials):
    """Repeat a tile at two screen footprints. Used to spot high-contrast repeats."""
    board = Image.new("RGB", (920, 164 * (len(materials) + 1)), "#161d1a")
    draw = ImageDraw.Draw(board)
    for row, (key, maps) in enumerate(materials.items()):
        y = row * 164
        draw.text((12, y + 9), key, fill="#e8ddd1", font_size=17)
        for x, label in [(214, "Color"), (354, "+Y Normal"), (494, "Roughness"),
                         (638, "Tiled 64 px"), (784, "Tiled 32 px")]:
            if row == 0:
                draw.text((x, y + 30), label, fill="#e8ddd1", font_size=13)
        for x, role in zip((214, 354, 494), ROLES):
            board.paste(maps[role].resize((128, 128), Image.Resampling.BOX), (x,y+45 if row == 0 else y+22))
        for x, tile in [(638, 64), (784, 32)]:
            image = maps["color"].resize((tile, tile), Image.Resampling.BOX)
            for dy in range(0, 128, tile):
                for dx in range(0, 128, tile):
                    board.paste(image, (x + dx, y + dy + (45 if row == 0 else 22)))
    LOCAL.mkdir(parents=True, exist_ok=True)
    board.crop((0, 0, board.width, 164 * len(materials))).save(LOCAL / "swatches.jpg", quality=92)


def main():
    sources = json.loads((ROOT / "sources.json").read_text(encoding="utf-8"))
    outputs, swatches = {}, {}
    for key, config in sources.items():
        maps = {role: input_map(config["original"][role]) for role in ROLES}
        for size in SIZES:
            retained = size == 512 and key != "lichen-granite"
            base = (ROOT / "runtime" if retained else LOCAL) / key / str(size)
            base.mkdir(parents=True, exist_ok=True)
            target_rgb = COLOR_MEDIANS.get(key)
            images = {role: runtime_map(maps[role], role, size, config, target_rgb) for role in ROLES}
            if size == 512:
                swatches[key] = images
            for role, image in images.items():
                path = base / f"{role}.webp"
                image.save(path, lossless=True, method=4)
                data = path.read_bytes()
                if not retained:
                    continue
                outputs[path.relative_to(ROOT).as_posix()] = {
                    "size": [size, size], "bytes": len(data), "sha256": hashlib.sha256(data).hexdigest(),
                    "colorSpace": "sRGB" if role == "color" else "linear",
                }
                if role == "color" and target_rgb:
                    outputs[path.relative_to(ROOT).as_posix()]["targetMedianSRGB"] = target_rgb
    (ROOT / "runtime.json").write_text(json.dumps(outputs, indent=2) + "\n", encoding="utf-8")
    preview(swatches)
    print(f"{len(outputs)} runtime maps prepared")


if __name__ == "__main__":
    main()
