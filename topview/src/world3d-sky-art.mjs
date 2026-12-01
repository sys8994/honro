// Angular profiles in degrees, clockwise from world +X toward world +Z.
// The ranges follow long, asymmetric Korean ridgelines: broad shoulders, a few
// exposed summits, and unequal saddles. Each row wraps independently.
const ranges=[
  [[0,4.4],[16,6.6],[26,9.2],[34,8.4],[46,8.6],[55,5.9],[71,4.2],[88,5.1],
    [107,7.6],[123,11.9],[130,12.1],[141,11],[154,8.7],[170,3.7],[186,3.3],
    [206,5.6],[213,6.5],[227,7.1],[242,4.8],[263,3.9],[276,6.3],[293,9.2],
    [310,7.7],[319,8.4],[329,5.7],[350,4.2]],
  [[0,2.1],[14,3.1],[27,4.6],[39,3.6],[58,1.4],[74,2],[83,3.9],[99,7.3],
    [106,6.9],[115,7.6],[126,6.2],[153,4.4],[164,4.4],[180,6.3],[189,9.7],
    [196,8.7],[208,6.4],[218,4],[232,2.2],[249,1.1],[263,2.8],[274,3.9],
    [290,4.6],[298,3.5],[310,1.6],[328,3.9],[341,4.5],[354,2.9]],
  [[0,1.3],[12,2.4],[34,.7],[52,.45],[72,1.5],[87,4.3],[96,4],[107,5.5],
    [113,4.7],[128,2.3],[140,1.2],[164,.3],[177,1.4],[186,3.4],[198,3],
    [211,1.3],[232,.65],[249,.9],[265,2.5],[278,6.5],[285,6.3],[293,4.4],
    [306,3.9],[316,1.1],[332,.45],[350,1.15]],
];

// Monotone cubic interpolation keeps authored crests and saddles from overshooting.
function ridgeAt(profile,angle){
  const n=profile.length;
  const next=profile.findIndex(([bearing])=>bearing>angle);
  const i=next<0?n-1:next-1;
  const [x0,y0]=profile[i];
  const [x1,y1]=profile[(i+1)%n];
  const [xBefore,yBefore]=profile[(i+n-1)%n];
  const [xAfter,yAfter]=profile[(i+2)%n];
  const arc=(a,b)=>(b-a+360)%360;
  const width=arc(x0,x1), slope=(y1-y0)/width;
  const tangent=(a,b)=>a*b>0?2*a*b/(a+b):0;
  const m0=tangent((y0-yBefore)/arc(xBefore,x0),slope);
  const m1=tangent(slope,(yAfter-y1)/arc(x1,xAfter));
  const t=(angle-x0)/width, t2=t*t, t3=t2*t;
  return (2*t3-3*t2+1)*y0+(t3-2*t2+t)*width*m0+
    (-2*t3+3*t2)*y1+(t3-t2)*width*m1;
}

export function skylinePixels(width){
  const pixels=new Uint8Array(width*4);
  for(let x=0;x<width;x++){
    const bearing=(x+.5)/width*360;
    for(let layer=0;layer<ranges.length;layer++){
      // Slight rock outcrops vary along established shoulders at subordinate scale.
      const turn=bearing*Math.PI/180;
      const detail=(.15*Math.sin(turn*31+layer*2)+.09*Math.sin(turn*53+.4*layer))*
        (.6+.4*Math.sin(7*turn-2*layer));
      pixels[x*4+layer]=Math.round((ridgeAt(ranges[layer],bearing)+detail+1)/14*255);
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
