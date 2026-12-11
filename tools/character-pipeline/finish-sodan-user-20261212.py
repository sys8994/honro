"""Generate the R3 parameter-compatible scalp closure and local albedo correction.
The immutable R3/soft-tone GLB is the source; no face POSITION/NORMAL changes.
"""
import sys, json, struct, io, hashlib
from pathlib import Path
from collections import defaultdict, Counter
import numpy as np
from PIL import Image

src, dest, catalog = map(Path, sys.argv[1:])
raw = src.read_bytes()
assert hashlib.sha256(raw).hexdigest() == "2ed729223514a6b33db31023d0a86aad9ad361f98efbffb0d08d188594f609f0"
n = struct.unpack_from("<I",raw,12)[0]
d = json.loads(raw[20:20+n])
bin = bytearray(raw[28+n:])
ps = d["meshes"][4]["primitives"]
assert len(ps)==4 and d["materials"][ps[2]["material"]]["name"]=="Sodan_F03_R6_SkinInk"
def acc(i):
    a=d["accessors"][i]; v=d["bufferViews"][a["bufferView"]]
    dtype=np.dtype({5121:"u1",5123:"<u2",5125:"<u4",5126:"<f4"}[a["componentType"]])
    k={"SCALAR":1,"VEC2":2,"VEC3":3,"VEC4":4}[a["type"]]
    off=v.get("byteOffset",0)+a.get("byteOffset",0)
    return np.ndarray((a["count"],k),dtype,buffer=bin,offset=off,strides=(v.get("byteStride",dtype.itemsize*k),dtype.itemsize)).copy()
parts=[{k:acc(i) for k,i in p["attributes"].items()}|{"idx":acc(p["indices"]).reshape(-1,3)} for p in ps]
face=parts[2]; P=face["POSITION"]; UV=face["TEXCOORD_0"]
def smooth(x,a,b):
    t=np.clip((x-a)/(b-a),0,1)
    return t*t*(3-2*t)
# Anatomical 3D mask, not a blanket tint. Exclude eye/lips/forehead and ear bowl.
x,y,z=np.abs(P[:,0]),P[:,1],P[:,2]
weight=smooth(x,.043,.057)*smooth(z,.038,.058)*(1-smooth(z,.092,.108))*smooth(y,1.365,1.397)*(1-smooth(y,1.486,1.507))
mat=d["materials"][ps[2]["material"]]
image=d["images"][d["textures"][mat["pbrMetallicRoughness"]["baseColorTexture"]["index"]]["source"]]
bv=d["bufferViews"][image["bufferView"]]
a=bv.get("byteOffset",0); b=a+bv["byteLength"]
im=Image.open(io.BytesIO(bytes(bin[a:b]))).convert("RGB")
pix=np.asarray(im,dtype=np.float32); H,W=pix.shape[:2]
# Barycentric rasterization preserves the UV atlas and exact front pixels.
mask=np.zeros((H,W),np.float32); protect=np.zeros_like(mask)
px=UV*np.array([W-1,H-1])
for tri in face["idx"]:
    q=px[tri]; v=weight[tri]; lo=np.maximum(np.floor(q.min(axis=0)).astype(int),0)
    hi=np.minimum(np.ceil(q.max(axis=0)).astype(int),[W-1,H-1])
    if np.any(hi<lo): continue
    gx,gy=np.meshgrid(np.arange(lo[0],hi[0]+1),np.arange(lo[1],hi[1]+1))
    a0=q[1]-q[0]; a1=q[2]-q[0]; den=a0[0]*a1[1]-a0[1]*a1[0]
    if abs(den)<1e-9: continue
    dx=gx-q[0,0]; dy=gy-q[0,1]
    t=(dx*a1[1]-dy*a1[0])/den; u=(a0[0]*dy-a0[1]*dx)/den; s=1-t-u
    inside=(s>=-1e-5)&(t>=-1e-5)&(u>=-1e-5)
    w=np.where(inside,s*v[0]+t*v[1]+u*v[2],0)
    area=mask[lo[1]:hi[1]+1,lo[0]:hi[0]+1]
    np.maximum(area,w,out=area)
    # Protect unrelated UV islands if the atlas happens to overlap.
    if np.max(v)<1e-6:
        p=protect[lo[1]:hi[1]+1,lo[0]:hi[0]+1]
        np.maximum(p,inside,out=p)
mask[protect>0]=0
assert np.count_nonzero(mask>.25)>100
# Screenshot side skin has nearly equal R but excessive G/B compared with cheek.
# Adjust chroma gently and preserve all fine texture variation.
gain=np.array([.99,.93,.90],np.float32)
corrected=np.rint(pix*(1+mask[:,:,None]*(gain-1))).clip(0,255).astype(np.uint8)
assert np.array_equal(corrected[mask==0],pix[mask==0])
out=io.BytesIO(); Image.fromarray(corrected,"RGB").save(out,format="PNG",compress_level=9)
# Replace texture bytes, shift subsequent views, keep no unused duplicate image.
png=out.getvalue(); pad=(-len(png))%4
oldpad=(-bv["byteLength"])%4; end=b+oldpad; shift=len(png)+pad-(end-a)
bin[a:end]=png+b"\0"*pad
for i,v in enumerate(d["bufferViews"]):
    if i!=image["bufferView"] and v.get("byteOffset",0)>=end: v["byteOffset"]+=shift
bv["byteLength"]=len(png)
# Find boundary on the connected skin, welding only coincident positions.
points=[]; member=[]; groups={}; edge=defaultdict(list)
for pi,p in enumerate(parts):
    ids=[]
    for j,v in enumerate(p["POSITION"]):
        key=tuple(np.rint(v*1e6).astype(int))
        if key not in groups: groups[key]=len(points);points.append(v);member.append([])
        k=groups[key];ids.append(k);member[k].append((pi,j))
    for tri in p["idx"]:
        q=[ids[j] for j in tri]
        for i in range(3):
            u,v=q[i],q[(i+1)%3]
            if u!=v: edge[tuple(sorted((u,v)))].append((u,v,pi))
boundary=[e[0] for e in edge.values() if len(e)==1 and e[0][2]>=2]
assert 150<=len(boundary)<=210
# Split the directed boundary walk at repeated nodes; the tiny ear loop and
# the main opening get independent caps instead of nonmanifold fan triangles.
outgoing=defaultdict(list)
for u,v,pi in boundary: outgoing[u].append(v)
loops=[]
while any(outgoing.values()):
    root=next(u for u in outgoing if outgoing[u]); trail=[root]
    while True:
        u=trail[-1]; assert outgoing[u], "open scalp boundary is not a closed cycle"
        v=outgoing[u].pop()
        if v in trail:
            i=trail.index(v); loop=trail[i:]; assert len(loop)>=3
            loops.append(loop); trail=trail[:i+1]
            if len(trail)==1 and not outgoing[v]: break
        else: trail.append(v)
assert sum(map(len,loops))==len(boundary)
# Build a connected under-scalp surface: original skin border, inset ring,
# and dome centre beneath the existing fitted hair. No old surface is removed.
positions=[]; normals=[]; colors=[]; joints=[]; weights=[]; indices=[]; mapping=[]
head=d["skins"][0]["joints"].index(next(i for i,node in enumerate(d["nodes"]) if node.get("name")=="head"))
def unit(v):
    v=np.asarray(v,dtype=np.float64); n=np.linalg.norm(v)
    return v/max(n,1e-12)
def linear(rgb):
    s=np.asarray(rgb)/255.
    return np.where(s<=.04045,s/12.92,((s+.055)/1.055)**2.4)
def append(p,n,c,j,w):
    i=len(positions);positions.append(p);normals.append(n);colors.append(c);joints.append(j);weights.append(w);return i
for loop in loops:
    outer=[]; inner=[]; col=[]
    ring=np.asarray([points[k] for k in loop])
    center=np.array([0,1.54,.046]) if len(loop)>30 else ring.mean(axis=0)+np.array([0,.0015,0])
    for k in loop:
        pi,j=next((m for m in member[k] if m[0]==2),member[k][0])
        p=parts[pi]; pos=p["POSITION"][j]; normal=unit(p["NORMAL"][j])
        if pi==2:
            u,v=np.rint(p["TEXCOORD_0"][j]*[W-1,H-1]).astype(int)
            c=linear(corrected[np.clip(v,0,H-1),np.clip(u,0,W-1)])
        else:c=p["COLOR_0"][j]
        i=append(pos,normal,c,p["JOINTS_0"][j],p["WEIGHTS_0"][j]);outer.append(i);col.append(c)
        if pi==2:mapping.append([i,int(j)])
    avg=np.median(np.asarray(col),axis=0)
    for i in outer:
        pos=.5*np.asarray(positions[i])+.5*center
        normal=unit(np.array([pos[0],.055,pos[2]-.05]))
        inner.append(append(pos,normal,.6*np.asarray(colors[i])+.4*avg,[head,0,0,0],[1,0,0,0]))
    tip=append(center,[0,1,0],avg,[head,0,0,0],[1,0,0,0])
    for k in range(len(loop)):
        j=(k+1)%len(loop)
        # Opposite winding on the original open edge.
        indices.extend([[outer[j],outer[k],inner[k]],[outer[j],inner[k],inner[j]],[inner[j],inner[k],tip]])
pp=np.asarray(positions,np.float32); tt=np.asarray(indices,np.uint16)
assert np.min(np.linalg.norm(np.cross(pp[tt[:,1]]-pp[tt[:,0]],pp[tt[:,2]]-pp[tt[:,0]]),axis=1))>1e-12
# Verify closure of every original scalp boundary edge, including the ear loop.
count=Counter()
for tri in tt:
    q=[tuple(np.rint(pp[i]*1e6).astype(int)) for i in tri]
    for k in range(3):count[tuple(sorted((q[k],q[(k+1)%3])))]+=1
assert all(count[tuple(sorted((tuple(np.rint(points[u]*1e6).astype(int)),tuple(np.rint(points[v]*1e6).astype(int)))))]==1 for u,v,_ in boundary)
def add(data, typ, comp, target, bounds=False):
    data=np.ascontiguousarray(data)
    bin.extend(b"\0"*((-len(bin))%4))
    off=len(bin); content=data.tobytes(); bin.extend(content)
    view=len(d["bufferViews"]);d["bufferViews"].append({"buffer":0,"byteOffset":off,"byteLength":len(content),"target":target})
    item={"bufferView":view,"componentType":comp,"count":len(data),"type":typ}
    if bounds:item.update(min=data.min(axis=0).tolist(),max=data.max(axis=0).tolist())
    i=len(d["accessors"]);d["accessors"].append(item);return i
attrs={"POSITION":add(pp,"VEC3",5126,34962,True),"NORMAL":add(np.asarray(normals,dtype="<f4"),"VEC3",5126,34962),
       "COLOR_0":add(np.asarray(colors,dtype="<f4"),"VEC3",5126,34962),"JOINTS_0":add(np.asarray(joints,dtype="u1"),"VEC4",5121,34962),
       "WEIGHTS_0":add(np.asarray(weights,dtype="<f4"),"VEC4",5126,34962)}
material=len(d["materials"])
d["materials"].append({"name":"Sodan_F03_ConnectedScalpSkin","doubleSided":True,"pbrMetallicRoughness":{"baseColorFactor":mat["pbrMetallicRoughness"]["baseColorFactor"],"metallicFactor":0,"roughnessFactor":217/255},"extensions":{"KHR_materials_specular":{"specularFactor":.35}},"emissiveFactor":d["materials"][ps[3]["material"]]["emissiveFactor"]})
ps.append({"attributes":attrs,"indices":add(tt.flatten(),"SCALAR",5123,34963),"material":material,"extras":{"sodanFaceBoundary":mapping}})
bin.extend(b"\0"*((-len(bin))%4));d["buffers"][0]["byteLength"]=len(bin)
js=json.dumps(d,separators=(",",":"),ensure_ascii=False,allow_nan=False).encode()
js+=b" "*((-len(js))%4)
result=struct.pack("<III",0x46546c67,2,28+len(js)+len(bin))+struct.pack("<I4s",len(js),b"JSON")+js+struct.pack("<I4s",len(bin),b"BIN\0")+bin
dest.write_bytes(result)
cat=json.loads(catalog.read_text())
cat["sodan"]["finishAsset"]="candidates/"+dest.name
cat["sodan"]["finishSha256"]=hashlib.sha256(result).hexdigest()
catalog.write_text(json.dumps(cat,ensure_ascii=False,indent=2)+"\n")
print(json.dumps({"source":hashlib.sha256(raw).hexdigest(),"finish":cat["sodan"]["finishSha256"],"boundaryEdges":len(boundary),"loops":list(map(len,loops)),"newTriangles":len(tt),"boundFaceVertices":len(mapping),"tonePixels":int(np.count_nonzero(mask)),"maxColorDelta":np.max(np.abs(pix-corrected),axis=(0,1)).tolist()}))
