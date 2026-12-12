"""Render release, baseline and optional HCE export in one fixed Three.js light rig."""

from pathlib import Path
import http.server, threading, os, io, base64, argparse
from functools import partial
from PIL import Image, ImageFont, ImageDraw
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[2]
ap = argparse.ArgumentParser(description=__doc__)
ap.add_argument(
    "baseline",
    type=Path,
    help="Previous release GLB, e.g. candidates/hwigyeom-mint-1.glb",
)
ap.add_argument("--output", type=Path, default=root / "_local/hwigyeom")
ap.add_argument("--edited", type=Path, help="Browser test export")
args = ap.parse_args()
out = args.output
out.mkdir(exist_ok=True, parents=True)


class Handler(http.server.SimpleHTTPRequestHandler):
    def translate_path(self, path):
        if path == "/baseline.glb":
            return str(args.baseline.resolve())
        if path == "/edited.glb" and args.edited:
            return str(args.edited.resolve())
        return super().translate_path(path)

    def log_message(self, *args):
        pass


srv = http.server.ThreadingHTTPServer(
    ("127.0.0.1", 0), partial(Handler, directory=str(root))
)
threading.Thread(target=srv.serve_forever, daemon=True).start()


def render(rows, w=320, h=360):
    with sync_playwright() as pw:
        br = pw.chromium.launch(
            executable_path=os.getenv("CHROME_BIN"),
            args=[
                "--no-sandbox",
                "--enable-unsafe-swiftshader",
                "--use-angle=swiftshader",
            ],
        )
        pg = br.new_page()
        pg.on("pageerror", lambda e: print(e))
        pg.goto(
            f"http://127.0.0.1:{srv.server_port}/topview/face-editor/hwigyeom-runtime.mjs"
        )
        pg.evaluate(
            """async ([w,h])=>{
  const {THREE:T,GLTFLoader,MeshoptDecoder}=await import("/topview/characters/world-api.mjs")
  const scene=new T.Scene(),loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true}); r.setSize(w,h);r.setClearColor(0x414855)
  const light=(x,y,z,n,c)=>{let l=new T.DirectionalLight(c,n);l.position.set(x,y,z);scene.add(l)}
  scene.add(new T.HemisphereLight(0xfff9f3,0xcfc6c4,1.5))
  light(-4,6,5,2.05,0xffefe0);light(3,2,-4,2.5,0xcde2ff);light(4,0,4,.54,0xd7eaff)
  window.draw=async({url,views,d=2.05,y=0,z=0,x=0,hide='',clip='',time=0,tilt=0})=>{
   const g=await loader.loadAsync(url);scene.add(g.scene);
   if(hide)g.scene.traverse(m=>{if(m.isMesh&&new RegExp(hide,'i').test(m.name+' '+m.material.name))m.visible=false})
   if(clip){let mixer=new T.AnimationMixer(g.scene);mixer.clipAction(g.animations.find(a=>a.name===clip)).play();mixer.setTime(time)}
   let b=d*w/h,cam=new T.OrthographicCamera(-b/2,b/2,d/2,-d/2,.01,25)
   let a=views.map(deg=>{let t=deg*Math.PI/180;cam.position.set(x+4*Math.sin(t),y+4*tilt,z+4*Math.cos(t));cam.lookAt(x,y,z); r.render(scene,cam);return r.domElement.toDataURL().split(',')[1]})
   scene.remove(g.scene);return a
  }
 }""",
            [w, h],
        )
        out = Image.new("RGB", (w * len(rows[0]["views"]), h * len(rows)))
        for j, row in enumerate(rows):
            for i, r in enumerate(pg.evaluate("s=>draw(s)", row)):
                out.paste(Image.open(io.BytesIO(base64.b64decode(r))), (w * i, h * j))
        br.close()
        return out


def font(size):
    try:
        return ImageFont.truetype("DejaVuSans.ttf", size)
    except OSError:
        return ImageFont.load_default(size=size)


def plate(name, rows, labels):
    w, h = rows[0].size
    canvas = Image.new("RGB", (w, len(rows) * (h + 58)), "#161c26")
    pen = ImageDraw.Draw(canvas)
    for i, (row, names) in enumerate(zip(rows, labels, strict=True)):
        y = i * (h + 58)
        canvas.paste(row, (0, y + 58))
        for j, label in enumerate(names):
            x = w * j // len(names)
            if x:
                pen.line((x, y, x, y + h + 58), fill="#28303c", width=2)
            pen.text((x + 22, y + 15), label, font=font(21), fill="#f3e5cd")
    canvas.save(out / ("Hwigyeom-R2-" + name + ".jpg"), quality=96, subsampling=0)


def horizontal(rows, w, h):
    r = render(rows, w, h)
    a = Image.new("RGB", (w * len(rows), h))
    for i in range(len(rows)):
        a.paste(r.crop((0, i * h, w, (i + 1) * h)), (i * w, 0))
    return a


game = "/topview/assets/characters3d/hwigyeom.glb"


def head(url=game, views=(0, -45, 90, 180), d=0.37, y=1.66, z=0.035, **kw):
    return dict(url=url, views=views, d=d, y=y, z=z, **kw)


def actor(clip, time, deg, d=2.32, y=0.97, z=0.04, **kw):
    return dict(url=game, views=[deg], d=d, y=y, z=z, clip=clip, time=time, **kw)


w, h = 572, 616
pair = horizontal(
    [head(u, [-35], 0.335, 1.653, 0.04, tilt=0.048) for u in ["/baseline.glb", game]],
    w,
    h,
)
strip = Image.new("RGB", (3 * w, h), "#414855")
ref = (
    Image.open(root / "art/portraits/approved-v1/hwigyeom.png")
    .convert("RGBA")
    .crop((275, 133, 795, 693))
    .resize((w, h), Image.Resampling.LANCZOS)
)
strip.paste(ref, (0, 0), ref)
strip.paste(pair, (w, 0))
plate(
    "comparison",
    [strip],
    [["01   Approved portrait", "02   Previous game model", "03   New game model"]],
)
a = render([head(d=0.572, y=1.686), head(d=0.362, y=1.641)], 620, 552)
plate(
    "angles",
    [a.crop((0, j * 552, a.width, (j + 1) * 552)) for j in range(2)],
    [
        ["Front", "Three-quarter   /   45°", "Profile", "Back"],
        ["Eyes and jaw", "Beard and collar", "Chin to neck", "Nape and shoulders"],
    ],
)
b = render(
    [
        head(views=[0, -45, 78, 153], d=0.335, y=1.65, hide=hide)
        for hide in ("Gat", "Gat|Groom|Wrap|Beard|Locks|Bun")
    ],
    516,
    572,
)
plate(
    "anatomy",
    [b.crop((0, j * 572, b.width, (j + 1) * 572)) for j in range(2)],
    [
        ["Without gat", "Temple and hairline", "Ear and sideburn", "Hair knot"],
        ["Uncovered head", "Cheek and chin", "Jaw and throat", "Occiput and nape"],
    ],
)


# Both rows use identical lenses, lights, pose times and cameras.
def compare(name, views, w, h):
    frames = render(
        [
            {**kw, "url": url, "views": [deg]}
            for url in ("/baseline.glb", game)
            for label, deg, kw in views
        ],
        w,
        h,
    )
    n = len(views)
    rows = []
    for i in range(2):
        row = Image.new("RGB", (n * w, h))
        for j in range(n):
            y = h * (i * n + j)
            row.paste(frames.crop((0, y, w, y + h)), (j * w, 0))
        rows.append(row)
    plate(
        name,
        rows,
        [
            [f"{prefix}    /    {label}" for label, _, _ in views]
            for prefix in ("Before", "After")
        ],
    )


compare(
    "details",
    [
        ("Expression", 0, dict(d=0.268, y=1.659, z=0.046, hide="Gat")),
        ("Gat and cords", -26, dict(d=0.694, y=1.614, z=0.037, tilt=0.054)),
        ("Collar", 0, dict(d=0.454, y=1.441, z=0.044, clip="Idle", time=0.1)),
    ],
    668,
    660,
)
compare(
    "costume",
    [
        (s, a, dict(d=2.118, y=0.980, z=0.018, clip="Idle", time=0.1))
        for s, a in [
            ("Front", 0),
            ("Three-quarter", -36),
            ("Profile", 90),
            ("Back", 180),
        ]
    ],
    570,
    855,
)
rows = [
    actor("Idle", 0.1, -24),
    actor("Draw", 0.53, -43),
    actor("Slash", 0.175, -32, 2.49, 0.94, 0.29, x=-0.05),
    actor("Wave", 0.354, 33, 2.62, 0.94, 0.30),
]
plate(
    "motion",
    [horizontal(rows, 640, 768)],
    [
        [
            "Idle   /   0.100 s",
            "Draw   /   0.530 s",
            "Slash   /   0.175 s",
            "Wave   /   0.354 s",
        ]
    ],
)
if args.edited:
    a = render(
        [
            head(u, views=[0, -38, 150], d=0.334, y=1.652, hide="Gat")
            for u in (game, "/edited.glb")
        ],
        505,
        550,
    )
    plate(
        "editor",
        [a.crop((0, j * 550, a.width, (j + 1) * 550)) for j in range(2)],
        [
            ["Default   /   front", "Default   /   jaw", "Default   /   nape"],
            ["HCE   /   eyes and brows", "HCE   /   jaw and beard", "HCE   /   nape"],
        ],
    )
srv.shutdown()
