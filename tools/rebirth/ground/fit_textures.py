"""Brings pictures inside a GLB down to the size the game can show, leaving all else as it is:
python fit_textures.py <file.glb> <pixels> <image name> ...   (Pillow)
Relief takes 1024 (rock_detail.webp carries the fine grain) and so does the colour of
what stands far off; the colour of stone near the walker stays at 2048."""
import io,json,struct,sys
from PIL import Image

path,size,names=sys.argv[1],int(sys.argv[2]),sys.argv[3:]
data=open(path,'rb').read()
n=struct.unpack('<I',data[12:16])[0];doc=json.loads(data[20:20+n]);body=data[28+n:]
# A packed view keeps its place in the file inside its extension.
views=[v.get('extensions',{}).get('EXT_meshopt_compression',v) for v in doc['bufferViews']]
chunks=[body[v.get('byteOffset',0):v.get('byteOffset',0)+v['byteLength']] for v in views]
for image in doc['images']:
    if image.get('name') not in names:continue
    k=image['bufferView'];pic=Image.open(io.BytesIO(chunks[k]))
    if max(pic.size)<=size:continue
    scale=size/max(pic.size);out=io.BytesIO()
    pic.resize([round(v*scale) for v in pic.size],Image.LANCZOS).save(out,'WEBP',quality=92,method=6)
    print(image['name'],pic.size,len(chunks[k]),'->',size,out.tell());chunks[k]=out.getvalue()
packed=bytearray()
for view,chunk in zip(views,chunks):
    packed+=b'\0'*(-len(packed)%8);view['byteOffset']=len(packed);view['byteLength']=len(chunk);packed+=chunk
packed+=b'\0'*(-len(packed)%4);doc['buffers'][0]['byteLength']=len(packed)
text=json.dumps(doc,separators=(',',':'),ensure_ascii=False).encode();text+=b' '*(-len(text)%4)
open(path,'wb').write(struct.pack('<4sII',b'glTF',2,28+len(text)+len(packed))+struct.pack('<I4s',len(text),b'JSON')+text+struct.pack('<I4s',len(packed),b'BIN\0')+packed)
