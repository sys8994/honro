"""Render release, baseline and optional HCE export in one fixed Three.js light rig."""

from pathlib import Path
import argparse
from functools import partial
from PIL import Image
import character_review as review

root = Path(__file__).resolve().parents[2]
ap = argparse.ArgumentParser(description=__doc__)
ap.add_argument(
    "baseline",
    type=Path,
    help="Previous release GLB, e.g. candidates/hwigyeom-mint-1.glb",
)
ap.add_argument("--output", type=Path, default=root / "_local/hwigyeom")
ap.add_argument("--edited", type=Path, help="Browser test export")
args = ap.parse_args()
out = args.output
out.mkdir(exist_ok=True, parents=True)


srv = review.serve(args.baseline, args.edited)
render = partial(review.render, srv)
horizontal = partial(review.horizontal, srv)
plate = partial(review.plate, out, "Hwigyeom-R2-")

game = "/topview/assets/characters3d/hwigyeom.glb"


def head(url=game, views=(0, -45, 90, 180), d=0.37, y=1.66, z=0.035, **kw):
    return dict(url=url, views=views, d=d, y=y, z=z, **kw)


def actor(clip, time, deg, d=2.32, y=0.97, z=0.04, **kw):
    return dict(url=game, views=[deg], d=d, y=y, z=z, clip=clip, time=time, **kw)


w, h = 572, 616
pair = horizontal(
    [head(u, [-35], 0.335, 1.653, 0.04, tilt=0.048) for u in ["/baseline.glb", game]],
    w,
    h,
)
strip = Image.new("RGB", (3 * w, h), "#414855")
ref = (
    Image.open(root / "art/portraits/approved-v1/hwigyeom.png")
    .convert("RGBA")
    .crop((275, 133, 795, 693))
    .resize((w, h), Image.Resampling.LANCZOS)
)
strip.paste(ref, (0, 0), ref)
strip.paste(pair, (w, 0))
plate(
    "comparison",
    [strip],
    [["01   Approved portrait", "02   Previous game model", "03   New game model"]],
)
a = render([head(d=0.572, y=1.686), head(d=0.362, y=1.641)], 620, 552)
plate(
    "angles",
    [a.crop((0, j * 552, a.width, (j + 1) * 552)) for j in range(2)],
    [
        ["Front", "Three-quarter   /   45°", "Profile", "Back"],
        ["Eyes and jaw", "Beard and collar", "Chin to neck", "Nape and shoulders"],
    ],
)
b = render(
    [
        head(views=[0, -45, 78, 153], d=0.335, y=1.65, hide=hide)
        for hide in ("Gat", "Gat|Groom|Wrap|Beard|Locks|Bun")
    ],
    516,
    572,
)
plate(
    "anatomy",
    [b.crop((0, j * 572, b.width, (j + 1) * 572)) for j in range(2)],
    [
        ["Without gat", "Temple and hairline", "Ear and sideburn", "Hair knot"],
        ["Uncovered head", "Cheek and chin", "Jaw and throat", "Occiput and nape"],
    ],
)


# Both rows use identical lenses, lights, pose times and cameras.
def compare(name, views, w, h):
    frames = render(
        [
            {**kw, "url": url, "views": [deg]}
            for url in ("/baseline.glb", game)
            for label, deg, kw in views
        ],
        w,
        h,
    )
    n = len(views)
    rows = []
    for i in range(2):
        row = Image.new("RGB", (n * w, h))
        for j in range(n):
            y = h * (i * n + j)
            row.paste(frames.crop((0, y, w, y + h)), (j * w, 0))
        rows.append(row)
    plate(
        name,
        rows,
        [
            [f"{prefix}    /    {label}" for label, _, _ in views]
            for prefix in ("Before", "After")
        ],
    )


compare(
    "details",
    [
        ("Expression", 0, dict(d=0.268, y=1.659, z=0.046, hide="Gat")),
        ("Gat and cords", -26, dict(d=0.694, y=1.614, z=0.037, tilt=0.054)),
        ("Collar", 0, dict(d=0.454, y=1.441, z=0.044, clip="Idle", time=0.1)),
    ],
    668,
    660,
)
compare(
    "costume",
    [
        (s, a, dict(d=2.118, y=0.980, z=0.018, clip="Idle", time=0.1))
        for s, a in [
            ("Front", 0),
            ("Three-quarter", -36),
            ("Profile", 90),
            ("Back", 180),
        ]
    ],
    570,
    855,
)
rows = [
    actor("Idle", 0.1, -24),
    actor("Draw", 0.53, -43),
    actor("Slash", 0.175, -32, 2.49, 0.94, 0.29, x=-0.05),
    actor("Wave", 0.354, 33, 2.62, 0.94, 0.30),
]
plate(
    "motion",
    [horizontal(rows, 640, 768)],
    [
        [
            "Idle   /   0.100 s",
            "Draw   /   0.530 s",
            "Slash   /   0.175 s",
            "Wave   /   0.354 s",
        ]
    ],
)
if args.edited:
    a = render(
        [
            head(u, views=[0, -38, 150], d=0.334, y=1.652, hide="Gat")
            for u in (game, "/edited.glb")
        ],
        505,
        550,
    )
    plate(
        "editor",
        [a.crop((0, j * 550, a.width, (j + 1) * 550)) for j in range(2)],
        [
            ["Default   /   front", "Default   /   jaw", "Default   /   nape"],
            ["HCE   /   eyes and brows", "HCE   /   jaw and beard", "HCE   /   nape"],
        ],
    )
srv.shutdown()
