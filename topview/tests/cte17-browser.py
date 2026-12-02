"""Exercise CTE1.7 authoring through mouse, keyboard, and native playtest.

Use --comparison-only to record the same existing map and palette at three
viewport sizes. --label before works against a served CTE1.6 checkout/package.
"""
import argparse
import hashlib
import json
import math
import os
from pathlib import Path
import statistics
import subprocess
import time

from playwright.sync_api import sync_playwright


ROOT = Path(__file__).resolve().parents[2]
WATERSHED = ROOT/'topview/evidence/cte16/watershed.hmap.json'
SIZES = [(1440, 900), (1280, 720), (1024, 768)]
PRESETS = ('plain', 'rolling', 'ridged', 'pass', 'escarpment', 'valley', 'basin', 'mixed')


class Editor:
    def __init__(self, page, base):
        self.page = page
        self.world = page.locator('#world')
        self.errors = []
        page.on('pageerror', lambda error: self.errors.append(str(error)))
        page.on('dialog', lambda dialog: dialog.accept())
        page.goto(base.rstrip('/')+'/topview/editor/', wait_until='domcontentloaded')
        page.wait_for_function('!!window.HonroCteEditor')

    def settle(self):
        self.page.evaluate('() => new Promise(ok=>requestAnimationFrame(()=>requestAnimationFrame(ok)))')

    def click(self, selector):
        self.page.locator(selector).first.click()
        self.settle()

    def open_menu(self, index):
        details = self.page.locator('#menus details').nth(index)
        if details.get_attribute('open') is None:
            details.locator('summary').click()
        return details

    def menu(self, index, selector):
        self.open_menu(index).locator(selector).click()
        self.settle()

    def import_map(self, file):
        with self.page.expect_file_chooser() as chosen:
            self.menu(0, '[data-action=import]')
        chosen.value.set_files(file)
        self.page.wait_for_function('!document.querySelector("#map-file").value')
        self.settle()

    def export_map(self, file):
        with self.page.expect_download() as saved:
            self.menu(0, '[data-action=export]')
        saved.value.save_as(file)

    def field(self, name, value, group='#dialog'):
        field = self.page.locator(f'{group} [name={name}]' if group=='#dialog' else f'{group} [data-setting={name}]').first
        if group=='#dialog' and not field.is_visible():
            for summary in self.page.locator('#dialog details:not([open]) > summary').all():
                summary.click()
        if field.evaluate('(el)=>el.tagName') == 'SELECT':
            field.select_option(str(value))
        elif field.get_attribute('type')=='checkbox':
            field.set_checked(value)
        else:
            field.fill(str(value))

    def optionally(self, selector):
        loc = self.page.locator(selector).first
        return loc.count() and loc.is_visible()

    def dialog_value(self, name, value):
        field = self.page.locator(f'#dialog [name={name}]').first
        if field.count():
            self.field(name,value)

    def show_option(self, selector, group):
        loc = self.page.locator(selector).first
        if not loc.count() or not loc.is_visible():
            self.click(group)
        return loc

    def tool(self, name, group):
        self.show_option(f'[data-tool={name}]', f'[data-tool-group={group}]').click()
        self.settle()

    def view(self, name):
        self.show_option(f'[data-view={name}]', '#camera-menu summary').click()
        self.settle()

    def size(self, value):
        self.show_option(f'[data-size="{value}"]', '#brush-menu summary').click()
        self.settle()

    def snap(self):
        return self.page.evaluate('HonroCteEditor.snapshot()')

    def notice(self):
        return self.page.locator('#notice').inner_text()

    def select_rect(self, x, y, width, height):
        self.key('v')
        self.pointer([self.cell(x,y),self.cell(x+width-1,y+height-1)],steps=6)

    def status(self):
        return self.page.evaluate('HonroCteEditor.state()')

    def coords(self, point, z=None):
        at = self.page.evaluate('([x,y,z])=>HonroCteEditor.screen(x,y,z??undefined)', [*point,z])
        return at['x'],at['y']

    def pointer(self, points, z=None, button='left', steps=4):
        first, *rest = points
        if not rest:
            self.page.mouse.click(*self.coords(first,z),button=button)
        else:
            self.page.mouse.move(*self.coords(first,z))
            self.page.mouse.down(button=button)
            for point in rest:
                self.page.mouse.move(*self.coords(point,z),steps=steps)
            self.page.mouse.up(button=button)
        self.settle()

    def cell(self, x, y):
        grid = self.snap()['grid']
        return (grid['origin'][0]+(x+.5)*grid['cellMeters'],grid['origin'][1]+(y+.5)*grid['cellMeters'])

    def vertex(self, x, y):
        grid = self.snap()['grid']
        return (grid['origin'][0]+x*grid['cellMeters'],grid['origin'][1]+y*grid['cellMeters'])

    def key(self, keys):
        self.world.focus()
        self.page.keyboard.press(keys)
        self.settle()

    def fit(self):
        if self.optionally('.tools [data-action=fit]'):
            self.click('.tools [data-action=fit]')
        else:
            self.menu(2,'[data-action=fit]')

    def screenshot(self, filename):
        self.page.mouse.move(2, 2)
        self.settle()
        self.page.screenshot(path=filename,type='jpeg',quality=88)


def comparison(browser, base, directory, label):
    records = []
    original = json.loads(WATERSHED.read_text())
    for width,height in SIZES:
        page = browser.new_page(viewport={'width':width,'height':height},accept_downloads=True)
        ed = Editor(page,base)
        ed.import_map(WATERSHED)
        assert ed.snap()==original, 'Comparison was not made with the same authored CTE1.6 file'
        ed.view('isometric')
        ed.fit()
        ed.screenshot(directory/f'{label}-terrain-{width}.jpg')
        ed.tool('flood','water')
        ed.click('[data-water-id=water-1]')
        ed.screenshot(directory/f'{label}-water-{width}.jpg')
        metrics = page.evaluate('''()=>{
            const r=e=>{const {x,y,width,height}=e.getBoundingClientRect();return{x,y,width,height};};
            const shown=e=>e.checkVisibility({checkOpacity:true,checkVisibilityCSS:true});
            const visible=[...document.querySelectorAll('#palette button,#palette input,#palette select')].filter(shown);
            return {body:document.body.scrollWidth,innerWidth,world:r(document.querySelector('#world')),
              palette:r(document.querySelector('#palette')),visibleControls:visible.length,
              fields:visible.filter(e=>e.matches('input,select')).length};
        }''')
        metrics['width']=width
        metrics['height']=height
        assert metrics['body']==width,metrics
        assert metrics['world']['width']>width*.70,metrics
        assert not ed.errors,ed.errors
        records.append(metrics)
        page.close()
    (directory/f'{label}-layout.json').write_text(json.dumps(records,ensure_ascii=False,indent=2)+'\n')
    print(f'{label} GUI screenshots captured at all three sizes',flush=True)


def make_map(ed, width=32, height=24, inset=3, title='솔바람 지형 시험'):
    ed.click('.tools [data-action=new]')
    for name,value in {'title':title,'width':width,'height':height,'cell':1.6,'tileset':'yeonmok',
                       'material':'grass','initialHeight':4,'playInset':inset}.items():
        ed.field(name,value)
    ed.click('#dialog-confirm')
    return ed.snap()


def assert_rect(actual, expected):
    assert len(actual)==len(expected) and all(math.isclose(a,b,abs_tol=.02) for a,b in zip(actual,expected)),(actual,expected)


def bounds_fields(ed, rect, camera=None):
    ed.menu(3,'[data-action=bounds]')
    for name,value in zip(('left','top','right','bottom'),rect,strict=True):
        ed.field(name,round(value,3))
    if camera is not None:
        options = ed.page.locator('#dialog select[name=cameraMode] option').evaluate_all('rows=>rows.map(x=>x.value)')
        ed.field('cameraMode',next(x for x in options if x!='auto'))
        for name,value in zip(('cameraLeft','cameraTop','cameraRight','cameraBottom'),camera,strict=True):
            ed.field(name,round(value,3))


def domain_and_shortcuts(ed, directory):
    initial = ed.snap()
    ed.view('top')
    main_toolbar = ed.page.locator('.tools [data-action=save]').first
    main_toolbar.hover()
    tooltip = ed.page.get_by_role('tooltip')
    tooltip.wait_for(state='visible',timeout=3000)
    assert '저장' in tooltip.inner_text(),tooltip.inner_text()
    ed.page.keyboard.press('Escape')
    tooltip.wait_for(state='hidden',timeout=3000)
    main_toolbar.focus()
    tooltip.wait_for(state='visible',timeout=3000)
    ed.world.focus()
    tooltip.wait_for(state='hidden',timeout=3000)
    assert ed.snap()==initial

    ed.tool('raise','sculpt')
    ed.size(1)
    ed.key('BracketRight')
    assert ed.status()['brush']==3,ed.status()
    ed.key('BracketLeft')
    assert ed.status()['brush']==1,ed.status()
    ed.page.keyboard.down('Control')
    ed.pointer([ed.cell(12,10)],z=4)
    ed.page.keyboard.up('Control')
    raised = ed.snap()
    count = sum(a!=b for a,b in zip(initial['terrain']['heights'],raised['terrain']['heights'],strict=True))
    assert count>=81 and ed.status()['brush']==1,count
    ed.key('Control+z'); assert ed.snap()==initial
    ed.key('Control+y'); assert ed.snap()==raised
    ed.key('Control+z')
    ed.pointer([ed.cell(15,11),ed.cell(17,12)],z=4,button='right')
    assert ed.status()['view']=='orbit',ed.status()
    ed.view('top')
    ed.page.locator('#minimap').click(position={'x':34,'y':37})
    ed.fit()

    rect = [6.4,6.4,44.8,32]
    bounds_fields(ed,rect,[-1.6,0,52.8,40])
    ed.click('[data-dialog-preview=bounds]')
    assert ed.snap()==initial
    ed.click('#dialog-confirm')
    applied = ed.snap()
    assert_rect(applied['playBounds'],rect)
    assert_rect(applied['environment']['cameraBounds'],[-1.6,0,52.8,40])
    ed.key('Control+z'); assert ed.snap()==initial
    ed.key('Control+y'); assert ed.snap()==applied

    ed.menu(3,'[data-action=bounds]')
    ed.click('[data-action=drawBounds]')
    assert not ed.page.locator('#dialog').is_visible()
    ed.pointer([(44.8,32),(43.2,30.4)],z=4,steps=5)
    assert ed.snap()==applied
    ed.screenshot(directory/'bounds-drag.jpg')
    ed.click('[data-action=applyBounds]')
    dragged = ed.snap()
    assert_rect(dragged['playBounds'],[6.4,6.4,43.2,30.4])

    ed.click('[data-layer=doodads]')
    ed.click('[data-asset=pine_a]')
    ed.pointer([ed.cell(1,8)],z=4)
    stored_props = ed.snap()['entities']
    assert len(stored_props)==1 and stored_props[0]['x']<dragged['playBounds'][0],(ed.notice(),stored_props)
    ed.click('[data-layer=units]')
    ed.click('[data-asset=seolo]')
    ed.pointer([ed.cell(1,12)],z=4)
    assert ed.snap()['entities']==stored_props,ed.notice()
    ed.pointer([ed.cell(7,10)],z=4)
    created = ed.snap()['entities']
    assert len(created)==2 and created[1]['kind']=='unit',ed.notice()
    ed.click('[data-layer=locations]')
    ed.pointer([ed.cell(1,10),ed.cell(3,15)],z=4,steps=7)
    ed.field('name','외곽 관측')
    ed.field('note','산등성이 방향을 유지합니다.\nLeave the exterior pine.')
    ed.click('#dialog-confirm')
    assert len(ed.snap()['locations'])==1 and ed.snap()['locations'][0]['note'].endswith('exterior pine.')
    ed.click('[data-layer=terrain]')
    print('numeric and drag bounds, outer prop/actor policy, Note and desk controls',flush=True)
    return {'first':applied['playBounds'],'dragged':dragged['playBounds'],'camera':dragged['environment']['cameraBounds'],
            'outsideDoodad':stored_props[0],'protectedShortcutVertices':count}


def measure(source, rect):
    grid = source['grid']
    w = grid['width']+1
    x,y,width,height = rect
    rows = [source['terrain']['heights'][j*w:(j+1)*w] for j in range(grid['height']+1)]
    step = grid['cellMeters']
    first_ring = [abs(rows[j][a+1]-2*rows[j][a]+rows[j][a-1])/step
                  for a in (x,x+width) for j in range(y+1,y+height)] + [
        abs(rows[b+1][i]-2*rows[b][i]+rows[b-1][i])/step
        for b in (y,y+height) for i in range(x+1,x+width)]
    middle = [rows[b][a] for b in range(y+1,y+height) for a in range(x+1,x+width)]
    return {'mean':statistics.mean(middle),'relief':max(middle)-min(middle),'seamMedian':statistics.median(first_ring)}


def unchanged_outside(before, after, rect):
    width = before['grid']['width']+1
    x,y,w,h = rect
    changed = []
    for index,(a,b) in enumerate(zip(before['terrain']['heights'],after['terrain']['heights'],strict=True)):
        if a!=b:
            assert x<index%width<x+w and y<index//width<y+h,(index,rect,a,b)
            changed.append(index)
    assert changed
    for name in ['materials','cliffEdges','voidMask']:
        assert before['terrain'][name]==after['terrain'][name],name
    for name in ['water','structures','entities','locations']:
        assert before[name]==after[name],name
    return len(changed)


def gallery(ed,directory):
    shapes = {}
    for preset in PRESETS:
        ed.menu(0,'[data-action=presetGallery]')
        ed.click(f'[data-preset-load={preset}]')
        ed.page.wait_for_function('!document.querySelector("#dialog").open')
        source = ed.snap()
        digest = hashlib.sha256(json.dumps(source['terrain']['heights'],separators=(',',':')).encode()).hexdigest()
        assert not ed.status()['issues'],(preset,ed.status()['issues'])
        ed.view('isometric')
        ed.fit()
        ed.screenshot(directory/f'preset-{preset}.jpg')
        z = source['terrain']['heights']
        shapes[preset] = {'map':source['mapId'],'digest':digest,'relief':round(max(z)-min(z),5),
                          'cliffs':len(source['terrain']['cliffEdges']),'split':len(source['terrain']['splitVertices'])}
    assert len(set(row['digest'] for row in shapes.values()))==len(PRESETS),shapes
    assert shapes['escarpment']['cliffs'] and shapes['escarpment']['split'],shapes
    print('eight distinct preset maps loaded and rendered',flush=True)
    return shapes


def generation(ed,directory):
    initial = ed.snap()
    ed.menu(3,'[data-action=randomSurface]')
    for name,value in {'mode':'replace','scope':'all','preset':'ridged','range':3.2,'base':4,
                       'correlation':16,'detail':28,'seed':71617}.items():
        ed.field(name,value)
    ed.click('[data-dialog-preview=terrain]')
    assert ed.snap()==initial
    ed.click('#dialog-confirm')
    grown = ed.snap()
    assert grown['terrain']['heights']!=initial['terrain']['heights']

    ed.view('top')
    rect = (8,4,14,13)
    ed.select_rect(*rect)
    ed.menu(3,'[data-action=randomSurface]')
    for name,value in {'mode':'context','scope':'selection','preset':'auto','seed':717}.items():
        ed.field(name,value)
    ed.click('[data-dialog-preview=terrain]')
    assert ed.snap()==grown
    ed.screenshot(directory/'context-preview.jpg')
    ed.click('#dialog-confirm')
    filled = ed.snap()
    changed = unchanged_outside(grown,filled,rect)
    ed.key('Control+z')
    assert ed.snap()==grown
    ed.key('Control+y')
    assert ed.snap()==filled

    ed.select_rect(*rect)
    ed.menu(3,'[data-action=randomSurface]')
    for name,value in {'mode':'naturalize','scope':'selection','preset':'auto','range':.52,'seed':718}.items():
        ed.field(name,value)
    ed.click('[data-dialog-preview=terrain]')
    assert ed.snap()==filled
    ed.click('#dialog-confirm')
    natural = ed.snap()
    changed_roughness = unchanged_outside(filled,natural,rect)
    relief_before,relief_after=measure(filled,rect),measure(natural,rect)
    assert abs(relief_before['mean']-relief_after['mean'])<.15,(relief_before,relief_after)

    ed.menu(3,'[data-action=resize]')
    for name,value in {'width':38,'height':28,'anchor':'center','extend':'auto'}.items():
        ed.field(name,value)
    assert ed.snap()==natural
    ed.screenshot(directory/'extend-preview.jpg')
    ed.click('#dialog-confirm')
    extended = ed.snap()
    assert (extended['grid']['width'],extended['grid']['height'])==(38,28),ed.notice()
    assert extended['playBounds']==natural['playBounds']
    assert extended['grid']['origin']!=natural['grid']['origin']
    ow,oh = natural['grid']['width'],natural['grid']['height']
    nw = extended['grid']['width']
    step = extended['grid']['cellMeters']
    x_offset,y_offset = [round((a-b)/step) for a,b in zip(natural['grid']['origin'],extended['grid']['origin'])]
    old_z,new_z = natural['terrain']['heights'],extended['terrain']['heights']
    assert all(old_z[j*(ow+1)+i]==new_z[(j+y_offset)*(nw+1)+(i+x_offset)]
               for j in range(oh+1) for i in range(ow+1))
    assert extended['entities']==natural['entities'] and extended['locations']==natural['locations']
    assert len(set(new_z)-set(old_z))>8,'Extend left the new region flat'
    ed.menu(3,'[data-action=exterior]')
    for name,value in {'preset':'auto','seed':719,'detail':20}.items():
        ed.dialog_value(name,value)
    ed.click('[data-dialog-preview=terrain]')
    assert ed.snap()==extended
    ed.screenshot(directory/'exterior-preview.jpg')
    ed.click('#dialog-confirm')
    exterior = ed.snap()
    assert exterior['playBounds']==extended['playBounds']
    l,t,r,b = extended['playBounds']
    ox,oy = extended['grid']['origin']
    external_changes = 0
    for index,(old,new) in enumerate(zip(new_z,exterior['terrain']['heights'],strict=True)):
        if old!=new:
            x = ox+step*(index%(nw+1))
            y = oy+step*(index//(nw+1))
            assert x<l-1e-6 or x>r+1e-6 or y<t-1e-6 or y>b+1e-6,(x,y,extended['playBounds'])
            external_changes+=1
    assert external_changes
    for name in ['water','structures','entities','locations']:
        assert exterior[name]==extended[name],name
    print('Generate, Context Fill, Naturalize, guided Resize/Extend and exterior generation',flush=True)
    return {'rect':rect,'contextVertices':changed,'naturalizedVertices':changed_roughness,
            'contextBefore':measure(grown,rect),'contextAfter':measure(filled,rect),
            'naturalizedShape':relief_after,'grid':extended['grid'],'exteriorChangedVertices':external_changes}


def stamp_and_surface(ed,directory):
    ed.view('top')
    ed.fit()
    ed.select_rect(10,6,5,5)
    previous = ed.snap()
    ed.menu(1,'[data-action=saveStamp]')
    ed.field('name','능선 어깨')
    ed.dialog_value('includeWater',False)
    ed.click('#dialog-confirm')
    assert ed.snap()==previous
    stamp_name = ed.page.locator('[data-stamp-id]').filter(has_text='능선 어깨')
    ed.menu(3,'[data-action=stampLibrary]')
    stamp_file = directory/'stamps.json'
    with ed.page.expect_download() as saved:
        ed.click('[data-dialog-library=export]')
    saved.value.save_as(stamp_file)
    with ed.page.expect_file_chooser() as chosen:
        ed.click('[data-dialog-library=import]')
    chosen.value.set_files(stamp_file)
    ed.settle()
    assert stamp_name.count()==1
    stamp_name.first.click()
    for name,value in {'x':22,'y':15,'rotation':90,'flipX':True,'scale':1,'heightMode':'relative',
                       'zOffset':.3,'feather':1,'includeWater':False}.items():
        # Feather is presented either as a cell count or an on/off option.
        if name=='feather' and ed.page.locator('#dialog [name=feather]').get_attribute('type')=='checkbox':
            value=True
        ed.dialog_value(name,value)
    ed.click('[data-dialog-preview=stamp]')
    assert ed.snap()==previous
    ed.screenshot(directory/'stamp-preview.jpg')
    ed.click('#dialog-confirm')
    stamped = ed.snap()
    assert stamped['terrain']!=previous['terrain'],ed.notice()
    assert stamped['entities']==previous['entities'] and stamped['locations']==previous['locations']
    ed.key('Control+z'); assert ed.snap()==previous
    ed.key('Control+y'); assert ed.snap()==stamped

    ed.tool('material','material')
    ed.click('[data-material=path]')
    ed.size(1)
    ed.pointer([ed.cell(13,13),ed.cell(16,13)],steps=7)
    painted = ed.snap()
    assert 'path' in painted['terrain']['materials'],ed.notice()
    ed.menu(3,'[data-action=autoSurface]')
    for name,value in {'scope':'all','protection':'manual','slopeDegrees':9,'shoreMeters':1.6,
                       'transitionDegrees':5,'seed':720}.items():
        ed.field(name,value)
    ed.click('[data-dialog-preview=surface]')
    assert ed.snap()==painted
    ed.screenshot(directory/'surface-preview.jpg')
    ed.click('#dialog-confirm')
    surfaced = ed.snap()
    old,new = painted['terrain'],surfaced['terrain']
    assert old['materials']!=new['materials'],ed.notice()
    assert all(b=='path' for a,b in zip(old['materials'],new['materials'],strict=True) if a=='path')
    for name in ['heights','cliffEdges','splitVertices']:
        assert old[name]==new[name],name
    for name in ['water','structures','entities','locations']:
        assert surfaced[name]==painted[name],name
    print('Terrain Stamp with orientation, Z/feather, preview and history; Auto Surface path protection',flush=True)
    return {'surfaceCounts':{item:new['materials'].count(item) for item in sorted(set(new['materials']))},
            'stampedTerrainChanged':True}


def guides(ed,directory):
    def use(key,points,values):
        ed.menu(3,f'[data-action={key}]')
        for name,value in values.items():
            field = ed.page.locator(f'[data-workflow-setting={name}]').first
            if field.evaluate('(el)=>el.tagName')=='SELECT':
                field.select_option(str(value))
            elif field.get_attribute('type')=='checkbox':
                field.set_checked(value)
            else:
                field.fill(str(value))
        for cell in points:
            ed.pointer([ed.cell(*cell)])

    ed.view('top')
    ed.key('Escape')
    before = ed.snap()
    use('sketch',[(12,6),(16,8),(19,7)],{'kind':'ridge','width':6,'amount':1.65,'hardness':'soft','seed':721})
    ed.pointer([ed.cell(22,7)])
    assert '4점' in ed.page.locator('#workflow-panel output').inner_text()
    ed.click('[data-action=deleteGuidePoint]')
    assert '3점' in ed.page.locator('#workflow-panel output').inner_text()
    # Drag the existing center guide point before the preview.
    ed.pointer([ed.cell(16,8),ed.cell(16,9)],steps=4)
    assert '3점' in ed.page.locator('#workflow-panel output').inner_text()
    ed.click('[data-action=previewGuide]')
    assert ed.snap()==before
    ed.screenshot(directory/'sketch-preview.jpg')
    ed.click('[data-action=applyGuide]')
    ridge = ed.snap()
    assert ridge['terrain']['heights']!=before['terrain']['heights'],ed.notice()

    use('sketch',[(11,13),(15,15),(19,14)],{'kind':'valley','width':5,'amount':.8,'hardness':'soft','seed':722})
    ed.click('[data-action=previewGuide]')
    assert ed.snap()==ridge
    ed.click('[data-action=applyGuide]')
    valley = ed.snap()
    assert valley['terrain']['heights']!=ridge['terrain']['heights'],ed.notice()
    assert valley['terrain']['cliffEdges']==before['terrain']['cliffEdges']
    assert valley['terrain']['materials']==before['terrain']['materials']

    use('grade',[(11,17),(15,17),(20,17)],{'width':4.8,'maxSlope':27,'paint':True})
    ed.click('[data-action=previewGuide]')
    assert ed.snap()==valley
    ed.screenshot(directory/'grade-preview.jpg')
    ed.click('[data-action=applyGuide]')
    graded = ed.snap()
    assert graded['terrain']!=valley['terrain'],ed.notice()
    assert graded['terrain']['materials'].count('path')>valley['terrain']['materials'].count('path')
    assert graded['water']==before['water'] and graded['locations']==before['locations']
    ed.key('Control+z'); assert ed.snap()==valley
    ed.key('Control+y'); assert ed.snap()==graded
    ed.tool('plateau','sculpt')
    ed.size(1)
    ed.field('level',10,'#palette')
    ed.pointer([ed.cell(22,11)])
    impossible = ed.snap()
    assert impossible['terrain']!=graded['terrain']
    use('grade',[(21,11),(22,11)],{'width':3.2,'maxSlope':6,'paint':False})
    ed.click('[data-action=previewGuide]')
    explanation = ed.page.locator('.workflow-issues').inner_text()
    assert explanation and ed.page.locator('[data-action=applyGuide]').is_disabled(),explanation
    assert ed.snap()==impossible
    ed.click('[data-action=cancelWorkflow]')
    ed.key('Control+z'); assert ed.snap()==graded
    print('drawn curved ridge/valley, edited midpoint and graded route across true terrain',flush=True)
    return {'ridgeVertices':sum(a!=b for a,b in zip(ridge['terrain']['heights'],before['terrain']['heights'])),
            'valleyVertices':sum(a!=b for a,b in zip(valley['terrain']['heights'],ridge['terrain']['heights'])),
            'gradedPathCells':graded['terrain']['materials'].count('path')-valley['terrain']['materials'].count('path'),
            'impossiblePath':explanation}


def combine_watershed(ed,directory):
    working_map=directory/'automation-dry.hmap.json'
    source=ed.snap()
    ed.export_map(working_map)
    assert json.loads(working_map.read_text())==source
    ed.import_map(WATERSHED)
    ed.view('top')
    ed.fit()
    ed.select_rect(1,1,25,17)
    ed.menu(1,'[data-action=saveStamp]')
    ed.field('name','세물목 물길')
    ed.field('includeWater',True)
    ed.click('#dialog-confirm')
    ed.import_map(working_map)
    assert ed.snap()==source
    ed.menu(3,'[data-action=stampLibrary]')
    ed.page.locator('[data-stamp-id]').filter(has_text='세물목 물길').click()
    for name,value in {'x':21,'y':1,'rotation':90,'scale':1,'heightMode':'absolute','zOffset':-8.4,
                       'feather':2,'includeWater':True}.items():
        ed.field(name,value)
    ed.click('[data-dialog-preview=stamp]')
    assert ed.snap()==source
    ed.click('#dialog-confirm')
    combined=ed.snap()
    assert_rect([row['level'] for row in combined['water']],[3.6,.6,-5.4])
    assert len([row for row in combined['structures'] if row['kind']=='waterfall'])==2
    assert combined['entities']==source['entities'] and combined['locations']==source['locations']
    assert not ed.status()['issues'],ed.status()['issues']
    ed.view('isometric')
    ed.fit()
    ed.screenshot(directory/'automation-combined.jpg')
    print('combined source incorporates a rotated, absolute-height water stamp from another map',flush=True)
    return {'levels':[row['level'] for row in combined['water']],
            'falls':[(r['id'],r['from'],r['to']) for r in combined['structures'] if r['kind']=='waterfall']}


def open_battle(ed):
    ed.key('F5')
    game = ed.page.frame_locator('#test-game')
    game.locator('#battlecanvas').wait_for(timeout=60000)
    frame = ed.page.locator('#test-game').element_handle().content_frame()
    frame.wait_for_function('globalThis.HonroApp?.scene?.worldStats?.frame>2 && HonroApp.canInput()',timeout=60000)
    return game,frame


def battle_point(ed, game, frame, point, z=None, button='right'):
    at = frame.evaluate('''([x,y,z])=>{
      const a=HonroApp,m=a.engine.combat3d.movement,q=m.surfaceAt(x,y),p=a.scene.screenXYZ(z==null?q:{...q,z});
      const canvas=document.querySelector('#battlecanvas'),r=canvas.getBoundingClientRect();
      return {x:p.x,y:p.y,z:q.z,depth:m.waterDepth(q),valid:m.canStand(q,a.engine.active.r/a.engine.combat3d.scale),
        target:a.scene.moveTarget(p.x,p.y),clickable:document.elementFromPoint(r.left+p.x,r.top+p.y)===canvas};
    }''', [*point,z])
    rect = game.locator('#battlecanvas').bounding_box()
    assert at['clickable'],(at,point)
    ed.page.mouse.click(rect['x']+at['x'],rect['y']+at['y'],button=button)
    return at


def wait_for_walk(frame, goal):
    frame.wait_for_function('''([x,y])=>{
      const e=HonroApp.engine,p=e.actorWorld(e.active);
      return Math.hypot(p.x-x,p.y-y)<.30&&!e.active.tvPath?.length;
    }''',arg=goal,timeout=25000)
    return frame.evaluate('''()=>{
      const e=HonroApp.engine,p=e.actorWorld(e.active);
      return {foot:p,depth:e.combat3d.movement.waterDepth(p),move:e.active.moveLeft};
    }''')


def close_battle(ed, source):
    ed.click('[data-action=closePlay]')
    assert ed.snap()==source
    assert ed.page.evaluate("sessionStorage.getItem('honro-cte-editor-test')===null")


def native_grade(ed,directory):
    ed.view('top')
    hero = next(row for row in ed.snap()['entities'] if row['kind']=='unit')
    start = ed.cell(11,17)
    end = ed.cell(15,17)
    ed.click('[data-layer=units]')
    ed.key('v')
    ed.pointer([(hero['x'],hero['y'])])
    ed.menu(1,'[data-action=properties]')
    for axis,value in zip(('x','y'),start):
        ed.field(axis,round(value,3))
    ed.click('#dialog-confirm')
    final = ed.snap()
    actor = next(row for row in final['entities'] if row['id']==hero['id'])
    assert_rect([actor['x'],actor['y']],start)
    assert not ed.status()['issues'],ed.status()['issues']
    game,frame = open_battle(ed)
    query = frame.evaluate('''([x,y])=>{
      const e=HonroApp.engine,foot=e.actorWorld(e.active),m=e.combat3d.movement,q=m.surfaceAt(x,y);
      const p=m.surfaceAt(foot.x,foot.y,foot.z+.05),walk=m.walk(p,q,e.active.r/e.combat3d.scale);
      return {direct:walk.complete,cost:walk.cost,move:e.active.moveLeft,step:e.simulationStep,foot};
    }''',end)
    assert query['direct'] and query['step']==1/30,query
    assert battle_point(ed,game,frame,end)['valid']
    walking = wait_for_walk(frame,end)
    assert walking['move']<query['move'],walking
    ed.screenshot(directory/'native-graded-path.jpg')
    close_battle(ed,final)
    source = directory/'automation.hmap.json'
    ed.export_map(source)
    assert json.loads(source.read_text())==final
    subprocess.run(['node','topview/tools/cte-map-cli.mjs','validate',str(source)],check=True,cwd=ROOT)
    ed.import_map(source)
    assert ed.snap()==final
    print('native right-click walked the graded route; source round-tripped',flush=True)
    return {'forecast':query,'walked':walking,'start':start,'end':end}


def legacy_water_and_ballistics(ed,directory):
    ed.import_map(WATERSHED)
    legacy = ed.snap()
    assert 'playBounds' not in legacy or legacy['playBounds']==[1.6,0,44.800000000000004,30.400000000000002]
    assert [row['level'] for row in legacy['water']]==[12,9,3]
    assert len([s for s in legacy['structures'] if s['kind']=='waterfall'])==2
    bounds = [6.4,12.8,35.2,24]
    bounds_fields(ed,bounds)
    ed.field('cameraMode','auto')
    ed.click('#dialog-confirm')
    source = ed.snap()
    assert_rect(source['playBounds'],bounds)
    assert source['water']==legacy['water'] and source['structures']==legacy['structures']
    assert source['locations']==legacy['locations'] and source['terrain']==legacy['terrain']
    assert not ed.status()['issues'],ed.status()['issues']
    ed.click('[data-layer=terrain]')
    ed.tool('flood','water')
    ed.click('[data-water-id=water-1]')
    ed.field('waterLevel',11.9,'#palette')
    ed.click('[data-action=floodPreview]')
    assert ed.snap()==source
    ed.click('[data-action=applyFlood]')
    assert ed.snap()['terrain']==source['terrain'] and ed.snap()['water'][0]['level']==11.9
    ed.key('Control+z'); assert ed.snap()==source

    ed.page.evaluate('localStorage.setItem("honro-topview-1-profile-v1", "cte17-smoke-sentinel")')
    game,frame=open_battle(ed)
    dry = (13.6,21.6)
    shallows = (13.6,18.4)
    crossing = battle_point(ed,game,frame,shallows,12)
    assert crossing['valid'] and .34<crossing['depth']<.36,crossing
    shallow = wait_for_walk(frame,shallows)
    ed.screenshot(directory/'native-shallows.jpg')
    battle_point(ed,game,frame,dry)
    dry_after = wait_for_walk(frame,dry)
    assert dry_after['depth']==0 and dry_after['move']<shallow['move'],dry_after
    battle_point(ed,game,frame,(16.24,18.4),12)
    ed.settle()
    deep_and_outside = frame.evaluate('''()=>{
      const a=HonroApp,e=a.engine,m=e.combat3d.movement,c=e.active.r/e.combat3d.scale;
      const deep=m.surfaceAt(16.24,18.4,12),exterior=m.surfaceAt(13.6,11.2),foot=e.actorWorld(e.active),p=m.surfaceAt(foot.x,foot.y,foot.z+.05);
      return {deep:m.waterDepth(deep),standDeep:m.canStand(deep,c),
        terrainExterior:exterior?.z,standOutside:m.canStand(exterior,c),
        AIPathOutside:m.route(p,exterior,c).points.length,foot:p,step:e.simulationStep,sky:(a.scene.worldStats.sky??null)};
    }''')
    assert .84<deep_and_outside['deep']<.86 and not deep_and_outside['standDeep'],deep_and_outside
    assert deep_and_outside['terrainExterior'] is not None and not deep_and_outside['standOutside'] and not deep_and_outside['AIPathOutside']
    assert deep_and_outside['step']==1/30
    battle_point(ed,game,frame,shallows,12)
    wait_for_walk(frame,shallows)

    # Observe actual engine contact and the guide rendered on the same charge.
    # This instrumentation does not supply any trajectory or advance the turn.
    frame.evaluate('''()=>{
      const a=HonroApp,e=a.engine,prior=e.onWorldContact,fire=e.fire;
      window.cte17Shot={};
      e.onWorldContact=(p,h)=>{prior?.(p,h);if(!cte17Shot.contact)cte17Shot.contact={skill:p.skill,xyz:h.xyz,surface:h.worldSurface?.id??h.terrain?.id??h.id};};
      e.fire=function(...args){
        const p=a.scene.xyzPreview;
        cte17Shot.guide=p&&{power:p.power,xyz:p.prediction.firstContact?.xyz};
        cte17Shot.power=args[2];
        return fire.apply(this,args);
      };
    }''')
    fire=game.locator('#fire').bounding_box()
    ed.page.mouse.move(fire['x']+fire['width']/2,fire['y']+fire['height']/2)
    ed.page.mouse.down()
    frame.wait_for_function('HonroApp.charging && !!HonroApp.scene.xyzPreview?.prediction?.firstContact?.xyz',timeout=18000)
    ed.page.mouse.up()
    frame.wait_for_function('!!window.cte17Shot?.contact?.xyz',timeout=40000)
    shot=frame.evaluate('window.cte17Shot')
    assert shot['guide']['power']==shot['power'] and shot['contact']['skill']=='A01',shot
    xyz=shot['contact']['xyz']
    assert math.dist([xyz[k] for k in 'xyz'],[shot['guide']['xyz'][k] for k in 'xyz'])<.03,shot
    assert xyz['y']<bounds[1] or xyz['x']<bounds[0] or xyz['x']>bounds[2] or xyz['y']>bounds[3],shot
    ed.screenshot(directory/'native-exterior-impact.jpg')
    close_battle(ed,source)
    assert ed.page.evaluate('localStorage.getItem("honro-topview-1-profile-v1")==="cte17-smoke-sentinel"')
    print('native 30 Hz wading/deep blocking and actual projectile contact beyond Play Bounds',flush=True)
    return {'bounds':bounds,'shallow':shallow,'dryAfter':dry_after,'scope':deep_and_outside,'shot':shot}


def large_preview(ed):
    make_map(ed,80,64,9,'80 × 64 편집 반응')
    ed.menu(3,'[data-action=randomSurface]')
    for name,value in {'mode':'replace','scope':'all','preset':'pass','range':8,'base':4,'seed':1220}.items():
        ed.field(name,value)
    start = time.perf_counter()
    ed.click('[data-dialog-preview=terrain]')
    rendered_ms = (time.perf_counter()-start)*1000
    assert max(ed.snap()['terrain']['heights'])==4,'Preview modified source'
    ed.page.keyboard.press('Escape')
    ed.settle()
    return {'viewport':ed.page.viewport_size,'settledClickMs':round(rendered_ms,2),'grid':ed.snap()['grid']}


def run(browser, base, directory, skip_comparison=False, regression_only=False, gallery_only=False, automation_only=False):
    if not skip_comparison:
        comparison(browser,base,directory,'after')
    page = browser.new_page(viewport={'width':1440,'height':900},accept_downloads=True)
    ed = Editor(page,base)
    try:
        results = {}
        if regression_only:
            results['native']=legacy_water_and_ballistics(ed,directory)
            assert not ed.errors,ed.errors
            (directory/'native-evidence.json').write_text(json.dumps(results,ensure_ascii=False,indent=2)+'\n')
            return
        if not automation_only:
            results['presets']=gallery(ed,directory)
            (directory/'preset-evidence.json').write_text(json.dumps(results,ensure_ascii=False,indent=2)+'\n')
        if gallery_only:
            return
        initial = make_map(ed)
        assert_rect(initial['playBounds'],[4.8,4.8,46.4,33.6])
        results['domains'] = domain_and_shortcuts(ed,directory)
        results['generation'] = generation(ed,directory)
        results['p1'] = stamp_and_surface(ed,directory)
        results['p2'] = guides(ed,directory)
        results['combinedWater'] = combine_watershed(ed,directory)
        (directory/'editor-evidence.json').write_text(json.dumps(results,ensure_ascii=False,indent=2)+'\n')
        results['nativeGrade'] = native_grade(ed,directory)
        if not automation_only:
            results['nativeWater'] = legacy_water_and_ballistics(ed,directory)
        samples = sorted(ed.status()['buildMs'])
        results['authoringBuildMs']={'samples':len(samples),'p50':statistics.median(samples),
                                    'p95':samples[math.ceil(len(samples)*.95)-1]}
        results['previewBuilds']=ed.status().get('previews',[])
        results['largePreview'] = large_preview(ed)
        assert not ed.errors,ed.errors
        (directory/'evidence.json').write_text(json.dumps(results,ensure_ascii=False,indent=2)+'\n')
    except Exception:
        page.screenshot(path=directory/'failed.jpg',type='jpeg',quality=88)
        (directory/'failed.hmap.json').write_text(json.dumps(ed.snap(),ensure_ascii=False,indent=2)+'\n')
        print('Playback stopped with',ed.notice(),ed.status(),ed.errors,flush=True)
        raise
    finally:
        page.close()


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base',default='http://127.0.0.1:3000/')
    parser.add_argument('--out',type=Path,required=True)
    parser.add_argument('--comparison-only',action='store_true')
    parser.add_argument('--label',default='after')
    parser.add_argument('--skip-comparison',action='store_true')
    parser.add_argument('--regression-only',action='store_true')
    parser.add_argument('--gallery-only',action='store_true')
    parser.add_argument('--automation-only',action='store_true')
    args = parser.parse_args()
    args.out=args.out.resolve()
    args.out.mkdir(parents=True,exist_ok=True)
    with sync_playwright() as pw:
        browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'),
            args=['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
        if args.comparison_only:
            comparison(browser,args.base,args.out,args.label)
        else:
            run(browser,args.base,args.out,args.skip_comparison,args.regression_only,args.gallery_only,args.automation_only)
        browser.close()


if __name__=='__main__':
    main()
