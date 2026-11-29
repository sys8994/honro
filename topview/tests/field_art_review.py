"""Photograph every placed Act I prop and native field actor in the running campaign."""
import argparse
import io
import json
import os
from pathlib import Path

from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright

cli = argparse.ArgumentParser(description=__doc__)
cli.add_argument('--base', required=True)
cli.add_argument('--out', required=True, type=Path)
args = cli.parse_args()
args.out.mkdir(parents=True, exist_ok=True)
seen = {slot: {} for slot in ('prop', 'actor', 'clear')}
frames = {slot: {} for slot in seen}
stages, errors = {}, []
turns = {}
headings = [('S',0,1),('SW',-1,1),('W',-1,0),('NW',-1,-1),('N',0,-1),('NE',1,-1),('E',1,0),('SE',1,1)]

# Use the original cast members for the second view. Find real walkable ground
# with no canopy in front. Restore the actor before photographing the next one.
clear_pose = """id => {
  const s=HonroTopview.space,m=s.map,b=HonroApp.engine.b,u=b.units.find(v=>v.id===id);
  const saved={x:u.x,y:u.y,tvHeading:u.tvHeading??null,moving:u.moving,anim:u.anim};
  let best=null,score=-Infinity;
  for(let y=3;y<m.height-3;y+=.6) for(let x=3;x<m.width-3;x+=.8){
    const p={x:x*m.cell,y:y*m.cell};
    if(!s.legal(p,u.r)||![[0,-225],[0,185],[-175,0],[175,0],[-145,-160],[145,-160]].every(([dx,dy])=>s.legal({x:p.x+dx,y:p.y+dy},u.r)))continue;
    const sx=x*m.tileWidth,sy=y*m.tileHeight;
    let clearance=240;
    for(const o of m.objects){
      const ox=o.x*m.tileWidth-o.anchor[0]*o.width, oy=o.y*m.tileHeight-o.anchor[1]*o.height;
      const dx=Math.max(ox-sx,sx-ox-o.width,0),dy=Math.max(oy-sy,sy-50-(oy+o.height),0);
      clearance=Math.min(clearance,Math.hypot(dx,dy));
    }
    for(const v of b.units)if(v!==u&&!v.dead)
      clearance=Math.min(clearance,Math.hypot((p.x-v.x)*m.tileWidth/m.cell,(p.y-v.y+v.h/2)*m.tileHeight/m.cell));
    const rank=clearance-Math.hypot(x-m.width/2,y-m.height/2)*.2;
    if(rank>score){score=rank;best=p;}
  }
  if(!best)throw Error('No legal clearing for '+id);
  u.x=best.x;u.y=best.y+u.h/2;u.tvHeading=HonroTopview.projection.inverse(-1,1);u.moving=0;u.anim=0;
  return {saved,pose:best};
}"""

def photograph(page, chapter, slot, entry):
    name = entry['kind']
    previous = seen[slot].get(name)
    if previous and (slot != 'prop' or entry['visibility'] <= previous['visibility']+.05):
        return
    entry = entry.copy()
    original = None
    if slot == 'clear':
        placed = page.evaluate(clear_pose, entry['id'])
        original = placed['saved']
        entry.update(placed['pose'])
    try:
        clip = page.evaluate("""async q=>{
          const s=HonroApp.scene,{tileWidth,cell,tileHeight}=HonroTopview.space.map;
          s.manual=true;s.placeCamera(s.cx,s.cy,1.7);
          const ax=q.ax??.5,ay=q.ay??.92,h=q.h,w=q.w;
          s.centerAt(q.x+(.5-ax)*w*cell/tileWidth,q.y+(.5-ay)*h*cell/tileHeight,true);s.manual=true;
          await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
          const p=s.screenPoint(q.x,q.y),rect=s.canvas.getBoundingClientRect(),z=s.zoomLevel;
          const left=Math.max(rect.left,p.x+rect.left-ax*w*z-7),top=Math.max(rect.top,p.y+rect.top-ay*h*z-7);
          const right=Math.min(rect.right,p.x+rect.left+(1-ax)*w*z+7),bottom=Math.min(rect.bottom,p.y+rect.top+(1-ay)*h*z+7);
          return {x:Math.floor(left),y:Math.floor(top),width:Math.max(1,Math.floor(right-left)),height:Math.max(1,Math.floor(bottom-top))};
        }""", entry)
        image = Image.open(io.BytesIO(page.screenshot(clip=clip, type='png'))).convert('RGB')
        frames[slot][name] = image
        seen[slot][name] = {**entry, 'stage': chapter, 'capturePixels': list(image.size)}
        if slot == 'clear' and name not in ('binding','ruin_gate','lantern'):
            turns[name] = []
            for _, dx, dy in headings:
                page.evaluate('''async ([id,x,y])=>{
                  HonroApp.engine.unit(id).tvHeading=HonroTopview.projection.inverse(x,y);
                  await new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r)));
                }''', [entry['id'],dx,dy])
                shot = Image.open(io.BytesIO(page.screenshot(clip=clip, type='png'))).convert('RGB')
                shot.thumbnail((108,94),Image.Resampling.LANCZOS)
                turns[name].append(shot)

    finally:
        if original:
            page.evaluate("([id,pose])=>Object.assign(HonroApp.engine.unit(id),pose)", [entry['id'],original])

with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.environ.get('CHROMIUM','/usr/bin/chromium'), args=['--no-sandbox','--disable-dev-shm-usage'])
    for chapter in range(1,11):
        page = browser.new_page(viewport={'width':1280,'height':800}, reduced_motion='reduce')
        page.on('pageerror',lambda e:errors.append(str(e)))
        page.goto(args.base,wait_until='domcontentloaded')
        page.wait_for_function('!!window.HonroApp?.profile')
        page.evaluate("""async n=>{const a=HonroApp;await HonroCampaignLoader.ensureStage(n);for(let i=1;i<n;i++)a.profile.cleared[i]={visits:1};a.launch(n)}""",chapter)
        ready = """n=>{const a=HonroApp;if(a.dialogue){HonroStoryStaging.skipMotion?.(a);HonroStory.finish(a,false);}return a.engine?.b?.honroStage===n&&a.canInput()&&!HonroStory.turnPaused(a)}"""
        page.wait_for_function(ready,arg=chapter)
        if chapter == 1:
            page.evaluate("()=>HonroStory.start(HonroApp,HonroStoryContent.eventLines(HonroApp,{id:'witness'}))")
            page.wait_for_function(ready,arg=chapter)
            page.wait_for_function("HonroApp.engine.b.units.some(u=>u.id==='npc-woodcutter')")
        page.wait_for_function("!document.querySelector('#turn-banner:not([hidden]),#equipment-acquired:not([hidden])')")
        data = page.evaluate("""async ()=>{
          const {actorKind,actorBody}=await import(new URL('topview/src/body.mjs',document.baseURI));
          const {fieldTextures}=await import(new URL('topview/src/field-textures.mjs',document.baseURI));
          const m=HonroTopview.space.map,b=HonroApp.engine.b;
          const props=m.objects.map(o=>({kind:o.asset,id:o.id,x:o.x*m.cell,y:o.y*m.cell,w:o.width,h:o.height,ax:o.anchor[0],ay:o.anchor[1]}));
          const actors=b.units.filter(u=>!u.dead&&u.hp>0&&!u.eaterCapturedBy).map(u=>{const d=actorBody(u);return {id:u.id,kind:actorKind(u),x:u.x,y:u.y-u.h/2,w:d.size*1.85,h:d.size+d.lift+13,ay:.91}});
          for(const q of props){
            const px=q.x*m.tileWidth/m.cell,py=q.y*m.tileHeight/m.cell;
            const cover=[...props.filter(z=>z!==q),...actors].map(o=>{
              const x=o.x*m.tileWidth/m.cell,y=o.y*m.tileHeight/m.cell;
              return {front:y>=py-2,l:x-(o.ax??.5)*o.w,r:x+(1-(o.ax??.5))*o.w,t:y-o.ay*o.h,b:y+(1-o.ay)*o.h};
            });
            let visible=0;
            for(const u of [.26,.45,.6,.75])for(const v of [.27,.47,.66,.82]){
              const x=px+(u-q.ax)*q.w,y=py+(v-q.ay)*q.h;
              if(x>=0&&y>=0&&x<m.width*m.tileWidth&&y<m.height*m.tileHeight&&!cover.some(o=>o.front&&x>o.l&&x<o.r&&y>o.t&&y<o.b))visible++;
            }
            q.visibility=visible/16;
          }
          return {props,actors,textures:[...fieldTextures(m,b.honroStage).keys()],revision:m.meta.revision};
        }""")
        for entry in sorted(data['props'],key=lambda q:(-q['visibility'],q['x']<300 or q['y']<550,q['id'])):
            photograph(page,chapter,'prop',entry)
        for entry in data['actors']:
            photograph(page,chapter,'actor',entry)
            photograph(page,chapter,'clear',entry)
        stages[chapter] = {'revision':data['revision'],'actors':sorted({o['kind'] for o in data['actors']}),'props':sorted({o['kind'] for o in data['props']}),'textures':data['textures']}
        page.close()
    browser.close()

for slot,items in frames.items():
    cols,tw,th=5,200,167
    board=Image.new('RGB',(cols*tw,((len(items)+cols-1)//cols)*th),'#263029')
    draw=ImageDraw.Draw(board)
    for i,(name,img) in enumerate(sorted(items.items())):
        img.thumbnail((tw-4,th-23),Image.Resampling.LANCZOS)
        x,y=i%cols*tw,i//cols*th
        board.paste(img,(x+(tw-img.width)//2,y+(th-23-img.height)//2))
        draw.text((x+4,y+th-19),f'{seen[slot][name]["stage"]:02}   {name}',fill='#eee5c7')
    board.save(args.out/(slot+'-field.webp'),quality=86,method=5)
ordered=sorted(turns)
for offset in range(0,len(ordered),10):
    names=ordered[offset:offset+10]
    tw,th=110,96
    board=Image.new('RGB',(148+8*tw,23+th*len(names)),'#263029')
    draw=ImageDraw.Draw(board)
    for j,(h,_,_) in enumerate(headings):
        draw.text((148+j*tw+tw//2,5),h,fill='#eee5c7')
    for i,k in enumerate(names):
        draw.text((3,23+i*th+th//2),k,fill='#eee5c7')
        for j,img in enumerate(turns[k]):
            board.paste(img,(148+j*tw+(tw-img.width)//2,23+i*th+(th-img.height)//2))
    board.save(args.out/f'field-turns-{offset//10+1}.webp',quality=86,method=5)
(args.out/'inventory.json').write_text(json.dumps({'description':'Isolated native chapter access. Original field and open-ground cast views. Woodcutter revealed by the witness story.','stages':stages,'photographed':seen,'errors':errors},ensure_ascii=False,indent=2)+'\n')
assert not errors,errors
print(len(seen['prop']),'placed art kinds;',len(seen['actor']),'native actors;',len(seen['clear']),'on clear ground')
