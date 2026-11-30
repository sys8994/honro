"""Record chapter-entry failures with the original exception and associated HTTP response."""
import argparse
import json
import os
from pathlib import Path
from urllib.parse import urlsplit

from playwright.sync_api import sync_playwright

from native_entry import enter_chapter

INSTRUMENT = """() => {
  const failures = window.entryAssetFailures = [];
  const decode = HTMLImageElement.prototype.decode;
  HTMLImageElement.prototype.decode = async function(...args) {
    try { return await decode.apply(this,args); }
    catch(error) {
      failures.push({phase:'image.decode',url:this.currentSrc||this.src,error:String(error)});
      throw error;
    }
  };
}"""


def run(browser, base, stage, mobile=False, fault=None):
    mode = urlsplit(base).query or ('touch' if mobile else 'default')
    context = browser.new_context(viewport={'width':844 if mobile else 1180,'height':480 if mobile else 760},
                                  is_mobile=mobile,has_touch=mobile)
    page = context.new_page()
    failed, retries, responses = [], [], {}
    page.on('response', lambda r: responses.setdefault(r.url, []).append({
        'status':r.status,'type':r.headers.get('content-type'),'size':r.headers.get('content-length'),
    }))
    if fault:
        asset, status = fault
        injected = False
        def fail_once(route):
            nonlocal injected
            if injected:
                route.continue_()
            else:
                injected = True
                route.fulfill(status=status,content_type='image/webp' if status==200 else 'text/plain',
                              body='Injected invalid response')
        page.route('**/topview/'+asset,fail_once)
    page.on('requestfailed', lambda r: failed.append({
        'phase':'request', 'url':r.url, 'error':r.failure,
    }))
    page.on('pageerror', lambda exc: failed.append({'phase':'page','error':str(exc)}))
    page.on('console', lambda message: retries.append(message.text)
            if message.text.startswith('[Topview entry retry]') else None)
    page.add_init_script(f"({INSTRUMENT})()")
    phase = 'load title'
    row = {'chapter':stage,'mode':mode,'base':base}
    try:
        page.goto(base,wait_until='domcontentloaded',timeout=25000)
        page.wait_for_function('!!window.HonroApp?.profile',timeout=25000)
        page.evaluate("""()=>{
          const loader=HonroCampaignLoader,ensure=loader.ensureStage;
          loader.ensureStage=async function(id){
            try{return await ensure.call(this,id);}
            catch(error){
              entryAssetFailures.push({phase:'ensureStage',stage:id,error:String(error),stack:error.stack?.slice(0,900)});
              throw error;
            }
          };
        }""")
        phase = 'open chapter'
        if stage == 1:
            enter_chapter(page,mobile,wait_for_battle=False)
            page.wait_for_function("""()=>HonroApp.engine?.b.honroTopview ||
              document.querySelector('.campaign-loading')?.textContent.includes('길을 불러오지 못했습니다')""",timeout=25000)
            banner = page.locator('.campaign-loading').all_text_contents()
            if banner and '길을 불러오지 못했습니다' in banner[0]:
                raise RuntimeError(banner[0])
        else:
            page.evaluate("""async id=>{
              await HonroCampaignLoader.ensureStage(id);
              for(let i=1;i<id;i++)HonroApp.profile.cleared[i]={visits:1};
              HonroApp.launch(id);
            }""",stage)
        page.wait_for_function('()=>!!HonroApp.scene?.viewport',timeout=25000)
        row['ok'] = True
    except Exception as err:
        row.update(ok=False,phase=phase,error=str(err).splitlines()[0])
    finally:
        try:
            failures = page.evaluate('window.entryAssetFailures || []')
        except Exception:
            failures = []
        row['errors'] = [{**e,'responses':responses.get(e.get('url'),[])} for e in [*failures,*failed]]
        row['httpErrors'] = {url:bad for url,items in responses.items() if
                             (bad := [item for item in items if item['status']>=400])}
        if fault:
            row['retries'] = retries
            row['injected'] = {'status':status,'used':injected,'asset':asset,'responses':next(
                (items for url,items in responses.items() if urlsplit(url).path.endswith('/topview/'+asset)),[])}
        context.close()
    return row


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--base',required=True)
    ap.add_argument('--out',type=Path,required=True)
    ap.add_argument('--rounds',type=int,default=1)
    ap.add_argument('--faults',action='store_true',help='Inject one bad response per fresh profile.')
    ap.add_argument('--expect-failure',action='store_true',help='Record pre-fix failures in the injected cases.')
    args=ap.parse_args()
    args.out.mkdir(parents=True,exist_ok=True)
    log=[]
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),
            args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        cases=[(args.base,1,False,('data/yeonmok.json',503)),
               (args.base+'?view=xy',1,False,('data/yeonmok.json',503)),
               (args.base,2,False,('assets/actors/bearing-funeral_bier.webp',503)),
               (args.base+'HONRO.html',5,True,('assets/props/fall_gate.webp',200))]
        for _ in range(args.rounds):
            for base,stage,mobile,fault in cases:
                row=run(browser,base,stage,mobile,fault if args.faults else None)
                log.append(row)
                (args.out/'entry-probe.json').write_text(json.dumps(log,ensure_ascii=False,indent=2)+'\n')
                if not row['ok']:
                    message=json.dumps(row,ensure_ascii=False).replace('%','%25')
                    print(f"::warning title=Entry {stage} {row['mode']}::{message[:5000]}",flush=True)
                print(row['mode'],stage,row['ok'],flush=True)
        browser.close()
    assert all(row['ok'] != args.expect_failure for row in log), 'See entry-probe.json and Actions annotations'
    if args.faults:
        assert all(row['injected']['used'] and [r['status'] for r in row['injected']['responses']]==
                   ([row['injected']['status']] if args.expect_failure else [row['injected']['status'],200])
                   for row in log), 'The intended failure or retry was not observed'
        if not args.expect_failure:
            assert all(len(row['retries'])==1 and row['injected']['asset'] in row['retries'][0]
                       for row in log), 'Recovery lost the original URL or retried unnecessarily'


if __name__=='__main__':
    main()
