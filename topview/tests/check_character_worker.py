"""Exercise the real 3D chapter startup when only worker WebGL2 is unavailable."""
import argparse
import json
from pathlib import Path
from shutil import which
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit

from playwright.sync_api import sync_playwright


DISABLE_WORKER_WEBGL = """
const getOriginalContext=OffscreenCanvas.prototype.getContext;
OffscreenCanvas.prototype.getContext=function(type,...args){
  return type==='webgl2'?null:getOriginalContext.call(this,type,...args);
};
"""


def with_mode(base, mode):
    parts=urlsplit(base)
    query=dict(parse_qsl(parts.query))
    query.pop('characterPerf',None)
    if mode:
        query['characterPerf']=mode
    return urlunsplit(parts._replace(query=urlencode(query)))


def inspect(browser, base, mode):
    context=browser.new_context(viewport={'width':1180,'height':760},reduced_motion='reduce')
    requests=[]

    def interrupt(route):
        requests.append(route.request.url)
        response=route.fetch()
        route.fulfill(response=response,body=DISABLE_WORKER_WEBGL+response.text())

    context.route('**/topview/characters/worker.mjs',interrupt)
    page=context.new_page()
    try:
        page.goto(with_mode(base,mode),wait_until='domcontentloaded')
        page.wait_for_function('!!window.HonroCampaignLoader?.ensureStage&&!!window.HonroApp?.profile',timeout=50000)
        result=page.evaluate('''async()=>{
          const canvas=document.createElement('canvas');
          const gl=canvas.getContext('webgl2');
          gl?.getExtension('WEBGL_lose_context')?.loseContext();
          const mainWebgl=!!gl;
          try {
            await HonroCampaignLoader.ensureStage(1);
            return {mainWebgl,opened:true};
          } catch(error) {
            return {mainWebgl,opened:false,error:String(error)};
          }
        }''')
        result['workerRequested']=bool(requests)
        if result['opened']:
            page.evaluate('HonroApp.launch(1)')
            page.wait_for_function('''()=>HonroApp.scene?.visibleActors?.some(u=>u.art?.key?.startsWith('3d|'))''',
                                   timeout=30000)
            result['modelRendered']=True
        return result
    finally:
        context.close()


def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base',required=True)
    parser.add_argument('--out',type=Path,required=True)
    parser.add_argument('--browser',default=which('chromium'))
    args=parser.parse_args()
    with sync_playwright() as play:
        browser=play.chromium.launch(executable_path=args.browser,args=[
            '--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader',
        ])
        results={mode or 'default':inspect(browser,args.base,mode) for mode in (None,'direct','adaptive')}
        browser.close()
    args.out.mkdir(parents=True,exist_ok=True)
    (args.out/'character-worker.json').write_text(json.dumps(results,indent=2)+'\n')
    assert all(r['mainWebgl'] for r in results.values()),results
    assert results['default']['workerRequested'] and results['default'].get('modelRendered'),results
    assert not results['direct']['workerRequested'] and results['direct'].get('modelRendered'),results
    assert results['adaptive']['workerRequested'] and not results['adaptive']['opened'],results


if __name__=='__main__':
    main()
