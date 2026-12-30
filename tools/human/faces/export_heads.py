import pickle;from heads import *
o=pickle.load(open(S+'heads.pkl','rb'));json.dump({k:dict(p=b['P'].ravel().round(6).tolist(),n=b['N'].ravel().round(4).tolist(),u=b['uv'].ravel().round(5).tolist(),i=b['I'].ravel().tolist()) for k,b in o.items()},open(S+'heads.json','w'))
