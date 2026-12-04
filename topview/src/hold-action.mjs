// The departure control follows the opening's explicit two-second hold.
export function bindHoldAction(button,confirmed){
  const events=new AbortController(),options={signal:events.signal};
  let timer,press;
  const cancel=()=>{
    clearTimeout(timer);timer=undefined;press=undefined;
    button.removeAttribute('data-held');
  };
  const start=key=>{
    if(press!==undefined)return;
    press=key;button.dataset.held='';
    timer=setTimeout(()=>{cancel();confirmed();},2000);
  };
  button.addEventListener('pointerdown',e=>{
    if(e.button!==0||!e.isTrusted)return;
    button.setPointerCapture(e.pointerId);start(e.pointerId);
  },options);
  button.addEventListener('pointermove',e=>{
    if(press!==e.pointerId)return;
    const r=button.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)cancel();
  },options);
  for(const type of ['pointerup','pointercancel','lostpointercapture','blur'])
    button.addEventListener(type,cancel,options);
  button.addEventListener('keydown',e=>{
    if(e.key!==' '&&e.key!=='Enter')return;
    e.preventDefault();if(e.isTrusted&&!e.repeat)start(e.key);
  },options);
  button.addEventListener('keyup',e=>{if(e.key===press){e.preventDefault();cancel();}},options);
  window.addEventListener('blur',cancel,options);
  document.addEventListener('visibilitychange',cancel,options);
  return ()=>{cancel();events.abort();};
}
