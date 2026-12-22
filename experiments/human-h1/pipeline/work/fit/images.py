"""Art inputs (read only). Alpha is flattened on mid grey."""
import numpy as np
from PIL import Image
P='/home/user/honro-human/art/portraits/approved-v1/seoro.png'
V='/home/user/honro-human/shared/assets/portraits/variants-v2-20261024/seoro-%s.webp'
SETS={'portrait':P,**{k:V%k for k in ('action-aim','action-lower-bow','emotion-relief','emotion-resolve','emotion-sorrow')}}
def load(k):
    im=Image.open(SETS[k])
    if im.mode in('RGBA','LA','P'):
        im=im.convert('RGBA'); bg=Image.new('RGBA',im.size,(96,96,96,255)); im=Image.alpha_composite(bg,im)
    return np.asarray(im.convert('RGB'))

import json,os
E_='/home/user/human/work/fit/extra.json'
if os.path.exists(E_): SETS.update(json.load(open(E_)))
