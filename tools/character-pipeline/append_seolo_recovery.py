"""Append exactly two animation clips to the optimized Seolo GLB.

The published 32 clips, mesh, skin, nodes, existing accessors, and binary
prefix are retained as exact input data. New animation tracks denormalize
against the published bone names, with shared headers and constant times.
"""

import argparse
from hashlib import sha256
import json
import math
from pathlib import Path
import struct


BASE = 'ac3b418f116d1f13199c3ac35ccc28d51cab57d7bdb6e60f09c7794ae18e2370'
CLIPS = ('Brace','Stagger')
WIDTH = {'SCALAR':1,'VEC3':3,'VEC4':4}
DEFAULT = {'translation':[0.,0.,0.],'rotation':[0.,0.,0.,1.],'scale':[1.,1.,1.]}


def load_glb(path):
    data=path.read_bytes()
    magic,version,total,n_json,kind=struct.unpack_from('<4sIIII',data)
    assert (magic,version,total,kind)==(b'glTF',2,len(data),0x4E4F534A)
    size,kind=struct.unpack_from('<II',data,20+n_json)
    assert kind==0x004E4942 and size==len(data)-28-n_json
    return json.loads(data[20:20+n_json]),data[28+n_json:]


def samples(gltf,blob,index):
    a=gltf['accessors'][index];v=gltf['bufferViews'][a['bufferView']]
    assert v['buffer']==0 and a['componentType']==5126 and not a.get('sparse')
    width=WIDTH[a['type']]; stride=v.get('byteStride',4*width)
    start=v.get('byteOffset',0)+a.get('byteOffset',0)
    return a['type'],[struct.unpack_from('<'+'f'*width,blob,start+i*stride) for i in range(a['count'])]


def new_accessor(gltf, storage, cache, shape, values, time=False):
    width=WIDTH[shape]; data=b''.join(struct.pack('<'+'f'*width,*v) for v in values)
    key=(shape,data,time)
    if key in cache:return cache[key]
    view=len(gltf['bufferViews']);accessor=len(gltf['accessors'])
    gltf['bufferViews'].append({'buffer':0,'byteOffset':len(storage),'byteLength':len(data)})
    storage.extend(data)
    spec={'bufferView':view,'componentType':5126,'count':len(values),'type':shape}
    if time:
        spec.update(min=list(values[0]),max=list(values[-1]))
    gltf['accessors'].append(spec)
    cache[key]=accessor
    return accessor


def equivalent(a,b,rotation=False,tolerance=1e-7):
    if rotation:
        if sum(x*y for x,y in zip(a,b))<0:b=[-v for v in b]
    return max(abs(x-y) for x,y in zip(a,b))<=tolerance


def write_glb(path,gltf,bin):
    chunk=json.dumps(gltf,ensure_ascii=False,separators=(',',':')).encode()
    chunk+=b' '*((-len(chunk))%4);bin+=b'\0'*((-len(bin))%4)
    path.write_bytes(struct.pack('<4sIIII',b'glTF',2,len(chunk)+len(bin)+28,len(chunk),0x4E4F534A)+chunk+struct.pack('<II',len(bin),0x004E4942)+bin)


def append(base,addition,output):
    assert sha256(base.read_bytes()).hexdigest()==BASE
    gltf,blob=load_glb(base);raw_new,new_blob=load_glb(addition)
    assert len(gltf['animations'])==32
    assert set(a['name'] for a in raw_new['animations'])==set(CLIPS)
    storage=bytearray(blob);cache={}; node_by_name={}
    for index,node in enumerate(gltf['nodes']):
        assert node['name'] not in node_by_name,node['name']
        node_by_name[node['name']]=index
    changes=[]
    for name in CLIPS:
        new=next(action for action in raw_new['animations'] if action['name']==name)
        built={'name':name,'channels':[],'samplers':[]}
        sampler_indices={};skipped=0
        for ch in new['channels']:
            target=ch['target'];path=target['path'];source_node=raw_new['nodes'][target['node']]
            destination=node_by_name[source_node['name']]
            delivered=gltf['nodes'][destination]
            sampler=new['samplers'][ch['sampler']]
            kind,times=samples(raw_new,new_blob,sampler['input']);assert kind=='SCALAR'
            shape,rows=samples(raw_new,new_blob,sampler['output'])
            interpolation=sampler.get('interpolation','LINEAR');assert interpolation in ('LINEAR','STEP')
            assert len(times)==len(rows) and all(math.isfinite(v) for sample in rows for v in sample)
            rotation=path=='rotation'
            normal=delivered.get(path,DEFAULT[path])
            if all(equivalent(row,normal,rotation,1e-6) for row in rows):
                skipped+=1;continue
            if all(equivalent(row,rows[0],rotation) for row in rows):
                times=[times[0],times[-1]];rows=[rows[0],rows[0]]
                interpolation='LINEAR'
            a=new_accessor(gltf,storage,cache,'SCALAR',times,time=True)
            b=new_accessor(gltf,storage,cache,shape,rows)
            pair=(a,b,interpolation)
            if pair not in sampler_indices:
                sampler_indices[pair]=len(built['samplers'])
                built['samplers'].append({'input':a,'output':b,'interpolation':interpolation})
            built['channels'].append({'sampler':sampler_indices[pair],'target':{'node':destination,'path':path}})
        gltf['animations'].append(built)
        changes.append((name,len(built['channels']),len(built['samplers']),skipped))
    gltf['buffers'][0]['byteLength']=len(storage)
    write_glb(output,gltf,storage)
    result,new_bin=load_glb(output);prior,_=load_glb(base)
    for key in ('animations','accessors','bufferViews'):
        assert result[key][:len(prior[key])]==prior[key],key
    for key in ('nodes','skins','meshes','materials'):
        assert result[key]==prior[key],key
    assert new_bin[:len(blob)]==blob
    print({'added':changes,'published_clips':32,'new_bytes':output.stat().st_size-base.stat().st_size,'output_sha256':sha256(output.read_bytes()).hexdigest()})


if __name__=='__main__':
    cli=argparse.ArgumentParser(description=__doc__)
    for arg in ('base','animation_export','output'):cli.add_argument(arg,type=Path)
    args=cli.parse_args()
    append(args.base,args.animation_export,args.output)
