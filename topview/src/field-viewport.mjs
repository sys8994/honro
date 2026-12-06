// Native Scene.size reads its canvas rect. Measure the same CSS-owned battle
// view before it exists, without copying the HUD's media/safe-area arithmetic.
export function measureFieldViewport(host,origin){
  if(!host?.isConnected||!host.firstElementChild)throw Error('Missing connected screen for battle viewport');
  const owner=host.firstElementChild,doc=host.ownerDocument;
  const probe=doc.createElement('main'),view=doc.createElement('div');
  probe.className='battle battle-screen tv-field';
  probe.inert=true;probe.setAttribute('aria-hidden','true');
  probe.style.cssText='position:absolute;inset:0;visibility:hidden;pointer-events:none';
  view.className='battle-view';probe.append(view);
  try{
    host.append(probe);
    const rect=view.getBoundingClientRect();
    if(host.firstElementChild!==owner||![rect.left,rect.top,rect.width,rect.height].every(Number.isFinite)||
        rect.width<=0||rect.height<=0)throw Error('Invalid native battle viewport');
    return {left:rect.left-origin.left,top:rect.top-origin.top,width:rect.width,height:rect.height};
  }finally{probe.remove();}
}

export function blendFieldViewport(width,height,target,progress){
  const t=Math.max(0,Math.min(1,progress));
  return {left:target.left*t,top:target.top*t,
    width:width+(target.width-width)*t,height:height+(target.height-height)*t};
}

export function clearFieldViewport(canvas){
  for(const property of ['left','top','width','height'])canvas.style.removeProperty(property);
}
