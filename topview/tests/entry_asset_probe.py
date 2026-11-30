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


def run(browser, base, stage, mobile=False):
    mode = urlsplit(base).query or ('touch' if mobile else 'default')
    context = browser.new_context(viewport={'width':844 if mobile else 1180,'height':480 if mobile else 760},
                                  is_mobile=mobile,has_touch=mobile)
    page = context.new_page()
    failed, responses = [], {}
    page.on('response', lambda r: responses.__setitem__(r.url, {
        'status':r.status, 'type':r.headers.get('content-type'), 'size':r.headers.get('content-length'),
    }))
    page.on('requestfailed', lambda r: failed.append({
        'phase':'request', 'url':r.url, 'error':r.failure,
    }))
    page.on('pageerror', lambda exc: failed.append({'phase':'page','error':str(exc)}))
    page.add_init_script(INSTRUMENT)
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
            enter_chapter(page,mobile)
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
        row['errors'] = [{**e,**responses.get(e.get('url'),{})} for e in [*failures,*failed]]
        row['httpErrors'] = {url:response for url,response in responses.items() if response['status'] >= 400}
        context.close()
    return row


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--base',required=True)
    ap.add_argument('--out',type=Path,required=True)
    ap.add_argument('--rounds',type=int,default=1)
    args=ap.parse_args()
    args.out.mkdir(parents=True,exist_ok=True)
    log=[]
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.getenv('CHROMIUM','/usr/bin/chromium'),
            args=['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        for _ in range(args.rounds):
            for base,stage,mobile in [(args.base,1,False),(args.base+'?view=xy',1,False),
                                      (args.base,2,False),(args.base+'HONRO.html',5,True)]:
                row=run(browser,base,stage,mobile)
                log.append(row)
                (args.out/'entry-probe.json').write_text(json.dumps(log,ensure_ascii=False,indent=2)+'\n')
                if row['errors'] or not row['ok']:
                    message=json.dumps(row,ensure_ascii=False).replace('%','%25')
                    print(f"::warning title=Entry {stage} {row['mode']}::{message[:5000]}",flush=True)
                print(row['mode'],stage,row['ok'],flush=True)
        browser.close()
    assert all(row['ok'] for row in log), 'See entry-probe.json and Actions annotations'


if __name__=='__main__':
    main()
