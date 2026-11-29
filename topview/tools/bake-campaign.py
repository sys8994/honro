"""Bake visible terrain tiles directly in Chromium with the production texture and prop pipeline."""
import argparse,base64,io,json,threading,sys
from functools import partial
from http.server import SimpleHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from PIL import Image,ImageEnhance
from playwright.sync_api import sync_playwright
ROOT=Path(__file__).resolve().parents[2];TV=ROOT/'topview'
sys.path.insert(0,str(TV/'authoring'))
from bake_contract import compile_source, encode, recipe, tile_files, fingerprint
from terrain import SOURCE
class Quiet(SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
parser=argparse.ArgumentParser();parser.add_argument('chapters',nargs='*',default=sorted(p.stem for p in SOURCE.glob('*.tmj')));args=parser.parse_args()
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Quiet,directory=ROOT));threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--disable-dev-shm-usage'])
    for chapter in args.chapters:
        key=chapter
        if chapter.isdecimal():
            key='yeonmok' if int(chapter)==1 else f'act1-{int(chapter):02}'
        if not (SOURCE/(key+'.tmj')).is_file():raise ValueError(f'{key}: migrate the frozen map through Tiled before baking')
        out=TV/'assets/terrain'/key;out.mkdir(exist_ok=True);m=json.loads((TV/f'data/{key}.json').read_text());w,h=m['width']*m['tileWidth'],m['height']*m['tileHeight'];d=1.5;tile=512
        if m.get('relief'):
            source=TV/'editable/terrain'/(key+'.tmj')
            if not source.is_file() or encode(compile_source(source))!=(TV/f'data/{key}.json').read_bytes():raise ValueError(f'{key}: compile the Tiled source before baking')
        page=browser.new_page();page.goto(f'http://127.0.0.1:{server.server_port}/topview/data/')
        page.evaluate("""async ([key,d])=>{
          const root=new URL('../',location.href),mod=name=>import(new URL('src/'+name,root));
          async function bitmap(file){const im=new Image();im.src=new URL(file,root);await im.decode();return im;}
          const source=await bitmap('assets/source/isometric-pass-surfaces.png'),pics=new Map();
          for(const [id,x,y] of [['grass',0,0],['path',1,0],['gravel',1,1]]){
            const c=document.createElement('canvas');c.width=source.width/2-10;c.height=source.height/2-10;
            c.getContext('2d').drawImage(source,x*source.width/2+5,y*source.height/2+5,c.width,c.height,0,0,c.width,c.height);pics.set(id,c);
          }
          for(const id of ['dirt','rock'])pics.set(id,await bitmap('assets/terrain/'+id+'_texture.png'));
          pics.set('valley-depth',await bitmap('assets/source/act1/valley-depth.webp'));
          const m=await (await fetch(new URL('data/'+key+'.json',root))).json();
          if(m.relief||m.highRidges?.length)pics.set('granite-ridge',await bitmap('assets/source/act1/granite-ridge.webp'));
          if(m.headwater){
            for(const id of ['bedrock','washstones'])pics.set(id,await bitmap('assets/props/'+id+'.png'));
            pics.set('mountain-water',await bitmap('assets/terrain/yeonmok/current.webp'));
          }
          if(m.decks?.length){
            pics.set('deck-grain',await bitmap('assets/terrain/deck-grain.webp'));
            pics.set('broken_sill',await bitmap('assets/props/broken_sill.png'));
          }
          await Promise.all([...new Set(m.objects.map(o=>o.asset))].map(async id=>pics.set(id,await bitmap('assets/props/'+id+'.png'))));
          const {buildGround,bakePropShadows}=await mod('ground.mjs'),{paintRelief}=await mod('relief.mjs'),{groundProjection}=await mod('space.mjs');
          const ground=buildGround(m,k=>pics.get(k),d);paintRelief(ground,m,pics,d);
          bakePropShadows(ground,m.objects.map(o=>({...o,x:o.x*m.cell,y:o.y*m.cell})),pics,groundProjection(m.cell,m.tileWidth,m.tileHeight),d);
          window.baked=ground;
          if(m.relief){
            const out=document.createElement('canvas');out.width=m.width*m.tileWidth;out.height=m.height*m.tileHeight;
            const g=out.getContext('2d'),water=await bitmap('assets/terrain/yeonmok/current.webp');
            g.fillStyle=g.createPattern(water,'repeat');g.fillRect(0,0,out.width,out.height);
            const {riverPath}=await mod('ground.mjs');
            for(const rings of m.relief.void){
              const xs=rings[0].map(p=>p[0]),ys=rings[0].map(p=>p[1]),margin=55;
              const x=Math.min(...xs)-margin,y=Math.min(...ys)-margin;
              const w=Math.max(...xs)+margin-x,h=Math.max(...ys)+margin-y,image=pics.get('valley-depth');
              const scale=Math.max(w/image.width,h/image.height);
              g.save();g.clip(riverPath([rings]),'evenodd');g.filter='saturate(.84) brightness(.77)';
              g.drawImage(image,x+(w-image.width*scale)/2,y+(h-image.height*scale)/2,image.width*scale,image.height*scale);g.restore();
            }
            g.drawImage(ground,0,0,out.width,out.height);
            for(const o of [...m.objects].sort((a,b)=>a.y-b.y))g.drawImage(pics.get(o.asset),o.x*m.tileWidth-o.width*o.anchor[0],o.y*m.tileHeight-o.height*o.anchor[1],o.width,o.height);
            window.editorPreview=out;
          }
        }""",[key,d])
        def output(file,x,y,width,height,pw,ph,q):
            img=page.evaluate("""([x,y,w,h,pw,ph,q])=>{const c=document.createElement('canvas');c.width=pw;c.height=ph;const g=c.getContext('2d');g.imageSmoothingQuality='high';g.drawImage(baked,x,y,w,h,0,0,pw,ph);return c.toDataURL('image/webp',q).split(',')[1]}""",[x,y,width,height,pw,ph,q])
            file.write_bytes(base64.b64decode(img))
        output(out/'preview.webp',0,0,w*d,h*d,w//3,h//3,.83)
        if m.get('relief'):(out/'editor.webp').write_bytes(base64.b64decode(page.evaluate("editorPreview.toDataURL('image/webp',.77).split(',')[1]")))
        for y in range(0,h,tile):
            for x in range(0,w,tile):
                W,H=round(min(tile,w-x)*d),round(min(tile,h-y)*d);output(out/f'bank-{x//tile}-{y//tile}.webp',x*d,y*d,W,H,W,H,.86)
        manifest=dict(revision=m['meta']['revision'],width=w,height=h,density=d,tile=tile,baseSaturation=.88,folder=key)
        if m.get('relief'):manifest.update(visualHash=m['meta']['visualHash'],recipe=recipe(m),pixels=fingerprint(tile_files(out,manifest)))
        (out/'field.json').write_text(json.dumps(manifest)+'\n')
        page.close();print(key,'baked',flush=True)
    browser.close()
server.shutdown()
