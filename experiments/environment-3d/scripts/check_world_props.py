"""Compare pine geometry on Yeonmok terrain using the M1 gameplay camera."""

import argparse
import base64
import json
import os
import struct
from pathlib import Path
from urllib.parse import urljoin

from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parents[3]
ZOOMS = (1.70, 1.19)
FRAME = """async base=>{
    const url=path=>new URL('topview/'+path,base).href;
    const {THREE}=await import(url('characters/world-api.mjs'));
    const {buildWorldTerrain}=await import(url('src/world3d-terrain.mjs'));
    const {buildWorldProps}=await import(url('src/world3d-props.mjs'));
    const [map,packet]=await Promise.all(['yeonmok','yeonmok-world3d'].map(async name=>{
      const response=await fetch(url('data/'+name+'.json'));
      if(!response.ok)throw new Error(name+' '+response.status);
      return response.json();
    }));

    // Render the actual field and static instances. No battle or VFX runs in this comparison.
    const world=new THREE.Scene();
    const props=new THREE.Group();
    world.add(props,new THREE.HemisphereLight(0xe3e4d8,0x57655a,1.49));
    world.fog=new THREE.Fog(0x46544d,28,106);
    const sun=new THREE.DirectionalLight(0xf5ecd8,2.12);
    sun.position.set(-15,26,8);
    world.add(sun);
    const terrain=buildWorldTerrain(map,packet,world);
    const [objectReport]=await Promise.all([buildWorldProps(map,props,terrain),terrain.ready]);

    const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
    renderer.setSize(980,540,false);
    renderer.setClearColor(0x40564a,1);
    renderer.toneMapping=THREE.NeutralToneMapping;
    renderer.toneMappingExposure=.82;
    const context=renderer.getContext(),debug=context.getExtension('WEBGL_debug_renderer_info');
    const device=context.getParameter(debug?.UNMASKED_RENDERER_WEBGL??context.RENDERER);
    const camera=new THREE.PerspectiveCamera(38,980/540,.08,200);
    const focus=terrain.position(290*map.cell/map.tileWidth,493*map.cell/map.tileHeight);
    const pitch=44*Math.PI/180;
    return [1.70,1.19].map(zoom=>{
      const distance=540/(2*Math.tan(38*Math.PI/360)*zoom*40);
      camera.position.set(focus.x,focus.y+Math.sin(pitch)*distance,focus.z+Math.cos(pitch)*distance);
      camera.lookAt(focus);
      renderer.render(world,camera);
      return {zoom,device,width:980,height:540,doodads:objectReport.instances,
        ...renderer.info.render,...renderer.info.memory,
        image:renderer.domElement.toDataURL('image/jpeg',.93).split(',')[1]};
    });
}"""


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
    w, h = 490, 270
    canvas = Image.new("RGB", (2 * w, len(ZOOMS) * (h + 26)), "#262b24")
    labels = ImageDraw.Draw(canvas)
    for row, zoom in enumerate(ZOOMS):
        for col, name in enumerate(("poc", "compact")):
            x, y = col * w, row * (h + 26)
            title = "PoC pine" if name == "poc" else "M1 compact pine"
            labels.text((x + 10, y + 6), f"{title}  /  {zoom:.2f}x", fill="#eee4ce")
            with Image.open(capture[name][zoom]) as frame:
                canvas.paste(frame.resize((w, h), Image.Resampling.LANCZOS), (x, y + 26))
    canvas.save(directory / "pine-terrain-fixture.webp", quality=90, method=4)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--base", required=True, help="Full URL of the world3d.html review entry")
    parser.add_argument("--out", required=True, type=Path)
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    source = ROOT / "experiments/environment-3d/assets/runtime/pine.glb"
    compact = ROOT / "topview/assets/world3d/props/pine-compact.glb"
    captured = {}
    metrics = {"poc": asset_stats(source), "compact": asset_stats(compact)}
    with sync_playwright() as automation:
        browser = automation.chromium.launch(
            executable_path=os.environ.get("CHROMIUM", "/usr/bin/chromium"),
            args=["--no-sandbox", "--disable-dev-shm-usage", "--use-gl=angle",
                  "--use-angle=swiftshader", "--enable-unsafe-swiftshader"],
        )
        for name in ("poc", "compact"):
            page = browser.new_page()
            page.route(args.base, lambda route: route.fulfill(body="<!doctype html><title>Pine comparison</title>",
                                                              content_type="text/html"))
            if name == "poc":
                page.route("**/topview/assets/world3d/props/pine-compact.glb",
                           lambda route: route.fulfill(path=source, content_type="model/gltf-binary"))
            page.goto(args.base, wait_until="domcontentloaded")
            frames = page.evaluate(FRAME, urljoin(args.base, "../"))
            captured[name] = {}
            for row in frames:
                zoom = row["zoom"]
                shot = args.out / f"pine-{name}-{zoom:.2f}.jpg"
                shot.write_bytes(base64.b64decode(row.pop("image")))
                captured[name][zoom] = shot
            metrics[name]["views"] = frames
            page.close()
        browser.close()
    for before, after in zip(metrics["poc"]["views"], metrics["compact"]["views"]):
        assert before["zoom"] == after["zoom"]
        assert before["doodads"] == after["doodads"]
        assert before["triangles"] > after["triangles"]
    montage(args.out, captured)
    (args.out / "pine-terrain-fixture.json").write_text(json.dumps(metrics, ensure_ascii=False, indent=2) + "\n")
    print(json.dumps(metrics, ensure_ascii=False, indent=2))


if __name__ == "__main__":
    main()
