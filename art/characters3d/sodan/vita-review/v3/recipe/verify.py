from finish import *
from pathlib import Path
import hashlib
path=out/'sodan-vita-fit-v3.glb';raw=path.read_bytes();n=struct.unpack_from('<I',raw,12)[0];doc=json.loads(raw[20:20+n]);newbins=[bytearray(raw[28+n:])];aps=doc['meshes'][0]['primitives'];
assert len(d['animations'])==len(doc['animations'])==52
assert doc['nodes']==d['nodes']
assert np.array_equal(read(d['skins'][0]['inverseBindMatrices']),read(doc['skins'][0]['inverseBindMatrices'],doc,newbins))
for a,b in zip(d['animations'],doc['animations']):
 assert a['name']==b['name'] and a['channels']==b['channels']
 for s,t in zip(a['samplers'],b['samplers']):
  assert s.get('interpolation')==t.get('interpolation')
  for k in ['input','output']:assert np.array_equal(read(s[k]),read(t[k],doc,newbins))
for p in aps:
 a=p['attributes'];pos=read(a['POSITION'],doc,newbins);norm=read(a['NORMAL'],doc,newbins);j=read(a['JOINTS_0'],doc,newbins);w=read(a['WEIGHTS_0'],doc,newbins);ix=read(p['indices'],doc,newbins)
 assert np.isfinite(pos).all() and np.isfinite(norm).all() and np.isfinite(w).all() and j.max()<67 and ix.max()<len(pos) and w.min()>-1e-6 and np.max(abs(w.sum(1)-1))<1e-5
# Reload actual exported geometry and material arrays, not intermediate candidate arrays.
PP=[read(q['attributes']['POSITION'],doc,newbins).astype(float) for q in aps];NN=[read(q['attributes']['NORMAL'],doc,newbins).astype(float) for q in aps];FF=[read(q['indices'],doc,newbins).reshape(-1,3).astype(int) for q in aps];JJ=[read(q['attributes']['JOINTS_0'],doc,newbins).astype(int) for q in aps];WW=[read(q['attributes']['WEIGHTS_0'],doc,newbins).astype(float) for q in aps];UU=[read(q['attributes']['TEXCOORD_0'],doc,newbins).astype(float) for q in aps]
# Identify visible cut-face pixels with the same triangle rasterizer and same geometry, no beauty score.
# Solid primitive-ID diagnostic: cap material only = magenta, all other surfaces = white.
def cap_pixels(p,n,f,uv,ang):
 a=np.deg2rad(ang);R=np.stack(([np.cos(a),0,-np.sin(a)],[0,1,0],[np.sin(a),0,np.cos(a)]));cent=np.array([0,.765,.02]);H,W=320,320;sc=H/.25;img=np.zeros((H,W,3),np.uint8);z=np.full((H,W),-1e9)
 for k in range(len(p)):
  q=(p[k]-cent)@R.T;q[:,0]=q[:,0]*sc+W/2;q[:,1]=-q[:,1]*sc+H/2
  rgba=np.ones((1,1,4),np.float32);cols=np.ones_like(p[k]);factor=np.array([1.,0.,1.,1.]) if k==12 else np.array([1.,1.,1.,1.]);raster(img,z,q,n[k]@R.T,uv[k],cols,f[k],rgba,factor,0,True,np.array([0.,0.,1.]))
 return int(np.count_nonzero((img[:,:,0]>20)&(img[:,:,1]<10)&(img[:,:,2]>20)))
angles=list(range(0,360,45));old=[cap_pixels(P,N,F,UV,a) for a in angles];new=[cap_pixels(PP,NN,FF,UU,a) for a in angles];pose=[]
for name,t in [('Idle',.3),('Idle',1.),('BellRite',.5)]:
 p,n=pose_mesh(PP,NN,JJ,WW,name,t);pose.append({'clip':name,'seconds':t,'visibleCutCapPixels': [cap_pixels(p,n,FF,UU,a) for a in angles]})
report={'source':'art/sodan-vita-donor-v2-draft@93f07e491e4be97f9ad0cbb1ad4393d47003980d','sha256':hashlib.sha256(raw).hexdigest(),'bytes':len(raw),'oldTriangles':sum(len(f) for f in F),'newTriangles':sum(len(f) for f in FF),'animations':52,'allAnimationSamplesByteEquivalent':True,'nodesAndInverseBindMatricesIdentical':True,'allPrimitivesFiniteAndIndexed':True,'capVisibilityDiagnostic':{'anglesDegrees':angles,'resolution':[320,320],'orthographicHeightNormalized':.25,'restBefore':old,'restAfter':new,'posesAfter':pose,'limits':'Primitive ID raster, opaque diagnostic. Not a general intersection test. Camera crop and sampling can hide small residual gaps. See render sheets.'}}
(out/'verification.json').write_text(json.dumps(report,indent=2));print(json.dumps(report,indent=2))
