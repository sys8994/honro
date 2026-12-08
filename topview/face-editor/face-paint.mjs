// Match the source-painted Hwigyeom facial hair on the same skin surface.
const smooth = (x,a,b) => {
  const t=Math.max(0,Math.min(1,(x-a)/(b-a)));
  return t*t*(3-2*t);
};
const bell = x => Math.exp(-(x*x));
const linear = x => x<=.04045?x/12.92:((x+.055)/1.055)**2.4;
export function facePaint(id,eye){
  if(id!=='hwigyeom')return null;
  const [,ey,ez]=eye;
  const coverage=(zone,[sx,y,z],p={})=>{
    const x=Math.abs(sx);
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
  const zones=['mustache','chin','side'];
  function edit(xyz,p,rgb){
    const [x,y,z]=xyz;
    if(z<ez-.150||z>ez-.045||Math.abs(x)>.065)return;
    let diff=0;
    for(const zone of zones) diff+=coverage(zone,xyz,p)-coverage(zone,xyz);
    if(Math.abs(diff)<1e-6)return;
    // This source mixes separate jaw and chin pigments with the skin.
    const skin=[.60,.47,.38], beard=[.202,.146,.105];
    for(let i=0;i<3;i++)rgb[i]=Math.max(0,rgb[i]+diff*(linear(beard[i])-linear(skin[i])));
  }
  return {coverage,edit};
}
