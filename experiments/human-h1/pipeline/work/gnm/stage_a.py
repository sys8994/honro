"""Stage A: detector box + dense landmarks + GMR for each art image -> obs_<preset>.npz
usage: stage_a.py <edge_xxs|vit_large> [gmr]"""
import os,sys,time
os.environ['GNM_CACHE_DIR']='/home/user/human/dl/gnm/cache'; os.environ.setdefault('TF_CPP_MIN_LOG_LEVEL','3')
sys.path.insert(0,'/home/user/human/work/gnm')
import numpy as np, images
from gnm.prediction.models import catalog
from gnm.prediction.predictors import landmarks, gmr
from gnm.prediction.predictors.core import camera
from gnm.prediction.predictors.detectors import iterative_detector
from gnm.shape import gnm_numpy as gn
K=dict(version=gn.GNMMajorVersion.V4,variant=gn.GNMVariant.HEAD)
preset=sys.argv[1]; t=time.time()
lm=landmarks.LandmarkModel.from_remote(**K,preset=catalog.LandmarkModelPreset(preset))
det=iterative_detector.IterativeDetector(model=lm); out={}
for k in images.SETS:
    im=images.load(k); box=det.predict_from_image(im)[0]
    roi=lm.roi_from_box(box); p=lm.predict_from_image(im,roi=roi)
    out[k+'/lm']=p.image_coordinates[0]; out[k+'/sig']=p.image_sigmas[0]
    out[k+'/box']=np.array([box.left,box.top,box.right,box.bottom]) if hasattr(box,'left') else np.array(str(box))
    print(k,im.shape,str(box)[:160],'sigma med',np.median(p.image_sigmas[0]).round(2),round(time.time()-t,1),flush=True)
if len(sys.argv)>2:
    boxes={k:(det.predict_from_image(images.load(k))[0]) for k in images.SETS} if False else None
np.savez(f'obs_{preset}.npz',**out)
