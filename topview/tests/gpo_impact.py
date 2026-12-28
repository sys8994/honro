"""Hold the rendered power constant and compare actual HPX contacts across quality levels."""
import math

from playwright.sync_api import sync_playwright

from gpo_replay import SEED, aim, boot, focus, launch, previous_renderer, serve, setting, start


def shoot(page, case, skill, angle, pitch, previous):
    setting(page, case)
    if skill == 'O01' and not previous:
        # Select and aim before another tick. The following tick used to
        # clear the newly selected hero's aim along with the outgoing inputs.
        page.evaluate("""()=>{
            const {a}=g1;
            a.tvFirstPerson=false;
            a.selectHero('p-occultist');
            HonroTopview.toggleAim();
            if(!a.scene.aimMode())throw Error('selection lost first input');
            g1.aim(161,6);
        }""")
        page.wait_for_timeout(900)
        if not page.evaluate('g1.a.scene.aimMode() && !!g1.a.scene.xyzPreview?.prediction'):
            raise RuntimeError('Aim cancelled after hero switch')
    else:
        if skill == 'O01':
            # GPO-2 can only accept this input after the change of turn.
            page.evaluate("g1.a.selectHero('p-occultist')")
            page.wait_for_function("""()=>{const e=g1.a.engine;
                return e.controlTurn===e.b.round+'|p-occultist' && g1.a.scene.canToggleAim();
            }""", timeout=5000)
        aim(page)
    focus(page)
    page.evaluate('([angle,pitch])=>g1.aim(angle,pitch)', [angle, pitch])
    page.wait_for_timeout(3300)
    page.evaluate("""skill=>{
        const {a}=g1,e=a.engine,hook=e.onWorldContact;
        g1.hit=null;
        e.onWorldContact=function(shot,h){
            if(h.xyz&&(h.terrain||h.unit||h.corpse))g1.hit??={...h.xyz};
            hook?.call(this,shot,h);
        };
        if(a.selected!==skill||!a.beginCharge())throw Error(a.selected);
    }""", skill)
    page.wait_for_function('g1.a.spatialCharge?.power>.55', timeout=5000)
    # Use the same final paint and release as the journey fixture.
    origin, predicted = page.evaluate("""()=>{
        const {a}=g1;
        a.power=.95;
        a.renderBattleFrame(a.engine,0,0,false);
        const shot=a.spatialCharge,v=a.scene.xyzPreview,h=v.prediction;
        if(!shot.rendered||shot.power!==.95||shot.power!==v.power||shot.angle!==v.angle||
           shot.elevation!==v.elevation)throw Error('painted input');
        const shown=[h.points[0].xyz,h.firstContact.xyz];
        a.releaseCharge();
        return shown;
    }""")
    page.wait_for_function('g1.a.engine.b.shot>0&&g1.hit&&!g1.a.engine.b.projectiles.length', timeout=24000)
    xyz = lambda p: tuple(p[k] for k in 'xyz')
    actual = xyz(page.evaluate('g1.hit'))
    if math.dist(xyz(predicted), actual) > 1e-5:
        raise RuntimeError((case, predicted, actual))
    return actual, math.dist(xyz(origin), actual)


def check(pw, stage, skill, angle, pitch, minimum):
    reference = None
    for previous in (True, False):
        with serve(previous_renderer() if previous else None) as url:
            browser, page = start(pw)
            try:
                page.add_init_script(SEED)
                page.emulate_media(reduced_motion='reduce')
                for i, key in enumerate('F' if previous else 'DEF'):
                    if i:
                        launch(page, stage)
                    else:
                        boot(page, url, stage, '&quality=low&fps=30&idle=1', probe=False)
                    hit, distance = shoot(page, key, skill, angle, pitch, previous)
                    print(stage, skill, previous, key, distance, hit, flush=True)
                    if previous:
                        reference = hit
                    if distance < minimum or math.dist(reference, hit) > 1e-5:
                        raise RuntimeError((key, distance, reference, hit))
            finally:
                browser.close()


if __name__ == '__main__':
    with sync_playwright() as playwright:
        check(playwright, 26, 'O01', 16.90927181054076, 9, 0)
        check(playwright, 1, 'A01', 144.87975091445986, 15, 12)
        check(playwright, 1, 'A01', 161, 35, 50)
