"""DAViD (MIT, local onnx) normals of the four photos, three square tiles per view, merged in the 768x1152 frame -> nrm_<key>.npz (same recipe as work/fit/refine.py)"""
import numpy as np,cv2,onnxruntime as ort,sys
so=ort.SessionOptions();so.intra_op_num_threads=2;so.inter_op_num_threads=1;so.enable_cpu_mem_arena=False;S=ort.InferenceSession('/home/user/human/dl/david/normal_l.onnx',so,providers=['CPUExecutionProvider']);nm=S.get_inputs()[0]
def run(im):
    x=cv2.resize(im,(512,512),interpolation=cv2.INTER_AREA if im.shape[0]>512 else cv2.INTER_CUBIC).astype(np.float32)/255;n=np.asarray(S.run(None,{nm.name:np.clip(x,0,1).transpose(2,0,1)[None]})[0]).reshape(3,512,512).transpose(1,2,0);return n/(np.linalg.norm(n,axis=-1,keepdims=True)+1e-8)*np.array([1,-1,-1],np.float32)
D=np.load('/home/user/human/work/fit/m_F.npz')
for i,k in enumerate([str(q) for q in D['keys']]):
    im=cv2.imread(f'/home/user/human/work/fit/{k}.png');H,W=im.shape[:2];lm=D['lm'][i][:663];x0,y0=lm.min(0);x1,y1=lm.max(0);h=y1-y0;NT=np.zeros((H,W,3),np.float32);NW=np.zeros((H,W),np.float32)
    for j,(cx,cy,s) in enumerate([((x0+x1)/2,(y0+y1)/2-.02*h,1.45*h),((x0+x1)/2,y0+.30*h,.80*h),((x0+x1)/2,y0+.72*h,.75*h)]):
        s=int(s);x,y=int(cx-s/2),int(cy-s/2);big=cv2.copyMakeBorder(im,s,s,s,s,cv2.BORDER_REPLICATE);n=cv2.resize(run(big[y+s:y+2*s,x+s:x+2*s]),(s,s),interpolation=cv2.INTER_CUBIC);g=np.linspace(-1,1,s);w=np.clip((1-np.abs(g))/.22,0,1);w=np.outer(w,w)*(1 if j==0 else 3.)
        X0,Y0,X1,Y1=max(x,0),max(y,0),min(x+s,W),min(y+s,H);a=(slice(Y0,Y1),slice(X0,X1));b=(slice(Y0-y,Y1-y),slice(X0-x,X1-x));NT[a]+=n[b]*w[b][...,None];NW[a]+=w[b]
    NT/=np.linalg.norm(NT,axis=-1,keepdims=True)+1e-9;np.savez_compressed(f'nrm_{k}.npz',n=NT.astype(np.float16),w=NW.astype(np.float16));print(k,flush=True)
