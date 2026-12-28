()=>{
  const {a,mark}=g1,rows=[],ticks=[],seen=new WeakSet();
  const frame=a.frame;
  a.frame=function(...args){
    const t=performance.now(),before=this.scene?.worldStats;
    try{return frame.apply(this,args);}
    finally{
      const after=this.scene?.worldStats;
      const tick={t,ms:performance.now()-t,paint:before!==after,idle:this.scene?.pacer?.sleeping};
      if(tick.paint&&after){
        const {guideMs,projectileVisualMs,shadowSubmitMs,shadowTriangles,frameWorkMs}=after;
        Object.assign(tick,{guideMs,projectileVisualMs,shadowSubmitMs,shadowTriangles,frameWorkMs});
      }
      ticks.push(tick);
    }
  };
  const counters=new WeakMap();
  function bufferCounter(gl){
    if(counters.has(gl))return counters.get(gl);
    // Count actual WebGL buffer payloads including THREE's partial ranges,
    // excluding storage-only allocations, textures and GPU-side copies.
    let bytes=0;
    for(const [method,index] of [['bufferData',1],['bufferSubData',2]]){
      const send=gl[method];
      gl[method]=function(...args){
        const data=args[index];
        if(data?.byteLength){
          const stride=data.BYTES_PER_ELEMENT||1;
          bytes+=args[4]?args[4]*stride:data.byteLength-(args[3]||0)*stride;
        }
        return send.apply(this,args);
      };
    }
    const consume=()=>{const value=bytes;bytes=0;return value;};
    counters.set(gl,consume);
    return consume;
  }
  // Use the game's own pipeline. Count the completed default-framebuffer
  // pass before pipeline.render restores the world-only counters.
  function attach({renderer:r,attached:{pipeline:p}}){
    if(seen.has(p))return;
    seen.add(p);
    const render=p.render,gl=r.getContext(),ext=gl.getExtension('EXT_disjoint_timer_query_webgl2');
    const queries=[],consume=bufferCounter(gl);
    function sample(row){
      if(!ext)return;
      while(queries.length && gl.getQueryParameter(queries[0].query,gl.QUERY_RESULT_AVAILABLE)){
        if(gl.getParameter(ext.GPU_DISJOINT_EXT)){
          for(const {query} of queries)gl.deleteQuery(query);
          queries.length=0;
        }else{
          const {query,target}=queries.shift();
          target.gpuMs=gl.getQueryParameter(query,gl.QUERY_RESULT)/1e6;
          gl.deleteQuery(query);
        }
      }
      // Sparse periodic samples alias shadow refreshes and alternating work.
      // Drop an observation instead of waiting on a busy driver.
      if(queries.length>=64)return;
      const query=gl.createQuery();
      if(!query)return;
      queries.push({query,target:row});
      gl.beginQuery(ext.TIME_ELAPSED_EXT,query);
      return true;
    }
    p.render=function(...args){
      const row={t:performance.now()},timing=sample(row),draw=r.render;
      const reset=r.info.autoReset;
      if(reset){r.info.autoReset=false;r.info.reset();}
      r.render=function(...args){
        const out=draw.apply(this,args);
        if(this.getRenderTarget()===null){
          row.calls=this.info.render.calls;
          row.triangles=this.info.render.triangles;
        }
        return out;
      };
      try{return render.apply(this,args);}
      finally{
        r.render=draw;
        r.info.autoReset=reset;
        if(timing)gl.endQuery(ext.TIME_ELAPSED_EXT);
        if(row.calls){
          row.at=performance.now();
          row.pipelineMs=row.at-row.t;
          row.bufferBytes=consume();
          Object.assign(row,r.info.memory);
          rows.push(row);
        }
      }
    };
  }
  function track(){
    if(window.__rb)attach(__rb);
    requestAnimationFrame(track);
  }
  track();
  g1.orbit=()=>{
    const start=performance.now();
    mark('orbit');
    let last=0;
    return new Promise(resolve=>requestAnimationFrame(function step(){
      const progress=Math.min(1,(performance.now()-start)/5000);
      const dx=Math.sin(progress*2*Math.PI)*150;
      a.scene.orbitCamera(dx-last,0);
      last=dx;
      if(progress<1)requestAnimationFrame(step);
      else resolve();
    }));
  };
  g1.meter=()=>({rows,ticks,marks:g1.marks});
  g1.drain=()=>{
    // Leave no history in the tab across long replay cycles and heap checks.
    g1.frames.length=0;
    return {rows:rows.splice(0),ticks:ticks.splice(0),marks:g1.marks.splice(0)};
  };
}
