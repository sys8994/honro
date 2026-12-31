"""Render a range of frames locally in Chrome using the game's Three.js."""
import base64
import os
from pathlib import Path
import sys
from threading import Thread
import time
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from playwright.sync_api import sync_playwright


class Silent(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def render(page, indices):
    width = int(os.getenv("WIDTH", "864"))
    page.evaluate("""async w => {
        window.capture = await (await import('./film.mjs')).init(w)
    }""", width)
    out = Path(os.getenv("OUT", "frames"))
    out.mkdir(parents=True, exist_ok=True)
    start = time.monotonic()
    for j, i in enumerate(indices):
        path = out / f"{i:05d}.jpg"
        if os.getenv("SKIP") and path.exists():
            continue
        url = page.evaluate("i => capture(i/24)", i)
        path.write_bytes(base64.b64decode(url.split(",")[1]))
        if j % 48 == 0:
            print(i, round(time.monotonic() - start, 2), flush=True)


if __name__ == "__main__":
    os.chdir(Path(__file__).resolve().parents[1])
    with ThreadingHTTPServer(("127.0.0.1", 0), Silent) as server, sync_playwright() as p:
        Thread(target=server.serve_forever, daemon=True).start()
        browser = p.chromium.launch(
            executable_path=os.getenv("CHROME", "/usr/bin/chromium"),
            args=["--enable-unsafe-swiftshader", "--disable-dev-shm-usage",
                  "--use-angle=swiftshader"])
        page = browser.new_page()
        page.on("pageerror", lambda error: print(error, flush=True))
        page.goto(f"http://127.0.0.1:{server.server_port}/pilot/")
        render(page, range(*map(int, sys.argv[1:])))
        browser.close()
        server.shutdown()
