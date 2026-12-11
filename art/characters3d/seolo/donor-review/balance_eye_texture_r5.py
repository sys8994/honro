"""Localized eye diffuse symmetrization on actual R5 UVs, no whole-face mirroring."""
import argparse, io, json, struct, hashlib
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import map_coordinates, distance_transform_edt
from tune_seolo_r5 import matrices, project, smooth, sha

def run(source,output):
    src=Path(source).read_bytes();l=struct.unpack_from('<I',src,12)[0];g=json.loads(src[20:20+l]);buf=bytearray(src[28+l:]);old=bytes(buf)
    assert g['asset']['extras']['honroReview'].startswith('Seolo donor R5')
    def acc(i):
        a=g['accessors'][i];v=g['bufferViews'][a['bufferView']];dt=np.dtype({5120:'i1',5121:'u1',5122:'<i2',5123:'<u2',5125:'<u4',5126:'<f4'}[a['componentType']]);c={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']];r=np.ndarray((a['count'],c),dt,buffer=buf,offset=v.get('byteOffset',0)+a.get('byteOffset',0),strides=(v.get('byteStride',dt.itemsize*c),dt.itemsize)).copy();return np.maximum(r.astype(float)/np.iinfo(r.dtype).max,-1.) if a.get('normalized') else r
    skin=g['skins'][0];T=matrices(g)[skin['joints'][0]]@acc(skin['inverseBindMatrices']).reshape(-1,4,4).transpose(0,2,1)[0];p=g['meshes'][2]['primitives'][3];A=p['attributes'];P=acc(A['POSITION'])@T[:3,:3].T+T[:3,3];Q=project(P);UV=acc(A['TEXCOORD_0']).astype(float);F=acc(p['indices']).reshape(-1,3).astype(int)
    mat=g['materials'][p['material']];tidx=mat['pbrMetallicRoughness']['baseColorTexture']['index'];imidx=g['textures'][tidx]['source'];v=g['bufferViews'][g['images'][imidx]['bufferView']];im=Image.open(io.BytesIO(bytes(buf[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']]))).convert('RGB');pix=np.array(im);H,W=pix.shape[:2]
    # High-resolution z-buffer carrying UV coordinates; only the face ROI is needed.
    scale=3;ox,oy=225,305;nx,ny=195*scale,80*scale;proj=(Q-[ox,oy])*scale;depth=np.full((ny,nx),-np.inf);uvmap=np.zeros((ny,nx,2));
    def raster(coords,shape):
        a,b,c=coords;lo=np.maximum(np.floor(np.min(coords,0)).astype(int),0);hi=np.minimum(np.ceil(np.max(coords,0)).astype(int),[shape[1]-1,shape[0]-1]);
        if np.any(hi<lo):return
        d=b-a;e=c-a;det=d[0]*e[1]-d[1]*e[0]
        if abs(det)<1e-9:return
        yy,xx=np.mgrid[lo[1]:hi[1]+1,lo[0]:hi[0]+1];dx=xx+.5-a[0];dy=yy+.5-a[1];r=(dx*e[1]-dy*e[0])/det;s=(d[0]*dy-d[1]*dx)/det;u=1-r-s;ok=(u>=-1e-6)&(r>=-1e-6)&(s>=-1e-6);return yy,xx,u,r,s,ok
    for f in F:
        if Q[f,0].max()<ox or Q[f,0].min()>ox+195 or Q[f,1].max()<oy or Q[f,1].min()>oy+80:continue
        rr=raster(proj[f],depth.shape)
        if rr is None:continue
        yy,xx,a,b,c,ok=rr;z=a*P[f[0],2]+b*P[f[1],2]+c*P[f[2],2];sel=ok&(z>depth[yy,xx]);
        if not np.any(sel):continue
        depth[yy[sel],xx[sel]]=z[sel];uvmap[yy[sel],xx[sel]]=(a[...,None]*UV[f[0]]+b[...,None]*UV[f[1]]+c[...,None]*UV[f[2]])[sel]
    valid=np.isfinite(depth);near=distance_transform_edt(~valid,return_distances=False,return_indices=True);uvmap=uvmap[tuple(near)];depth=depth[tuple(near)]
    rgbmap=np.stack([map_coordinates(pix[...,k].astype(float),[uvmap[...,1]*(H-1),uvmap[...,0]*(W-1)],order=1,mode="nearest") for k in range(3)],-1)
    # Write only the left eye texels on visible facial triangles. Mirrored right
    # eye's complete iris/lids copied coherently, avoiding ghosted pupils.
    out=pix.copy();weight=np.zeros((H,W),np.float32);uvpix=UV*np.array([W-1,H-1]);
    for f in F:
        xy=Q[f]
        if xy[:,0].max()<236 or xy[:,0].min()>307 or xy[:,1].max()<324 or xy[:,1].min()>372 or P[f,2].max()<.025:continue
        rr=raster(uvpix[f],(H,W))
        if rr is None:continue
        yy,xx,a,b,c,ok=rr;q=a[...,None]*xy[0]+b[...,None]*xy[1]+c[...,None]*xy[2];z=a*P[f[0],2]+b*P[f[1],2]+c*P[f[2],2]
        r=np.sqrt(((q[...,0]-271)/36)**2+((q[...,1]-348)/22)**2);blend=1-smooth((r-.67)/.33)
        lx=(q[...,0]-ox)*scale;ly=(q[...,1]-oy)*scale;d=map_coordinates(depth,[ly,lx],order=1,mode='nearest');visible=(abs(d-z)<.006)&(z>.025)
        sel=ok&visible&(blend>weight[yy,xx])&(blend>.001); 
        if not np.any(sel):continue
        mx=(640-q[...,0]-ox)*scale;my=ly;sample=np.stack([map_coordinates(rgbmap[...,k],[my,mx],order=1,mode='nearest') for k in range(3)],-1);alpha=blend[...,None];value=np.clip(np.rint((1-alpha)*pix[yy,xx]+alpha*sample),0,255).astype('u1');out[yy[sel],xx[sel]]=value[sel];weight[yy[sel],xx[sel]]=blend[sel]
    dist,nn=distance_transform_edt(weight<=.001,return_indices=True);pad=(dist>0)&(dist<=1.42)&(weight[tuple(nn)]>.05);out[pad]=out[tuple(nn[:,pad])];
    changed=np.any(out!=pix,2);assert 1000<changed.sum()<H*W*.04,changed.sum()
    # Preserve exact original image payload and all geometry, UV, weights, joints, animations.
    mem=io.BytesIO();Image.fromarray(out).save(mem,format='PNG',optimize=True);raw=mem.getvalue();off=(len(buf)+3)&~3;buf.extend(b'\0'*(off-len(buf)));buf.extend(raw);g['bufferViews'].append({'buffer':0,'byteOffset':off,'byteLength':len(raw)});g['images'].append({'name':'Seolo R5 local eye balance','mimeType':'image/png','bufferView':len(g['bufferViews'])-1});tex=dict(g['textures'][tidx]);tex['source']=len(g['images'])-1;g['textures'].append(tex);mat['pbrMetallicRoughness']['baseColorTexture']['index']=len(g['textures'])-1
    g['asset']['extras']['honroReview']='Seolo donor R5 — matched eyes, serious lips, rebuilt fringe, review only';g['buffers'][0]['byteLength']=len(buf);assert bytes(buf[:len(old)])==old
    j=json.dumps(g,separators=(',',':'),ensure_ascii=False).encode();j+=b' '*((-len(j))%4);buf+=b'\0'*((-len(buf))%4);blob=struct.pack('<4sIIII',b'glTF',2,28+len(j)+len(buf),len(j),0x4e4f534a)+j+struct.pack('<II',len(buf),0x004e4942)+buf;Path(output).write_bytes(blob);result={'sourceSHA256':sha(src),'sha256':sha(blob),'bytes':len(blob),'changedEyeTexturePixels':int(changed.sum()),'textureTotalPixels':int(H*W),'geometryAndOriginalBinaryUnchanged':True};Path(output).with_suffix('.json').write_text(json.dumps(result,indent=2));print(result)
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('source');p.add_argument('output');a=p.parse_args();run(a.source,a.output)
