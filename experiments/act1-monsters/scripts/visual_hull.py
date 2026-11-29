"""Reconstruct a trial solid from the approved topview alpha silhouettes.

This is an optional geometry reference for Blender. The 3D signed-distance
volume is sampled in meters, with the atlas scale/anchor held fixed.
"""
import argparse
import json
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import distance_transform_edt, gaussian_filter, label, map_coordinates
from skimage.measure import marching_cubes

ROOT=Path(__file__).resolve().parents[3]
SIZES={'hound':63,'crow':46,'bat':40,'stag':75,'boar':70,'ghost':60}


def reconstruct(kind):
    size=SIZES[kind]
    step=.022
    low=(-.90,-1.25,-.08)
    shape=(83,116,97)
    coords=np.indices(shape,dtype=np.float32)*step+np.asarray(low,dtype=np.float32)[:,None,None,None]
    x,y,z=coords
    alpha=np.asarray(Image.open(ROOT/f'topview/assets/actors/turns-{kind}.webp').convert('RGBA'))[:,:,3]
    support=[]
    scale=40*192/size
    for i in range(8):
        row=min(i,8-i)
        mask=alpha[row*192:(row+1)*192,:216]>118
        if i>4:
            mask=mask[:,::-1]
        sdf=distance_transform_edt(mask)-distance_transform_edt(~mask)
        angle=i*np.pi/4
        yaw=np.arctan2(2*np.cos(angle)-np.sin(angle),2*np.cos(angle)+np.sin(angle))
        vx=x*np.cos(yaw)-y*np.sin(yaw)
        vz=-x*np.sin(yaw)-y*np.cos(yaw)
        u=(vx-vz)*np.sqrt(.5)
        v=z*np.sqrt(.75)-(vx+vz)*np.sqrt(.125)
        anchorY=186 if kind in {'hound','stag','boar'} else 192
        support.append(map_coordinates(sdf,[anchorY-v*scale,108+u*scale],order=1,cval=-30))
    # One independent facing may disagree at a planted foot or sharp ear.
    scores=np.partition(np.stack(support),1,axis=0)[1]
    signed=gaussian_filter(np.clip(scores,-12,12),.75)
    mask=signed>-.65
    components,n=label(mask)
    counts=np.bincount(components.ravel());counts[0]=0
    keep=components==counts.argmax()
    if not keep.any():
        raise ValueError('The registered atlas has no common solid')
    solid=np.where(keep,np.maximum(signed+.66,.1),-np.maximum(-signed,.10))
    verts,faces,_,_=marching_cubes(solid,0,spacing=(step,)*3,gradient_direction='ascent')
    verts+=np.asarray(low)
    return {'vertices':verts.tolist(),'faces':faces.tolist(),'voxels':int(keep.sum())}


def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('kind',choices=SIZES)
    cli.add_argument('output',type=Path)
    args=cli.parse_args()
    m=reconstruct(args.kind)
    args.output.write_text(json.dumps(m,separators=(',',':'))+'\n')
    print(args.kind,m['voxels'],len(m['vertices']),len(m['faces']))


if __name__=='__main__':
    main()
