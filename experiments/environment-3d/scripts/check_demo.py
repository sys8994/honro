"""Capture and exercise the independent HONRO environment demo in Chromium."""
import argparse
import hashlib
import json
import os
import threading
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

from playwright.sync_api import sync_playwright

REPO = Path(__file__).resolve().parents[3]
URL_PATH = "experiments/environment-3d/"


class QuietServer(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


def launch(browser_type):
    return browser_type.launch(
        executable_path=os.environ.get("CHROMIUM", "/usr/bin/chromium"),
        headless=True,
        args=["--no-sandbox", "--disable-dev-shm-usage",
              "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
    )


def ready(page, url):
    page.goto(url, wait_until="domcontentloaded", timeout=30000)
    page.wait_for_function("window.environmentPoC?.stats()?.triangles > 0", timeout=30000)


def shots(page, url, directory, modes):
    ready(page, url + "?capture")
    result = {
        "viewport": [1180, 760],
        "device": page.evaluate("environmentPoC.webglRenderer()"),
        "live": page.evaluate("environmentPoC.stats()"),
    }

    def take(name):
        image = page.locator("#field").screenshot(path=directory / (name + ".png"))
        return hashlib.sha256(image).hexdigest()

    initial = take("live-default")
    page.get_by_role("button", name="먼 줌 1.19×").click()
    assert page.evaluate("environmentPoC.state().zoom") == 1.19
    assert take("live-far") != initial, "Far zoom did not change pixels"
    page.get_by_role("button", name="시점 회전").click()
    assert page.evaluate("environmentPoC.state().azimuth") == 75
    assert take("live-75deg") != initial, "Rotation did not change pixels"
    page.get_by_role("button", name="카메라 초기화").click()
    saved = page.evaluate("environmentPoC.state().target")
    bounds = page.locator("#field").bounding_box()
    x, y = bounds["x"] + bounds["width"] / 2, bounds["y"] + bounds["height"] / 2
    page.mouse.move(x, y)
    page.mouse.down()
    page.mouse.move(x + 96, y - 48, steps=3)
    page.mouse.up()
    assert page.evaluate("environmentPoC.state().target") != saved
    assert take("live-pan") != initial, "Pan did not change pixels"
    labels = {"painted": "기존 2D", "baked": "3D 베이크"}
    for mode in modes:
        page.get_by_role("button", name="카메라 초기화").click()
        page.get_by_role("button", name=labels[mode]).click()
        page.wait_for_function(f"environmentPoC.state().mode === '{mode}'")
        assert page.get_by_role("button", name="시점 회전").is_disabled()
        assert take(mode + "-default") != initial
        page.get_by_role("button", name="먼 줌 1.19×").click()
        take(mode + "-far")
    result["checks"] = ["glb", "zoom", "orbit", "pointer-pan", *modes]
    return result


def performance(page, url):
    ready(page, url + "?capture&perf")
    page.wait_for_timeout(1500)
    results = {}
    for name, zoom in (("default", 1.7), ("far", 1.19)):
        page.evaluate("(zoom) => environmentPoC.setZoom(zoom)", zoom)
        results[name] = page.evaluate("""async () => {
          const samples = [];
          let previous;
          for (let i=0; i < 61; ++i) {
            const now = await new Promise(requestAnimationFrame);
            if (previous !== undefined) samples.push(now - previous);
            previous = now;
          }
          const ms = [...samples].sort((a,b) => a-b);
          return {frames: ms.length, fps: 1000 * samples.length / samples.reduce((a,b)=>a+b),
                  medianMs: (ms[29] + ms[30]) / 2, p95Ms: ms[56], render: environmentPoC.stats()};
        }""")
    return {"viewport": [1180, 760], "device": page.evaluate("environmentPoC.webglRenderer()"),
            "results": results}


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--base", help="Existing HTTP server root")
    parser.add_argument("--modes", nargs="*", choices=["painted", "baked"],
                        default=["painted", "baked"])
    parser.add_argument("--assets", nargs="*", default=[])
    parser.add_argument("--performance", action="store_true")
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    server = None
    if args.base:
        url = args.base.rstrip("/") + "/" + URL_PATH
    else:
        server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietServer, directory=REPO))
        threading.Thread(target=server.serve_forever, daemon=True).start()
        url = f"http://127.0.0.1:{server.server_port}/{URL_PATH}"
    try:
        with sync_playwright() as driver, launch(driver.chromium) as browser:
            page = browser.new_page(viewport={"width": 1230, "height": 930}, device_scale_factor=1)
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.on("response", lambda response: (
                errors.append(f"HTTP {response.status} {response.url}") if response.status >= 400 else None
            ))
            if args.performance:
                result = performance(page, url)
                result_name = "performance.json"
            else:
                result = shots(page, url, args.out, args.modes)
                for name in args.assets:
                    for zoom in ("default", "far"):
                        ready(page, url + f"?capture&asset={name}&zoom={zoom}")
                        page.locator("#field").screenshot(path=args.out / f"{name}-{zoom}.png")
                result_name = "checks.json"
            assert not errors, errors
            (args.out / result_name).write_text(json.dumps(result, indent=2) + "\n")
            print(json.dumps(result, indent=2))
    finally:
        if server:
            server.shutdown()


if __name__ == "__main__":
    main()
