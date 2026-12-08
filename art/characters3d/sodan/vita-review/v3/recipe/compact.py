from pathlib import Path
import json,struct,hashlib,os
p=Path(os.environ.get('HONRO_OUTPUT_DIR',str(Path(__file__).parent/'output')))/'sodan-vita-fit-v3.glb';raw=p.read_bytes();n=struct.unpack_from('<I',raw,12)[0];d=json.loads(raw[20:20+n]);buf=raw[28+n:];prims=[q for m in d['meshes'] for q in m['primitives']];
# prune unused textures and image blobs; preserve animation data unchanged
keepmat=sorted({q['material'] for q in prims});mm={v:i for i,v in enumerate(keepmat)};d['materials']=[d['materials'][i] for i in keepmat]
for q in prims:q['material']=mm[q['material']]
keeptex=sorted({m['pbrMetallicRoughness']['baseColorTexture']['index'] for m in d['materials'] if 'baseColorTexture'in m['pbrMetallicRoughness']});mt={v:i for i,v in enumerate(keeptex)};d['textures']=[d['textures'][i] for i in keeptex]
for m in d['materials']:
 t=m['pbrMetallicRoughness'].get('baseColorTexture');
 if t:t['index']=mt[t['index']]
keepimg=sorted({t['source'] for t in d['textures']});mi={v:i for i,v in enumerate(keepimg)};d['images']=[d['images'][i] for i in keepimg]
for t in d['textures']:t['source']=mi[t['source']]
# Preserve exact animation channels, samplers, skin, and accessor data. Remove only unreachable arrays/views.
keep=set();
for q in prims:keep.update(q['attributes'].values());keep.add(q['indices'])
for a in d['animations']:
 for s in a['samplers']:keep.update([s['input'],s['output']])
for s in d['skins']:keep.add(s['inverseBindMatrices'])
keep=sorted(keep);mp={v:i for i,v in enumerate(keep)};d['accessors']=[d['accessors'][i] for i in keep]
for q in prims:q['attributes']={k:mp[v] for k,v in q['attributes'].items()};q['indices']=mp[q['indices']]
for a in d['animations']:
 for s in a['samplers']:s['input']=mp[s['input']];s['output']=mp[s['output']]
for s in d['skins']:s['inverseBindMatrices']=mp[s['inverseBindMatrices']]
views=sorted({a['bufferView'] for a in d['accessors']}|{a['bufferView'] for a in d['images']});mv={v:i for i,v in enumerate(views)};new=bytearray();vb=[]
for i in views:
 v=d['bufferViews'][i];start=v.get('byteOffset',0);data=buf[start:start+v['byteLength']];assert len(data)==v['byteLength'];new.extend(b'\0'*((-len(new))%4));v['byteOffset']=len(new);v['buffer']=0;new.extend(data);vb.append(v)
d['bufferViews']=vb
for a in d['accessors']+d['images']:a['bufferView']=mv[a['bufferView']]
new.extend(b'\0'*((-len(new))%4));d['buffers']=[{'byteLength':len(new)}];meta=json.dumps(d,separators=(',',':')).encode();meta+=b' '*((-len(meta))%4);result=struct.pack('<4sII',b'glTF',2,12+8+len(meta)+8+len(new))+struct.pack('<I4s',len(meta),b'JSON')+meta+struct.pack('<I4s',len(new),b'BIN\0')+new;p.write_bytes(result)
print('compact',len(raw),'->',len(result),'sha256',hashlib.sha256(result).hexdigest(),'images',len(d['images']))
