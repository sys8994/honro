"""Clay renders of GNM vertices with Mitsuba 3 (CPU).
render(verts, 'out.png', views=(0,45,90), ...) ; views are the camera's yaw in degrees: 0 front,
positive = camera moves to the character's RIGHT (so he shows his right cheek, as in seoro.png)."""
import sys; sys.path.insert(0,'/home/user/human/work/gnm')
import numpy as np, mitsuba as mi, gnmlib as G
from PIL import Image
mi.set_variant('llvm_ad_rgb')
_m=None
def model():
    global _m
    if _m is None: _m=G.load()
    return _m
def _mesh(name,v,tris,bsdf):
    n=G.vertex_normals(v,tris)
    p=mi.Properties(); p['bsdf']=mi.load_dict(bsdf)
    me=mi.Mesh(name,len(v),len(tris),has_vertex_normals=True,props=p)
    pr=mi.traverse(me); pr['vertex_positions']=v.astype('f4').ravel(); pr['vertex_normals']=n.astype('f4').ravel(); pr['faces']=tris.astype('u4').ravel(); pr.update()
    return me
CLAY={'type':'principled','base_color':{'type':'rgb','value':[.56,.52,.49]},'roughness':.52,'specular':.35}
EYE={'type':'principled','base_color':{'type':'rgb','value':[.62,.61,.60]},'roughness':.25,'specular':.5}
IRIS={'type':'principled','base_color':{'type':'rgb','value':[.12,.10,.09]},'roughness':.25,'specular':.5}
GUM={'type':'principled','base_color':{'type':'rgb','value':[.45,.42,.40]},'roughness':.4}
def scene_meshes(v,sub=1,iris=True):
    m=model(); out=[]
    def add(name,rows,b,s=sub):
        q=m.quads[rows]; ids=np.unique(q); r=np.full(m.n,-1); r[ids]=np.arange(len(ids))
        vv,qq,_=G.catmull_clark(v[ids],r[q],None,s) if s else (v[ids],r[q],None)
        out.append(_mesh(name,vv,G.quads_to_tris(qq),{'type':'twosided','b':b}))
    add('skin',m.faces_of('skin'),CLAY)
    for side in ('left_eye','right_eye'):
        if iris:
            rows=m.faces_of(side,'eye_interiors'); irq=m.mask('irises')[m.quads[rows]].all(1)
            add(side+'s',rows[~irq],EYE,0); add(side+'i',rows[irq],IRIS,0)
        else: add(side,m.faces_of(side,'eye_exteriors'),EYE,1)
    for p in ('upper_teeth_and_gums','lower_teeth_and_gums'): add(p,m.faces_of(p),GUM,0)
    return out
def light(yaw,pitch,dist,size,power,target):
    y,p=np.radians(yaw),np.radians(pitch)
    d=np.array([-np.sin(y)*np.cos(p),np.sin(p),np.cos(y)*np.cos(p)])
    o=target+d*dist
    return {'type':'rectangle','to_world':mi.ScalarTransform4f().look_at(origin=o.tolist(),target=target.tolist(),up=[0,1,0.01])@mi.ScalarTransform4f().scale(size),
            'emitter':{'type':'area','radiance':{'type':'rgb','value':power}}}
def render_one(meshes,yaw,target,size=(720,900),lens=85.,dist=1.35,spp=96,pitch=0.,bg=.18,frame=None,light_follow=True):
    y,p=np.radians(yaw),np.radians(pitch)
    o=target+dist*np.array([-np.sin(y)*np.cos(p),np.sin(p),np.cos(y)*np.cos(p)])
    fov=np.degrees(2*np.arctan(.5*36/lens)) if frame is None else np.degrees(2*np.arctan(.5*frame/dist))
    L=yaw if light_follow else 0
    s={'type':'scene','integrator':{'type':'path','max_depth':4,'hide_emitters':True},
       'sensor':{'type':'perspective','fov':float(fov),'fov_axis':'y','to_world':mi.ScalarTransform4f().look_at(origin=o.tolist(),target=target.tolist(),up=[0,1,0]),
          'film':{'type':'hdrfilm','width':size[0],'height':size[1],'pixel_format':'rgba','rfilter':{'type':'gaussian'}},'sampler':{'type':'multijitter','sample_count':spp}},
       'key':light(L+40,46,1.6,.22,[42,41,39],target),'fill':light(L-60,4,2.0,.8,[.30,.33,.38],target),
       'rim':light(L-150,30,1.6,.22,[16,17,19],target),'env':{'type':'constant','radiance':{'type':'rgb','value':.06}}}
    for k,x in enumerate(meshes): s[f'm{k}']=x
    im=np.array(mi.render(mi.load_dict(s)))
    a=np.clip(im[...,3:],0,1); c=np.maximum(im[...,:3],0)+(1-a)*bg*bg
    c=c/(1+c*.18)
    c=np.where(c<=.0031308,12.92*c,1.055*np.clip(c,1e-8,1)**(1/2.4)-.055)
    return Image.fromarray((np.clip(c,0,1)*255+.5).astype('u1'))
def face_center(v):
    m=model(); s=v[m.mask('skin_exterior')&m.mask('hockey_mask')]
    lm=m.landmarks68(v); c=(lm[36]+lm[45])/2; ch=lm[8]
    return np.array([ (c[0]),(c[1]*.62+ch[1]*.38),c[2]-.045])
def render(v,out=None,views=(0,45,90),sub=1,size=(720,900),frame=.36,spp=96,iris=True,pitch=0,light_follow=True):
    ms=scene_meshes(v,sub,iris); t=face_center(v)+np.array([0,.012,0])
    ims=[render_one(ms,y,t,size=size,frame=frame,spp=spp,pitch=pitch,light_follow=light_follow) for y in views]
    W=Image.new('RGB',(size[0]*len(ims),size[1]))
    for i,x in enumerate(ims): W.paste(x,(i*size[0],0))
    if out: W.save(out)
    return W
def render_body(vb,body,out=None,views=(0,40,90),size=(720,900),frame=.50,spp=64,ymin=1.22,xmax=.27,sub=1,drop=.045):
    m=model(); M=body['head_to_body']; gn=[str(x) for x in body['group_names']]; g=lambda k:body['groups'][gn.index(k)]
    q=body['quads']; c=vb[q].mean(1); sk=g('skin')[q].all(1)&(c[:,1]>ymin)&(abs(c[:,0])<xmax)
    ids=np.unique(q[sk]); r=np.full(len(vb),-1); r[ids]=np.arange(len(ids)); vv,qq,_=G.catmull_clark(vb[ids],r[q[sk]],None,sub)
    ms=[_mesh('skin',vv,G.quads_to_tris(qq),{'type':'twosided','b':CLAY})]
    vh=vb[M]; ms+=scene_meshes(vh,0)[1:]          # eyes and teeth
    t=face_center(vh)-np.array([0,drop,0]); ims=[render_one(ms,y,t,size=size,frame=frame,spp=spp) for y in views]
    W=Image.new('RGB',(size[0]*len(ims),size[1]))
    for i,x in enumerate(ims): W.paste(x,(i*size[0],0))
    if out: W.save(out)
    return W
if __name__=='__main__':
    import time; t=time.time(); m=model()
    render(m.template,'/home/user/human/work/gnm/r_template.png'); print(time.time()-t)
