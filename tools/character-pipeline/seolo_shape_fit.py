"""Produce fixed portrait silhouette overlays and signed residuals for Seolo V2."""

import argparse
from hashlib import sha256
import json
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import binary_erosion, distance_transform_edt


ROOT = Path(__file__).resolve().parents[2]
CARD = ROOT / "art/characters3d/seolo/shape-reference.v2.json"


def register(card):
    """One weighted similarity transform, fitted to baseline landmarks only."""
    anchors = card["registration"]["points"]
    # x' = a*x-b*y+tx, y' = b*x+a*y+ty. This cannot stretch widths separately.
    equations, values = [], []
    for row in anchors:
        x, y = row["baselineRender"]
        w = 1 / row["uncertaintyPx"]
        equations += [[w*x, -w*y, w, 0], [w*y, w*x, 0, w]]
        values += [w*v for v in row["reference"]]
    a, b, tx, ty = np.linalg.lstsq(equations, values, rcond=None)[0]
    error = {}
    for row in anchors:
        x, y = row["baselineRender"]
        predicted = np.array([a*x-b*y+tx, b*x+a*y+ty])
        error[row["id"]] = round(float(np.linalg.norm(predicted-row["reference"])), 2)
    matrix = np.array([[a, -b, tx], [b, a, ty], [0, 0, 1]])
    return matrix, error


def load_mask(path, name, size, matrix):
    with Image.open(path / "fit-id.png") as source:
        image = source.convert("RGB")
    width, height = image.size
    nominal_width, nominal_height = size
    scaling = np.diag([width/nominal_width, height/nominal_height, 1])
    inverse = (scaling @ np.linalg.inv(matrix))[:2].flatten()
    warped = np.asarray(image.transform(
        (1024, 640), Image.Transform.AFFINE, inverse,
        resample=Image.Resampling.NEAREST))
    values = warped.astype(np.int16)
    color = 0 if name == "face" else 1
    return (values[:, :, color] > 100) & (values[:, :, color] > values[:, :, 1-color]+50)


def polygon(size, points):
    canvas = Image.new("1", size)
    ImageDraw.Draw(canvas).polygon([tuple(p) for p in points], fill=1)
    return np.asarray(canvas, dtype=bool)


def outline(mask):
    return mask & ~binary_erosion(mask)


def compare(ref, model):
    union = int((ref | model).sum())
    before, after = outline(ref), outline(model)
    if before.any() and after.any():
        dist_ref = distance_transform_edt(~before)
        dist_candidate = distance_transform_edt(~after)
        boundary = float((dist_ref[after].mean() + dist_candidate[before].mean()) / 2)
    else:
        boundary = None
    return {
        "intersectionOverUnion": round(float((ref & model).sum()/union), 4) if union else None,
        "boundaryDistancePx": round(boundary, 3) if boundary is not None else None,
        "extraPx": int((model & ~ref).sum()), "missingPx": int((ref & ~model).sum()),
    }


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--before", type=Path, required=True)
    parser.add_argument("--after", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True)
    args = parser.parse_args()
    card = json.loads(CARD.read_text())["references"]["portrait"]
    path = ROOT / card["path"]
    if sha256(path.read_bytes()).hexdigest() != card["sha256"]:
        raise ValueError("Approved portrait hash differs from the frozen card")
    canvas = Image.open(path).convert("RGB").crop((0, 0, 1024, 640))
    matrix, alignment = register(card)
    args.out.mkdir(parents=True, exist_ok=True)
    files = []
    annotation = canvas.copy()
    draw = ImageDraw.Draw(annotation)
    for mark in card["registration"]["points"] + card["landmarks"]:
        x, y = mark["reference"] if "reference" in mark else mark["point"]
        draw.ellipse((x-3,y-3,x+3,y+3), fill="#ffce52")
        draw.text((x+4,y-12), mark["id"], fill="#fbe6a4", stroke_width=2, stroke_fill="#20201c")
    annotations = ("reference-landmarks.png", "Approved portrait and fixed landmarks")
    annotation.crop((276, 15, 690, 624)).save(args.out / annotations[0])
    files.append(dict(zip(("path","label"),annotations)))

    measurements = {}
    for label, folder in (("before", args.before), ("after", args.after)):
        masks = {name: load_mask(folder, name, card["registration"]["renderSize"], matrix)
                 for name in ("face","hair")}
        status = {}
        panels = Image.new("RGB", (680, 445), "#202522")
        panel_draw = ImageDraw.Draw(panels)
        for i, region in enumerate(card["regions"]):
            bounds = region["bounds"]
            x0, y0, x1, y1 = bounds
            ref = polygon(canvas.size, region["outline"])[y0:y1, x0:x1]
            model = masks[region["class"]][y0:y1, x0:x1]
            score = compare(ref,model)
            status[region["id"]] = score
            original = np.asarray(canvas.crop(bounds), dtype=np.float32) * .53
            original[ref & ~model] = original[ref & ~model]*.35 + np.array([40,142,233])*.65
            original[model & ~ref] = original[model & ~ref]*.35 + np.array([239,83,53])*.65
            original[outline(ref)] = [234,216,113]
            original[outline(model)] = [136,247,169]
            result = Image.fromarray(original.astype(np.uint8))
            x = 14 if i % 2 == 0 else 435
            y = 50 if i < 2 else 255
            panels.paste(result, (x,y))
            panel_draw.text((x,y-17), region["id"]+"   IoU "+str(score["intersectionOverUnion"]), fill="white")
        panel_draw.text((14,12),"Yellow: reference   Green: model   Red: protrusion   Blue: missing",fill="white")
        filename = f"portrait-{label}-residual.png"
        panels.save(args.out / filename)
        files.append({"path":filename,"label":f"Portrait {label}: registered region contours and signed residual"})
        measurements[label] = {"regions":status,"weightedLoss":round(sum(
            region["weight"]*(1-status[region["id"]]["intersectionOverUnion"])
            for region in card["regions"]),6)}
    receipt = {
        "referenceSha256": card["sha256"],
        "registration": {"camera": card["registration"]["camera"], "modelToReference":matrix.tolist(),
                         "baselineAnchorResidualPx":alignment,"fixedForAllCandidates":True},
        "measurements": measurements,
        "files": files,
    }
    body_inputs = tuple(f"{kind}-{view}.png" for kind in ("id", "sheet") for view in ("front", "back"))
    if all((folder / name).is_file() for folder in (args.before, args.after) for name in body_inputs):
        from q3_v2_body_fit import CARD as BODY_CARD, evaluate
        evaluate(BODY_CARD, {"baseline":args.before, "candidate":args.after}, args.out / "body")
        files.extend([
            {"path":"body/garment-signed-boundaries.png","label":"Front and rear garment section residuals"},
            {"path":"body/body-profile-residuals.csv","label":"Garment section measurements CSV"},
        ])
    (args.out / "receipt.json").write_text(json.dumps(receipt,indent=2)+"\n",encoding="utf-8")


if __name__ == "__main__":
    main()
