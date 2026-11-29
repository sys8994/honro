"""Rebuild Seolo's eight-heading field and optionally write the pose contact sheet."""
import argparse
from pathlib import Path
import runpy

from PIL import Image, ImageDraw

HEADINGS = ("S", "SW", "W", "NW", "N", "NE", "E", "SE")
POSES = ("idle", "step-L", "step-R", "draw", "release", "hurt", "down", "recover")

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--review", type=Path)
    args = parser.parse_args()
    source = runpy.run_path(str(Path(__file__).with_name("pack-dimetric.py")))
    source["party"]("seolo")
    if args.review:
        atlas = Image.open(source["ASSETS"] / "actors/party-seolo.webp")
        args.review.mkdir(parents=True, exist_ok=True)
        canvas = Image.new("RGB", (888, 896), "#41443b")
        draw = ImageDraw.Draw(canvas)
        for col, heading in enumerate(HEADINGS):
            draw.text((90 + col * 96, 3), heading, fill="white")
            for row, pose in enumerate(POSES):
                if not col:
                    draw.text((4, 78 + row * 108), pose, fill="white")
                sprite = atlas.crop((col*256,row*256,(col+1)*256,(row+1)*256))
                sprite.thumbnail((96,96), Image.Resampling.LANCZOS)
                canvas.paste(sprite, (90 + col * 96, 18 + row * 108), sprite)
        canvas.save(args.review / "seolo-party-contact.png")


if __name__ == "__main__":
    main()
