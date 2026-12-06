"""Exercise native MOVE/AIM input ownership on the shipped Full 3D entry.

The fixture uses the existing direct-capture loader for chapter 01. It leaves
combat, HPX, controls and render timing intact. Full journey presentation is
verified by the separate tavern test. Software rendering is a functional check.
"""
import argparse
import json
import os
from pathlib import Path

from playwright.sync_api import sync_playwright
from native_entry import enter_capture
from world3d_review import ready


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base', required=True)
    parser.add_argument('--out', required=True, type=Path)
    parser.add_argument('--device', choices=('desktop', 'portrait', 'landscape'), default='desktop')
    args = parser.parse_args()
    args.out.mkdir(parents=True, exist_ok=True)
    touch = args.device != 'desktop'
    viewport = {'width': 960, 'height': 640} if not touch else (
        {'width': 390, 'height': 844} if args.device == 'portrait' else {'width': 844, 'height': 390})
    result = {'entry': 'isolated chapter 01 via the shipped campaign loader',
              'device': args.device, 'viewport': viewport, 'backend': 'SwiftShader functional diagnostic',
              'checks': {}, 'pageErrors': []}
    with sync_playwright() as pw:
        browser = pw.chromium.launch(executable_path=os.getenv('CHROMIUM', '/usr/bin/chromium'), args=[
            '--no-sandbox', '--disable-dev-shm-usage', '--use-gl=angle', '--use-angle=swiftshader',
            '--enable-unsafe-swiftshader'])
        context = browser.new_context(viewport=viewport, device_scale_factor=1, is_mobile=touch, has_touch=touch)
        page = context.new_page()
        page.set_default_timeout(90000)
        page.on('pageerror', lambda error: result['pageErrors'].append(str(error)))
        try:
            page.goto(args.base, wait_until='domcontentloaded', timeout=90000)
            enter_capture(page)
            ready(page)
            page.wait_for_function("typeof HonroApp.beginSpaceAction==='function' && !!HonroApp.scene?.inputMode")
            page.wait_for_function("HonroApp.canInput() && HonroApp.engine.grounded(HonroApp.engine.active)")
            print(args.device, 'native battle ready', flush=True)
            result['manifest'] = page.evaluate("async()=>await (await fetch('topview/generated/native.json')).json()")
            paths = [path for path in result['manifest']['modules'] if '/core.' in path or '/native-main.' in path]
            paths += ['topview/src/install.mjs', 'topview/src/world3d-combat.mjs', 'topview/src/flight.mjs']
            result['sourceHashes'] = page.evaluate("""async paths=>Object.fromEntries(await Promise.all(paths.map(async path=>{
              const response=await fetch(path),bytes=await response.arrayBuffer();
              if(!response.ok)throw Error('Fingerprint HTTP '+response.status+' '+path);
              const digest=await crypto.subtle.digest('SHA-256',bytes);
              return [path,[...new Uint8Array(digest)].map(value=>value.toString(16).padStart(2,'0')).join('')];
            })))""", paths)
            page.evaluate("""()=>{
              const a=HonroApp,e=a.engine;
              window.inputModeAudit={jumps:[],casts:[]};
              const jump=e.jump.bind(e),fire=e.fire.bind(e);
              e.jump=(...args)=>{const actor=e.active,ok=jump(...args);
                inputModeAudit.jumps.push({ok,id:actor?.id,position:e.actorWorld(actor),
                  velocity:{...e.worldBodies.get(actor).velocity},phase:e.b.phase,mode:a.fieldInputMode()});return ok;};
              e.fire=(...args)=>{const before=e.b.nextId,ok=fire(...args);
                inputModeAudit.casts.push({ok,id:e.active?.id,args,phase:e.b.phase,mode:a.fieldInputMode(),
                  created:e.b.projectiles.filter(p=>p.id>=before).map(p=>({id:p.id,owner:p.owner,skill:p.skill,xyz:p.xyz}))});return ok;};
            }""")

            def state():
                return page.evaluate("""()=>{const a=HonroApp,e=a.engine,u=e.active,s=a.scene,
                  l=s.currentLens(),d=s.artilleryDisplay,r=s.canvas.getBoundingClientRect();
                  const camera=d&&{owner:s.artilleryTransition?'artillery-transition':s.artilleryPose?.kind??s.fieldCameraOwner,
                    eye:d.position.toArray(),target:d.position.clone().set(0,0,-d.depth).applyQuaternion(d.rotation).add(d.position).toArray(),
                    fov:d.fov,zoom:s.zoomLevel,aspect:r.width/r.height,viewport:{left:r.left,top:r.top,width:r.width,height:r.height},
                    lens:{cx:l.cx,cy:l.cy,k:l.k,w:l.w,h:l.h,pitch:l.pitch,yaw:l.yaw}};return {
                  mode:a.fieldInputMode(),charging:a.charging,phase:e.b.phase,actor:u.id,
                  jumpCount:inputModeAudit.jumps.length,castCount:inputModeAudit.casts.length,
                  position:e.actorWorld(u),velocity:{...e.worldBodies.get(u).velocity},grounded:e.grounded(u),
                  shot:e.b.shot,modal:a.modalKind,press:a.spacePress&&{mode:a.spacePress.mode,charge:a.spacePress.charge},
                  camera:{state:camera,x:s.x,y:s.y,cx:s.cx,cy:s.cy,centeredActorTurn:s.centeredActorTurn,
                    manual:s.manual,goalFocus:s.goalFocus,focusId:s.focusId,fieldCameraOwner:s.fieldCameraOwner,
                    artilleryView:s.artilleryView,artilleryPose:s.artilleryPose,
                    artilleryAttack:s.artilleryAttack&&{actor:s.artilleryAttack.actor,shot:s.artilleryAttack.shot,
                      projectile:s.artilleryAttack.projectile,phase:s.artilleryAttack.phase,option:s.artilleryAttack.option},
                    activeScreen:s.screenXYZ(e.aimWorld(u))}}}""")

            def click(selector):
                target = page.locator(selector).first
                (target.tap if touch else target.click)()

            def aim(value):
                if (state()['mode'] == 'aim') != value:
                    if touch:
                        click('#move-lock')
                    else:
                        page.keyboard.press('KeyZ')
                page.wait_for_function("mode=>HonroApp.fieldInputMode()===mode", arg='aim' if value else 'move')

            aim(False)
            before = state()
            click('#fire')
            assert state()['castCount'] == before['castCount'] and not state()['charging'], state()
            result['checks']['moveFireGuard'] = state()
            aim(True)
            click('#jump')
            assert state()['jumpCount'] == before['jumpCount'], state()
            result['checks']['aimJumpGuard'] = state()
            print(args.device, 'MOVE fire and AIM jump guards passed', flush=True)

            if not touch:
                page.keyboard.down('Space')
                page.wait_for_function('HonroApp.charging')
                page.keyboard.down('Space')
                page.keyboard.press('KeyZ')
                page.keyboard.up('Space')
                assert state()['castCount'] == before['castCount'] and not state()['charging'], state()
                result['checks']['aimToMoveRelease'] = state()

                page.keyboard.down('Space')
                page.keyboard.down('Space')
                page.wait_for_function('inputModeAudit.jumps.length===1')
                takeoff = page.evaluate('inputModeAudit.jumps[0]')
                assert takeoff['ok'] and takeoff['velocity']['z'] > 0, takeoff
                page.keyboard.press('KeyZ')
                page.keyboard.up('Space')
                assert state()['castCount'] == before['castCount'] and state()['jumpCount'] == 1, state()
                result['checks']['moveJumpAndCrossModeRelease'] = takeoff
                page.wait_for_function('HonroApp.engine.grounded(HonroApp.engine.active)', timeout=90000, polling=150)
                page.keyboard.press('Control')
                assert state()['jumpCount'] == 1, state()
                box = page.locator('#battlecanvas').bounding_box()
                camera = page.evaluate('({yaw:HonroApp.scene.viewYaw,pitch:HonroApp.scene.viewPitch,observer:HonroApp.scene.artilleryObserver&&{...HonroApp.scene.artilleryObserver}})')
                page.keyboard.down('Control')
                page.mouse.move(box['x'] + box['width']*.55, box['y'] + box['height']*.50)
                page.mouse.down()
                page.mouse.move(box['x'] + box['width']*.55 + 65, box['y'] + box['height']*.50 + 15, steps=4)
                page.mouse.up()
                page.keyboard.up('Control')
                changed = page.evaluate('({yaw:HonroApp.scene.viewYaw,pitch:HonroApp.scene.viewPitch,observer:HonroApp.scene.artilleryObserver&&{...HonroApp.scene.artilleryObserver}})')
                assert camera != changed and state()['jumpCount'] == 1, {'before': camera, 'after': changed, 'state': state()}
                result['checks']['ctrlDragCamera'] = {'before': camera, 'after': changed}
                print(args.device, 'Space ownership, HPX jump and Ctrl drag passed', flush=True)

                aim(True)
                page.keyboard.down('Space')
                page.wait_for_function('HonroApp.charging')
                page.evaluate("window.dispatchEvent(new Event('blur'))")
                page.keyboard.up('Space')
                assert not state()['charging'] and state()['castCount'] == before['castCount'], state()
                result['checks']['blurEventCancel'] = state()
                aim(True)
                page.keyboard.down('Space')
                page.wait_for_function('HonroApp.charging')
                click('[data-action=pause]')
                page.keyboard.up('Space')
                assert not state()['charging'] and state()['castCount'] == before['castCount'], state()
                page.keyboard.press('Escape')
                page.wait_for_function('HonroApp.canInput()')
                result['checks']['pauseCancel'] = state()
            else:
                aim(False)
                click('#jump')
                page.wait_for_function('inputModeAudit.jumps.length===1')
                takeoff = page.evaluate('inputModeAudit.jumps[0]')
                assert takeoff['ok'] and takeoff['velocity']['z'] > 0, takeoff
                result['checks']['touchJump'] = takeoff
                page.wait_for_function('HonroApp.engine.grounded(HonroApp.engine.active)', timeout=90000, polling=150)

            aim(True)
            result['beforeCast'] = state()
            if touch:
                click('#fire')
            else:
                page.keyboard.down('Space')
                page.wait_for_function('HonroApp.charging')
                page.wait_for_timeout(180)
                page.keyboard.up('Space')
            page.wait_for_function('inputModeAudit.casts.some(c=>c.ok&&c.created.length)')
            print(args.device, 'native cast committed', flush=True)
            result['checks']['committedCast'] = page.evaluate('inputModeAudit.casts')
            assert state()['jumpCount'] == 1, state()
            page.screenshot(path=str(args.out / 'actual-input.png'))
            result['final'] = state()
            result['status'] = 'PASS'
            assert not result['pageErrors'], result['pageErrors']
        except Exception as error:
            result['status'] = 'FAIL'
            result['error'] = str(error)
            try:
                result['failureState'] = page.evaluate("({screen:HonroApp?.screen,phase:HonroApp?.engine?.b.phase,lastError:HonroApp?.lastError,modal:HonroApp?.modalKind})")
                page.screenshot(path=str(args.out / 'failure.png'))
            except Exception:
                pass
            raise
        finally:
            (args.out / 'input-modes.json').write_text(json.dumps(result, ensure_ascii=False, indent=2))
            context.close()
            browser.close()
    print(json.dumps({'status': result['status'], 'device': args.device, 'checks': list(result['checks'])}), flush=True)


if __name__ == '__main__':
    main()
