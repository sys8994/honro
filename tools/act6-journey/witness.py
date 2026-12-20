"""Run inside the normal campaign route with disposable, genuine playtest saves."""
from hashlib import sha256

def witness(page,state,mobile,tap,out,case,stage):
    page.wait_for_function("HonroApp.screen==='rest'&&!HonroApp.dialogue")
    page.wait_for_timeout(400)
    def keys():
        return page.evaluate("()=>Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith('honro-')).sort().map(k=>[k,localStorage.getItem(k)]))")
    before=keys()
    tap(page,'[data-action="journey-book"]',mobile)
    cap='.journey-list'
    page.locator(cap).wait_for(state='visible',timeout=12000)
    assert page.locator('[data-action="journey-act"][data-id="6"]').get_attribute('aria-pressed')=='true'
    assert not page.locator('.journey-screen img').count()
    ids=page.locator('.journey-chapter').evaluate_all("rows=>rows.map(el=>+el.dataset.id)")
    end=60 if stage=='done' else stage
    assert ids==list(range(51,end+1)),(case,stage,ids)
    assert page.locator('.journey-chapter[aria-current="location"]').count()==(0 if stage=='done' else 1)
    if stage!= 'done':
        assert page.get_by_text('쉼터에서 이어가기',exact=True).count()==1
    page.screenshot(path=out/f'{case}-journey6-{stage}.png')
    if stage=='done':
        row=page.locator('[data-action="journey-select"][data-id="59"]')
        row.tap() if mobile else row.click()
        assert '같은 교각' in page.locator('.journey-detail').inner_text()
        # Following themes can be inspected without launching old battles.
        assert page.get_by_text('쉼터에서 이어가기',exact=True).count()==0
        page.screenshot(path=out/f'{case}-journey6-bridge.png')
    assert keys()==before,'The journal modified a saved record'
    # Only the original stock rest action may reveal the trusted resume button.
    tap(page,'.journey-close',mobile)
    page.wait_for_function("HonroApp.screen==='rest'&&!HonroApp.engine")
    if stage==51:
        assert page.locator('.rest-next[aria-label="스테이지 진입 · 무명사 외부"]').is_enabled()
    elif stage=='done':
        assert page.get_by_text('6막 여정 완료',exact=True).count()==1
    else:
        assert page.locator(f'[data-act6-boundary-resume="{stage}"]').is_enabled()
    state.setdefault('journeyProof',{})[str(stage)]={'ids':ids,'chapterList':True,'savedBytesUnchanged':True,'validatedRestReturn':True,'beforeProfileHash':sha256(next(iter(before.values())).encode()).hexdigest()}
