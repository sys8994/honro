"""Compare previous and current release GLBs to approved portraits, with fixed lighting."""

import argparse
from functools import partial
from pathlib import Path
from PIL import Image
import character_review as review


def compare(hero, baseline, output):
    seolo = hero == "seolo"
    ref, crop = (
        ("seoro", (237, 5, 767, 588)) if seolo else ("sodan", (308, 0, 838, 583))
    )
    portrait = (
        Image.open(review.root / f"art/portraits/approved-v1/{ref}.png")
        .convert("RGBA")
        .crop(crop)
    )
    game = f"/topview/assets/characters3d/{hero}.glb"
    srv = review.serve(baseline / (hero + ".glb"))
    render = partial(review.render, srv)
    plate = partial(review.plate, output, hero.title() + "-")
    try:
        w, h = 570, 627
        face = portrait.resize((w, h), Image.Resampling.LANCZOS)
        strip = Image.new("RGB", (3 * w, h), "#414855")
        strip.paste(face, (0, 0), face)
        urls = ["/baseline.glb", game]
        strip.paste(
            review.horizontal(
                srv,
                [
                    dict(
                        url=url,
                        views=[-32],
                        y=1.601 if seolo else 1.475,
                        z=0.02 if seolo else 0.05,
                        d=0.315 if seolo else 0.30,
                        tilt=0.04,
                    )
                    for url in urls
                ],
                w,
                h,
            ),
            (w, 0),
        )
        plate(
            "portrait",
            [strip],
            [["Approved portrait", "Previous release", "New game GLB"]],
        )
        head = dict(
            url=game,
            views=[0, -45, 90, 180],
            d=0.412,
            y=1.59 if seolo else 1.497,
            z=0.02,
        )
        collar = dict(
            url=game,
            views=[0, -40, -90, 150],
            clip="Idle",
            time=0.1,
            d=0.54,
            y=1.36 if seolo else 1.26,
            z=0.04,
        )
        plate(
            "angles",
            [render([v], 520, 526) for v in (head, collar)],
            [
                ["Front", "Three-quarter", "Profile", "Back"],
                ["Neckline", "Layers", "Shoulder", "Nape"],
            ],
        )
        idle = dict(
            views=[0, -39, 90, 180],
            clip="Idle",
            time=0.1,
            d=1.99,
            y=0.88 if seolo else 0.84,
            z=0.04,
        )
        body = render([dict(url=url, **idle) for url in urls], 520, 804)
        plate(
            "costume",
            [body.crop((0, i * 804, body.width, (i + 1) * 804)) for i in range(2)],
            [
                [f"{v}    /    {a}" for a in ("Front", "Three-quarter", "Side", "Back")]
                for v in ("Before", "After")
            ],
        )
        action = "Hold" if seolo else "SummonDraw"
        pose = dict(
            url=game,
            clip=action,
            views=[0, -49, 78, 150],
            time=0.31,
            d=0.88,
            y=1.371 if seolo else 1.025,
            z=0.02,
        )
        plate(
            "motion",
            [
                render([pose], 520, 570),
                review.horizontal(
                    srv,
                    [
                        dict(idle, url=game, clip=c, time=t, views=[v], d=2.12)
                        for c, t, v in [
                            ("Walk", 0.21, -28),
                            ("Walk", 0.53, 135),
                            (action, 0.31, -49),
                            (action, 0.31, 78),
                        ]
                    ],
                    520,
                    570,
                ),
            ],
            [
                [action + "    /    " + a for a in ("Front", "Turn", "Side", "Back")],
                [
                    "Walk    /    0.21 s",
                    "Walk    /    0.53 s",
                    action + "    /    0.31 s",
                    action + "    /    0.31 s",
                ],
            ],
        )
    finally:
        srv.shutdown()
        srv.server_close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "baseline", type=Path, help="Directory with the two previous game GLBs"
    )
    parser.add_argument(
        "--output", type=Path, default=review.root / "_local/portrait-costume/proof"
    )
    args = parser.parse_args()
    args.output.mkdir(parents=True, exist_ok=True)
    for hero in ("seolo", "sodan"):
        compare(hero, args.baseline, args.output)
