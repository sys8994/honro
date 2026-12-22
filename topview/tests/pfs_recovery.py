"""Exercise WebGL loss in a fresh Chrome profile. Run separately from timing tests."""
import argparse

from playwright.sync_api import sync_playwright


PROBE = """
window.armed=false;
window.staleQueries=0;
const proto=WebGL2RenderingContext.prototype;
const create=proto.createProgram, parameter=proto.getProgramParameter;
const epochs=new WeakMap();
let epoch=0;
proto.createProgram=function(){
  const program=create.call(this);
  if(program)epochs.set(program,epoch);
  return program;
};
window.lose=gl=>{
  const ext=gl.getExtension('WEBGL_lose_context');
  gl.canvas.addEventListener('webglcontextlost',()=>setTimeout(()=>ext.restoreContext(),150),{once:true});
  gl.canvas.addEventListener('webglcontextrestored',()=>epoch++,{once:true,capture:true});
  ext.loseContext();
};
proto.getProgramParameter=function(program,key){
  if(epochs.has(program)&&epochs.get(program)!==epoch)staleQueries++;
  if(armed&&key===0x91B1){ // COMPLETION_STATUS_KHR
    armed=false;
    setTimeout(()=>lose(this),0);
    return false;
  }
  return parameter.call(this,program,key);
};
"""


def exercise(page, base):
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('console', lambda msg: errors.append(msg.text) if 'GL_INVALID' in msg.text else None)
    page.add_init_script(PROBE)
    page.goto(base, wait_until='domcontentloaded')
    wait, ev = page.wait_for_function, page.evaluate
    wait("window.HonroApp?.screen==='title' && document.querySelector('.title-dss')?.dataset.dssPhase==='idle'")

    def recovered(count, owner):
        wait('n=>HonroTopview.rls().recovered===n && !a.sceneEntry', arg=count)
        wait('HonroTopview.rls().frames>2')
        state = ev('HonroTopview.rls()')
        assert state['owner'] == owner and state['state'] == 'active', state
        assert state['live'] == state['peak'] == 1 and not state['failed'], state
        assert state['lost'] == state['restored'] == count, state
        assert ev('!a.root.inert && !a.modal.inert && !armed && !staleQueries')
        assert not errors, errors
        print(owner, state['generation'], count)
        return state['generation']

    ev("()=>{window.a=HonroApp;a.setDebugMode(true);armed=true;a.launch(5)}")
    battle = recovered(1, 'stage-5')
    ev("""()=>{
      armed=true;a.stopBattle();a.prepareDebugCamp();HonroRestJourney.showBook(a,3);
      document.querySelector('[data-action=journey-travel][data-id="3"]').click();
    }""")
    rest = recovered(2, 'stage-3')
    ev("()=>lose(document.querySelector('.ui2-rest-canvas').getContext('webgl2'))")
    active = recovered(3, 'stage-3')
    wait("a.ui2Rest?.view.dataset.ready==='true'")
    assert battle < rest < active and not errors, errors


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('base', help='Root URL including trailing slash')
    options = parser.parse_args()
    with sync_playwright() as pw:
        browser = pw.chromium.launch(channel='chrome', headless=False, args=['--window-size=1280,800'])
        exercise(browser.new_page(viewport={'width':1240,'height':680}, device_scale_factor=1.5), options.base)
        browser.close()
