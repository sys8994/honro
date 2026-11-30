"""Compare PoC and compact pines at identical cameras in the real M1 review game."""

import argparse
import json
import os
import struct
import sys
from pathlib import Path

from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[3]
sys.path.insert(0, str(ROOT / "topview/tests"))
from native_entry import enter_chapter


def asset_stats(path):
    blob = path.read_bytes()
    byte_count = struct.unpack_from("<I", blob, 12)[0]
    metadata = json.loads(blob[20:20 + byte_count])
    triangles = sum(metadata["accessors"][part["indices"]]["count"] // 3
                    for mesh in metadata["meshes"] for part in mesh["primitives"])
    texture_bytes = sum(metadata["bufferViews"][image["bufferView"]]["byteLength"]
                        for image in metadata["images"])
    return dict(triangles=triangles, glbBytes=len(blob), embeddedTextureBytes=texture_bytes)


def montage(directory, capture):
    size = (590, 380)
    rows = ("1.70", "1.19")
    canvas = Image.new("RGB", (2 * size[0], len(rows) * (size[1] + 30)), "#262b24")
    labels = ImageDraw.Draw(canvas)
    for row, zoom in enumerate(rows):
        for col, name in enumerate(("poc", "compact")):
            x, y = col * size[0], row * (size[1] + 30)
            title = "PoC pine" if name == "poc" else "M1 compact pine"
            labels.text((x + 10, y + 8), f"{title}  /  {zoom}x", fill="#eee4ce")
            with Image.open(capture[name][zoom]) as frame:
                canvas.paste(frame.resize(size, Image.Resampling.LANCZOS), (x, y + 30))
    canvas.save(directory / "yeonmok-pine-comparison.webp", quality=90, method=4)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base", required=True, help="Full URL of the rooted world3d.html review entry")
    parser.add_argument("--out", required=True, type=Path)
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    source = ROOT / "experiments/environment-3d/assets/runtime/pine.glb"
    compact = ROOT / "topview/assets/world3d/props/pine-compact.glb"
    views = {}
    metrics = {"poc": asset_stats(source), "compact": asset_stats(compact)}
    with sync_playwright() as automation:
        browser = automation.chromium.launch(
            executable_path=os.environ.get("CHROMIUM", "/usr/bin/chromium"),
            args=["--no-sandbox", "--disable-dev-shm-usage", "--use-gl=angle",
                  "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
        )
        for name in ("compact", "poc"):
            context = browser.new_context(viewport={"width": 1180, "height": 760}, device_scale_factor=1)
            page = context.new_page()
            page_errors = []
            page.on("pageerror", lambda error: page_errors.append(str(error)))
            if name == "poc":
                context.route("**/topview/assets/world3d/props/pine-compact.glb",
                              lambda route: route.fulfill(path=source, content_type="model/gltf-binary"))
            page.goto(args.base, wait_until="domcontentloaded")
            enter_chapter(page)
            page.wait_for_function("HonroApp.scene?.world3d && HonroApp.scene.worldStats?.triangles", timeout=45000)
            while page.locator("[data-action=dialogue-next]:visible").count():
                page.locator("[data-action=dialogue-next]:visible").first.click()
            page.wait_for_function("HonroApp.canInput() && !HonroStory.turnPaused(HonroApp)", timeout=30000)
            views[name], metrics[name]["views"] = {}, {}
            for zoom in ("1.70", "1.19"):
                details = page.evaluate("""async zoom=>{
                   const s=HonroApp.scene;
                   s.manual=true;
                   s.placeCamera(290, 493, zoom);
                   await new Promise(requestAnimationFrame);
                   await new Promise(requestAnimationFrame);
                   const {device, calls, triangles, geometries, textures, actors, props, propBatches, width, height}=s.worldStats;
                   return {device, calls, triangles, geometries, textures, actors, props,propBatches,
                           width,height,zoom:s.zoomLevel,center:[s.cx,s.cy]};
                }""", float(zoom))
                assert details["zoom"] == float(zoom), details
                shot = args.out / f"pine-{name}-{zoom}.jpg"
                page.screenshot(path=shot, quality=88, timeout=45000)
                views[name][zoom] = shot
                metrics[name]["views"][zoom] = details
            assert not page_errors, page_errors
            context.close()
        browser.close()
    for zoom in ("1.70", "1.19"):
        before, after = (metrics[name]["views"][zoom] for name in ("poc", "compact"))
        assert before["center"] == after["center"]
        assert before["triangles"] > after["triangles"], (before, after)
    montage(args.out, views)
    (args.out / "yeonmok-pine-stats.json").write_text(json.dumps(metrics, ensure_ascii=False, indent=2) + "\n")
    print(json.dumps(metrics, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
