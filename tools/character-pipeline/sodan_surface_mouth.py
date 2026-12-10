"""Local, topology-preserving R6 perioral repair for the 2026-12-11 user preset.

Works on the unparameterized R6 source. Keep UVs, tangents/materials, skinning,
indices, and every other primitive byte-identical. X/Y mouth position and the
central vermilion and closed-mouth line are pinned; only skin depth around that protected core
is relaxed. Apply the user's original F03 parameters after this repair.
"""
from __future__ import annotations
import json, struct, argparse
from pathlib import Path
import numpy as np


def smooth(x, a, b):
    t=np.clip((x-a)/(b-a),0,1)
    return t*t*(3-2*t)


def accessor(document, binary, index):
    a=document['accessors'][index]; view=document['bufferViews'][a['bufferView']]
    typ={5126:'<f4',5123:'<u2',5125:'<u4',5121:'u1'}[a['componentType']]
    axes={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4}[a['type']]
    itemsize=np.dtype(typ).itemsize
    return np.ndarray((a['count'],axes),dtype=typ,buffer=binary,
        offset=view.get('byteOffset',0)+a.get('byteOffset',0),
        strides=(view.get('byteStride',itemsize*axes),itemsize))


def apply_mouth_fix(document, binary):
    """Mutate POSITION/NORMAL of face primitive 4/2 only; return diagnostics."""
    primitive=document['meshes'][4]['primitives'][2]
    positions=accessor(document,binary,primitive['attributes']['POSITION'])
    normals=accessor(document,binary,primitive['attributes']['NORMAL'])
    indices=accessor(document,binary,primitive['indices']).reshape(-1,3)
    original=positions.copy().astype(np.float64)
    orig_normal=normals.copy().astype(np.float64)
    # UV islands duplicate vertices: use a virtual weld for fitting/normal
    # accumulation while preserving the actual GLB vertex/index arrays.
    _, representative, inverse=np.unique(np.round(original,7),axis=0,return_index=True,return_inverse=True)
    points=original[representative]
    x,y,z=points.T
    extent=(1-smooth(abs(x),.026,.038))*smooth(y,1.360,1.367)*(1-smooth(y,1.394,1.400))*smooth(z,.104,.115)
    lip_ellipse=np.sqrt((x/.025)**2+((y-1.3822)/.0090)**2)
    weight=extent*smooth(lip_ellipse,.80,1.15)
    selected=np.flatnonzero(weight>1e-6)
    skin=np.flatnonzero((abs(x)<.05)&(y>1.348)&(y<1.414)&(z>.10))
    target=points.copy()
    # Quadratic local depth fitting removes scan-sized ripples while retaining
    # the low-frequency cheek/chin curvature. It never moves facial landmarks
    # horizontally or vertically, and uses no photograph/error optimizer.
    raw=np.zeros(len(points))
    for i in selected:
        delta=points[skin,:2]-points[i,:2]
        distance=np.linalg.norm(delta,axis=1)
        near=distance<.008
        if sum(near)<9:continue
        dx,dy=(delta[near]/.006).T
        design=np.column_stack((np.ones(len(dx)),dx,dy,dx*dx,dx*dy,dy*dy))
        fitweight=np.exp(-2.4*(distance[near]/.008)**2)
        fit=np.linalg.lstsq(design*fitweight[:,None],points[skin[near],2]*fitweight,rcond=None)[0]
        raw[i]=fit[0]-points[i,2]
    shift=np.clip(raw,-.00085,.00085)*weight*.85
    target[:,2]+=shift
    result=target[inverse]
    # Recompute only this skin patch's shading normals after depth repair.
    # Area-weighted normals are accumulated across virtual UV-island welds.
    triangles=inverse[indices]
    cross=np.cross(target[triangles[:,1]]-target[triangles[:,0]],target[triangles[:,2]]-target[triangles[:,0]])
    geom=np.zeros_like(target)
    for k in range(3):np.add.at(geom,triangles[:,k],cross)
    geom/=np.maximum(np.linalg.norm(geom,axis=1)[:,None],1e-20)
    # One restricted neighbour pass removes abrupt scan-normal changes in the
    # same skin patch. The central vermilion and mouth line stay untouched.
    edges=np.concatenate((triangles[:,[0,1]],triangles[:,[1,2]],triangles[:,[2,0]]))
    edges=np.unique(np.sort(edges,axis=1),axis=0)
    aggregate=np.zeros_like(geom);counts=np.zeros(len(geom))
    for a,b in ((0,1),(1,0)):
        np.add.at(aggregate,edges[:,a],geom[edges[:,b]])
        np.add.at(counts,edges[:,a],1)
    smoothn=.70*geom+.30*aggregate/np.maximum(counts[:,None],1)
    smoothn/=np.maximum(np.linalg.norm(smoothn,axis=1)[:,None],1e-20)
    strength=(weight*.95)[inverse,None]
    newn=orig_normal*(1-strength)+smoothn[inverse]*strength
    newn/=np.maximum(np.linalg.norm(newn,axis=1)[:,None],1e-20)
    changed=weight[inverse]>1e-6
    positions[changed]=result[changed]
    normals[changed]=newn[changed]
    document['accessors'][primitive['attributes']['POSITION']]['min']=positions.min(axis=0).astype(float).tolist()
    document['accessors'][primitive['attributes']['POSITION']]['max']=positions.max(axis=0).astype(float).tolist()
    displacement=np.linalg.norm(positions-original,axis=1)*1000
    before=np.cross(original[indices[:,1]]-original[indices[:,0]],original[indices[:,2]]-original[indices[:,0]])
    after=np.cross(positions[indices[:,1]]-positions[indices[:,0]],positions[indices[:,2]]-positions[indices[:,0]])
    good=np.linalg.norm(before,axis=1)>1e-12
    dot=np.einsum('ij,ij->i',before,after)
    if np.any(dot[good]<=0):raise ValueError('Mouth repair would invert a triangle')
    report = {'changedVertices':int(np.count_nonzero(displacement>1e-6)),
        'affectedNormals':int(np.count_nonzero(changed)),
        'maxDisplacementMm':float(displacement.max()),
        'meanDisplacementMm':float(displacement[changed].mean()),
        'invertedTriangles':int(np.count_nonzero(dot[good]<=0)),
        'minimumTriangleAreaRatio':float(np.min(np.linalg.norm(after[good],axis=1)/np.linalg.norm(before[good],axis=1))),
        'maxHorizontalVerticalDisplacementMm':float(np.max(abs(positions[:,:2]-original[:,:2]))*1000),
        'normalMapChanged':False,'colorTextureChanged':False,
        'centralMouthLinePinned':True,'userParameterChange':False}
    report['outerRingNormals'] = apply_mouth_ring_normal_fix(document, binary)
    return report


def apply_mouth_ring_normal_fix(document, binary):
    """Fair only perioral outer-ring normals exposed by hard runtime lighting.

    No position, topology, material, UV or parameter is changed. This can also
    be called alone on the previously repaired base without repeating its
    positional repair. The closed mouth/lips, nose, cheek crown and jaw edge
    remain outside the mask.
    """
    primitive=document['meshes'][4]['primitives'][2]
    positions=accessor(document,binary,primitive['attributes']['POSITION'])
    normals=accessor(document,binary,primitive['attributes']['NORMAL'])
    position_bytes=positions.tobytes()
    original=normals.copy().astype(np.float64)
    _, representative, inverse=np.unique(np.round(positions,7),axis=0,return_index=True,return_inverse=True)
    points=positions[representative].astype(np.float64)
    welded=np.zeros_like(points); multiplicity=np.zeros(len(points))
    np.add.at(welded,inverse,original);np.add.at(multiplicity,inverse,1)
    welded/=multiplicity[:,None]
    welded/=np.maximum(np.linalg.norm(welded,axis=1)[:,None],1e-20)
    x,y,z=points.T
    weight=(smooth(abs(x),.019,.027)*(1-smooth(abs(x),.048,.060))
        *smooth(y,1.358,1.370)*(1-smooth(y,1.393,1.404))*smooth(z,.085,.105))
    lip_ellipse=np.sqrt((x/.025)**2+((y-1.3822)/.0090)**2)
    weight*=smooth(lip_ellipse,1.0,1.25)
    selected=np.flatnonzero(weight>1e-6)
    neighbourhood={}
    for i in selected:
        distance=np.linalg.norm(points-points[i],axis=1)
        neighbours=np.flatnonzero(distance<.008)
        # A small spatial kernel follows low-frequency surface orientation.
        # It removes the narrow normal oscillations, not cheek fullness.
        kernel=np.exp(-(distance[neighbours]/.0043)**2)
        neighbourhood[i]=(neighbours,kernel)
    fair=welded.copy()
    for _ in range(3):
        next_fair=fair.copy()
        for i in selected:
            neighbours,kernel=neighbourhood[i]
            average=(fair[neighbours]*kernel[:,None]).sum(axis=0)/kernel.sum()
            average/=max(np.linalg.norm(average),1e-20)
            blend=.70*weight[i]
            next_fair[i]=(1-blend)*fair[i]+blend*average
        next_fair/=np.maximum(np.linalg.norm(next_fair,axis=1)[:,None],1e-20)
        fair=next_fair
    strength=weight[inverse,None]*.90
    result=original*(1-strength)+fair[inverse]*strength
    result/=np.maximum(np.linalg.norm(result,axis=1)[:,None],1e-20)
    affected=weight[inverse]>1e-6
    normals[affected]=result[affected]
    if positions.tobytes()!=position_bytes:
        raise AssertionError('Normal-only mouth ring must preserve positions')
    cosine=np.clip(np.einsum('ij,ij->i',original,result),-1,1)
    angles=np.degrees(np.arccos(cosine))
    return {'changedNormals':int(np.count_nonzero(np.linalg.norm(normals-original,axis=1)>1e-7)),
        'maxNormalRotationDegrees':float(angles[affected].max()),
        'meanNormalRotationDegrees':float(angles[affected].mean()),
        'positionBytesIdentical':True,'passes':3,'kernelRadiusMm':8,
        'closedMouthAndLipNormalsPinned':True}


def load_glb(path):
    data=Path(path).read_bytes();size=struct.unpack_from('<I',data,12)[0]
    return json.loads(data[20:20+size]),bytearray(data[28+size:])


def write_glb(path,document,binary):
    encoded=json.dumps(document,separators=(',',':'),ensure_ascii=False).encode()
    encoded+=b' '*((-len(encoded))%4)
    binary+=b'\0'*((-len(binary))%4)
    out=struct.pack('<III',0x46546c67,2,28+len(encoded)+len(binary))+struct.pack('<II',len(encoded),0x4e4f534a)+encoded+struct.pack('<II',len(binary),0x004e4942)+binary
    Path(path).write_bytes(out)


if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('source');parser.add_argument('output');args=parser.parse_args()
    doc,buffer=load_glb(args.source);report=apply_mouth_fix(doc,buffer);write_glb(args.output,doc,buffer)
    print(json.dumps(report,ensure_ascii=False,indent=2))
