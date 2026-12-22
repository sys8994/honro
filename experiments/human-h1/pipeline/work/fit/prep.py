"""pad photos to 2:3 (768x1152) and register them. prep.py name=path ..."""
import sys,json,os,cv2
E='extra.json';d=json.load(open(E)) if os.path.exists(E) else {}
for a in sys.argv[1:]:
    k,p=a.split('=');im=cv2.imread(p);h,w=im.shape[:2];s=768/w;im=cv2.resize(im,(768,round(h*s)),interpolation=cv2.INTER_AREA if s<1 else cv2.INTER_CUBIC);h=im.shape[0];t=(1152-h)//2;im=cv2.copyMakeBorder(im,t,1152-h-t,0,0,cv2.BORDER_REPLICATE);q=os.path.abspath(k+'.png');cv2.imwrite(q,im);d[k]=q
json.dump(d,open(E,'w'));print(d)
