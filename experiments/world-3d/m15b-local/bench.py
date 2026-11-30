"""Radeon comparison harness for the unchanged M1.5 world review entry."""

import argparse
import json
import math
from pathlib import Path
import subprocess
import sys
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright


HERE = Path(__file__).resolve().parent
REPO = HERE.parents[2]
sys.path.insert(0, str(REPO / "topview/tests"))
from native_entry import enter_chapter
from world3d_review import frame, ready, upper_bridge


CASES = {
    "entry": (0, 0),
    "bridge": (0, 0),
    "24-regular": (24, 1),
    "48-idle": (48, 0),
    "48-motion": (48, 48),
}


def percentiles(values):
    if not values:
        return None
    ordered = sorted(values)
    return [round(ordered[math.ceil(len(ordered) * q) - 1], 3) for q in (0.5, 0.95)]


def summary(raw):
    raf = raw["raf"]
    deltas = [b - a for a, b in zip(raf, raf[1:])]
    rows = raw["frames"]
    result = {
        "fps": round(1000 * len(deltas) / sum(deltas), 2),
        "rafFrames": len(deltas), "sceneFrames": len(rows), "frameMs": percentiles(deltas),
        "sceneCpuMs": percentiles([r["sceneCpuMs"] for r in rows]),
        "updateSubmitMs": percentiles([r["updateSubmitMs"] for r in rows]),
        "workWithOverlayMs": percentiles([r["workMs"] for r in rows]),
        "gpuMs": percentiles([time for _, time in raw["gpu"]]), "gpuSamples": len(raw["gpu"]),
        "render": rows[-1]["render"],
        "overlay": raw["overlay"],
    }
    for key in ("calls", "triangles", "actors", "textures"):
        series = [row[key] for row in rows]
        result[key] = [min(series), max(series)]
    return result


def chapter(browser, base, viewport, dpr):
    context = browser.new_context(viewport=viewport, device_scale_factor=dpr)
    page = context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    page.on("response", lambda res: errors.append(f"HTTP {res.status} {urlsplit(res.url).path}")
            if res.status >= 400 else None)
    page.add_init_script("window.addEventListener('keydown', e => window.m15RecordKey?.(e), true)")
    page.goto(base, wait_until="domcontentloaded")
    enter_chapter(page)
    ready(page)
    page.wait_for_function("HonroApp.scene.world3d && HonroApp.scene.worldStats.actors > 0")
    renderer = page.evaluate("HonroApp.scene.worldStats.device")
    if any(name in renderer.lower() for name in ("swiftshader", "llvmpipe", "basic render", "software")):
        raise RuntimeError(f"The review page is using {renderer}")
    page.evaluate((HERE / "sample.js").read_text(encoding="utf-8"))
    return context, page, errors


def camera(page, far):
    bridge = upper_bridge(page)
    view = frame(page, bridge["x"], bridge["y"], far)
    page.wait_for_function("n=>HonroApp.scene.worldStats.frame>=n+3", arg=view["frame"])
    return page.evaluate("()=>{const s=HonroApp.scene;return {cx:s.cx,cy:s.cy,zoom:s.zoomLevel}}")


def arm(page, label, type_):
    page.evaluate("([label,type])=>m15Record.arm(label,type)", [label, type_])


def native_input(page):
    page.evaluate("window.m15Record=m15Bench.start(false)")
    arm(page, "move", "keydown")
    before = page.evaluate("HonroApp.engine.active.x")
    page.keyboard.down("d")
    try:
        page.wait_for_function("x=>HonroApp.engine.active.x>x+105", arg=before, timeout=5000)
    finally:
        page.keyboard.up("d")
    page.wait_for_timeout(320)
    canvas = page.locator("#battlecanvas").bounding_box()
    x, y = canvas["x"] + canvas["width"] * 0.50, canvas["y"] + canvas["height"] * 0.43
    arm(page, "pan", "pointerdown")
    page.mouse.move(x, y)
    page.mouse.down()
    page.mouse.move(x + 112, y + 44, steps=8)
    page.mouse.up()
    page.wait_for_timeout(270)
    arm(page, "zoom", "wheel")
    page.mouse.wheel(0, 300)
    page.wait_for_timeout(260)
    # Restore normal framing before pointing at the same target as play_chapter.py.
    page.evaluate("""()=>{const a=HonroApp,s=a.scene,u=a.engine.active;
        s.centerAt(u.x,u.y-u.h/2,true);s.placeCamera(s.cx,s.cy,1.7);s.manual=false;}""")
    lock = page.locator("[data-lock]")
    if lock.get_attribute("aria-pressed") != "true":
        lock.click()
    before_aim = page.evaluate("HonroApp.engine.active.angle")
    target = page.evaluate("""()=>{const a=HonroApp,e=a.engine,u=e.unit('watch-1-pass-1-1');
        const p=e.damageAim(u);return a.scene.screenPoint(p.x,p.y,26)}""")
    arm(page, "aim", "pointerdown")
    page.mouse.click(canvas["x"] + target["x"], canvas["y"] + target["y"])
    page.wait_for_function("a=>Math.abs(HonroApp.engine.active.angle-a)>.15", arg=before_aim, timeout=5000)
    fire = page.locator("#fire").bounding_box()
    page.mouse.move(fire["x"] + fire["width"] / 2, fire["y"] + fire["height"] / 2)
    arm(page, "charge", "pointerdown")
    page.mouse.down()
    page.wait_for_timeout(1100)
    arm(page, "release", "pointerup")
    page.mouse.up()
    page.wait_for_function("HonroApp.engine.b.shot>=1", timeout=8000)
    page.wait_for_function("HonroApp.engine.unit('watch-1-pass-1-1').hp<76", timeout=15000)
    page.wait_for_timeout(280)
    raw = page.evaluate("m15Record.stop()")
    assert [row["label"] for row in raw["inputs"]] == ["move", "pan", "zoom", "aim", "charge", "release"], raw["inputs"]
    for action in raw["inputs"]:
        old, label = action["state"], action["label"]
        tests = {
            "move": lambda row: abs(row["x"] - old["x"]) + abs(row["y"] - old["y"]) > 0.5,
            "pan": lambda row: abs(row["cx"] - old["cx"]) + abs(row["cy"] - old["cy"]) > 0.5,
            "zoom": lambda row: abs(row["zoom"] - old["zoom"]) > 0.001,
            "aim": lambda row: abs(row["angle"] - old["angle"]) > 0.15,
            "charge": lambda row: bool(row["charge"]),
            "release": lambda row: row["shot"] > old["shot"],
        }
        visible = next((row for row in raw["frames"] if row["t"] >= action["t"] and tests[label](row)), None)
        action["firstRenderedMs"] = round(visible["t"] - action["t"], 2) if visible else None
    return raw


def main():
    arg = argparse.ArgumentParser(description=__doc__)
    arg.add_argument("--base", required=True)
    arg.add_argument("--browser", type=Path, required=True)
    arg.add_argument("--out", type=Path, required=True)
    arg.add_argument("--viewport", default="1180x760")
    arg.add_argument("--dpr", type=float, default=1)
    arg.add_argument("--seconds", type=float, default=5)
    arg.add_argument("--reps", type=int, default=3)
    arg.add_argument("--cases", nargs="+", choices=[*CASES, "input"], default=[*CASES, "input"])
    arg.add_argument("--headless", action="store_true")
    arg.add_argument("--source-sha", help="Commit served by --base when it differs from this checkout")
    options = arg.parse_args()
    options.out.mkdir(parents=True, exist_ok=True)
    viewport = dict(zip(("width", "height"), map(int, options.viewport.split("x"))))
    checkout_sha = subprocess.check_output(["git", "rev-parse", "HEAD"], cwd=REPO, text=True).strip()
    report = {
        "sourceSha": options.source_sha or checkout_sha,
        "viewport": viewport, "dpr": options.dpr, "headless": options.headless,
        "seconds": options.seconds, "reps": options.reps, "runs": [],
    }

    def save():
        (options.out / "result.json").write_text(json.dumps(report, indent=2) + "\n", encoding="utf-8")

    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=options.browser, headless=options.headless)
        report["version"] = browser.version
        gpu = browser.new_browser_cdp_session().send("SystemInfo.getInfo")["gpu"]
        report["systemGPU"] = {key: gpu[key] for key in ("devices", "featureStatus")}
        for name in options.cases:
            context, page, errors = chapter(browser, options.base, viewport, options.dpr)
            if name == "input":
                raw = native_input(page)
                samples = [{"case": name, "summary": summary(raw), "raw": raw}]
            else:
                count, active = CASES[name]
                view = camera(page, far=True) if name != "entry" else page.evaluate(
                    "()=>{const s=HonroApp.scene;return {cx:s.cx,cy:s.cy,zoom:s.zoomLevel}}")
                cast = page.evaluate("args=>m15Bench.roster(...args)", [count, active]) if count else []
                if count:
                    page.wait_for_function("n=>HonroApp.scene.worldStats.actors===n", arg=count)
                samples = []
                for rep in range(options.reps):
                    page.wait_for_timeout(1800)
                    raw = page.evaluate("""async seconds=>{
                        const sampler=m15Bench.start();
                        await new Promise(resolve=>setTimeout(resolve,seconds*1000));
                        return sampler.stop();
                    }""", options.seconds)
                    samples.append({"case": name, "rep": rep + 1, "view": view, "fixture": cast,
                                    "summary": summary(raw), "raw": raw})
            image_name = "native-input" if name == "input" else name
            page.screenshot(path=options.out / f"{image_name}.jpg", quality=88)
            assert not errors, errors
            assert not page.evaluate("HonroApp.lastError ?? null"), page.evaluate("HonroApp.lastError")
            for row in samples:
                print(name, row["summary"], flush=True)
                report["runs"].append(row)
            save()
            context.close()
        browser.close()


if __name__ == "__main__":
    main()
