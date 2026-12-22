import sys;sys.path.insert(0,'/home/user/human/src');from nrm import run
import numpy as np
def to_cam(n):
    """model output (B,G,R order as written) -> camera frame x right, y down, z forward (surface faces -z)"""
    return n*np.array([1,-1,-1],np.float32)
