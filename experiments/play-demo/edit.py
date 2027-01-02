# 편집. python3 edit.py TAKES AUD OUT.mp4 [--draft]   자막과 마지막 화면도 여기서 그린다.
import sys,subprocess,os,json
from PIL import Image,ImageDraw,ImageFont,ImageFilter
T,A,OUT=sys.argv[1:4];DRAFT='--draft' in sys.argv;FPS=30;W,H=(960,540) if DRAFT else (1920,1080)
ROOT=os.path.abspath(os.path.join(os.path.dirname(__file__),'../..'));TMP=os.path.join(os.path.dirname(os.path.abspath(OUT)),'tmp');os.makedirs(TMP,exist_ok=True)
exec(open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'edl.py')).read())
sh=lambda *a:subprocess.run(a,check=True)
dur=lambda p:float(subprocess.run(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',p],capture_output=True,text=True).stdout or 0)
E=[dict(zip(('at','src','inn','o'),(*c,{})[:4] if len(c)<4 else c)) for c in CUTS]
for i,c in enumerate(E):c['end']=E[i+1]['at'] if i+1<len(E) else END;c['n']=round(c['end']*FPS)-round(c['at']*FPS)
inp=[];flt=[];au=[]
for i,c in enumerate(E):
    o=c['o'];sp=o.get('speed',1);need=c['n']/FPS*sp
    if c['src']=='black':inp+=['-f','lavfi','-t',str(c['n']/FPS),'-i',f'color=black:s={W}x{H}:r={FPS}'];flt.append(f'[{i}:v]format=yuv420p,setsar=1[v{i}]');continue
    p=f"{T}/{c['src']}.mp4";off=WIN.get(c['src'],0);s=c['inn']-off;have=dur(p)
    if s<-.01 or s+need>have+.04:print('!! 길이',c['src'],'in',c['inn'],'need',round(need,2),'have',off,round(off+have,2))
    inp+=['-ss',f'{max(0,s):.3f}','-t',f'{need+.2:.3f}','-i',p]
    z=o.get('zoom');zf=''
    if z:k,x,y=z;zf=f'crop=iw/{k}:ih/{k}:(iw-iw/{k})*{x}:(ih-ih/{k})*{y},'
    flt.append(f"[{i}:v]{zf}setpts=(PTS-STARTPTS)/{sp},fps={FPS},scale={W}:{H}:flags=lanczos,setsar=1,tpad=stop_mode=clone:stop_duration=2,trim=end_frame={c['n']},setpts=PTS-STARTPTS"+(f",eq={o['eq']}" if 'eq' in o else '')+(f",fade=t=in:d={o['fin']}" if 'fin' in o else '')+(f",fade=t=out:st={c['n']/FPS-o['fout']}:d={o['fout']}" if 'fout' in o else '')+f",format=yuv420p[v{i}]")
# 소리: 테이크마다 게임이 낸 소리를 그대로 놓는다
n=len(E);ain=[];af=[]
def snd(src,inn,at,d,g=1,fi=.03,fo=.08):
    p=f"{A}/{src}.wav";off=0
    if not os.path.exists(p):p=f"{T}/{src}.wav";off=WIN.get(src,0)
    if not os.path.exists(p):print('!! 소리 없음',src);return
    k=len(ain);s=inn-off;ain.append(['-ss',f'{max(0,s):.3f}','-t',f'{d:.3f}','-i',p]);af.append(f"[{k}:a]aresample=48000,volume={g},afade=t=in:d={fi},afade=t=out:st={max(0,d-fo):.3f}:d={fo},adelay={round(at*1000)}:all=1[a{k}]")
for c in E:
    if c['src']!='black' and not c['o'].get('mute') and not c['o'].get('speed'):snd(c['src'],c['inn'],c['at'],c['end']-c['at']+c['o'].get('ring',.25),c['o'].get('gain',1),fo=c['o'].get('ring',.25))
for s in EXTRA:snd(*s)
k=len(ain);ain.append(['-ss',str(MUSIC[1]),'-i',f'{ROOT}/assets/bgm/{MUSIC[0]}'])
env='+'.join(f'between(t,{a},{b})*({g0}+({g1}-{g0})*(t-{a})/({b}-{a}))' for a,b,g0,g1 in MUSIC_ENV)
af.append(f"[{k}:a]aresample=48000,adelay={round(MUSIC[2]*1000)}:all=1,volume='{env}':eval=frame[a{k}]")
sh('ffmpeg','-v','error','-y',*sum(ain,[]),'-filter_complex',';'.join(af)+';'+''.join(f'[a{i}]' for i in range(k))+f'amix=inputs={k}:normalize=0,volume=1.0,apad,atrim=end={END},asplit[fx][sc];[sc]highpass=f=60,volume=2[sc2];[a{k}][sc2]sidechaincompress=threshold=.12:ratio=3:attack=8:release=260[m];[fx][m]amix=inputs=2:normalize=0,apad,atrim=end={END}[o]','-map','[o]','-c:a','pcm_f32le',f'{TMP}/mix.wav')
r=subprocess.run(['ffmpeg','-i',f'{TMP}/mix.wav','-af','loudnorm=I=-14:TP=-1.5:LRA=14:print_format=json','-f','null','-'],capture_output=True,text=True).stderr;m=json.loads(r[r.rindex('{'):]);g=-14-float(m['input_i']);print('원음',m['input_i'],'LUFS 최고',m['input_tp'])
sh('ffmpeg','-v','error','-y','-i',f'{TMP}/mix.wav','-af',f'volume={g}dB,aresample=192000,alimiter=limit=.84:attack=2:release=60:level=0,aresample=48000','-c:a','pcm_s24le',f'{TMP}/mix2.wav')
# 자막
from fontTools.ttLib import TTFont
FN=[(p,set(TTFont(p).getBestCmap())) for p in FONTS];FC={}
def F(ch,z):
    p=next((p for p,c in FN if ord(ch) in c),FN[0][0]);k=(p,z)
    if k not in FC:FC[k]=ImageFont.truetype(p,round(z*W/1920));FC[k].set_variation_by_axes([WEIGHT])
    return FC[k]
idx=n
for j,t in enumerate(TEXT):
    im=Image.new('RGBA',(W,H),(0,0,0,0));sd=Image.new('RGBA',(W,H),(0,0,0,0));d=ImageDraw.Draw(im);q=ImageDraw.Draw(sd)
    for (txt,x,y,z,anchor,sp) in t['lines']:
        tr=sp*W/1920;ws=[F(ch,z).getlength(ch) for ch in txt];tw=sum(ws)+tr*(len(txt)-1);X=x*W-(tw/2 if anchor=='m' else 0)
        for ch,w in zip(txt,ws):
            q.text((X,y*H),ch,font=F(ch,z),fill=(0,0,0,230),anchor='ls',stroke_width=round(3*W/1920),stroke_fill=(0,0,0,200));d.text((X,y*H),ch,font=F(ch,z),fill=(240,232,214,255),anchor='ls');X+=w+tr
    o=Image.alpha_composite(sd.filter(ImageFilter.GaussianBlur(7*W/1920)),im)
    if 'image' in t:L=Image.open(t['image'][0]).convert('RGBA');w,x,y=t['image'][1:];L=L.crop(L.getbbox());L=L.resize((round(w*W),round(w*W*L.height/L.width)),Image.LANCZOS);o.alpha_composite(L,(round(x*W-L.width/2),round(y*H-L.height/2)))
    o.save(f'{TMP}/t{j}.png');a,b=t['at'];D=b-a;fi,fo=t.get('fade',(.18,.25));inp+=['-loop','1','-framerate',str(FPS),'-t',f'{D:.3f}','-i',f'{TMP}/t{j}.png']
    flt.append(f'[{idx}:v]format=rgba,fade=t=in:d={fi}:alpha=1,fade=t=out:st={D-fo:.3f}:d={fo}:alpha=1,setpts=PTS+{a}/TB[x{j}]');idx+=1
g=''.join(f'[v{i}]' for i in range(n))+f'concat=n={n}:v=1:a=0[c0]'
for j,t in enumerate(TEXT):g+=f";[c{j}][x{j}]overlay=0:0:enable='between(t,{t['at'][0]},{t['at'][1]})':eof_action=pass[c{j+1}]"
q=['-preset','veryfast','-crf','24'] if DRAFT else ['-preset','slow','-crf','15','-tune','film']
sh('ffmpeg','-v','error','-y',*inp,'-i',f'{TMP}/mix2.wav','-filter_complex',';'.join(flt)+';'+g,'-map',f'[c{len(TEXT)}]','-map',f'{idx}:a','-r',str(FPS),'-t',str(END),'-c:v','libx264',*q,'-pix_fmt','yuv420p','-colorspace','bt709','-color_primaries','bt709','-color_trc','bt709','-c:a','aac','-b:a','320k','-movflags','+faststart',OUT)
print('완성',OUT,dur(OUT))
