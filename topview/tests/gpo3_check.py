"""GPO-3: shadow continuity and main-thread work, on the real battle.

  python topview/tests/gpo3_check.py shadow --stage 1
  python topview/tests/gpo3_check.py loop --stage 1 --hz 120 --cap 30
  python topview/tests/gpo3_check.py loop --root ../base --modes menu,aimrest --idle

shadow  One fixed picture. Only the shadow map is placed as it would be for looks
        up to 20 degrees to either side. A surface's shade must not depend on that:
        `depends` is the share of the picture whose sunlight changes by more than 8%.
loop    The app's own frame loop on a synthetic display clock with the GL draws
        dropped: main-thread time only. It says nothing of GPU time or of power.

`--root` takes another checkout, so a base revision is measured the same way.
Run the two revisions in turn, never side by side.
"""
import argparse
import json
import math
from functools import partial
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from threading import Thread

from playwright.sync_api import sync_playwright

HERE = Path(__file__).resolve()
CONTROLS = (HERE.parent / "genesis_bench.py").read_text(encoding="utf-8").split('PROBE = """', 1)[1].split('"""', 1)[0]

READY = """stage=>{const a=g1.a;
  if(a.engine?.b.honroStage!==stage||a.sceneEntry||!a.scene?.worldStats?.frame)return false;
  if(a.dialogue)HonroStory.finish(a);
  return !a.dialogue&&a.canInput()&&!a.scene.priorityCamera}"""

SHADOW = """()=>{
  const {THREE,renderer,world}=__rb,a=g1.a,scene=a.scene,stage=__rb.attached,at=a.engine.actorWorld(a.engine.active);
  a.frame=()=>{};
  const draw=()=>a.renderBattleFrame(a.engine,0,0,false),sun=world.children.find(o=>o.isDirectionalLight);
  const W=320,H=180,n=W*H,target=new THREE.WebGLRenderTarget(W,H,{type:THREE.FloatType,depthBuffer:false});
  const quad=new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position',
    new THREE.Float32BufferAttribute([-1,-1,0,3,-1,0,-1,3,0],3)),new THREE.ShaderMaterial({
    depthTest:false,depthWrite:false,toneMapped:false,uniforms:{color:{value:null},depth:{value:null}},
    vertexShader:'varying vec2 v;void main(){v=position.xy*.5+.5;gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`precision highp float;varying vec2 v;uniform sampler2D color,depth;
      void main(){gl_FragColor=vec4(dot(textureLod(color,v,0.).rgb,vec3(.3,.6,.1)),step(textureLod(depth,v,0.).r,.999999),0.,1.);}`}));
  quad.frustumCulled=false;
  const only=new THREE.Scene().add(quad),flat=new THREE.Camera(),look=new THREE.Vector3();
  let camera,pose,eye,lit=true;
  const place=p=>{
    camera.position.fromArray(p.at);camera.fov=p.fov;camera.updateProjectionMatrix();
    camera.lookAt(look.set(p.at[0]+Math.sin(p.yaw)*Math.cos(p.pitch),p.at[1]+Math.sin(p.pitch),p.at[2]-Math.cos(p.yaw)*Math.cos(p.pitch)));
    camera.updateMatrixWorld(true);
  };
  // `pose` places the shadow map before the draw; `eye` is what is drawn.
  const prepare=scene.prepareEffects,render=stage.render;
  scene.prepareEffects=function(...args){const result=prepare?.apply(this,args);if(pose&&camera)place(pose);return result;};
  stage.render=function(call,lens,options){
    camera=lens;if(eye)place(eye);
    const strength=sun.shadow.intensity;if(!lit)sun.shadow.intensity=0;
    try{return render.call(this,call,lens,options);}finally{sun.shadow.intensity=strength;}
  };
  const read=()=>{
    const before=renderer.getRenderTarget(),clear=renderer.autoClear,out=new Float32Array(n*4);
    quad.material.uniforms.color.value=stage.pipeline.compose.scene.value;
    quad.material.uniforms.depth.value=stage.pipeline.half.depthMap.value;
    renderer.setRenderTarget(target);renderer.render(only,flat);
    renderer.readRenderTargetPixels(target,0,0,W,H,out);
    renderer.setRenderTarget(before);renderer.autoClear=clear;return out;
  };
  draw();
  g1.foot=[at.x,at.z,at.y];
  g1.compare=(fixed,looks)=>{
    pose=eye=fixed;lit=false;draw();draw();const open=read();lit=true;
    const low=new Float32Array(n).fill(9),high=new Float32Array(n).fill(-9),before=scene.worldStats.staticBakes;
    for(const next of looks){
      pose=next;draw();const seen=read();
      for(let i=0;i<n;i++){
        const shade=open[i*4+1]?Math.min(1.2,(seen[i*4]+1e-4)/(open[i*4]+1e-4)):1;
        low[i]=Math.min(low[i],shade);high[i]=Math.max(high[i],shade);
      }
    }
    let changed=0,solid=0;
    for(let i=0;i<n;i++)if(open[i*4+1]){solid++;if(high[i]-low[i]>.08)changed++;}
    pose=eye=undefined;
    return {depends:100*changed/Math.max(1,solid),bakes:scene.worldStats.staticBakes-before};
  };
}"""

LOOP = """async([hz,cap,idle,mode,seconds])=>{
  const a=g1.a,s=a.scene,gl=__rb.renderer.getContext(),request=window.requestAnimationFrame;
  const settings=await import(new URL('topview/src/graphics-settings.mjs',location.href.split('#')[0]).href);
  settings.setGraphics('fps',String(cap));settings.setGraphics('idle',idle?'1':'0');
  for(const name of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced','blitFramebuffer'])gl[name]=()=>{};
  const frame=g1.loop??=a.frame,clock=performance.now.bind(performance);
  delete a.frame;window.requestAnimationFrame=()=>0;
  let t=g1.clock??clock()+1e5;performance.now=()=>t;
  const key=type=>document.dispatchEvent(new KeyboardEvent(type,{key:'z',code:'KeyZ',bubbles:true}));
  const run=(length,each)=>{
    let drawn=0,busy=0,skipped=0;const bakes=s.worldStats.staticBakes;
    for(let i=0;i<Math.round(length*hz);i++){
      t+=1000/hz;each?.(i/hz);
      const before=s.worldStats,start=clock();a.frame(t);const cost=clock()-start;
      if(s.worldStats!==before){drawn++;busy+=cost;}else skipped+=cost;
    }
    return {draws:drawn/length,drawn:busy/length,skipped:skipped/length,total:(busy+skipped)/length,bakes:(s.worldStats.staticBakes-bakes)/length};
  };
  try{
    if(s.aimMode()!==['aim','aimrest','turn'].includes(mode)){key('keydown');key('keyup');}
    run(1.2);
    if(mode==='menu'){a.modal.classList.add('open');run(.5);}
    if(mode==='aim'||mode==='aimrest'||mode==='turn')g1.aim(161,6);
    run(mode.endsWith('rest')?3.4:.6);
    let last=0;
    return run(seconds,mode==='turn'?x=>g1.aim(161+60*Math.sin(x/seconds*2*Math.PI),6):
      mode==='orbit'?x=>{const at=Math.sin(x/seconds*2*Math.PI)*150;s.orbitCamera(at-last,0);last=at;}:undefined);
  }finally{
    a.modal.classList.remove('open');performance.now=clock;window.requestAnimationFrame=request;
    g1.clock=t;a.frame=()=>{};
  }
}"""


class Quiet(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


class Server(ThreadingHTTPServer):
    request_queue_size = 128


def main():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("check", choices=("shadow", "loop"))
    parser.add_argument("--root", type=Path, default=HERE.parents[2])
    parser.add_argument("--stage", type=int, default=1)
    parser.add_argument("--quality", choices=("high", "medium", "low"), default="low")
    parser.add_argument("--executable", help="a Chromium to use in place of Playwright's own")
    parser.add_argument("--yaws", default="0,60,120,180,240,300")
    parser.add_argument("--modes", default="aim,turn,tactical,orbit")
    parser.add_argument("--hz", type=int, default=120)
    parser.add_argument("--cap", type=int, default=30)
    parser.add_argument("--idle", action="store_true")
    parser.add_argument("--repeat", type=int, default=3)
    options = parser.parse_args()

    server = Server(("127.0.0.1", 0), partial(Quiet, directory=str(options.root.resolve())))
    Thread(target=server.serve_forever, daemon=True).start()
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=options.executable,
            args=["--enable-unsafe-swiftshader", "--ignore-gpu-blocklist"])
        page = browser.new_page(viewport={"width": 640, "height": 360})
        page.set_default_timeout(280000)
        page.add_init_script("window.__REBIRTH_DEV=true;")
        page.goto(f"http://127.0.0.1:{server.server_port}/#rbscale=1&tex=1&msaa=0&fps=0&idle=0&quality={options.quality}",
            wait_until="domcontentloaded")
        page.wait_for_function("window.HonroApp?.screen==='title'&&document.querySelector('.title-dss')?.dataset.dssPhase==='idle'")
        page.evaluate(CONTROLS)
        page.evaluate("stage=>{g1.a.setDebugMode(true);g1.a.launch(stage)}", options.stage)
        page.wait_for_function(READY, arg=options.stage)
        page.wait_for_timeout(1500)
        if options.check == "shadow":
            page.evaluate(SHADOW)
            x, y, z = page.evaluate("g1.foot")
            for yaw in map(float, options.yaws.split(",")):
                view = lambda turn: {"at": [x, y + 1.8, z], "yaw": math.radians(yaw + turn), "pitch": math.radians(-4), "fov": 50}
                result = page.evaluate("([fixed,looks])=>g1.compare(fixed,looks)",
                    [view(0), [view(turn) for turn in (-20, -14, -8, -3, 0, 3, 8, 14, 20)]])
                print(json.dumps({"stage": options.stage, "quality": options.quality, "yaw": yaw,
                    "depends": round(result["depends"], 2), "bakes": result["bakes"]}), flush=True)
        else:
            page.evaluate("g1.a.frame=()=>{}")
            page.wait_for_timeout(300)
            for mode in options.modes.split(","):
                for index in range(options.repeat + 1):
                    result = page.evaluate(LOOP, [options.hz, options.cap, options.idle, mode, 2])
                    if index:  # the first pass warms caches
                        print(json.dumps({"mode": mode, **{k: round(v, 1) for k, v in result.items()}}), flush=True)
        browser.close()
    server.shutdown()


if __name__ == "__main__":
    main()
