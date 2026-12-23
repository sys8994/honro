export function loadWorkerAtlas(base,manifest,options){
  return new Promise((resolve,reject)=>{
    const worker=new Worker(new URL('./worker.mjs',import.meta.url),{type:'module'});
    const atlas=new WorkerAtlas(worker,options);
    const failed=event=>{worker.terminate();reject(Error(event.message??'Character worker failed'));};
    worker.addEventListener('error',failed,{once:true});
    worker.addEventListener('message',function ready({data}){
      if(data.type==='error'){failed(data);return;}
      if(data.type!=='loaded')return;
      worker.removeEventListener('message',ready);
      worker.removeEventListener('error',failed);
      atlas.device=data.device;
      worker.addEventListener('message',({data})=>atlas.receive(data));
      worker.addEventListener('error',event=>atlas.error=event.message);
      resolve(atlas);
    });
    worker.postMessage({type:'load',base:base.href,manifest,profile:options.profile,options});
  });
}

class WorkerAtlas {
  constructor(worker,options){
    this.worker=worker;
    this.options=options;
    this.epoch=0;this.request=0;this.plan=0;this.readyPlan=-1;this.serial=0;
    this.entries=new Map();this.lastStats={};this.pending=false;
    this.image=null;this.error=null;this.latencyMs=0;this.queued=0;
  }

  clear(){
    this.epoch++;this.readyPlan=-1;
    this.entries.clear();this.image?.close();this.image=null;
    this.lastRequest=null;
    this.actorCost=null;
    this.worker.postMessage({type:'clear',epoch:this.epoch});
  }

  setMaterial(mode){this.material=mode;this.plan++;}

  receive(data){
    if(data.type==='error'){this.error=data.message;this.pending=false;return;}
    if(data.type==='cleared'){
      if(data.epoch===this.epoch&&this.readyPlan===-1)this.lastStats=data.stats;
      return;
    }
    this.pending=false;
    if(data.epoch!==this.epoch){data.image?.close();return;}
    this.renderWallMs=data.renderWallMs;
    this.latencyMs=performance.now()-this.submittedAt;
    this.lastStats=data.stats;this.readyPlan=data.plan;
    if(!data.stats.count){this.entries.clear();this.image?.close();this.image=null;}
    if(!data.image)return;
    if(data.stats.rasterized){
      const recent=this.latencyMs/data.stats.rasterized;
      this.actorCost=this.actorCost==null?recent:.8*this.actorCost+.2*recent;
    }
    this.image?.close();this.image=data.image;
    this.cols=data.cols;this.pixelX=data.pixelX;this.pixelY=data.pixelY;this.cell=data.cell;
    this.entries.clear();
    for(const entry of data.entries)this.entries.set(entry.id,{...entry,readyAt:data.readyAt-performance.timeOrigin});
    this.serial++;
  }

  needsFrame(subjects,live,zoom){
    const last=this.lastRequest;
    if(!this.options.pace||!last||last.plan!==this.plan||last.subjects.length!==subjects.length||
        last.zoom!==zoom||last.live.length!==live.size||last.live.some(id=>!live.has(id)))return true;
    return subjects.some((s,i)=>{
      const p=last.subjects[i];
      return s.id!==p.id||s.kind!==p.kind||s.clip!==p.clip||s.phase!==p.phase||s.yaw!==p.yaw||s.active!==p.active;
    });
  }

  draw(subjects,live,zoom,seconds){
    if(this.error)throw Error(this.error);
    if(!this.pending&&(subjects.length||this.entries.size||this.lastStats.retained)&&this.needsFrame(subjects,live,zoom)){
      const list=subjects.map(({id,kind,clip,phase,yaw,active})=>({id,kind,clip,phase,yaw,active}));
      this.pending=true;this.request++;
      this.submittedAt=performance.now();
      this.lastRequest={type:'draw',epoch:this.epoch,request:this.request,plan:this.plan,
        subjects:list,live:[...live],zoom,seconds,material:this.material,
        budget:this.options.budget&&this.actorCost?Math.max(2,Math.floor(65/this.actorCost)):undefined};
      this.worker.postMessage(this.lastRequest);
      this.queued=performance.now()-this.submittedAt;
    }
    for(const subject of subjects){
      const entry=this.entries.get(subject.id);
      if(entry?.kind===subject.kind)subject.entry=entry;
    }
    this.lastCount=subjects.length;
  }

  paint(context,entry,x,y){
    const {left,top,width,height}=this.cell,slot=entry.slot,px=this.pixelX,py=this.pixelY;
    context.drawImage(this.image,slot%this.cols*px,Math.floor(slot/this.cols)*py,px,py,
      x+left,y+top,width,height);
  }

  stats(){
    const s=this.lastStats;
    const stats={...s,device:this.device,error:this.error,count:this.lastCount??0,serial:this.serial,
      gpuSamples:s.gpuSamples??[],readyPlan:this.readyPlan,renderWallMs:this.renderWallMs,latencyMs:this.latencyMs,queuedMs:this.queued};
    s.gpuSamples=[];
    return stats;
  }
}
