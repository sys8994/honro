"""cfg.py cloth.blend : writes the configs of the final renders (studio, tavern/forest, clay without hair and clothes) and a preview one"""
import json,sys
W='/home/user/human/work/';T=W+'tex/';cl=sys.argv[1]
b=dict(head=W+'h01n/head_h01n.npz',hair=W+'h01n/hair_h01n.npz',face=W+'h01n/face_h01n.npz',tex=dict(eye=T+'eye3.png',albedo=T+'f9F_albedo.png',rough=T+'f9F_rough.png',bump=T+'f9F_bump.png'),res=[800,1000],spp=40,hairdir=W+"final/hair",height=.42,center=[0,.02,-.03],threads=2)
d=lambda n,**k:json.dump({**b,**k},open(W+f'h01n/{n}.json','w'),indent=1)
d('h01n_studio',cloth=cl,out=W+'cmp/H01N',views=['front','q45r','sider'],lights=['studio'])
d('h01n_dark',cloth=cl,out=W+'cmp/H01N',views=['q45r'],lights=['tavern','forest'])
d('h01n_clay',nohair=1,out=W+'cmp/H01Nn',views=['front','q45r','sider'],lights=['clay'])
d('t_a',cloth=cl,out=W+'h01n/t/ra',views=['front','q45r'],lights=['studio'],res=[480,600],spp=12)
d('t_b',cloth=cl,out=W+'h01n/t/rb',views=['front','-28:3'],lights=['studio'],res=[640,720],spp=16,height=.165,center=[-.004,0,-.034])
