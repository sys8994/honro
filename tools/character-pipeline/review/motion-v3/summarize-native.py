"""Read production-browser archery receipts and report displayed and physical offsets."""
from argparse import ArgumentParser
from pathlib import Path
import json
import math


def distance(a, b):
    if a and b and all(axis in a and axis in b for axis in "xyz"):
        return math.dist(tuple(a[axis] for axis in "xyz"), tuple(b[axis] for axis in "xyz"))


def maximum(rows, key):
    return max((row[key] for row in rows if row.get(key) is not None), default=None)


def summarize(path):
    data = json.loads(path.read_text(encoding="utf-8"))
    frames = data["frames"]
    held = [frame for frame in frames if frame["clip"] == "Hold" and frame.get("arrow")]
    checkpoints = {}
    for angle in sorted({row["elevation"] for row in held}):
        subset = [row for row in held if row["elevation"] == angle]
        latest = subset[-1]
        pose = latest.get("landmarks") or {}
        draw, head = pose.get("rightContact"), pose.get("head")
        checkpoints[str(angle)] = {
            "samples": len(subset),
            "maxHeldTipToEngineAnchorM": maximum(subset, "launchOffset"),
            "maxAxisErrorDegrees": maximum(subset, "angle"),
            "maxGripErrorM": maximum(subset, "grip"),
            "maxNockErrorM": maximum(subset, "nock"),
            "lastDrawHandToHeadM": distance(draw, head),
            "lastDrawHandHeightRelativeToHeadM": draw["z"] - head["z"] if draw and head else None,
        }
    launched = []
    for shot in data["shots"]:
        previous = shot.get("previous") or {}
        launched.append({
            "id": shot["id"],
            "lastDisplayedElevation": previous.get("elevation"),
            "lastHeldTip": previous.get("tip"),
            "launchOrigin": shot["projectile"],
            "lastHeldTipToFlightOriginM": distance(previous.get("tip"), shot["projectile"]),
        })
    flight = [distance(row["tip"], row["physics"]) for row in data["flight"]]
    return {
        "input": str(path),
        "mode": data["mode"],
        "skill": data["skill"],
        "health": data["health"],
        "pageErrors": data["pageErrors"],
        "frameCount": len(frames),
        "cancelFramesWithoutFlight": sum(row["clip"] == "Cancel" and not row["flight"] for row in frames),
        "angles": checkpoints,
        "launches": launched,
        "renderedFlightSamples": len(flight),
        "maxRenderedTipToPhysicsM": max((m for m in flight if m is not None), default=None),
        "contacts": data["contacts"],
    }


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("receipts", type=Path, nargs="+")
    args = parser.parse_args()
    print(json.dumps([summarize(path) for path in args.receipts], indent=2))
