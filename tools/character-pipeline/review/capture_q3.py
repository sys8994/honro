"""Capture matched P1 and current Seolo renders and 1x-speed actor motion."""
from argparse import ArgumentParser
from base64 import b64decode
from contextlib import contextmanager
from functools import partial
from hashlib import sha256
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from io import BytesIO
import json
import os
from pathlib import Path
import shutil
import subprocess
from tempfile import TemporaryDirectory
from threading import Thread
from urllib.parse import unquote, urlsplit

from PIL import Image, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright


ROOT = Path(__file__).resolve().parents[3]
REVIEW = Path(__file__).resolve().parent
P1 = "70e6df21ded0c0cb8ad2a456603ee53664e49082"
MODEL = "topview/assets/characters3d/seolo.glb"
MANIFEST = "topview/assets/characters3d/manifest.json"
BED = "topview/assets/world3d/act1/tavern-daybed.glb"
TAVERN = "topview/data/cte-act1-01-world3d.json.gz"
RUNTIME = ["topview/src", "topview/characters", MODEL, MANIFEST, BED, TAVERN]
FPS = 24

STILLS = {
    "runtime-face": dict(width=580, height=660, yaw=27, distance=.86, centerHeight=1.60),
    "runtime-cloth": dict(width=650, height=720, yaw=32, distance=1.80, centerHeight=1.14),
    "runtime-back": dict(width=620, height=690, yaw=145, distance=3.10),
    "tactical-desktop": dict(width=640, height=400, yaw=0, viewPitch=44, lens="normal", actorYaw=.70),
    "tactical-mobile": dict(width=390, height=844, yaw=0, viewPitch=44, lens="normal", actorYaw=.70),
    "aim-low": dict(width=660, height=720, yaw=65, viewPitch=14, distance=3.64, clip="Hold", pitch=-20, phase=.42),
    "aim-high": dict(width=660, height=720, yaw=65, viewPitch=14, distance=3.64, clip="Hold", pitch=80, phase=.42),
    "aim-side": dict(width=700, height=690, yaw=-70, viewPitch=9, distance=3.18, centerHeight=1.06,
                     clip="Hold", pitch=25, phase=.42),
    "aim-side-high": dict(width=700, height=690, yaw=-70, viewPitch=9, distance=3.32, centerHeight=1.06,
                          clip="Hold", pitch=80, phase=.42),
    "rest-side": dict(width=690, height=690, yaw=-52, viewPitch=15, distance=3.04, centerHeight=.68,
                      rest=True, time=1.20),
    "rest-front": dict(width=690, height=690, yaw=-103, viewPitch=17, distance=3.48, centerHeight=.67,
                       rest=True, time=1.20),
    "rest-seated": dict(width=680, height=690, yaw=40, viewPitch=22, distance=3.75, centerHeight=.69, rest=True, time=1.20),
    "rest-reach": dict(width=680, height=690, yaw=40, viewPitch=22, distance=3.75, centerHeight=.69, rest=True, time=2.32),
}
VIDEOS = {
    "walk-stop-turn": (4.16, dict(width=500, height=520, yaw=64, distance=3.58, sequence="walk")),
    "tactical-walk": (4.16, dict(width=640, height=400, yaw=0, viewPitch=44, lens="normal", sequence="tactical")),
    "mobile-walk": (4.16, dict(width=390, height=844, yaw=0, viewPitch=44, lens="normal", sequence="mobile")),
    "draw-hold-release-cancel": (7.30, dict(width=600, height=575, yaw=65, distance=3.70, sequence="archery")),
    "jump-fall-land": (3.45, dict(width=540, height=540, yaw=35, distance=4.50, sequence="landing")),
    "hit-and-death": (2.95, dict(width=540, height=540, yaw=38, distance=4.15, sequence="reaction")),
    "seated-bow-and-rise": (5.40, dict(width=570, height=540, yaw=40, viewPitch=22, distance=4.42,
                                      centerHeight=.69, rest=True)),
}
DESCRIPTIONS = {
    "walk-stop-turn": "Distance-driven 1.5 m/s gait, followed by stop and a 50° left turn.",
    "tactical-walk": "The same walk through the desktop 44° tactical lens at default game zoom.",
    "mobile-walk": "The same walk through the 390 × 844 portrait tactical lens at default game zoom.",
    "draw-hold-release-cancel": "Low −20° and high +80° draw, hold, release and recovery, then high aim cancel.",
    "jump-fall-land": "A short jump with soft contact, then a two-metre drop with hard contact.",
    "hit-and-death": "Full authored hurt and death durations.",
    "seated-bow-and-rise": "Stage 01 daybed proportions, ground support and route. Seated bow placement, retrieval, rise and departure.",
}


def git(*args):
    return subprocess.check_output(["git", *args], cwd=ROOT)


def extract_runtime(ref, output):
    blobs = {}
    for row in git("ls-tree", "-rz", ref, "--", *RUNTIME).split(b"\0"):
        if row:
            header, path = row.split(b"\t", 1)
            blobs[path.decode()] = header.split()[-1]
    packed = subprocess.run(["git", "cat-file", "--batch"], input=b"\n".join(blobs.values()) + b"\n",
                            stdout=subprocess.PIPE, cwd=ROOT, check=True)
    stream = BytesIO(packed.stdout)
    for path, oid in blobs.items():
        identifier, kind, size = stream.readline().split()
        if identifier != oid or kind != b"blob":
            raise RuntimeError("Cannot read baseline source " + path)
        file = output / path
        file.parent.mkdir(parents=True, exist_ok=True)
        file.write_bytes(stream.read(int(size)))
        if stream.read(1) != b"\n":
            raise RuntimeError("Malformed baseline object " + path)


@contextmanager
def serve(p1, candidate):
    paths = {"p1": p1, "final": ROOT}
    page = b"""<!doctype html><meta charset="utf-8"><title>Seolo runtime capture</title>
<script type="module">
import {loadComparison} from '/q3-runtime.mjs';
loadComparison().then(value => { window.comparison = value; }, error => { window.captureError = error.stack || String(error); });
</script>"""

    class Handler(SimpleHTTPRequestHandler):
        def do_GET(self):
            if urlsplit(self.path).path == "/":
                self.send_response(200)
                self.send_header("Content-Type", "text/html; charset=utf-8")
                self.end_headers()
                self.wfile.write(page)
            else:
                super().do_GET()

        def translate_path(self, path):
            path = urlsplit(path).path
            if path == "/q3-runtime.mjs":
                return str(REVIEW / "q3-runtime.mjs")
            version, _, asset = path.lstrip("/").partition("/")
            if candidate and version == "final" and asset in (MODEL, MANIFEST):
                return str(candidate / asset)
            base = paths.get(version)
            if not base or not asset.startswith("topview/"):
                return str(p1 / "__missing__")
            relative = Path(unquote(asset))
            if relative.is_absolute() or ".." in relative.parts:
                return str(p1 / "__missing__")
            return str(base / relative)

        def log_message(self, message, *args):
            if "200" not in args and "304" not in args and "/favicon.ico" not in " ".join(map(str, args)):
                super().log_message(message, *args)

    with ThreadingHTTPServer(("127.0.0.1", 0), partial(Handler, directory=str(ROOT))) as server:
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            yield f"http://127.0.0.1:{server.server_port}/"
        finally:
            server.shutdown()
            thread.join()


def describe_assets(tree, revision, candidate=None):
    payload = {
        path: sha256(((candidate if candidate and path in (MODEL, MANIFEST) else tree) / path).read_bytes()).hexdigest()
        for path in (MODEL, MANIFEST, BED, TAVERN)
    }
    manifest = json.loads(((candidate or tree) / MANIFEST).read_bytes())["seolo"]
    if payload[MODEL] != manifest["glbSha256"]:
        raise ValueError("Runtime GLB hash differs from its manifest")
    return {"source_commit": revision, "variant": manifest["variant"], "sha256": payload}


def prepare_candidate(candidate_file, folder):
    if candidate_file is None:
        return None
    (folder / MODEL).parent.mkdir(parents=True)
    shutil.copyfile(candidate_file, folder / MODEL)
    manifest = json.loads((ROOT / MANIFEST).read_bytes())
    manifest["seolo"]["glbSha256"] = sha256(candidate_file.read_bytes()).hexdigest()
    manifest["seolo"]["variant"] += "-local-candidate"
    (folder / MANIFEST).write_text(json.dumps(manifest), encoding="utf-8")
    return folder


def frame(page, labels, **spec):
    response = page.evaluate("spec => window.comparison.capture(spec)", spec)
    image = Image.open(BytesIO(b64decode(response["image"]))).convert("RGB")
    if labels:
        draw = ImageDraw.Draw(image)
        font = ImageFont.load_default(size=17)
        for index, label in enumerate(labels):
            offset = spec["width"] * index
            row = response["rows"][index]
            annotation = f"{label}  /  {row['name']}"
            draw.rectangle((offset + 12, 12, offset + 28 + draw.textlength(annotation, font=font), 42), fill="#24312d")
            draw.text((offset + 20, 17), annotation, font=font, fill="#f0eee4")
    return image, response["rows"]


def render_video(page, labels, output, name, seconds, spec):
    frames = round(seconds * FPS)
    width, height = spec["width"] * 2, spec["height"]
    temp = output / (name + ".partial.mp4")
    destination = output / (name + ".mp4")
    command = ["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-framerate", str(FPS),
               "-pixel_format", "rgb24", "-video_size", f"{width}x{height}", "-i", "pipe:0",
               "-filter_threads", "1", "-vf", "pad=ceil(iw/2)*2:ceil(ih/2)*2",
               "-c:v", "libx264", "-threads", "2", "-preset", "fast", "-crf", "17",
               "-pix_fmt", "yuv420p", "-movflags", "faststart", str(temp)]
    motion = []
    try:
        with subprocess.Popen(command, stdin=subprocess.PIPE) as encoder:
            for index in range(frames):
                time = index / FPS
                image, rows = frame(page, labels, **spec, reset=index == 0, time=time)
                motion.append({"time_seconds": time, "p1": rows[0], "current": rows[1]})
                encoder.stdin.write(image.tobytes())
            encoder.stdin.close()
            if encoder.wait():
                raise RuntimeError("ffmpeg failed to encode " + name)
        temp.replace(destination)
    finally:
        temp.unlink(missing_ok=True)
    print(f"Captured {destination.name} ({frames} frames at {FPS} fps)", flush=True)
    return {"description": DESCRIPTIONS[name], "seconds": frames / FPS, "frames": motion}


def clip_sheets(page, labels, output, clips):
    font = ImageFont.load_default(size=17)
    names = list(dict.fromkeys([*clips[0], *clips[1]]))
    for start in range(0, len(names), 8):
        batch = names[start:start + 8]
        sheet = Image.new("RGB", (1044, 44 + 208 * len(batch)), "#26312d")
        draw = ImageDraw.Draw(sheet)
        for index, (label, phase) in enumerate((label, phase) for phase in (0.12, 0.50, 0.88) for label in labels):
            draw.text((index * 174 + 9, 12), f"{label} · {phase:.0%}", font=font, fill="#f0eee4")
        for index, name in enumerate(batch):
            y = 44 + index * 208
            draw.text((8, y + 2), name, font=font, fill="#f0eee4")
            for column, phase in enumerate((0.12, 0.50, 0.88)):
                image, _ = frame(page, None, clip=name, phase=phase, reset=True, raw=True,
                                 width=174, height=183, yaw=37, distance=3.35)
                sheet.paste(image, (348 * column, y + 24))
        sheet.save(output / f"all-clips-{start // 8 + 1:02d}.png", optimize=True)


def capture(args):
    output = args.out.resolve()
    if not output.is_relative_to(ROOT / "_local"):
        raise ValueError("Write raw evidence under _local/ in this repository")
    output.mkdir(parents=True, exist_ok=True)
    baseline = git("rev-parse", "--verify", f"{args.baseline}^{{commit}}").decode().strip()
    head = git("rev-parse", "HEAD").decode().strip()
    working_tree = git("status", "--porcelain", "--", *RUNTIME).decode().splitlines()
    labels = [args.baseline_label, "Q3 Preview" if args.candidate_glb else args.final_label]
    with TemporaryDirectory(prefix="seolo-q3-") as temporary:
        temp = Path(temporary)
        p1 = temp / "p1"
        p1.mkdir()
        extract_runtime(baseline, p1)
        candidate = prepare_candidate(args.candidate_glb, temp / "candidate")
        sources = [
            describe_assets(p1, baseline),
            {**describe_assets(ROOT, head, candidate), "working_tree_changes": working_tree},
        ]
        with serve(p1, candidate) as url, sync_playwright() as pw:
            chromium = os.environ.get("CHROMIUM") or shutil.which("chromium") or shutil.which("google-chrome")
            browser = pw.chromium.launch(executable_path=chromium, args=[
                "--disable-dev-shm-usage", "--use-angle=swiftshader", "--enable-unsafe-swiftshader",
            ])
            page = browser.new_page(viewport={"width": 640, "height": 480})
            page.on("pageerror", lambda error: print(f"Browser page error: {error}", flush=True))
            page.goto(url)
            page.wait_for_function("window.comparison || window.captureError", timeout=90_000)
            error = page.evaluate("window.captureError")
            if error:
                raise RuntimeError(error)
            metadata = page.evaluate("() => ({clips: window.comparison.clips, strides: window.comparison.strides})")
            stills = {}
            for name, spec in STILLS.items():
                image, stats = frame(page, labels, reset=True, **spec)
                image.save(output / (name + ".png"), optimize=True)
                stills[name] = {"settings": spec, "actors": stats}
            print("Matched runtime stills written to", output, flush=True)
            if not args.no_clip_sheets:
                clip_sheets(page, labels, output, metadata["clips"])
            videos = {} if args.stills_only else {
                name: render_video(page, labels, output, name, seconds, spec)
                for name, (seconds, spec) in VIDEOS.items()
            }
            browser.close()
    receipt = dict(sources=sources, labels=labels, fps=FPS, stills=stills, videos=videos, **metadata)
    (output / "runtime.json").write_text(json.dumps(receipt, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, default=ROOT / "_local/reports/character3d/seolo/q3/runtime")
    parser.add_argument("--baseline", default=P1)
    parser.add_argument("--baseline-label", default="Q2 P1")
    parser.add_argument("--final-label", default="CHAR-Q3")
    parser.add_argument("--candidate-glb", type=Path, help="Local preview asset with the current runtime clip contract")
    parser.add_argument("--stills-only", action="store_true")
    parser.add_argument("--no-clip-sheets", action="store_true")
    capture(parser.parse_args())
