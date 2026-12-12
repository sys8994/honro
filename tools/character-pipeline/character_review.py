"""Shared fixed-camera WebGL release review and comparison plates."""

from pathlib import Path
import http.server, threading, os, io, base64
from functools import partial
from PIL import Image, ImageFont, ImageDraw
from playwright.sync_api import sync_playwright

root = Path(__file__).resolve().parents[2]


def serve(baseline, edited=None):
    class Handler(http.server.SimpleHTTPRequestHandler):
        def translate_path(self, path):
            if path == "/baseline.glb":
                return str(baseline.resolve())
            if path == "/edited.glb" and edited:
                return str(edited.resolve())
            return super().translate_path(path)

        def log_message(self, *args):
            pass

    srv = http.server.ThreadingHTTPServer(
        ("127.0.0.1", 0), partial(Handler, directory=str(root))
    )
    threading.Thread(target=srv.serve_forever, daemon=True).start()

    return srv


def render(srv, rows, w=320, h=360):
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
        pg.goto(f"http://127.0.0.1:{srv.server_port}/topview/face-editor/view.mjs")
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


def plate(out, prefix, name, rows, labels):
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
    canvas.save(out / (prefix + name + ".jpg"), quality=96, subsampling=0)


def horizontal(srv, rows, w, h):
    r = render(srv, rows, w, h)
    a = Image.new("RGB", (w * len(rows), h))
    for i in range(len(rows)):
        a.paste(r.crop((0, i * h, w, (i + 1) * h)), (i * w, 0))
    return a
