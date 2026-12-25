import {touchControls} from '../../control-style.mjs';

// Walking uses the battle's own hands: the same keys, the same left pad in the
// same corner. Anything else on the picture looks round.
const keys={KeyW:[0,1],KeyS:[0,-1],KeyA:[-1,0],KeyD:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1],ArrowLeft:[-1,0],ArrowRight:[1,0]};

export function bindWalk(host,{blocked,look}){
  const events=new AbortController(),options={signal:events.signal},held=new Set(),push={x:0,y:0};
  const stick=document.createElement('div'),knob=document.createElement('i'),drags=new Map();
  stick.className='ui2-walk-stick';stick.setAttribute('aria-hidden','true');stick.append(knob);
  let finger=null,lean={x:0,y:0};
  const showStick=()=>{stick.hidden=!touchControls();};
  function read(){
    let x=lean.x,y=lean.y;
    for(const code of held){x+=keys[code][0];y+=keys[code][1];}
    const size=Math.max(1,Math.hypot(x,y));
    push.x=x/size;push.y=y/size;
  }
  function release(){
    held.clear();finger=null;lean={x:0,y:0};knob.style.transform='';drags.clear();look.held=false;read();
  }
  function tilt(event){
    const r=stick.getBoundingClientRect(),x=event.clientX-r.left-r.width/2,y=event.clientY-r.top-r.height/2,m=Math.hypot(x,y);
    const size=Math.min(1,Math.max(0,(m-5)/Math.max(1,r.width*.41-5)));
    lean={x:m?x/m*size:0,y:m?-y/m*size:0};
    knob.style.transform=`translate(${lean.x*16}px,${-lean.y*16}px)`;read();
  }
  for(const type of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture'])stick.addEventListener(type,event=>{
    event.stopPropagation();event.preventDefault();
    if(type==='pointerdown'){
      if(finger!==null||blocked())return;
      finger=event.pointerId;stick.setPointerCapture(finger);tilt(event);
    }else if(finger===event.pointerId){
      if(type==='pointermove')tilt(event);
      else{finger=null;lean={x:0,y:0};knob.style.transform='';read();}
    }
  },{...options,passive:false});
  window.addEventListener('keydown',event=>{
    if(!keys[event.code]||event.ctrlKey||event.metaKey||event.altKey||blocked()||
      event.target?.closest?.('input,textarea,select,[contenteditable]:not([contenteditable="false"])'))return;
    event.preventDefault();
    // A key already down when the walk begins, or a menu closes, still counts.
    held.add(event.code);read();
  },{...options,capture:true});
  window.addEventListener('keyup',event=>{if(held.delete(event.code))read();},{...options,capture:true});
  window.addEventListener('blur',event=>{if(event.target===window)release();},options);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)release();},options);
  host.addEventListener('pointerdown',event=>{
    if(event.button!==0||blocked()||event.target.closest('button,a,.ui2-walk-stick'))return;
    drags.set(event.pointerId,{x:event.clientX,y:event.clientY});look.held=true;
    host.setPointerCapture(event.pointerId);showStick();
  },options);
  host.addEventListener('pointermove',event=>{
    const at=drags.get(event.pointerId);
    if(!at||blocked())return;
    look.drag(event.clientX-at.x,event.clientY-at.y);at.x=event.clientX;at.y=event.clientY;
  },options);
  for(const type of ['pointerup','pointercancel','lostpointercapture'])host.addEventListener(type,event=>{
    drags.delete(event.pointerId);look.held=drags.size>0;
  },options);
  showStick();host.append(stick);
  return {push,stick,release,
    get held(){return held.size>0||finger!==null;},
    dispose(){release();events.abort();stick.remove();}};
}
