import json,subprocess,sys,os
F='/usr/share/fonts/truetype/wqy/wqy-zenhei.ttc'
import os as _o
B,N=_o.environ.get('TREES','base,new').split(',')
T=dict(S07H='연참 · 인간형',O16A='만혼귀결 · 공중에서 끝남',O16AE='만혼귀결 · 반향령',M12I='사면파',S07='연참',O16E='만혼귀결 · 반향령',M14='동심파',A04='산개사',S13='파진연격',S04='비연참',O13T='매혼령 · 차례 끝',M07E='진목 · 적 차례',S02F='결사일섬 · 추락')
def clip(tree,c,label,out):
    d=f'rec/{tree}';m=json.load(open(f'{d}/{c}.cut'))
    vf=f"drawtext=fontfile={F}:text='{label}':x=28:y=24:fontsize=30:fontcolor=white:box=1:boxcolor=black@0.45:boxborderw=10,tpad=stop_mode=clone:stop_duration=0.4,format=yuv420p"
    L=m['len']+.4
    subprocess.run(['ffmpeg','-y','-v','error','-framerate',str(m['fps']),'-i',f'{d}/{c}/%04d.jpg','-ss',f"{m['at']:.4f}",'-t',f'{L:.3f}','-f','s16le','-ar','44100','-ac','2','-i',f"{d}/{m['pcm']}",'-vf',vf,'-af','apad','-t',f'{L:.3f}','-c:v','libx264','-crf','21','-preset','medium','-c:a','aac','-b:a','160k','-ar','44100',out],check=True)
    return L
os.makedirs('mp4',exist_ok=True)
LF='mp4/len.json';D=json.load(open(LF)) if os.path.exists(LF) else {}
for c in sys.argv[1:]:
    D[c]=round(clip(B,c,f'{T[c]}  이전','mp4/.a.mp4'),2);clip(N,c,f'{T[c]}  지금','mp4/.b.mp4')
    open('mp4/.l','w').write("file '.a.mp4'\nfile '.b.mp4'\n")
    subprocess.run(['ffmpeg','-y','-v','error','-f','concat','-safe','0','-i','mp4/.l','-c','copy','-movflags','+faststart',f'mp4/{c}.mp4'],check=True)
    print(c,os.path.getsize(f'mp4/{c}.mp4')//1024,'KB')
    n=json.load(open(f'rec/{N}/{c}.cut'));k=int(n['len']*n['fps']*.45);subprocess.run(['ffmpeg','-y','-v','error','-i',f'rec/{N}/{c}/{k:04d}.jpg','-q:v','3',f'mp4/{c}.jpg'],check=True)
json.dump(D,open(LF,'w'))
