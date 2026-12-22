import sys
from PIL import Image
out,cols,w,*fs=sys.argv[1:];cols=int(cols);w=int(w)
ims=[]
for f in fs:
    i=Image.open(f).convert('RGB');ims.append(i.resize((w,round(i.height*w/i.width)),3))
rows=[ims[i:i+cols] for i in range(0,len(ims),cols)];H=[max(i.height for i in r) for r in rows]
o=Image.new('RGB',(cols*w,sum(H)),(20,20,20));y=0
for r,h in zip(rows,H):
    for k,i in enumerate(r): o.paste(i,(k*w,y))
    y+=h
o.save(out,quality=92)
