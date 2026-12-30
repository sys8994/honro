// Real motion on a machine without a graphics card.
//
// There a frame takes seconds, so stills are all one ever sees, and stills hide
// what is wrong with a movement. Paste this into the running page (dev build,
// `__rb` present): it takes over the page's clock, so frames come only when
// pumped and every pump is the same thirtieth of a second the player gets.
//
//   CK.hold();                       the game waits
//   CK.pump(33,false);               one frame passes, unseen
//   CK.pump(33,true);                one frame passes and is drawn; copy the
//                                    canvas in the same task, it is not kept
//   CK.free();                       real time again
//
// Look through the player's own lens, at consecutive frames, with everything
// that moves together moving: a face speaks while the head turns.
if(!globalThis.CK){const real=performance.now.bind(performance),dn=Date.now.bind(Date),ownR=requestAnimationFrame.bind(window);const C=globalThis.CK={now:real(),q:new Map(),id:1e6,real,held:false,depth:0};
 const d0=dn(),r0=real();
 performance.now=()=>C.held?C.now:real();Date.now=()=>C.held?d0+C.now-r0:dn();
 window.requestAnimationFrame=f=>{if(!C.held)return ownR(f);const i=++C.id;C.q.set(i,f);return i;};const oc=cancelAnimationFrame.bind(window);window.cancelAnimationFrame=i=>C.q.delete(i)||oc(i);
 C.hold=()=>{C.now=real();C.held=true;};C.free=()=>{C.held=false;const q=[...C.q.values()];C.q.clear();for(const f of q)ownR(f);};
 C.pump=(ms,draw)=>{const R=__rb.renderer,gl=R.getContext(),m=R.shadowMap;
  if(C.gl!==gl){C.gl=gl;for(const n of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){const o=gl[n].bind(gl);gl[n]=(...a)=>{if(!C.held||C.draw||C.depth||C.sky)o(...a);};}}
  if(!m.render.seen){const o=m.render,w=m.render=function(...a){C.depth++;try{return o.apply(this,a);}finally{C.depth--;}};w.seen=true;}
  if(!R.setRenderTarget.seen){const o=R.setRenderTarget,w=R.setRenderTarget=function(t,...a){C.sky=!!t?.texture?.isPMREMTexture;return o.call(this,t,...a);};w.seen=true;}
  C.draw=draw;C.now+=ms;const q=[...C.q.values()];C.q.clear();for(const f of q)f(C.now);};}
