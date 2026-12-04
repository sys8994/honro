"""Compare the visible jaw-side boundary in aligned oblique face views."""
from pathlib import Path
from PIL import Image
import numpy as np
import json
import sys

if len(sys.argv)!=3:
    raise SystemExit('usage: seolo_outline_study.py APPROVED_SHEET GATE_S_RENDERS')
folder=Path(sys.argv[2])
source=Image.open(sys.argv[1]).convert('RGB')
source.thumbnail((1300,1300),Image.Resampling.BICUBIC)
ref=np.asarray(source,dtype=float)
# This visible lower-face region has no quiver or loose hair in front.
def art_x(row):
    stripe=ref[row,1030:1090]
    skin=np.flatnonzero((stripe[:,0]>115)&(stripe[:,0]>1.10*stripe[:,1])&(stripe[:,1]>1.08*stripe[:,2]))
    return int(skin[-1])+1030

# Annotated nose and jaw turn on the actual 310 px renders. The source
# view faces left, so its leading boundary is reflected.
landmarks={'A':(151,207,176),'B':(156,212,179),'C':(153,206,175),'D':(155,210,175)}
ys=np.linspace(.13,.94,50)
reference=np.array([art_x(round(177+46*t)) for t in ys])
reference=(reference-art_x(177))/46
result={}
for name,(nose,jaw,mouth) in landmarks.items():
    rgb=np.asarray(Image.open(folder/(name+'-headthree.png')).convert('RGB'),dtype=float)
    def boundary(row):
        stripe=rgb[row,55:220]
        bg=rgb[row,22]
        values=np.flatnonzero(np.linalg.norm(stripe-bg,axis=1)>9)
        return -(int(values[0])+55)
    profile=np.array([boundary(round(nose+(jaw-nose)*t)) for t in ys])
    profile=(profile-boundary(nose))/(jaw-nose)
    error=profile-reference
    # Compare just the visible outer edge in a fixed one-span band; a full
    # head IoU would encode invented occluded hair and jaw boundaries.
    floor=-.85
    iou=np.sum(np.minimum(profile,reference)-floor)/np.sum(np.maximum(profile,reference)-floor)
    pixels=np.mean(abs(error))*(jaw-nose)
    result[name]={'edgeBandIoU':round(float(iou),4),'normalizedBoundaryMean':round(float(pixels*.4/310/1.72),5),
        'lipHeightResidualFraction':round(abs((mouth-nose)/(jaw-nose)-(193-177)/46),4)}
print(json.dumps(result,indent=2))
