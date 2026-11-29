"""Capture the same live 3D poses with the reference and production compositors."""
import argparse
import base64
import io
import json
from pathlib import Path
from random import SystemRandom
import shutil

from PIL import Image, ImageChops, ImageDraw, ImageFont
from playwright.sync_api import sync_playwright

from benchmark import BASE_FLAGS, SW_FLAGS, HISTORIC_FLAGS, recover_context, select_zoom, server

FONT='/usr/share/fonts/opentype/noto/NotoSansCJK-Regular.ttc'
FRAMES=(('Idle',.36,7),('Walk',.02,7),('Walk',.28,7),('Walk',.53,7),('Walk',.78,7),
        ('RoleAction',.46,7),('Hurt',.28,4),('Death',.81,6))
NAMES=('damheo','hwigyeom','seolo','sodan')


def wait_art(page):
    page.wait_for_function('''()=>{const b=HonroTopview.characterBench,s=HonroApp.scene;
      return b.present.size===4&&(!b.atlas.worker||b.atlas.readyPlan===b.atlas.plan)&&
        [...b.present.values()].every(v=>v.entry)&&s.visibleActors.filter(v=>v.u.visualOnly).length===4;}''')


def capture(page,out,label):
    page.emulate_media(reduced_motion='reduce')
    page.mouse.move(85,174)
    out.mkdir(parents=True,exist_ok=True)
    for far in (False,True):
        select_zoom(page,far)
        zoom='far' if far else 'near'
        for i,(clip,phase,bearing) in enumerate(FRAMES if not far else FRAMES[:1]):
            case=f'{zoom}-{i}'
            page.evaluate('(options)=>HonroTopview.characterBench.set(options)',
                          dict(count=4,clip=clip,phase=phase,bearing=bearing))
            wait_art(page)
            page.screenshot(path=str(out/f'{label}-{case}.png'))
            actors=page.evaluate('''()=>HonroApp.scene.visibleActors.filter(v=>v.u.visualOnly).map(v=>{
              return {kind:v.u.partyKind,phase:HonroTopview.characterBench.clip(v.u.id),url:v.art.art.toDataURL().split(',')[1]};
            })''')
            (out/f'{label}-{case}.json').write_text(json.dumps([{k:e[k] for k in ('kind','phase')} for e in actors],indent=2))
            for e in actors:
                image=Image.open(io.BytesIO(base64.b64decode(e['url']))).convert('RGBA')
                image.save(out/f'{label}-{case}-{e["kind"]}.png')


def compare(out):
    comparison={}
    for base in sorted(out.glob('A-*-seolo.png')):
        case=base.stem.removeprefix('A-').removesuffix('-seolo')
        actors={}
        for kind in NAMES:
            a,b=[Image.open(out/f'{tag}-{case}-{kind}.png').convert('RGBA') for tag in 'AB']
            da,db=[p.getchannel('A').point(lambda v:255 if v>=78 else 0) for p in (a,b)]
            intersection=ImageChops.multiply(da,db).histogram()[255]
            union=ImageChops.lighter(da,db).histogram()[255]
            rgba=ImageChops.difference(a,b)
            actors[kind]=dict(iou=intersection/union if union else 1,boundsA=da.getbbox(),boundsB=db.getbbox(),
                averageDifference=sum((i%256)*n for i,n in enumerate(rgba.histogram()))/(4*a.width*a.height))
        comparison[case]=actors
    (out/'shape.json').write_text(json.dumps(comparison,indent=2)+'\n')


def board(out, zoom, i, target, labels=('A','B')):
    rect=(350,112,891,354) if zoom=='near' else (241,188,648,374)
    w,h=rect[2]-rect[0],rect[3]-rect[1]
    grid=Image.new('RGB',(w*2+33,h+59),'#272d28')
    pen=ImageDraw.Draw(grid);font=ImageFont.truetype(FONT,15,index=1)
    title='연목 1막 · '+('1.70×' if zoom=='near' else '1.19×')
    pen.text((12,7),title,fill='#f0e9d8',font=font)
    for j,tag in enumerate('AB'):
        x=11+j*(w+11)
        pen.text((x,32),labels[j],fill='#f0e9d8',font=font)
        grid.paste(Image.open(out/f'{tag}-{zoom}-{i}.png').crop(rect),(x,53))
    grid.save(target,quality=96,subsampling=0)


def boards(out):
    board(out,'near',0,out/'near.jpg')
    board(out,'far',0,out/'far.jpg')
    for motion in ('walk','actions'):
        ticks=range(1,5) if motion=='walk' else range(5,8)
        rect=(352,118,889,340);w,h=rect[2]-rect[0],rect[3]-rect[1]
        grid=Image.new('RGB',(2*w+36,(h+33)*len(ticks)+7),'#272d28')
        pen=ImageDraw.Draw(grid);font=ImageFont.truetype(FONT,14,index=1)
        for row,i in enumerate(ticks):
            for col,tag in enumerate('AB'):
                x=12+col*(w+12);y=9+row*(h+33)
                clip,phase,bearing=FRAMES[i]
                pen.text((x,y),f'{tag} · {clip} · {phase:.2f} · 방향 {bearing}',fill='#f0e9d8',font=font)
                grid.paste(Image.open(out/f'{tag}-near-{i}.png').crop(rect),(x,y+24))
        grid.save(out/f'{motion}.jpg',quality=95,subsampling=0)


def main():
    parser=argparse.ArgumentParser()
    parser.add_argument('output',type=Path)
    parser.add_argument('--paths',nargs=2,default=['copy','balanced'])
    args=parser.parse_args()
    choices=args.paths;SystemRandom().shuffle(choices)
    server_handle=server()
    try:
        with sync_playwright() as p:
            browser=p.chromium.launch(executable_path=shutil.which('chromium'),args=BASE_FLAGS+SW_FLAGS+HISTORIC_FLAGS)
            for label,path in zip('AB',choices):
                ctx,page,errors=recover_context(browser,f'http://127.0.0.1:{server_handle.server_port}/?characterPerf={path}')
                page.wait_for_function("!document.querySelector('#turn-banner:not([hidden])')")
                capture(page,args.output,label)
                assert not errors,errors
                ctx.close()
            browser.close()
    finally:
        server_handle.shutdown()
    (args.output/'private.json').write_text(json.dumps(dict(zip('AB',choices)),indent=2))
    compare(args.output)
    boards(args.output)


if __name__=='__main__':
    main()
