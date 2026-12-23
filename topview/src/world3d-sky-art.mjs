// Long Jirisan-like forest shoulders and two exposed granite complexes.
// Each row is a separate range, including open saddles where the next range shows through.
const ranges=[
  [[0,2.2],[19,5.5],[34,8.1],[44,8.2],[48,9.5,.46],[57,6.9],[65,8.1],[77,5.7],[93,1.3],
    [106,2.3],[117,6.8],[126,8.9],[143,10.8],[152,13.0],[156,13.8],[159,15.4,.72],[163,12.4],[165,12.25],
    [170,13.75,.58],[174,11.5],[180,10.9],[184,11.65],[194,8.6],[205,6.4],[220,3.1],[239,.5],
    [255,2.1],[273,4.5],[290,7.1],[306,9.2],[309,10.4],[312,13.1,.70],[315,10.05],[318,10.4],[322,11.6,.43],
    [328,8.6],[340,6.1],[351,2.4]],
  [[0,4.3],[19,2.5],[47,1.6],[75,4.2],[88,7.7],[98,9.4],[103,9.8],[106,11.5,.42],
    [114,9.4],[124,8.5],[137,9.9],[150,7.2],[163,5.3],[185,3.6],[201,5.2],
    [215,7.4],[229,9.2],[242,8.8],[253,8.1],[266,4.2],[278,3.4],
    [295,1.9],[317,3.3],[333,5.1],[346,4.7]],
  [[0,3.1],[18,4.4],[39,6.7],[53,6.2],[67,6.9],[78,5.3],[97,3.3],[119,3.1],
    [140,5.9],[156,7.7],[173,7.1],[188,6.6],[193,5.1],[208,4.6],[223,2.3],
    [242,3.2],[254,4.9],[268,7.2],[283,6.8],[298,5.6],[315,4.1],[334,2.1],[350,2.8]],
];

// Crest bearing, downhill drift, valley width, relief, exposed granite.
// Unshared bends and tributaries define what each mass does below its skyline.
const folds=[
  [[46,-11,8,.54],[56,16,6,.31],[77,12,9,.58],[123,-10,7,.40],[146,-14,8,.76,1],
    [159,8,4,.9,1],[170,15,5,.81,1],[185,18,9,.62],[199,19,10,.38],
    [277,-9,8,.48],[295,-15,6,.62],[312,10,6,.83,1],[324,18,7,.65,1],[344,16,9,.37]],
  [[339,14,10,.47],[74,-19,12,.58],[95,-6,7,.78],[110,14,9,.62,1],[134,18,12,.42],
    [211,-13,7,.55],[224,-11,6,.59],[241,13,9,.68],[254,17,6,.42],[269,14,7,.49]],
  [[29,-6,11,.34],[57,19,11,.43],[143,-10,10,.38],[165,16,12,.49],
    [253,-14,9,.36],[275,11,13,.52],[296,16,11,.32]],
];

const clamp01=x=>Math.max(0,Math.min(1,x));
const ease=t=>t*t*(3-2*t);
const blend=(a,b,t)=>a+(b-a)*t;
const angleDelta=(angle,center)=>(angle-center+540)%360-180;

export function reliefNoise(x,y,period=0){
  const ix=Math.floor(x),iy=Math.floor(y),fx=ease(x-ix),fy=ease(y-iy);
  function node(a,b){
    if(period)a=((a%period)+period)%period;
    let v=Math.imul(a,374761393)+Math.imul(b,668265263);
    v=Math.imul(v^(v>>>13),1274126177);
    return ((v^(v>>>16))>>>0)/4294967295;
  }
  return blend(blend(node(ix,iy),node(ix+1,iy),fx),
    blend(node(ix,iy+1),node(ix+1,iy+1),fx),fy);
}

export const mountainBand=128;
export function mountainPixels(width,crown){
  const pixels=new Uint8Array(width*mountainBand*12);
  for(let layer=0;layer<folds.length;layer++)for(let y=0;y<mountainBand;y++){
    // Padding keeps trilinear filtering from borrowing the adjacent range.
    const down=clamp01((y-5)/(mountainBand-11));
    for(let x=0;x<width;x++){
      const u=(x+.5)/width,bearing=u*360;
      const warp=reliefNoise(35*u,down*6+layer*7,35)-.5;
      let normal=0, granite=0, valley=0;
      for(const [center,drift,width,weight,rock] of folds[layer]){
        const axis=center+drift*(down*.62+down*down*.38);
        const q=angleDelta(bearing+warp*(3+5*down),axis)/(width*(.62+.72*down));
        if(Math.abs(q)>3)continue;
        const side=Math.exp(-q*q*1.7);
        normal+=q*side*weight;
        valley=Math.max(valley,Math.exp(-3*(q-.83)**2)*weight*down);
        if(rock)granite=Math.max(granite,side*weight*(1-down)*1.47);
      }
      const slope=reliefNoise(u*68-down*3,down*9+layer*13,68);
      const crowns=crown?crown(u*(62+layer*16)+down*.91,down*(3+layer)+layer*.37):
        reliefNoise(u*147+down*4,down*22+layer*19,147);
      const joints=reliefNoise(u*108-down*6,down*9+layer*24,108);
      const i=((layer*mountainBand+y)*width+x)*4;
      pixels[i]=Math.round(clamp01(.5+normal*.88+(slope-.5)*.22)*255);
      pixels[i+1]=Math.round(clamp01((granite-.18)*1.8)*(.52+joints*.48)*255);
      const textureWeight=(.52-.095*layer)*(1-clamp01(granite));
      pixels[i+2]=Math.round(clamp01(blend(slope,crowns,textureWeight)+.10*(1-granite))*255);
      pixels[i+3]=Math.round(clamp01(valley)*255);
    }
  }
  return pixels;
}


// Most slopes keep their smooth crowns. Exposed summits retain a controlled break in slope.
function ridgeAt(profile,angle){
  const n=profile.length;
  const next=profile.findIndex(([bearing])=>bearing>angle);
  const i=next<0?n-1:next-1;
  const [x0,y0,edge0=0]=profile[i];
  const [x1,y1,edge1=0]=profile[(i+1)%n];
  const [xBefore,yBefore]=profile[(i+n-1)%n];
  const [xAfter,yAfter]=profile[(i+2)%n];
  const arc=(a,b)=>(b-a+360)%360;
  const width=arc(x0,x1), slope=(y1-y0)/width;
  const tangent=(a,b)=>a*b>0?2*a*b/(a+b):0;
  const m0=tangent((y0-yBefore)/arc(xBefore,x0),slope);
  const m1=tangent(slope,(yAfter-y1)/arc(x1,xAfter));
  const t=(angle-x0)/width, t2=t*t, t3=t2*t;
  const rounded=(2*t3-3*t2+1)*y0+(t3-2*t2+t)*width*m0+
    (-2*t3+3*t2)*y1+(t3-t2)*width*m1;
  return blend(rounded,blend(y0,y1,t),Math.max(edge0,edge1));
}

export function skylinePixels(width,crown){
  const pixels=new Uint8Array(width*4);
  for(let x=0;x<width;x++){
    const bearing=(x+.5)/width*360;
    for(let layer=0;layer<ranges.length;layer++){
      const crest=ridgeAt(ranges[layer],bearing);
      const chisel=reliefNoise(bearing*128/360,2+layer,128)-.5;
      const exposed=folds[layer].some(([center,,span,,rock])=>rock&&Math.abs(angleDelta(bearing,center))<span*.85);
      const crowns=crown&&!exposed?crown(bearing*(62+16*layer)/360,.41+layer*.11)*(.23-.067*layer):0;
      pixels[x*4+layer]=Math.round((crest+chisel*.37+crowns+2)/18*255);
    }
    pixels[x*4+3]=255;
  }
  return pixels;
}

function seeded(seed){
  return ()=> {
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    return seed/4294967296;
  };
}

export function cloudPixels(size){
  const seededCloud=seeded(0x73191);
  const octaves=[4,8,16,32].map(count=>Array.from({length:count*count},seededCloud));
  const pixels=new Uint8Array(size*size);
  const ease=t=>t*t*(3-2*t);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    let density=0;
    for(let i=0;i<octaves.length;i++){
      const lattice=octaves[i],count=4<<i;
      const sx=x*count/size,sy=y*count/size;
      const ix=Math.floor(sx),iy=Math.floor(sy),tx=ease(sx-ix),ty=ease(sy-iy);
      const sample=(dx,dy)=>lattice[((iy+dy)%count)*count+(ix+dx)%count];
      const north=sample(0,0)*(1-tx)+sample(1,0)*tx;
      const south=sample(0,1)*(1-tx)+sample(1,1)*tx;
      density+=(north*(1-ty)+south*ty)*(.55/(1<<i));
    }
    pixels[y*size+x]=Math.round(255*density);
  }
  return pixels;
}

export function starPixels(width,height){
  const random=seeded(0x1457);
  const pixels=new Uint8Array(width*height);
  for(let i=0;i<210;i++){
    const x=Math.floor(random()*width),y=Math.floor(Math.asin(.08+.9*random())/Math.PI*height);
    const bright=i<14, strength=bright?210:42+110*random();
    for(let dy=-2;dy<=2;dy++)for(let dx=-2;dx<=2;dx++){
      const weight=Math.exp(-(dx*dx+dy*dy)/(bright?1.35:.66));
      const offset=(y+dy)*width+(x+dx+width)%width;
      pixels[offset]=Math.max(pixels[offset],Math.round(strength*weight));
    }
  }
  return pixels;
}
