// The innkeeper's lower face: a chin and a jaw line of her own, and a jaw that
// turns about the joint before the ear while the throat stays where it is.
// Everything is in units of her head (143 mm), x across, y up, z ahead, seen
// from the bind pose. Used by release-jumo-face.mjs.
export const unit={size:.143,at:[.0004,1.482,.0405]};
const smooth=(x,a,b)=>{const t=Math.min(1,Math.max(0,(x-a)/(b-a)));return t*t*(3-2*t);};
const bell=(x,m,s)=>Math.exp(-(((x-m)/s)**2));
const hinge=[.16,.02],swing=.120,lip=.168;
// Height of the lower edge of the jaw over depth, ear to chin.
const edge=z=>z<.05?-.13:-.13-.27*smooth(z,.05,.52);

export function reshape([x,y,z]){
  const a=Math.abs(x),ahead=smooth(z,.10,.40),throat=smooth(edge(z)-y,.0,.13)*(1-smooth(-y,.72,1.05))*smooth(z,-.30,.02);
  // Chin: down and a little ahead, rounded off to the sides.
  const chin=bell(a,0,.17)*smooth(-y,.19,.36)*(1-smooth(-y,.43,.62))*smooth(z,.28,.50);
  // The face tapers from the cheekbones; the full cheeks beside the mouth go.
  const taper=smooth(-y,-.02,.34)*ahead*(1-smooth(-y,.44,.60));
  const jowl=bell(a,.31,.10)*bell(y,-.21,.15)*ahead;
  const nx=x*(1-.05*taper*smooth(a,.03,.20)-.07*throat)-Math.sign(x)*.012*jowl;
  const ny=y-.022*chin;
  const nz=z+.012*chin-.010*jowl-.030*throat*smooth(z,.0,.2);
  return [nx,ny,nz];
}
// How far a point goes with the jaw. `old`: how far it went before, which knows
// one lip from the other along the cut.
export function share([x,y,z],old){
  const a=Math.abs(x),t=Math.min(1,a/lip);
  const side=smooth(.15-.56*z-y,-.02,.20)*smooth(z,.0,.20);
  const by=smooth(a,lip*.80,lip*1.5),low=smooth(-y,.17,.27);
  const front=old*(1-low)+low*Math.max(old,1-.25*t);
  const all=front*(1-by)+side*by*(.55+.45*low);
  return all*(1-smooth(edge(z)-y,.05,.26));
}
export function turned([x,y,z],w){
  const th=swing*w,c=Math.cos(th),s=Math.sin(th),v=y-hinge[0],d=z-hinge[1];
  return [0,v*c-d*s-v,v*s+d*c-d];
}
// The share the first jaw gave a point, read back from its shift.
export function oldShare([, y,z],d){
  const r=Math.hypot(y-.22,z+.02);
  return Math.min(1,Math.hypot(d[1],d[2])/(.095*Math.max(.05,r)));
}
// How much of a point the head carries; the chest has the rest. The whole jaw
// goes with the skull, and the turn is taken up by the throat below it.
export function carried([,y,z]){
  const front=smooth(z,-.25,.10),nape=smooth(y,-.66,-.24),throat=1-smooth(edge(z)-y,.06,.46);
  return nape+(throat-nape)*front;
}
