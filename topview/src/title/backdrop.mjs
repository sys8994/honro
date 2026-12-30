import {cameras,moon,ridge} from './land.mjs';

// The page draws the same ranges as an inline picture before anything else is
// fetched. Projected through the title camera, so the 3D view settles over it.
const tone=[['#3a4d5c','#33444f'],['#344653','#35454f'],['#2a3843','#34434d'],['#202b34','#313f48'],['#141c21','#2b3840']];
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
    const step=layer>2?.009:.018;
    for(let a=-1.05;a<=1.28;a+=step){
      const e=ridge(layer,a),p=at([Math.sin(a)*Math.cos(e),Math.sin(e),-Math.cos(a)*Math.cos(e)]);
      if(Math.abs(p[0])>wide*1.25)continue;
      path+=(path?'L':'M')+n(p[0])+' '+n(p[1]);
    }
    return `<path fill="url(#hb${layer})" d="${path}L${wide*1.3} ${tall}L${-wide*1.3} ${tall}Z"/>`;
  }).join('');
  const [mx,my]=at(moon),horizon=at([0,0,-1])[1];
  const lights=[[.0,-6,2.6],[1.3,60,3.4],[2.1,-70,2],[3.4,24,2.8],[4.2,-34,3.6]].map(([delay,x,r],i)=>
    `<circle style="animation-delay:${-delay*1.9}s" cx="${n(mx*.3-60+x)}" cy="${n(horizon+42+(i%3)*22)}" r="${r}"/>`).join('');
  return `<svg class="title-far title-far-${view}" viewBox="${-wide} 0 ${wide*2} ${tall}" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">`+
    `<circle cx="${n(mx)}" cy="${n(my)}" r="620" fill="url(#hbh)"/><circle cx="${n(mx)}" cy="${n(my)}" r="54" fill="#ccd0d2"/>${shapes}`+
    `<rect x="${-wide}" y="${n(horizon)}" width="${wide*2}" height="${n(tall-horizon)}" fill="url(#hbw)"/><g>${lights}</g></svg>`;
}
export function backdrop(){
  const band=(id,rows)=>`<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="120" x2="0" y2="560">${rows}</linearGradient>`;
  return `<svg class="title-far-defs" width="0" height="0" aria-hidden="true" focusable="false"><defs>`+
    `<radialGradient id="hbh"><stop offset="0" stop-color="#9fb0c2" stop-opacity=".78"/><stop offset=".3" stop-color="#7f90a2" stop-opacity=".5"/><stop offset="1" stop-color="#3a4859" stop-opacity="0"/></radialGradient>`+
    tone.map(([top,foot],i)=>band('hb'+i,`<stop offset="${.1*i}" stop-color="${top}"/><stop offset="1" stop-color="${foot}"/>`)).join('')+
    `<linearGradient id="hbw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#35454f"/><stop offset=".22" stop-color="#1c272c"/><stop offset="1" stop-color="#10171a"/></linearGradient>`+
    `</defs></svg>`+draw('landscape')+draw('portrait');
}
