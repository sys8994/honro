import argparse,json,os
from pathlib import Path
from urllib.parse import urljoin
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser();p.add_argument('--port',type=int,default=49881);p.add_argument('--base');p.add_argument('--out',type=Path,required=True);args=p.parse_args()
args.out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
  executable=os.environ.get('CHROMIUM')
  flags=['--use-angle=d3d11'] if os.name=='nt' else ['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader']
  b=pw.chromium.launch(executable_path=executable,args=flags)
  page=b.new_page(viewport={'width':1180,'height':760})
  errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
  page.on('console',lambda message:errors.append(message.text) if message.type=='error' else None)
  page.goto(urljoin(args.base or f'http://127.0.0.1:{args.port}/','topview/world3d.html?shake=0'),wait_until='domcontentloaded')
  page.locator('.honro-title [data-action=training]').click(timeout=65000)
  page.wait_for_function('HonroApp.scene?.worldStats.frame>1',timeout=65000)
  page.locator('[data-training-action=apply]').click()
  page.evaluate(Path('topview/tests/world3d-vfx.js').read_text(encoding='utf8'))
  result=page.evaluate(Path(__file__).with_name('world3d-skill-q2-priority.js').read_text(encoding='utf8'))
  assert page.evaluate('!HonroApp.lastError && !HonroApp.crashShown')
  assert not errors,errors
  (args.out/'priority.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf8')
  print(len(result),'passed',flush=True)
