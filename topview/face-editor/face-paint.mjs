// The painted features share the coordinates of retarget_damheo.py and
// aesthetic_head.py. Evaluate old and new coverage on the same skin surface.
const smooth = (x,a,b) => {
  const t=Math.max(0,Math.min(1,(x-a)/(b-a)));
  return t*t*(3-2*t);
};
const bell = x => Math.exp(-(x*x));
const linear = x => x<=.04045?x/12.92:((x+.055)/1.055)**2.4;
const strokes = {
  brow:[[.014,1.568,.002],[.024,1.574,.004],[.039,1.574,.004],[.052,1.570,.003],[.060,1.563,.001]],
  mustache:[[.007,1.511,.003],[.016,1.507,.005],[.029,1.502,.005],[.041,1.488,.001]],
  side:[[.060,1.526,.001],[.057,1.501,.004],[.051,1.482,.004],[.037,1.468,.004],[.022,1.457,.004]]
};
function stroke(x,z,rows,feather){
  let alpha=0;
  for(let i=1;i<rows.length;i++){
    const [x0,z0,w0]=rows[i-1], [x1,z1,w1]=rows[i];
    const dx=x1-x0,dz=z1-z0;
    const t=Math.max(0,Math.min(1,((x-x0)*dx+(z-z0)*dz)/(dx*dx+dz*dz)));
    const width=w0+(w1-w0)*t;
    alpha=Math.max(alpha,1-smooth(Math.hypot(x-x0-dx*t,z-z0-dz*t),width*.75,width+feather));
  }
  return alpha;
}

export function facePaint(id,eye){
  if(!['damheo','hwigyeom'].includes(id))return null;
  const mature=id==='damheo';
  const [,ey,ez]=eye;
  const coverage=(zone,[sx,y,z],p={})=>{
    const x=Math.abs(sx);
    if(mature){
      if(zone==='brow'){
        const k=x-.037;
        const a=.25*(p.browAngle??0);
        const u=(k-.005*(p.browGap??0))/(1+.20*(p.browLength??0))+.037;
        const lift=.006*(p.browHeight??0)+k*a+.004*(p.browCurve??0)*(1-bell(k/.017));
        const rows=strokes.brow.map(([i,j,w])=>[i,j,w*(1+.4*(p.browThickness??0))]);
        return .93*smooth(-y,.065,.114)*stroke(u,z-lift,rows,.0014);
      }
      if(zone==='mustache'){
        const u=x/(1+.20*(p.mustache0??0));
        const offset=.006*(p.mustache2??0)*smooth(x,.008,.042);
        const width=1+.32*(p.mustache1??0);
        const rows=strokes.mustache.map(([i,j,w])=>[i,j,w*width]);
        const lip=1.497-.016*smooth(x,.016,.043);
        return smooth(-y,.065,.114)*smooth(z-lip,.002,.005)*stroke(u,z+offset,rows,.0015);
      }
      const u=.053+(x-.053)/(1+.24*(p.side0??0));
      const rows=strokes.side.map(([x,z,w])=>[x,z,w*(1+.32*(p.side1??0))]);
      return stroke(u,z+.008*(p.side2??0),rows,.0018)*smooth(-y,.010,.075);
    }
    const u=x/(1+.20*(p[zone+'0']??0));
    const offset=.007*(p[zone+'2']??0);
    const width=1+.33*(p[zone+'1']??0);
    const dz=z-ez, q=dz+offset;
    const grain=.94+.06*Math.sin(675*x+1039*z+405*y);
    if(zone==='mustache'){
      const lip=-.0645-.010*smooth(x,.010,.032);
      const ridge=-.0645-.010*smooth(u,.010,.032)+.0064;
      if(Math.abs(q-ridge)>.012)return 0;
      return .89*grain*bell((q-ridge)/(.0032*width))*(1-smooth(u,.018,.031))*
        smooth(ey-y,-.004,.015)*smooth(u,.001,.005)*smooth(dz-lip,.002,.004);
    }
    if(dz>-.078||Math.abs(q+.107)>.042)return 0;
    if(zone==='side'){
      const rear=smooth(y,ey-.020,ey+.047);
      return .65*grain*bell((q+.109-.015*rear)/(.0075*width))*smooth(u,.009,.037)*
        smooth(y,ey-.048,ey-.015)*(1-smooth(y,ey+.038,ey+.063));
    }
    const chin=.71*bell((q+.111)/(.0108*width))*Math.exp(-((u/.023)**4))*smooth(ey-y,-.009,.014);
    const soul=.46*bell(u/.009)*bell((q+.089)/(.0055*width))*smooth(ey-y,-.006,.020);
    return grain*Math.max(chin,soul)*smooth(-dz,.078,.082);
  };
  const zones=mature?['brow','mustache','side']:['mustache','chin','side'];
  function edit(xyz,p,rgb){
    const [sx,y,z]=xyz, x=Math.abs(sx);
    if(mature&&(z<1.464||z>1.596||y>-.010||x>.083))return;
    let a=0,b=0;
    for(const zone of zones){
      a+=coverage(zone,xyz);
      b+=coverage(zone,xyz,p);
    }
    if(Math.abs(a-b)<1e-6)return;
    if(!mature){
      // This source mixes a separate jaw and chin layer. Change its
      // pigmentation without replacing the underlying lip or skin palette.
      const skin=[.60,.47,.38], beard=[.202,.146,.105];
      for(let i=0;i<3;i++)rgb[i]=Math.max(0,rgb[i]+(b-a)*(linear(beard[i])-linear(skin[i])));
      return;
    }
    const facing=smooth(-y,.065,.114);
    const crease=bell((x-.034)/.026)*bell((z-1.542)/.012);
    const lip=bell(x/.029)*bell((z-1.493)/.007);
    const forehead=bell((z-1.595-.003*Math.cos(x*59))/.0018)*bell(x/.043);
    const base=[.679,.525,.418], ridge=[.051,.057,.055], lips=[.014,.050,.046], lines=[.023,.026,.026];
    const silver=.395+.037*Math.sin(277*x+165*z);
    a=Math.min(1,a); b=Math.min(1,b);
    for(let i=0;i<3;i++){
      const skin=base[i]-facing*(crease*ridge[i]+lip*lips[i]+forehead*lines[i]);
      const paint=silver-i*.030;
      rgb[i]=Math.max(0,Math.min(1,rgb[i]+linear(skin+(paint-skin)*b)-linear(skin+(paint-skin)*a)));
    }
  }
  return {coverage,edit};
}
