# klein.py jobs.json : local FLUX.2-klein-4B edits. job: {out,prompt,refs:[...],w,h,seed,steps}
import sys,json,time,gc,os,hashlib,torch
from PIL import Image
D='/home/user/human/dl/klein';C='/home/user/human/work/emb';os.makedirs(C,exist_ok=True)
jobs=json.load(open(sys.argv[1]));jobs=[j for j in jobs if not os.path.exists(j['out'])]
if not jobs: sys.exit()
torch.set_num_threads(4);torch.set_grad_enabled(False)
from diffusers import Flux2KleinPipeline
key=lambda s:C+'/'+hashlib.sha1(s.encode()).hexdigest()[:16]+'.pt'
need=[j['prompt'] for j in jobs if not os.path.exists(key(j['prompt']))]
t=time.time()
if need:
    p=Flux2KleinPipeline.from_pretrained(D,transformer=None,vae=None,torch_dtype=torch.bfloat16)
    for s in dict.fromkeys(need):
        e,_=p.encode_prompt(prompt=s,device='cpu',num_images_per_prompt=1);torch.save(e,key(s))
    del p;gc.collect();print('text',round(time.time()-t),flush=True)
p=Flux2KleinPipeline.from_pretrained(D,text_encoder=None,tokenizer=None,torch_dtype=torch.bfloat16)
class QL(torch.nn.Module):
    """weight kept as per-row int8, restored to bf16 for the product: half the memory, same speed"""
    def __init__(s,l):
        super().__init__();w=l.weight.data.float();sc=w.abs().amax(1,keepdim=True).clamp_min(1e-9)/127;s.q=(w/sc).round_().to(torch.int8);s.sc=sc.to(torch.bfloat16);s.bias=None if l.bias is None else l.bias.data.clone()
    def forward(s,x): return torch.nn.functional.linear(x,s.q.to(torch.bfloat16).mul_(s.sc),s.bias)
def conv(m):
    for n,c in list(m.named_children()):
        if isinstance(c,torch.nn.Linear) and c.weight.numel()>1e6: setattr(m,n,QL(c));c.weight=None
        else: conv(c)
conv(p.transformer)
for m in (p.transformer,p.vae):  # leave the memory map: evicted pages were re-read from disk every step
    for q in list(m.parameters())+list(m.buffers()): q.data=q.data.clone()
gc.collect();print('loaded',round(time.time()-t),flush=True)
for j in jobs:
    t=time.time();refs=[Image.open(r).convert('RGB') for r in j.get('refs',[])] or None
    im=p(image=refs,prompt_embeds=torch.load(key(j['prompt'])),width=j.get('w',1024),height=j.get('h',1024),num_inference_steps=j.get('steps',4),guidance_scale=1.0,generator=torch.Generator().manual_seed(j.get('seed',0))).images[0]
    os.makedirs(os.path.dirname(j['out']),exist_ok=True);im.save(j['out']);print(j['out'],round(time.time()-t),flush=True)
