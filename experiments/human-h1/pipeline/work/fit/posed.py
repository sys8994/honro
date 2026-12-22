"""posed.py out.png fit.npz [index] : art crop | posed fit through the fitted camera | blend.  Handles map_*.npz and official fit_*.npz"""
import sys; sys.path.insert(0,'/home/user/human/work/gnm')
import clay, numpy as np, mitsuba as mi, gnmlib as G, images
from PIL import Image
m=clay.model()
def cam_verts(r,i,neutral=False,z=None):
    """vertices in OpenCV camera space, plus f and pp for the 1536-high picture"""
    z=np.asarray(r['identity']).reshape(-1,253)[0] if z is None else z
    ex=None if neutral else r['expression'][i]
    if 'pp' in r:   # fit_map
        s=1536/(r['pp'][i][1]*2); v=(m.verts(z,ex,r['rotations'][i])-[0,.27,.05])*[1,-1,-1]+r['translation'][i]
        return v,float(r['focal'][i]*s),r['pp'][i]*s
    v=m.verts(z,ex,r['rotations'][i],r['translation'][i]); return v,float(r['focal'][min(i,len(r['focal'])-1)][0]),r['principal'][min(i,len(r['principal'])-1)]
def draw(v,f,pp,crop,scale=1.5,spp=36):
    """crop=(x0,y0,x1,y1) in 1024x1536 px"""
    ms=[]; q=v*[1,-1,-1]    # to y-up, camera looks down -z
    ms=clay.scene_meshes(q,1)
    W,H=1024*scale,1536*scale; x0,y0,x1,y1=[int(a*scale) for a in crop]
    tgt=q[m.mask('hockey_mask')].mean(0)
    s={'type':'scene','integrator':{'type':'path','max_depth':4,'hide_emitters':True},
     'sensor':{'type':'perspective','fov':float(np.degrees(2*np.arctan(768/f))),'fov_axis':'y','near_clip':.01,'principal_point_offset_x':float(pp[0]/1024-.5),'principal_point_offset_y':float(pp[1]/1536-.5),
        'to_world':mi.ScalarTransform4f().look_at(origin=[0,0,0],target=[0,0,-1],up=[0,1,0]),
        'film':{'type':'hdrfilm','width':int(W),'height':int(H),'crop_offset_x':x0,'crop_offset_y':y0,'crop_width':x1-x0,'crop_height':y1-y0,'pixel_format':'rgba'},'sampler':{'type':'multijitter','sample_count':spp}},
     'key':clay.light(-42,44,1.6,.25,[34,33,31],tgt),'fill':clay.light(60,5,2.,.8,[.6,.65,.75],tgt),'rim':clay.light(150,30,1.6,.22,[14,15,17],tgt),'env':{'type':'constant','radiance':{'type':'rgb','value':.07}}}
    # key from picture-right-top like the art's warm side is ambiguous; keep neutral
    for k,x in enumerate(ms): s[f'm{k}']=x
    im=np.array(mi.render(mi.load_dict(s))); a=np.clip(im[...,3:],0,1); c=np.maximum(im[...,:3],0)+(1-a)*.03; c=c/(1+.18*c)
    c=np.where(c<=.0031308,12.92*c,1.055*np.clip(c,1e-8,1)**(1/2.4)-.055); return Image.fromarray((np.clip(c,0,1)*255+.5).astype('u1')),a[...,0]
def triple(r,i,key,crop,scale=1.5,neutral=False,z=None):
    v,f,pp=cam_verts(r,i,neutral,z); im,a=draw(v,f,pp,crop,scale)
    art=Image.fromarray(images.load(key)).resize((1024,1536),Image.LANCZOS).crop(crop).resize(im.size,3)
    W=Image.new('RGB',(im.width*3,im.height)); W.paste(art,(0,0)); W.paste(im,(im.width,0)); W.paste(Image.blend(art,im,.5),(im.width*2,0)); return W
CROPS={'portrait':(300,170,700,650)}
if __name__=='__main__':
    r=dict(np.load(sys.argv[2],allow_pickle=True)); i=int(sys.argv[3]) if len(sys.argv)>3 else 0
    triple(r,i,'portrait',CROPS['portrait'],1.5,neutral='neutral' in sys.argv).save(sys.argv[1])
