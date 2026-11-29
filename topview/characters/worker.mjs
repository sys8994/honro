import {loadAtlas} from './renderer.mjs';

let atlas,epoch,queue=Promise.resolve();
self.addEventListener('message',({data})=>{
  queue=queue.then(()=>processMessage(data)).catch(error=>{
    self.postMessage({type:'error',message:error.stack??String(error)});
  });
});

async function processMessage(data){
    if(data.type==='load'){
      atlas=await loadAtlas(new URL(data.base),data.manifest,{path:'bitmap',profile:data.profile,...data.options});
      self.postMessage({type:'loaded',device:atlas.device});return;
    }
    if(data.type==='clear'){
      atlas.clear();epoch=data.epoch;
      self.postMessage({type:'cleared',epoch,stats:atlas.stats()});return;
    }
    if(data.epoch!==epoch){atlas.clear();epoch=data.epoch;}
    const before=atlas.serial,begin=performance.now();
    atlas.setMaterial(data.material);
    atlas.draw(data.subjects,new Set(data.live),data.zoom,data.seconds,data.budget);
    const stats=atlas.stats(),message={type:'frame',epoch,request:data.request,plan:data.plan,
      renderWallMs:performance.now()-begin,stats};
    if(atlas.serial!==before){
      if(atlas.retained){
        const publish=performance.now();
        message.image=await createImageBitmap(atlas.canvas);
        stats.publishMs=performance.now()-publish;
        message.renderWallMs=performance.now()-begin;
      }else message.image=atlas.image;
      message.cols=atlas.cols;
      message.pixelX=atlas.pixelX;message.pixelY=atlas.pixelY;
      message.cell=atlas.cell;
      message.entries=data.subjects.map((s,i)=>({id:s.id,kind:s.kind,clip:s.entry.clip.name,phase:s.entry.phase,
        yaw:s.yaw,slot:i,stamp:s.entry.stamp,sampledAt:s.entry.sampledAt}));
      message.readyAt=performance.timeOrigin+performance.now();
      self.postMessage(message,[message.image]);
      if(!atlas.retained)atlas.image=atlas.canvas;
    }else self.postMessage(message);
}
