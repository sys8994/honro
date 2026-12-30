import {cameras,cord,lantern,places,ridge} from './land.mjs';

// The page draws the same ranges as an inline picture before anything else is
// fetched. Projected through the title camera, so the 3D view settles over it.
const tone=[['#48545a','#56636a'],['#414c52','#54616a'],['#373f44','#516067'],['#2d3538','#4d5a60']];
const tall=1000;
function lens({eye,target,fov}){
  const length=v=>Math.hypot(...v),unit=v=>v.map(n=>n/length(v)),cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
  const ahead=unit(target.map((n,i)=>n-eye[i])),right=unit(cross(ahead,[0,1,0])),up=cross(right,ahead),focal=tall/2/Math.tan(fov*Math.PI/360);
  const dot=(a,b)=>a.reduce((s,n,i)=>s+n*b[i],0);
  return d=>{const w=dot(d,ahead);return [dot(d,right)/w*focal,tall/2-dot(d,up)/w*focal];};
}
function draw(view){
  const at=lens(cameras[view]),wide=view==='landscape'?1250:520,n=v=>Math.round(v);
  const shapes=tone.map((_,layer)=>{
    let path='';
    const step=layer>1?.009:.018;
    for(let a=-1.05;a<=1.28;a+=step){
      const e=ridge(layer,a),p=at([Math.sin(a)*Math.cos(e),Math.sin(e),-Math.cos(a)*Math.cos(e)]);
      if(Math.abs(p[0])>wide*1.25)continue;
      path+=(path?'L':'M')+n(p[0])+' '+n(p[1]);
    }
    return `<path fill="url(#hb${layer})" d="${path}L${wide*1.3} ${tall}L${-wide*1.3} ${tall}Z"/>`;
  }).join('');
  const horizon=at([0,0,-1])[1],{eye}=cameras[view],[hx,hy,hz]=places.hook,[lx,ly]=at([hx-eye[0],hy-cord-lantern*.19-eye[1],hz-eye[2]]);
  // Someone's lantern is the first thing there. The river and the tree come to it.
  return `<svg class="title-far title-far-${view}" viewBox="${-wide} 0 ${wide*2} ${tall}" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">${shapes}`+
    `<rect x="${-wide}" y="${n(horizon)}" width="${wide*2}" height="${n(tall-horizon)}" fill="url(#hbw)"/>`+
    `<g><circle cx="${n(lx)}" cy="${n(ly)}" r="150" fill="url(#hbh)"/><rect x="${n(lx-11)}" y="${n(ly-15)}" width="22" height="30" rx="3" fill="#e2a45c"/></g></svg>`;
}
export function backdrop(){
  const band=(id,rows)=>`<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="120" x2="0" y2="560">${rows}</linearGradient>`;
  return `<svg class="title-far-defs" width="0" height="0" aria-hidden="true" focusable="false"><defs>`+
    `<radialGradient id="hbh"><stop offset="0" stop-color="#e09a50" stop-opacity=".42"/><stop offset=".35" stop-color="#b98350" stop-opacity=".14"/><stop offset="1" stop-color="#8c7458" stop-opacity="0"/></radialGradient>`+
    tone.map(([top,foot],i)=>band('hb'+i,`<stop offset="${.1*i}" stop-color="${top}"/><stop offset="1" stop-color="${foot}"/>`)).join('')+
    `<linearGradient id="hbw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#596669"/><stop offset=".3" stop-color="#3a4549"/><stop offset="1" stop-color="#20282b"/></linearGradient>`+
    `</defs></svg>`+draw('landscape')+draw('portrait');
}
