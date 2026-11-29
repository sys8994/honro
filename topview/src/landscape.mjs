import {fieldExterior,exteriorPath} from './field-exterior.mjs';
// The bank tiles include the two receiving decks, gravel shelf and contact
// shadows. Their transparent river opens onto two independently moving surfaces.
const asset=(name,folder='yeonmok')=>new URL('../assets/terrain/'+folder+'/'+name,import.meta.url).href;
export function fieldLandscape(canvas,map,field,grass){
  const {width,height,tile,density:d}=field;
  if(field.visualHash!==map.meta.visualHash||field.revision!==map.meta.revision||width!==map.width*map.tileWidth||height!==map.height*map.tileHeight)
    throw Error('연목 지형 베이크와 지도 판본이 다릅니다.');
  const box=document.createElement('div'),plane=document.createElement('div'),river=document.createElement('div');
  box.className='tv-ground';box.setAttribute('aria-hidden','true');plane.className='tv-ground-map';
  box.append(plane);canvas.before(box);plane.style.width=width*d+'px';plane.style.height=height*d+'px';
  const exterior=fieldExterior(plane,map,field,grass);
  const wet=map.river.flat(2).map(p=>p[0]),x0=Math.max(0,wet.length?Math.floor(Math.min(...wet))-2:0),x1=Math.min(width,wet.length?Math.ceil(Math.max(...wet))+2:0);
  river.className='tv-current';
  const style=map.relief?.waterStyle||({2:'ford',5:'basin'})[map.meta.stage];
  if(style)river.dataset.water=style;
  plane.append(river);
  for(const [name,sizeX,sizeY] of [['current',240,172],['ripples',155,102]]){
    const sheet=document.createElement('div');
    sheet.className='tv-water-'+name;sheet.style.backgroundImage='url('+asset(name+'.webp')+')';
    sheet.style.setProperty('--tile-x',sizeX*d+'px');sheet.style.setProperty('--tile-y',sizeY*d+'px');river.append(sheet);
  }
  const distances=[];
  for(const [index,rings] of (map.relief?.void||[]).entries()){
    const clip=document.createElement('div'),distant=document.createElement('div');
    const contours=rings.map(ring=>ring.map(([x,y],i)=>(i?'L':'M')+(x*d).toFixed(2)+' '+(y*d).toFixed(2)).join('')+'Z').join('');
    const xs=rings[0].map(p=>p[0]),ys=rings[0].map(p=>p[1]);
    const x=Math.min(...xs),y=Math.min(...ys),spanX=Math.max(...xs)-x,spanY=Math.max(...ys)-y;
    const winding=rings[0].reduce((area,[x,y],i,ring)=>{
      const [nx,ny]=ring[(i+1)%ring.length];return area+x*ny-y*nx;
    },0);
    const missing=exterior.sides.map(side=>exteriorPath(side.valleys[index],d,side.sign!==Math.sign(winding))).join('');
    const extensions=exterior.sides.flatMap(side=>side.valleys[index]);
    const extended=extensions.flat();
    const valleyLeft=Math.min(x,...extended.map(p=>p[0])),valleyRight=Math.max(x+spanX,...extended.map(p=>p[0]));
    const valleyTop=Math.min(y,...extended.map(p=>p[1])),valleyBottom=Math.max(y+spanY,...extended.map(p=>p[1]));
    const margin=55,midX=x+spanX/2,midY=y+spanY/2;
    Object.assign(clip.style,{position:'absolute',inset:'0',clipPath:'path("'+contours+missing+'")'});
    Object.assign(distant.style,{position:'absolute',left:(valleyLeft-margin)*d+'px',top:(valleyTop-margin)*d+'px',
      width:(valleyRight-valleyLeft+2*margin)*d+'px',height:(valleyBottom-valleyTop+2*margin)*d+'px',
      backgroundImage:'url('+new URL('../assets/terrain/valley-depth.webp',import.meta.url)+')',
      backgroundSize:'cover',backgroundPosition:'center',filter:'saturate(.84) brightness(.77)'});
    clip.append(distant);plane.append(clip);distances.push({distant,midX,midY,margin});
  }
  const tiles=[];
  for(let y=0;y<height;y+=tile)for(let x=0;x<width;x+=tile){
    const el=document.createElement('div'),w=Math.min(tile,width-x),h=Math.min(tile,height-y);
    el.className='tv-bank-tile';
    Object.assign(el.style,{left:x*d+'px',top:y*d+'px',width:w*d+'px',height:h*d+'px',
      backgroundImage:'url('+asset('preview.webp',field.folder)+')',backgroundSize:width*d+'px '+height*d+'px',backgroundPosition:-x*d+'px '+-y*d+'px'});
    // A baked polygon closed along the rectangular image boundary once
    // looked like a gravel dam. Trim that artificial cap at open channels.
    for(const side of exterior.sides){
      if(side.sign<0?x!==0:x+w!==width)continue;
      const outer=(side.edge-x)*d,inner=outer-side.sign*12*d;
      const cuts=side.water.map(curve=>[
        Math.max(0,(curve[0][1]-y)*d),Math.min(h*d,(curve.at(-1)[1]-y)*d)
      ]).filter(([a,b])=>b>a);
      if(cuts.length){
        const mask=cuts.map(([a,b])=>`M${outer} ${a}H${inner}V${b}H${outer}Z`).join('');
        el.style.clipPath=`path(evenodd,"M0 0H${w*d}V${h*d}H0Z${mask}")`;
      }
    }
    plane.append(el);tiles.push({el,x,y,w,h,url:asset('bank-'+x/tile+'-'+y/tile+'.webp',field.folder)});
  }
  // Base saturation was baked at the chapter's opening daylight. Native
  // clock multiplication colours land, river and actors in one compositor layer.
  const tint=document.createElement('div');tint.className='tv-light';canvas.after(tint);
  let lastTint='',lastPose='',waterLeft,waterRight;
  function placeCurrent(view){
    const left=view.x<0&&exterior.sides[0].water.length?-exterior.reach:x0;
    const right=view.right>width&&exterior.sides[1].water.length?width+exterior.reach:x1;
    if(left===waterLeft&&right===waterRight)return;
    waterLeft=left;waterRight=right;
    river.style.left=left*d+'px';river.style.width=(right-left)*d+'px';
    // Keep the existing flow phase as the painted area grows into either bank.
    for(const sheet of river.children)sheet.style.backgroundPositionX=(x0-left)*d+'px';
  }
  function grade(g){
    const tintColor=g?'rgba('+g.mul[0].map(Math.round).join(',')+','+g.mul[1].toFixed(3)+')':'transparent';
    if(tintColor===lastTint)return;tint.style.backgroundColor=tintColor;lastTint=tintColor;
  }
  function place(cx,cy,k,w,h,lens){
    const pose=[cx,cy,k,w,h,lens.strength].join('|');if(pose===lastPose)return;lastPose=pose;
    for(const {distant,midX,midY,margin} of distances){
      const shift=v=>Math.tanh(v*.09/margin)*margin*d;
      distant.style.transform='translate('+shift(cx-midX)+'px,'+shift(cy-midY)+'px)';
    }
    plane.style.transform=lens.css(0,0,1/d);
    const view=lens.view;
    exterior.place(view);placeCurrent(view);
    for(const t of tiles){
      if(t.requested||t.x>view.right+60||t.x+t.w<view.x-60||t.y>view.bottom+60||t.y+t.h<view.y-60)continue;
      t.requested=true;const image=new Image();image.src=t.url;
      image.decode().then(()=>{
        t.el.style.backgroundImage='url('+t.url+')';t.el.style.backgroundSize='100% 100%';t.el.style.backgroundPosition='0 0';
      }).catch(()=>{t.requested=false;});
    }
  }
  return {place,grade};
}
