// Streets of houses with storeys, and the ways up them. A chapter places by eye: these only see that a house stands on level ground,
// that stairs, galleries and roofs of `tools/genesis/act2/places/waterside.mjs` meet at their own heights, and that small things lie
// on the ground as it is. Nothing here keeps a place empty.
export const face=a=>[Math.sin(a*Math.PI/180),Math.cos(a*Math.PI/180)];
// The outside stairs each house was given a gap in its railing for: [step, side, along, edge, height]. `street().climb(id)` builds them.
const climbs={'two-board':[['ground','front',-.15,2.5,-.2]],'two-board/back':[['ground','back',.55,2.5,-.2]],'two-porter':[['ground','front',-.95,2.55,-.16]],
  'inn':[['ground','back',3.6,2.65,-.2],['upper','back',-1.17,2.6,3.3]],'inn/roof':[['roof','back',2.05,2.6,6.2]],
  'three-store':[['ground','right',.665,3.1,-.2],['upper','right',.4,3.1,3.3]],'three-corner':[['ground','right',.665,2.95,-.2],['upper','right',.4,2.95,3.3]],'three-loft/upper':[['upper','front',0,2.55,3.3]]};
// Houses that were drawn with more than one face; the outline and the floors are the same, and along a street they take turns.
const faces={'act3-low-hut':3,'act3-two-front':2,'act3-two-round':2};
export function street(k){
  const met={};
  const homes={},part='town',deg=180/Math.PI,solid=asset=>k.doodads[asset].act1Model.solid;
  const aloft={pad:false,airborne:true,floor:true};
  // Small things lie on the ground as it is.
  const lie=(id,asset,[x,y],o={})=>k.lay(k=>k.prop(id,asset,[x,y],{...o,pad:false,airborne:true,z:+(k.ground(x,y)+.03).toFixed(2)}));
  const stand=(id,asset,at,yaw=0,scale=1)=>lie(id,'act3-'+asset,at,{yaw,scale});
  // A house stands on ground made level for it, at a height that was chosen.
  const house=(id,asset,[x,y,z],yaw)=>{const s=solid(asset),r=+(Math.hypot(s[0],s[1])/2+.3).toFixed(2);k.shelf(id+'-seat',[x,y,z],{r,lip:1.7,exact:true});return k.prop(id,asset,[x,y],{yaw,pad:r});};
  // One of a row: the ground is cut to its own foot and no further. `front` is the way it looks.
  const town=(id,kind,[x,y,z],front,axes=[1,1,1])=>{const n=faces[kind]??1,asset=kind+['','-b','-c'][(met[kind]=(met[kind]??-1)+1)%n],s=solid(asset),t=Math.atan2(front[0],front[1]),c=Math.cos(t),v=Math.sin(t),w=s[0]*axes[0]/2+.1,d=s[1]*axes[1]/2+.1;homes[id]={x,y,z,t,axes,asset:kind.slice(5)};
    k.shelf(id+'-seat',[x,y,z],{shape:[{polygon:[[-w,-d],[w,-d],[w,d],[-w,d]].map(([a,b])=>[+(x+a*c+b*v).toFixed(2),+(y-a*v+b*c).toFixed(2)])}],lip:.9,exact:true});
    return k.prop(id,asset,[x,y],{face:[x+front[0]*20,y+front[1]*20],axes,...aloft,z:z+.02,part});};
  // What is built against a house is given in the house's own measures: [along its front, out from its middle], height over its ground.
  const fit=(id,home,asset,[a,b],up,turn=0,axes)=>{const h=homes[home],c=Math.cos(h.t),v=Math.sin(h.t);return k.prop(id,'act3-'+asset,[+(h.x+a*c+b*v).toFixed(3),+(h.y-a*v+b*c).toFixed(3)],{yaw:h.t*deg+turn,...(axes&&{axes}),...aloft,z:+(h.z+.02+up).toFixed(3),part});};
  // A stair along one side of a house, `edge` from its middle; going up it, the house is on the right. One that starts on the ground has a level foot.
  const flight=(id,home,kind,side,along,edge,up)=>{const o=edge+.5,foot=.5*.245*14+.55;
    if(kind==='ground'){const h=homes[home],c=Math.cos(h.t),v=Math.sin(h.t),[a,b]={back:[along+foot,-o],right:[o,along+foot],left:[-o,along-foot],front:[along-foot,o]}[side];k.shelf(id+'-foot',[+(h.x+a*c+b*v).toFixed(2),+(h.y-a*v+b*c).toFixed(2),h.z],{r:.95,lip:1.2,exact:true});}
    const [at,turn]={back:[[along,-o],0],right:[[o,along],-90],left:[[-o,along],90],front:[[along,o],180]}[side];return fit(id,home,'steep-flight-'+kind,at,up,turn);};
  const climb=(id,at='')=>climbs[homes[id].asset+(at&&'/'+at)].forEach(([kind,...row])=>flight(`${id}-${kind}`,id,kind,...row));
  const plank=(id,[x,y,z],yaw=0,long=1)=>k.prop(id,'act3-roof-plank',[x,y],{yaw,axes:[long,1,1],...aloft,z,part});
  const between=(id,asset,long,[x0,y0],[x1,y1],z,o)=>k.prop(id,asset,[(x0+x1)/2,(y0+y1)/2],{yaw:-Math.atan2(y1-y0,x1-x0)*deg,axes:[+(Math.hypot(x1-x0,y1-y0)/long).toFixed(3),1,1],pad:false,airborne:true,z,...o});
  // A covered way from one gallery to another, and paper lamps on a rope.
  const sky=(id,a,b,z)=>between(id,'act3-sky-walk',4.2,a,b,z,{floor:true,part});
  const lamps=(id,a,b,z)=>between(id,'act3-lamp-line',6,a,b,z,{part:'lights'});
  return {homes,lie,stand,house,town,fit,flight,climb,plank,sky,lamps};
}
