"""Local file smoke-test with no web access. Uses a Playwright-managed Chromium unless BROWSER is set."""
import os,json,sys
from pathlib import Path
from playwright.sync_api import sync_playwright
target=Path(sys.argv[1] if len(sys.argv)>1 else 'dist/Archer.html').resolve().as_uri()
errors=[];network=[]
with sync_playwright() as pw:
 c=pw.chromium.launch(executable_path=os.environ.get('BROWSER'),args=['--enable-unsafe-swiftshader','--use-angle=swiftshader'])
 p=c.new_page(viewport={'width':1176,'height':762})
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
 p.on('request',lambda r:network.append(r.url[:96]) if r.url.startswith('http') else None)
 p.context.set_offline(True)
 p.goto(target)
 p.wait_for_function('window.studio!=null||document.querySelector("#openGLB")',timeout=30000)
 if p.locator('#openGLB').count():
  p.locator('#openGLB').set_input_files(Path(sys.argv[1]).resolve().with_name('Archer.glb'))
  p.wait_for_function('window.studio!=null',timeout=30000)
 p.evaluate('''()=>{window.manual=true;window.log=[];window.addEventListener('archer-release',e=>window.log.push(e.detail.index))}''')
 assert p.evaluate("studio.mode.gazeMode==='front' && studio.mode.view==='face' && studio.mode.action==='idle'")
 if p.locator('#ref').is_visible():
  p.locator('#ref').click()
  assert p.locator('#reference').is_visible()
  p.locator('#sheet').click();p.locator('#ref').click()
 def gaze():
  return p.evaluate("studio.move(0,{seek:true}).gaze")
 assert gaze()==[0,0]
 p.locator('#run').click()
 pad=p.locator('#padInset').bounding_box()
 p.mouse.click(pad['x']+pad['width']*.82,pad['y']+.25*pad['height'])
 gx,gy=gaze()
 assert .58<gx<.69 and .42<gy<.58 and not p.evaluate('studio.mode.run')
 p.locator('[data-gaze="front"]').click()
 assert gaze()==[0,0]
 p.locator('[data-gaze="camera"]').click()
 p.evaluate('studio.mode.yaw=23')
 assert gaze()[0]>.3
 p.locator('#compare').click()
 assert gaze()==[0,0]
 p.locator('#reset').click()
 assert gaze()==[0,0]
 p.locator('#emotion').select_option('focus')
 p.evaluate("""()=>{ for (const [name,val] of Object.entries({az:83,el:71,draw:54})) {
 let o=document.getElementById(name);o.value=val;o.dispatchEvent(new Event('input')) } }""")
 frames=p.evaluate('''()=>{
 let list=[]
 const {actor,mode,move,cam,actions}=studio
 for (const view of ['full','face','over','first']){
 document.querySelector('[data-c="'+view+'"]').click()
 const data=move(0,{clock:0,progress:.25,seek:true})
 const v=actor.b.Bow.getWorldPosition(data.tip.clone())
 list.push({view,grip:v.toArray(),tip:data.tip.toArray(),axis:data.direction.toArray(),screenX:v.project(cam).x})
 }
 return list
 }''')
 assert all(o[k]==frames[0][k] for o in frames for k in ['grip','tip','axis'])
 assert frames[-1]['screenX']>0
 p.locator('#go').click()
 p.evaluate('''()=>{for(let t of [0,.10,.169,.2,.65,.87,1])studio.move(.025,{progress:t,clock:1.75*t})}''')
 p.locator('#relax').click()
 p.evaluate('''()=>{for(let t of [0,.14,.3,.65,1])studio.move(.025,{progress:t})}''')
 assert p.evaluate('window.log')==[1]
 p.locator('#action').select_option('rapid')
 p.evaluate("""()=>{for(let t of [0,.66,.85,1.1,1.6,1.77,2.1,2.75,2.88,3])studio.move(.05,{progress:t})}""")
 assert p.evaluate('window.log')==[1,2,3,4]
 p.locator('#action').select_option('walk');p.locator('#terrain').select_option('step')
 p.evaluate('studio.move(.1,{progress:.26})')
 p.set_viewport_size({'width':390,'height':844});p.wait_for_timeout(600)
 box=p.locator('canvas').bounding_box()
 assert box['width']==390 and box['height']>480
 p.evaluate("()=>{studio.change('idle',true);window.manual=false}")
 p.wait_for_function('studio.mode.time>.13',timeout=20000)
 assert not errors and not network,(errors,network)
 print(json.dumps(dict(cameraSamples=frames,pausedPad=[gx,gy],cameraGaze=True,neutralReset=True,offline=True,releaseEvents=p.evaluate('window.log'),mobileCanvas=box,errors=errors,httpRequests=network),indent=2))
 c.close()
