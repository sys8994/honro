"""Render the editable sources and openable comparison gallery for the Seolo evidence bundle."""
from argparse import ArgumentParser
from hashlib import sha256
from html import escape
import json
from pathlib import Path
import shutil
import subprocess
from tempfile import TemporaryDirectory

from capture_q3 import P1, ROOT, git


SOURCE = "art/characters3d/seolo/seolo.blend"
CONTRACT = "art/characters3d/seolo/character.json"
RENDERER = ROOT / "tools/character-pipeline/render_q3_seolo.py"
ART = {
    "portrait": "Portrait camera and material",
    "sheet-front": "Character sheet front view",
    "sheet-back": "Character sheet back view",
    "front": "Front",
    "side": "Side",
    "back": "Back",
    "silhouette-front": "Front silhouette",
    "silhouette-back": "Back silhouette",
    "clay-front": "Front clay",
    "head-bare": "Clay head with hair hidden",
    "profile-head": "Head profile",
}
STILLS = {
    "tactical-desktop": "Desktop tactical lens",
    "tactical-mobile": "Portrait mobile tactical lens",
    "runtime-face": "Face detail in the runtime",
    "runtime-cloth": "Cloth detail in the runtime",
    "runtime-back": "Back, quiver and garment layers",
    "aim-low": "Aim hold at −20°",
    "aim-high": "Aim hold at +80°",
    "aim-side": "Side view of the hand, nock and launch point at +25°",
    "aim-side-high": "Side view of the hand, nock and launch point at +80°",
    "rest-side": "Daybed contact from the side",
    "rest-front": "Daybed contact from the front quarter",
    "rest-seated": "Seated bow position",
    "rest-reach": "Reaching for the bow",
}


def image(file, label):
    path = escape(str(file), quote=True)
    name = escape(label)
    return (f'<a href="{path}"><img src="{path}" loading="lazy" alt="{name}"><span>{name}</span></a>')


def gallery(output, receipt):
    runtime = json.loads((output / "runtime/runtime.json").read_text(encoding="utf-8"))
    art = []
    for file, title in ART.items():
        panels = []
        if file in ("portrait", "sheet-front", "sheet-back"):
            ref = "portrait" if file == "portrait" else "sheet"
            panels.append(image(f"references/{ref}.png", "Approved portrait" if ref == "portrait" else "Approved sheet"))
        panels.extend([image(f"art/p1/{file}.png", "Q2 P1"), image(f"art/final/{file}.png", "CHAR-Q3")])
        art.append(f"<section><h3>{escape(title)}</h3><div class='panels'>{''.join(panels)}</div></section>")
    stills = "\n".join(image(f"runtime/{name}.png", title) for name, title in STILLS.items())
    sheets = "\n".join(image(f"runtime/{file.name}", f"Clip sheet {i}") for i, file in enumerate(
        sorted((output / "runtime").glob("all-clips-*.png")), start=1))
    movies = []
    for name, video in runtime["videos"].items():
        hook = escape(f"runtime/{name}.mp4", quote=True)
        caption = escape(video["description"])
        movies.append(f'<section><p>{caption}</p><video controls preload="none" src="{hook}"></video>'
                      f'<p><a href="{hook}" download>Download MP4</a> · {video["seconds"]:.2f} s · {runtime["fps"]} fps</p></section>')
    revisions = " · ".join(escape(f"{label} {source['source_commit'][:12]}") for label, source in zip(
        runtime["labels"], runtime["sources"], strict=True))
    html = f"""<!doctype html>
<html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Seolo CHAR-Q3 evidence</title>
<style>
html {{color-scheme:dark; background:#1d2522; color:#f2ede2; font:16px/1.55 system-ui,sans-serif}}
body {{margin:0 auto; padding:24px; max-width:1120px}}
section {{margin-bottom:28px}} nav a {{margin-right:1em}} a {{color:#cfe5d3}}
.panels {{display:flex; gap:12px; align-items:start}}
.panels a {{flex:1; min-width:0}} img,video {{display:block; max-width:100%; height:auto}}
img {{background:#323c36; margin:5px 0}} video {{width:100%; background:#101713}}
.runtime a {{display:block; margin-bottom:18px}} h2 {{margin-top:48px}}
</style>
<h1>Seolo CHAR-Q3 evidence</h1>
<p>{revisions} · Click any image to open its original PNG.</p>
<nav><a href="#art">Art comparison</a><a href="#motion">Motion at 1×</a><a href="#runtime">Runtime stills</a>
<a href="#clips">Animation clips</a><a href="runtime/runtime.json">Capture data</a><a href="art.json">Art source hashes</a></nav>
<h2 id="art">Approved art and editable model renders</h2>
<p>Matched Blender cameras approximate the drawn views. Each approved image is linked at its original resolution.</p>
{"".join(art)}
<h2 id="motion">Normal-speed actor studies</h2>
<p>Q2 P1 is on the left and CHAR-Q3 on the right. The studio uses each revision's production actor rig, lighting,
pose transitions, ground contact, aiming and daybed placement. The scripted actor studies play at 1× with authored clip durations and distance-driven walking.</p>
{"".join(movies)}
<h2 id="runtime">Matched runtime stills</h2><div class="runtime">{stills}</div>
<h2 id="clips">All exported clips</h2>
<p>Matched 12%, 50%, and 88% clip samples. Runtime inputs and foot corrections are disabled for these samples.</p>
<div class="runtime">{sheets}</div>
</html>
"""
    (output / "index.html").write_text(html, encoding="utf-8")
    (output / "art.json").write_text(json.dumps(receipt, indent=2) + "\n", encoding="utf-8")


def assemble(output, baseline, blender):
    output = output.resolve()
    if not output.is_relative_to(ROOT / "_local"):
        raise ValueError("Write raw evidence under _local/ in this repository")
    references = json.loads((ROOT / CONTRACT).read_text())["references"]
    (output / "references").mkdir(parents=True, exist_ok=True)
    for name, metadata in references.items():
        source = ROOT / metadata["path"]
        if sha256(source.read_bytes()).hexdigest() != metadata["sha256"]:
            raise ValueError("Approved reference hash mismatch: " + str(source))
        shutil.copyfile(source, output / f"references/{name}.png")
    baseline = git("rev-parse", "--verify", f"{baseline}^{{commit}}").decode().strip()
    current = git("rev-parse", "HEAD").decode().strip()
    receipt = {"references": references, "renders": {},
               "blender": subprocess.check_output([blender, "--version"], text=True).splitlines()[0]}
    with TemporaryDirectory(prefix="seolo-q3-art-") as temporary:
        p1 = Path(temporary) / "p1.blend"
        p1.write_bytes(git("show", baseline + ":" + SOURCE))
        for version, revision, blend in (("p1", baseline, p1), ("final", current, ROOT / SOURCE)):
            folder = output / "art" / version
            args = [blender, "-b", "-t", "3", "--python-exit-code", "1", "-P", str(RENDERER), "--",
                    str(blend), str(folder)]
            subprocess.run(args, check=True, cwd=ROOT)
            for file in ART:
                if not (folder / f"{file}.png").is_file():
                    raise FileNotFoundError(folder / f"{file}.png")
            receipt["renders"][version] = {"source_commit": revision, "source_path": SOURCE,
                                           "sha256": sha256(blend.read_bytes()).hexdigest()}
    gallery(output, receipt)


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, default=ROOT / "_local/reports/character3d/seolo/q3")
    parser.add_argument("--blender", default="blender")
    parser.add_argument("--baseline", default=P1)
    args = parser.parse_args()
    assemble(args.out, args.baseline, args.blender)
