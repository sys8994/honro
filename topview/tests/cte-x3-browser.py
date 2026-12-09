"""One Chromium session: representative X3 lab load/section/F5; no screenshots."""
import os
from playwright.sync_api import sync_playwright
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/google-chrome'),
        args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
    page=browser.new_page(viewport={'width':1440,'height':900},accept_downloads=True)
    page.on('dialog',lambda d:d.accept())
    page.goto('http://127.0.0.1:3000/topview/editor/',wait_until='domcontentloaded')
    page.wait_for_function('!!window.HonroCteEditor',timeout=90000)
    for lab in ('cave','floating','mixed'):
        button=page.locator('[data-cte-x3-lab='+lab+']')
        if not button.is_visible():
            page.get_by_text('CTE-X3 실증 지도',exact=True).click()
        button.click()
        page.wait_for_function('(lab)=>HonroCteEditor.snapshot().mapId==="cte-x3-"+lab+"-lab"',arg=lab)
        assert not page.evaluate('HonroCteEditor.state().issues'),page.evaluate('HonroCteEditor.state().issues')
        before=page.evaluate('HonroCteEditor.snapshot()')
        page.locator('[data-setting=sectionEnabled]').check()
        page.locator('[data-setting=sectionZ]').fill('2')
        assert page.evaluate('HonroCteEditor.snapshot()')==before
        page.locator('[data-setting=sectionEnabled]').uncheck()
        page.locator('#world').focus()
        page.keyboard.press('F5')
        page.wait_for_function('document.querySelector("#play-status").textContent==="실제 전투"',timeout=120000)
        print('X3 actual browser F5 ready:',lab,flush=True)
        page.locator('[data-action=closePlay]').click()
        page.wait_for_function('document.querySelector("#playtest").hidden')
    browser.close()
