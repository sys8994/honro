from argparse import ArgumentParser
import base64
from hashlib import sha256
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
from os import environ
from pathlib import Path
import subprocess
from threading import Thread
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

HERE = Path(__file__).parent.resolve()
parser = ArgumentParser(description="Capture authored clips and production actor poses in a controlled camera")
parser.add_argument("--repo", type=Path, default=Path.cwd())
parser.add_argument("--out", type=Path, required=True)
parser.add_argument("--expected-glb", required=True)
parser.add_argument("--stills-only", action="store_true")
parser.add_argument("--entry-only", action="store_true")
args = parser.parse_args()
ROOT = args.repo.resolve()
OUT = args.out.resolve()
OUT.mkdir(parents=True, exist_ok=True)
MODEL = "topview/assets/characters3d/seolo.glb"
MANIFEST = "topview/assets/characters3d/manifest.json"
version = json.loads((ROOT / MANIFEST).read_text())["seolo"]["glbSha256"]
if sha256((ROOT / MODEL).read_bytes()).hexdigest() != args.expected_glb or version != args.expected_glb:
    raise ValueError("Isolated camera requires the exact reviewed GLB and matching manifest")
PAGE = b"""<!doctype html><meta charset=utf-8><script type=module>
import {stage} from '/actor.mjs';
try {
 const s=await stage('current');
 window.capture=(spec)=>{
  const {canvas,...info}=s.capture(spec);
  return {...info,png:canvas.toDataURL().split(',')[1]};
 };
} catch(e) {window.error=e.stack;}
</script>"""

class Handler(SimpleHTTPRequestHandler):
    def do_GET(self):
        if urlsplit(self.path).path != "/":
            return super().do_GET()
        self.send_response(200)
        self.send_header("Content-Type","text/html; charset=utf-8")
        self.end_headers()
        self.wfile.write(PAGE)
    def translate_path(self,p):
        p=urlsplit(p).path
        if p=="/actor.mjs":
            return str(HERE/'actor.mjs')
        if not p.startswith("/current/topview/"):
            return str(HERE/"missing")
        relative = Path(p.removeprefix("/current/"))
        if relative.is_absolute() or ".." in relative.parts:
            return str(HERE / "missing")
        return str(ROOT / relative)
    def log_message(self,*args):
        pass

def shot(page, **spec):
    payload=page.evaluate("spec=>window.capture(spec)",spec)
    png=base64.b64decode(payload.pop('png'))
    return png,payload

def capture(url):
    with sync_playwright() as p:
        browser=p.chromium.launch(executable_path=environ.get('CHROMIUM', '/usr/bin/chromium'),args=['--no-sandbox','--enable-unsafe-swiftshader','--use-gl=angle','--use-angle=swiftshader'])
        page=browser.new_page()
        responses=[]
        page.on("response", lambda response: responses.append(response)
                if response.ok and urlsplit(response.url).path.endswith("/" + MODEL) else None)
        page.goto(url)
        page.wait_for_function("typeof window.capture === 'function' || !!window.error",timeout=80000)
        error=page.evaluate('window.error')
        if error: raise ValueError(error)
        if not responses or sha256(responses[0].body()).hexdigest() != args.expected_glb:
            raise ValueError("Isolated browser did not load the exact reviewed GLB")
        (OUT / "identity.json").write_text(json.dumps({"loadedGlbSha256": args.expected_glb,
            "rendering": "isolated camera and deterministic 24 fps production actor sampling"}, indent=2) + "\n")
        if args.entry_only:
            for elapsed in (.5, 2.958, 5.375, 5.417, 5.458, 5.500, 5.542, 7.833, 7.875,
                            7.917, 7.958, 8.000, 8.042, 9.167, 9.292, 9.500, 9.750, 10.000):
                png, _ = shot(page, width=760, height=720, sequence='archery', time=elapsed,
                              reset=True, yaw=-72, distance=3.75, centerHeight=.98, viewPitch=8, raw=False)
                (OUT / f'played-{elapsed:.3f}.png').write_bytes(png)
            return
        st={}
        views=[('retarget-level',0,True),('runtime-low',-20,False),('runtime-level',0,False),('runtime-mid',25,False),
               ('runtime-up',40,False),('runtime-steep',60,False),('runtime-75',75,False),('runtime-80',80,False)]
        for label,pitch,raw in views:
            for yaw in (-72,65):
                name=f'{label}-{yaw:+}'
                png,receipt=shot(page,width=1000,height=940,pitch=pitch,clip='Hold',phase=.42,
                    reset=True,yaw=yaw,distance=4,centerHeight=1.05,viewPitch=8,raw=raw)
                (OUT/f'{name}.png').write_bytes(png)
                st[name]=receipt
                print(name,flush=True)
        (OUT/'aim-measures.json').write_text(json.dumps(st,indent=2))
        if args.stills_only: return
        for label,raw in [('retarget-1x',True),('renderer-1x',False)]:
            outfile=OUT/f'{label}.mp4'
            cmd=['ffmpeg','-y','-loglevel','error','-threads','2','-f','image2pipe','-framerate','24','-vcodec','png','-i','-',
                '-c:v','libx264','-crf','19','-threads','2','-pix_fmt','yuv420p','-movflags','faststart',str(outfile)]
            with subprocess.Popen(cmd,stdin=subprocess.PIPE) as ff:
                for i in range(258):
                    png,_=shot(page,width=760,height=720,sequence='archery',time=i/24,reset=i==0,yaw=-72,
                               distance=3.75,centerHeight=.98,viewPitch=8,raw=raw)
                    ff.stdin.write(png)
                ff.stdin.close()
                if ff.wait(): raise RuntimeError(f"Failed to encode {outfile}")
            print(label,flush=True)

with ThreadingHTTPServer(('127.0.0.1',0),Handler) as server:
    Thread(target=server.serve_forever, daemon=True).start()
    capture(f'http://127.0.0.1:{server.server_port}/')
