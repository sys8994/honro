"""overlay of a refined shape (keeps the per view expression and pose of the fit): ovr.py fit.npz refined.npz out.jpg [keys]"""
import sys;sys.path.insert(0,'/home/user/human/work/ict');import numpy as np,cv2,fit as X,ovl
r=dict(np.load(sys.argv[1]));V=np.load(sys.argv[2])['verts'];o=ovl.panels(r,V=lambda i:V+np.tensordot(r['expression'][i],X.X,1),keys=sys.argv[4].split(',') if len(sys.argv)>4 else None);cv2.imwrite(sys.argv[3],np.vstack(o)[...,::-1],[1,93])
for i,k in enumerate(r['keys']):
    vp=X.posed(r,i,V+np.tensordot(r['expression'][i],X.X,1));P=np.einsum('kjc,kj->kc',vp[X.tri],np.where(X.bc.sum(1,keepdims=True)<.5,1/3,X.bc));p=float(r['focal'])*P[:,:2]/P[:,2:]+r['pp'];e=np.linalg.norm(p-r['lm'][i],axis=1);w=r['weight'];z=P[:,2]/float(r['focal'])*1000;n=np.load('/home/user/human/work/ict/near68.npy')[17:];print(k,'core %.2f px %.2f mm | all %.2f px | inner-51 %.2f px %.2f mm'%(e[w>.99].mean(),(e*z)[w>.99].mean(),e[w>0].mean(),e[n].mean(),(e*z)[n].mean()))
