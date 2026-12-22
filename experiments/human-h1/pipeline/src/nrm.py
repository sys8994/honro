"""DAViD (MIT) surface normals for a square crop. nrm.py img out.npz x0 y0 size [img ...] -> n (512,512,3) camera space as the model gives it"""
import sys,numpy as np,cv2,onnxruntime as ort
so=ort.SessionOptions();so.intra_op_num_threads=4;S=ort.InferenceSession('/home/user/human/dl/david/normal_l.onnx',so,providers=['CPUExecutionProvider']);nm=S.get_inputs()[0]
def run(im):
    x=cv2.resize(im,(512,512),interpolation=cv2.INTER_AREA if im.shape[0]>512 else cv2.INTER_CUBIC).astype(np.float32)/255;n=S.run(None,{nm.name:np.clip(x,0,1).transpose(2,0,1)[None]})[0];n=np.asarray(n).reshape(3,512,512).transpose(1,2,0);return n/(np.linalg.norm(n,axis=-1,keepdims=True)+1e-8)
if __name__=='__main__':
    print(nm.name,nm.shape,[o.shape for o in S.get_outputs()]);im=cv2.imread(sys.argv[1]);x,y,s=map(int,sys.argv[3:6]);n=run(im[y:y+s,x:x+s]);np.savez(sys.argv[2],n=n);cv2.imwrite(sys.argv[2][:-4]+'.png',np.hstack([cv2.resize(im[y:y+s,x:x+s],(512,512)),((n*.5+.5)*255).astype(np.uint8)]))
