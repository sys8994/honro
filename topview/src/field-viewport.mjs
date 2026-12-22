import {touchControls} from './control-style.mjs';
// Native Scene.size reads its canvas rect. Measure the same CSS-owned battle
// view before it exists, without copying the HUD's media/safe-area arithmetic.
export function measureFieldViewport(host,origin){
  if(!host?.isConnected||!host.firstElementChild)throw Error('Missing connected screen for battle viewport');
  const owner=host.firstElementChild,doc=host.ownerDocument;
  const probe=doc.createElement('main'),view=doc.createElement('div');
  probe.className='battle battle-screen tv-field';
  if(!touchControls())probe.setAttribute('data-desktop','');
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

// Keep the native entry shot in its HUD-safe rectangle, while drawing the
// additional world below it. Resizing the DOM canvas exposed the rest backdrop.
export function expandDepartureProjection(camera,viewport,width,height){
  const sx=viewport.width/width,sy=viewport.height/height;
  const ox=(2*viewport.left+viewport.width)/width-1,oy=1-(2*viewport.top+viewport.height)/height;
  const m=camera.projectionMatrix.elements;
  m[0]*=sx;m[5]*=sy;m[8]=m[8]*sx-ox;m[9]=m[9]*sy-oy;
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
}

export function clearFieldViewport(canvas){
  for(const property of ['left','top','width','height'])canvas.style.removeProperty(property);
}
