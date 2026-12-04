"""Record the official title, Stage 01 tavern and tactical input path for Seolo."""
from argparse import ArgumentParser
from base64 import b64decode
from contextlib import contextmanager
from hashlib import sha256
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import math
import os
from pathlib import Path
import shutil
import subprocess
import sys
from tempfile import TemporaryDirectory
from threading import Thread
from urllib.parse import urlsplit
from urllib.request import urlopen

from playwright.sync_api import sync_playwright

from capture_q3 import MANIFEST, MODEL, P1, ROOT, git, prepare_candidate

sys.path.insert(0, str(ROOT / "topview/tests"))
from ui2_review import record_health, watch
from ui3a_review import enter_rest
from world3d_review import ready


@contextmanager
def local_game(overlay=None):
    class Handler(SimpleHTTPRequestHandler):
        def translate_path(self, path):
            current = Path(super().translate_path(path))
            file = current.relative_to(ROOT).as_posix()
            if overlay and file in overlay:
                return str(overlay[file])
            return str(current)

        def log_message(self, message, *args):
            if "200" not in args and "304" not in args and "206" not in args:
                super().log_message(message, *args)

    with ThreadingHTTPServer(("127.0.0.1", 0), lambda *args: Handler(*args, directory=str(ROOT))) as server:
        thread = Thread(target=server.serve_forever, daemon=True)
        thread.start()
        try:
            yield f"http://127.0.0.1:{server.server_port}/"
        finally:
            server.shutdown()
            thread.join()


def snapshot(ref, directory):
    # Serve the historical bytes only where the current tree differs. The game's
    # own relative links still load through the standard root HTML and URLs.
    paths = ("index.html", "topview", "web", "assets")
    files = git("diff", "--no-renames", "--name-only", "-z", ref, "--", *paths).split(b"\0")
    overlay = {}
    for encoded in filter(None, files):
        file = encoded.decode()
        old = directory / file
        result = subprocess.run(["git", "show", ref + ":" + file], cwd=ROOT, capture_output=True)
        if result.returncode == 0:
            old.parent.mkdir(parents=True, exist_ok=True)
            old.write_bytes(result.stdout)
        elif subprocess.run(["git", "cat-file", "-e", ref + ":" + file], cwd=ROOT,
                            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL).returncode == 0:
            raise RuntimeError(result.stderr.decode())
        overlay[file] = old
    return overlay


def source_hash(base):
    with urlopen(base + MANIFEST, timeout=40) as resource:
        manifest = json.load(resource)["seolo"]
    with urlopen(base + MODEL + "?v=" + manifest["glbSha256"][:12], timeout=40) as resource:
        actual = sha256(resource.read()).hexdigest()
    if actual != manifest["glbSha256"]:
        raise ValueError("Served GLB bytes do not match the renderer manifest at " + base)
    return actual


@contextmanager
def recording(page, output):
    """Use Chromium frame timestamps to retain the observed wall-clock playback."""
    frames = []
    cdp = page.context.new_cdp_session(page)

    def receive(event):
        cdp.send("Page.screencastFrameAck", {"sessionId": event["sessionId"]})
        frames.append((event["metadata"]["timestamp"], b64decode(event["data"])))

    cdp.on("Page.screencastFrame", receive)
    cdp.send("Page.startScreencast", {"format": "jpeg", "quality": 91})
    try:
        yield
    finally:
        cdp.send("Page.stopScreencast")
        cdp.detach()
    if len(frames) < 3:
        raise RuntimeError(f"Not enough displayed frames for {output.name}: {len(frames)}")
    frames.sort(key=lambda row: row[0])
    with TemporaryDirectory(prefix="seolo-native-frames-") as temporary:
        folder = Path(temporary)
        index = []
        for i, (instant, image) in enumerate(frames):
            file = f"{i:05d}.jpg"
            (folder / file).write_bytes(image)
            index.extend([f"file '{file}'", "option framerate 1000"])
            if i + 1 < len(frames):
                index.append(f"duration {max(.001, frames[i + 1][0] - instant):.6f}")
        (folder / "frames.txt").write_text("\n".join(index) + "\n")
        subprocess.run([
            "ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", str(folder / "frames.txt"),
            "-vf", "fps=30,pad=ceil(iw/2)*2:ceil(ih/2)*2", "-c:v", "libx264", "-threads", "2", "-preset", "fast",
            "-crf", "18", "-pix_fmt", "yuv420p", "-movflags", "faststart", str(output),
        ], check=True)


def movement_state(page):
    return page.evaluate("""() => {
      const app = HonroApp, e = app.engine, unit = e.active;
      return {id: unit.id, stage: e.b.honroStage, round: e.b.round, state: e.b.tvCteCampaign,
        position: e.actorWorld(unit), move_left: unit.moveLeft, frame: app.scene.worldStats.frame,
        clip: app.scene.actors3d.entries.get(unit.id)?.sample?.clip};
    }""")


def capture(browser, base, output, revision, expected_hash):
    output.mkdir(parents=True, exist_ok=True)
    context = browser.new_context(viewport={"width": 960, "height": 640})
    page = context.new_page()
    page.set_default_timeout(65_000)
    events = watch(page)
    received = []
    page.on("response", lambda response: received.append(response.url)
            if urlsplit(response.url).path.endswith("characters3d/seolo.glb") and response.ok else None)
    expected = source_hash(base)
    if expected != expected_hash:
        raise ValueError(f"The game at {base} served {expected}, expected {expected_hash}")
    print(f"Opening the Stage 01 tavern at {base} ({expected[:12]})", flush=True)
    enter_rest(page, base)
    rest = page.locator(".ui2-rest-view[data-ready=true][data-rest-location=rest-act1-01]")
    rest.wait_for()
    page.screenshot(path=output / "tavern.png")
    with recording(page, output / "tavern-departure.mp4"):
        page.wait_for_timeout(425)
        page.locator(".rest-world-object[data-rest-object=departure] [data-action=journey-enter]").click()
        page.wait_for_selector(".ui2-rest-view[data-departing]")
        page.wait_for_function("HonroApp.ui2Rest?.renderer?.stats().distance >= .45", timeout=75_000)
    departure_stats = page.evaluate("HonroApp.ui2Rest.renderer.stats()")
    page.screenshot(path=output / "departure.png")
    print("Recorded the live tavern departure", flush=True)
    # Continue through the same hold-to-skip option exposed to the player.
    skip = page.locator(".ui2-rest-skip:visible")
    if skip.count():
        box = skip.bounding_box()
        page.mouse.move(box["x"] + box["width"] / 2, box["y"] + box["height"] / 2)
        page.mouse.down()
        page.wait_for_function("HonroApp.screen==='battle'", timeout=45_000)
        page.mouse.up()
    page.wait_for_function("""hash => HonroApp.screen==='battle' && HonroApp.scene.worldStats?.frame>0 &&
        HonroApp.scene.actors3d?.manifest.seolo.glbSha256===hash""", arg=expected)
    ready(page)
    before = movement_state(page)
    if (before["id"], before["stage"], before["state"]) != ("p-archer", 1, "cte-act1"):
        raise RuntimeError(f"Unexpected normal starting state: {before}")
    page.screenshot(path=output / "tactical.png")
    with recording(page, output / "tactical-walk.mp4"):
        page.wait_for_timeout(500)
        page.keyboard.down("d")
        page.wait_for_function("""position => {
          const e = HonroApp.engine, p = e.actorWorld(e.active);
          return Math.hypot(p.x - position.x, p.y - position.y) >= 1.25;
        }""", arg=before["position"], timeout=15_000)
        page.keyboard.up("d")
        page.wait_for_timeout(650)
    page.screenshot(path=output / "tactical-stop.png")
    after = movement_state(page)
    distance = math.hypot(after["position"]["x"] - before["position"]["x"], after["position"]["y"] - before["position"]["y"])
    assert distance >= 1.25 and after["move_left"] < before["move_left"], (before, after)
    assert any("v=" + expected[:12] in url for url in received), received
    record_health(page, events)
    (output / "native.json").write_text(json.dumps({
        "source_commit": revision, "base_url": base, "viewport": page.viewport_size, "glb_sha256": expected,
        "actual_loaded_urls": received, "entry": "official title > new standard game > Stage 01 tavern",
        "departure": "ordinary departure control and real route, followed by the visible hold-to-skip control",
        "movement": "physical D key held until at least 1.25 m movement, then released",
        "movement_distance_m": distance, "departure_distance_m": departure_stats["distance"],
        "before": before, "after": after, "health": events,
    }, indent=2) + "\n", encoding="utf-8")
    context.close()
    print(f"Verified native Stage 01 at {base} for {expected[:12]}, walked {distance:.2f} m", flush=True)


def compare(args):
    target = args.out.resolve()
    if not target.is_relative_to(ROOT / "_local"):
        raise ValueError("Write raw evidence under _local/ in this repository")
    head = git("rev-parse", "HEAD").decode().strip()
    with TemporaryDirectory(prefix="seolo-native-p1-") as folder, sync_playwright() as pw:
        chromium = os.environ.get("CHROMIUM") or shutil.which("chromium") or shutil.which("google-chrome")
        browser = pw.chromium.launch(executable_path=chromium, args=[
            "--disable-dev-shm-usage", "--use-angle=swiftshader", "--enable-unsafe-swiftshader",
        ])
        if not args.final_only:
            baseline = git("rev-parse", "--verify", f"{args.baseline}^{{commit}}").decode().strip()
            with local_game(snapshot(baseline, Path(folder))) as url:
                baseline_hash = json.loads(git("show", baseline + ":" + MANIFEST))["seolo"]["glbSha256"]
                capture(browser, url, target / ("p1" if baseline == P1 else "baseline"), baseline, baseline_hash)
        candidate = prepare_candidate(args.candidate_glb, Path(folder) / "candidate")
        overlay = {file: candidate / file for file in (MODEL, MANIFEST)} if candidate else None
        current_hash = json.loads(((candidate or ROOT) / MANIFEST).read_bytes())["seolo"]["glbSha256"]
        with local_game(overlay) as url:
            capture(browser, args.base or url, target / ("candidate" if candidate else "final"), head, current_hash)


if __name__ == "__main__":
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--baseline", default=P1)
    parser.add_argument("--base", help="Official public game root for the final comparison")
    parser.add_argument("--final-only", action="store_true")
    parser.add_argument("--candidate-glb", type=Path, help="Local preview only, no publication")
    compare(parser.parse_args())
