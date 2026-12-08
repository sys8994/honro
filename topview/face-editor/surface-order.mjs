// Bind-space cloth sections and head landmarks in Blender metres. Section
// interpolation transports pleats, open edges and the thickness of the layers.
export const sections = {
  seolo:{waist:1.103,below:.963,hip:.834,knee:.522,hem:.215,depth:.005},
  hwigyeom:{waist:.995,below:.910,hip:.805,knee:.530,hem:.290,depth:.016},
  damheo:{waist:.920,below:.829,hip:.704,knee:.470,hem:.267,depth:-.006},
  sodan:{waist:.856,below:.797,hip:.693,knee:.481,hem:.286,depth:-.014}
};

export const faceLandmarks = {
  seolo:{mouth:1.537,nose:1.579,jaw:1.497,chin:1.486},
  hwigyeom:{mouth:1.619,nose:1.650,jaw:1.582,chin:1.567},
  damheo:{mouth:1.493,nose:1.527,jaw:1.468,chin:1.454},
  sodan:{mouth:1.454,nose:1.478,jaw:1.430,chin:1.418}
};

export function smooth(x,a,b){
  const t=Math.max(0,Math.min(1,(x-a)/(b-a)));
  return t*t*(3-2*t);
}
const bound=(a,l,h)=>Math.min(h,Math.max(l,a));
const add=(a,b)=>{for(let i=0;i<3;i++)a[i]+=b[i];};
const difference=(a,b)=>a.map((v,i)=>v-b[i]);
const bell=(x,c,s)=>Math.exp(-(((x-c)/s)**2));
const clothing=new Set(['jacket','collar','belt','panel','trousers','ornament','strap','sleeve','cuff']);

function sectionProfile(z,st,rows){
  const station=[st.hem,st.knee,st.hip,st.below,st.waist];
  if(z<=station[0])return rows[0];
  for(let i=1;i<station.length;i++){
    if(z<=station[i]){
      const blend=smooth(z,station[i-1],station[i]);
      return rows[i-1]*(1-blend)+rows[i]*blend;
    }
  }
  return rows.at(-1);
}

export function garmentDelta(basis,part,[x,y,z],p){
  if(!clothing.has(part.role))return [0,0,0];
  const st=sections[basis.characterId];
  const v=id=>p[id]??0;
  const fit=1-smooth(z,st.below,st.waist+.009);
  const waist=bell(z,st.waist,.100);
  const onBelt=part.role==='belt'||part.role==='ornament';
  const garment=part.role==='panel'||part.role==='trousers';
  const sleeve=part.role==='sleeve'||part.role==='cuff';
  const shirt=part.role==='jacket'||part.role==='collar'||part.role==='strap'||onBelt;
  const upper=smooth(z,st.waist-.13,st.waist+.045);
  const h=onBelt||shirt||garment?waist:0;
  const base=[x*.078*v('waist')*h,(y-st.depth)*.095*v('waistDepth')*h,.032*v('beltHeight')*h];
  if(onBelt)base[2]+=.19*(z-st.waist)*v('beltWidth')*h;
  if(sleeve){
    const s=x>=0?'l':'r';
    const a=basis.nodeByName['upperarm_'+s].point,b=basis.nodeByName['hand_'+s].point;
    const t=bound((Math.abs(x)-Math.abs(a[0]))/(Math.abs(b[0])-Math.abs(a[0])),0,1);
    const ay=a[1]+(b[1]-a[1])*t, az=a[2]+(b[2]-a[2])*t;
    const arm=[v('sleeveUpperDepth'),v('sleeveElbowDepth'),v('sleeveWristDepth')];
    const row=t*2,j=Math.min(1,Math.floor(row)), w=smooth(row,j,j+1);
    const width=arm[j]*(1-w)+arm[j+1]*w;
    return [0,(y-ay)*(.27*v('sleeveVolume')+.30*width),(z-az)*.12*v('sleeveVolume')];
  }
  if(shirt||garment){
    // Move every layer through the same section transform at the waist.
    const narrow=1-smooth(Math.abs(x),.21,.47);
    base[0]+=x*.18*v('jacketWidth')*upper*narrow;
    base[1]+=(y-st.depth)*.26*v('jacketDepth')*upper*narrow;
  }
  if(!garment)return base;

  const all=v('lowerWidth'), wide=v('lowerDepth');
  const xScale=.36*all+sectionProfile(z,st,[v('hemSectionWidth'),v('kneeWidth'),v('hipSectionWidth'),v('upperSkirtWidth'),0])*.48;
  const yScale=.50*wide+sectionProfile(z,st,[v('hemSectionDepth'),v('kneeDepth'),v('hipSectionDepth'),v('upperSkirtDepth'),0])*.62;
  const result=base;
  const side=Math.sign(x);
  let centerX=0, centerY=st.depth;
  if(part.role==='trousers'){
    const names=['foot','calf','thigh'].map(n=>basis.nodeByName[n+'_'+(side>0?'l':'r')].point);
    const i=z<names[1][2]?0:1;
    const t=bound((z-names[i][2])/(names[i+1][2]-names[i][2]),0,1);
    centerX=names[i][0]*(1-t)+names[i+1][0]*t;
    centerY=names[i][1]*(1-t)+names[i+1][1]*t;
  }
  const width=x-centerX, depth=y-centerY;
  const front=depth<0?v('lowerFrontDepth'):v('lowerBackDepth');
  const taper=smooth(z,st.hem,st.below);
  const flare=v('skirtFlare')*(1-taper)*.27;
  const widthFactor=xScale+flare;
  const depthFactor=yScale+front*.32+flare;
  // Bound the combined scale away from inversion. A single slider reaches
  // its full range and stacked edits still retain continuous cross sections.
  result[0]+=fit*(width*bound(widthFactor,-.66,.95)+centerX*.25*widthFactor);
  result[1]+=fit*(depth*bound(depthFactor,-.68,1.15)+(centerY-st.depth)*.24*depthFactor);
  if(part.role==='panel'){
    const mask=fit*(1-smooth(z,st.knee,st.waist));
    result[2]-=.112*v('coatLength')*mask;
    result[0]+=.035*v('skirtDrape')*mask*Math.sin(10*Math.atan2(x,-depth));
    result[1]+=.021*v('skirtDrape')*mask*Math.cos(10*Math.atan2(x,-depth));
    const opening=.041*v('coatOpening')*mask*smooth(-y,.01,.11);
    result[0]+=Math.sign(x)*Math.max(-Math.abs(x)*.75,opening);
    result[0]+=(x>0?v('panelleft'):-v('panelright'))*.052*mask*smooth(Math.abs(x),.015,.15);
    result[1]+=(y>0?v('panelback'):-v('panelfront'))*.055*mask*smooth(Math.abs(y),.015,.15);
  }
  if(x<-.07&&(basis.characterId==='seolo'||v('handClearance'))){
    result[0]+=.052*v('handClearance')*bell(x,-.17,.14)*bell(z,st.hip+.076,.14);
  }
  return result;
}

function sample(grid,u,v,wrapped=false){
  if(u<0||v<0||u>(wrapped?grid.cols:grid.cols-1)||v>grid.rows-1)return null;
  const x=Math.floor(u),y=Math.floor(v);
  const x1=wrapped?(x+1)%grid.cols:Math.min(x+1,grid.cols-1);
  const y1=Math.min(y+1,grid.rows-1), x0=x%grid.cols;
  const fx=u-x,fy=v-y;
  const slots=[y*grid.cols+x0,y*grid.cols+x1,y1*grid.cols+x0,y1*grid.cols+x1];
  const values=slots.map(i=>grid.values[i]);
  if(values.some(value=>value===null))return null;
  const weights=[(1-fx)*(1-fy),fx*(1-fy),(1-fx)*fy,fx*fy];
  return {value:values.reduce((s,value,i)=>s+value*weights[i],0)*.0001,slots,weights};
}

function angular(point,center){
  const d=difference(point,center), r=Math.hypot(...d);
  if(r<.001)return null;
  const theta=Math.acos(bound(d[2]/r,-1,1));
  const phi=(Math.atan2(d[0],-d[1])+2*Math.PI)%(2*Math.PI);
  return {theta,phi,r};
}

function along(center,theta,phi,r){
  const f=r*Math.sin(theta);
  return [center[0]+f*Math.sin(phi),center[1]-f*Math.cos(phi),center[2]+r*Math.cos(theta)];
}

const decals=new Set(['brow','scar','beard','mustache','sideburn','hairline']);
const facialHair=new Set(['beard','mustache','sideburn']);

export function surfaceOrder(basis,active,p,legacy){
  if(!basis.surface||!active.length)return null;
  const v=id=>p[id]??0;
  const faceIndex=basis.parts.findIndex(p=>p.role==='face');
  const face=basis.parts[faceIndex];
  const scalp=basis.surface.scalp, front=basis.surface.front;
  const headEdits=active.filter(c=>c.head);
  const skinEdits=active.filter(c=>c.delta&&c.targets?.[faceIndex]&&c.group!=='color');
  const cloth=active.some(c=>c.surface==='cloth');
  const paint=active.some(c=>c.surface==='eyePaint');
  const eyeActive=active.some(c=>c.surface==='eye')||headEdits.length>0;
  const lidsActive=active.some(c=>c.surface==='eye'&&!['pupilDiameter','irisDiameter'].includes(c.id))||headEdits.length>0;
  const hairActive=active.some(c=>c.surface==='hair')||headEdits.length>0||!!legacy;
  const localHair=active.filter(c=>c.group==='hair'&&c.delta);
  const hairPaint=active.some(c=>c.surface==='hairPaint');
  const age=active.some(c=>c.surface==='wrinkles'||c.id==='glabellaTension');
  const decalsActive=active.some(c=>c.group==='brow'||c.group==='face'||c.group==='eye'||c.group==='hair')||!!legacy;
  const [x0,x1,z0,z1]=front.bounds;
  const radius=(theta,phi)=>sample(scalp,phi*scalp.cols/(2*Math.PI),theta*(scalp.rows-1)/scalp.angle,true)?.value;
  const forehead=(x,z)=>sample(front,(x-x0)*(front.cols-1)/(x1-x0),(z-z0)*(front.rows-1)/(z1-z0));
  const driver=(point,edits,location)=>{
    const shift=[0,0,0];
    for(const c of edits){
      const d=c.delta(point,face,basis,[1,1,1]);
      for(let i=0;i<3;i++)shift[i]+=d[i]*v(c.id);
    }
    if(legacy&&location)for(const [k,slot] of location.slots.entries()){
      const index=front.legacy[slot];
      if(index>=0)for(let j=0;j<3;j++)shift[j]+=legacy[3*index+j]*location.weights[k];
    }
    return shift;
  };

  const eyes=basis.parts.filter(p=>p.role==='iris').map(part=>{
    const origin=part.min.map((x,i)=>(x+part.max[i])*.5);
    const base=part.min.map((x,i)=>(part.max[i]-x)*.5);
    const shift=driver(origin,headEdits);
    shift[0]+=Math.sign(origin[0])*.0058*v('eyeSpacing');
    shift[1]-=.0044*v('eyeDepth');
    const size=base.map((r,i)=>r*(1+(i===1?.12:.21)*v('eyeSize')));
    return {part,origin,base,size,shift};
  });
  const height=(eyes[0].origin[2]+eyes.at(-1).origin[2])*.5;
  const eyeWidth=Math.abs(eyes[0].origin[0]);
  const eyeDepth=eyes[0].origin[1];
  const nose=faceLandmarks[basis.characterId].nose;
  function wrinkles([px,y,z],rgb){
    if (z<nose-.043||z>height+.085||y>eyeDepth+.027)return;
    const x=Math.abs(px);
    const facing=smooth(eyeDepth-y,-.018,.023);
    if(!facing)return;
    const tension=Math.max(0,v('glabellaTension'));
    const profile=basis.characterId==='damheo'?.48:0;
    const frown=bell(x,.006,.0025)*bell(z,height+.029,.012);
    const forehead=bell(z,height+.050+.004*Math.cos(x*52),.0027)*bell(x,0,.045);
    const outer=bell(z,height-.019+.19*(x-eyeWidth),.0031)*bell(x,eyeWidth+.026,.018);
    const under=bell(z,height-.020-.16*(x-eyeWidth),.0028)*bell(x,eyeWidth,.017);
    const fold=bell(x,.031+.32*(nose-z),.0031)*bell(z,nose-.021,.018);
    const base=v('wrinkleStrength');
    const ageTone= (strength,shape) => (strength>=0?.054:.04+profile*.029)*strength*shape;
    const shadow=facing*(
      ageTone(base+v('glabellaCrease')+tension*.82,frown)+
      ageTone(base+v('foreheadCrease'),forehead)+
      ageTone(base+v('orbitalCrease'),outer+under*.58)+
      ageTone(base+v('smileCrease'),fold));
    for(let i=0;i<3;i++)rgb[i]=bound(rgb[i]-shadow*(1+i*.07),0,1);
  }

  const eyeFor=(point)=>eyes.find(e=>Math.sign(e.origin[0])===Math.sign(point[0]))??eyes[0];

  function globe(point,fields,eye){
    const {origin,base,size,shift}=eye;
    const q=point.map((x,i)=>(x-origin[i])/base[i]);
    const r=Math.hypot(...q);
    if(q[1]<-.50){
      const s=Math.hypot(q[0],q[2]);
      const change=1+.29*v('irisDiameter')*(1-smooth(s,.29,.82))+
        .28*v('pupilDiameter')*(1-smooth(s,.11,.39));
      q[0]*=change;q[2]*=change;
      const range=Math.min(1,(r*.995)/Math.max(.001,Math.hypot(q[0],q[2])));
      q[0]*=range;q[2]*=range;
      q[1]=-Math.sqrt(Math.max(.00001,r*r-q[0]**2-q[2]**2));
    }
    for(let i=0;i<3;i++)fields[i]=origin[i]+shift[i]+size[i]*q[i]-point[i];
  }

  function eyelids(point,fields,rgb,eye){
    const {origin,base,size,shift}=eye;
    const q=point.map((x,i)=>(x-origin[i])/base[i]);
    const shell=Math.hypot(...q);
    const frontness=smooth(-q[1],.08,.45);
    if(paint&&frontness){
      const lower=bell(q[0],0,1.16)*bell(q[2],-.77,.46);
      const upper=bell(q[0],0,1.04)*bell(q[2], .61,.38);
      const tone=(lower*.044*v('underEyeShade')+upper*.040*v('lidShade'))*frontness;
      for(let i=0;i<3;i++)rgb[i]=bound(rgb[i]-tone,0,1);
    }
    if(!lidsActive||shell>2.15||!frontness)return;
    const blend=(1-smooth(shell,1.12,2.08))*frontness;
    const contact=(1-smooth(Math.abs(shell-1),.105,.36))*frontness;
    const [x,,z]=q, side=Math.sign(origin[0]);
    const nearer=1-smooth(Math.abs(x),.37,.98);
    const outside=smooth(x*side,.38,.94);
    const inside=smooth(-x*side,.36,.94);
    const rim=Math.sign(z)*nearer;
    const eyeX=x*(1+.30*v('eyeOpeningWidth'))+.22*side*(outside*v('outerCanthus')-inside*v('innerCanthus'));
    const arc=z*(1+.48*v('eyeOpeningHeight'))+.28*nearer*(z>0?v('upperLid'):v('lowerLid'))+
      .25*outside*v('outerLid')+.22*inside*v('innerTilt')+
      .16*rim*(z>0?v('upperLidCurve'):v('lowerLidCurve'));
    const x2=q[0]+(eyeX-q[0])*contact;
    const z2=q[2]+(arc-q[2])*contact;
    // At the eyelid rim solve the frontal ellipse, preserving local
    // thickness. Beyond the rim the orbit blends to the unmodified cheek.
    const r=Math.max(shell,1.012);
    const t=Math.min(1,(r*.992)/Math.max(.001,Math.hypot(x2,z2)));
    const y2=-Math.sqrt(Math.max(.00001,r*r-(x2*t)**2-(z2*t)**2));
    const crease=bell(x,0,.90)*bell(z,.72,.34);
    const under=bell(x,0,1.14)*bell(z,-1.02,.55);
    const brow=bell(x,0,1.05)*bell(z,1.32,.52);
    const relief=.0038*under*v('underEyeVolume')-.0034*brow*v('browRidge')-
      .0035*crease*v('lidThickness')+.0029*crease*v('lidCrease')+.0038*v('orbitDepth')*(under+crease)*.5;
    const globeY=origin[1]+shift[1]+size[1]*y2;
    const y=Math.min(globeY-.00035,globeY+relief);
    const wanted=[
      origin[0]+shift[0]+size[0]*(q[0]+(x2*t-q[0])*contact),
      contact*y+(1-contact)*(point[1]+shift[1]+q[1]*(size[1]-base[1])+relief),
      origin[2]+shift[2]+size[2]*(q[2]+(z2*t-q[2])*contact)
    ];
    for(let i=0;i<3;i++)fields[i]+=(wanted[i]-point[i]-fields[i])*blend;
  }

  function decal(point,fields,part){
    const rest=forehead(point[0],point[2]);
    if(!rest||Math.abs(rest.value-point[1])>.030)return;
    const brow=part.role==='brow', eye=eyeFor(point);
    const clearance=brow?.00165:.00070;
    const fur=facialHair.has(part.role);
    const prefix=part.role==='beard'?'chin':part.role==='sideburn'?'side':part.role;
    const along=(point[2]-part.min[2])/Math.max(.001,part.max[2]-part.min[2]);
    const tip=1-smooth(along,.10,.87);
    const depth=fur?.0035*tip*v(prefix+'1'):0;
    const gap=bound(rest.value-point[1]+clearance+depth,clearance,fur?.024:.009);
    let wishX=point[0]+fields[0];
    let wishZ=point[2]+fields[2];
    if(brow){
      const x=(wishX-eye.origin[0]-eye.shift[0])/eye.size[0];
      const ellipse=Math.sqrt(Math.max(0,1-x*x));
      const roof=eye.origin[2]+eye.shift[2]+ellipse*eye.size[2]*(.84+.16*Math.max(0,v('eyeOpeningHeight'),v('upperLid')));
      if(Math.abs(x)<1.08)wishZ=Math.max(wishZ,roof+.0015);
    }
    const restShift=driver([point[0],rest.value,point[2]],skinEdits,rest);
    let x=wishX-restShift[0],z=wishZ-restShift[2],y;
    for(let i=0;i<5;i++){
      let hit=forehead(x,z);
      if (!hit && brow) {
        // Beyond the temple silhouette there is no skin to seat on.
        // Limit the lateral edit to the reachable side of the same brow.
        x=point[0]+.55*(x-point[0]);
        hit=forehead(x,z);
        if(!hit)continue;
        const at=driver([x,hit.value,z],skinEdits,hit);
        wishX=x+at[0];
      }
      const aboveEye=brow&&Math.abs(x-eye.origin[0])<eye.base[0]&&z<eye.origin[2]+eye.base[2]*1.12;
      if(!hit||aboveEye&&hit.value>rest.value+.019){
        // A ray through an open orbit can hit the back of the head. Slide
        // up the brow ridge before seeking the frontal skin a second time.
        if(!brow)return;
        wishZ+=.004;
        z=wishZ-restShift[2];
        x=wishX-restShift[0];
        continue;
      }
      const driverPoint=[x,hit.value,z];
      const d=driver(driverPoint,skinEdits,hit);
      if(eyeActive)eyelids(driverPoint,d,[1,1,1],eye);
      y=hit.value+d[1];
      x=wishX-d[0];z=wishZ-d[2];
    }
    const bonded=part.role==='beard' ? smooth(along,.49,.87)*smooth(point[2],z0+.003,z0+.012) : 1;
    const anchored=(y??rest.value+restShift[1])-gap-point[1];
    // The goatee hangs free below its root. Keep its authored profile
    // rather than snapping its tip onto the last rows of the face atlas.
    fields[1]+=(anchored-fields[1])*bonded;
    if(brow){fields[0]=wishX-point[0];fields[2]=wishZ-point[2];}
  }

  function cap(point,fields,part){
    const a=angular(point,scalp.center);
    if(!a)return;
    const r=radius(a.theta,a.phi);
    if(r===undefined)return;
    const independent=part.role==='hair';
    const peripheral=smooth(a.theta,.38,1.8), top=1-peripheral;
    const front=(1+Math.cos(a.phi))*.5;
    const amount=independent?1:1-smooth(point[2],part.min[2],part.max[2]);
    const theta=a.theta+peripheral*(.15*v('hairline')+.14*v('templeHairline')*(1-Math.abs(Math.cos(a.phi)))+
      .16*v('napeHairline')*(1-front))*(independent?1:1-amount);
    const phi=(a.phi+top*.32*v('parting')+2*Math.PI)%(2*Math.PI);
    const skinR=radius(theta,phi)??r;
    const curl=(basis.characterId==='hwigyeom'?.025:.019)*top*v('hairHeight')+.013*peripheral*(front*v('fringeVolume')+
      (1-front)*v('napeVolume'))+.012*peripheral*v('hairVolume')+ (basis.characterId==='hwigyeom'?.014:.009)*v('hairWidth')*(1-Math.abs(Math.cos(phi)));
    const originalGap=a.r-r;
    const thickness=Math.max(.0032,originalGap+curl-.005*v('scalpFit'));
    const foot=along(scalp.center,theta,phi,skinR);
    const target=along(scalp.center,theta,phi,skinR+thickness);
    const hit=forehead(foot[0],foot[2]);
    add(target,driver(foot,headEdits,hit));
    if(independent){
      for(let i=0;i<3;i++)fields[i]=target[i]-point[i];
    }else{
      // A clump's rooted bands inherit the cap. The ends retain their
      // independent guide edits, plus the common change at the skin.
      const common=driver(foot,headEdits);
      for(let i=0;i<3;i++)fields[i]=(fields[i]+common[i])*amount+
        (target[i]-point[i]-.002*(foot[i]-scalp.center[i])/skinR)*(1-amount);
      if(point[1]<scalp.center[1]&&point[2]>basis.eye.min[2]-.09){
        const p2=point.map((x,i)=>x+fields[i]);
        const back=forehead(p2[0],p2[2]);
        if(back&&originalGap>.002){
          const skin=[p2[0],back.value,p2[2]], d=driver(skin,skinEdits,back);
          fields[1]=Math.min(fields[1],back.value+d[1]-.0027-point[1]);
        }
      }
    }
  }

  const knot=basis.parts.find(p=>p.role==='knot');
  const tied=knot&&knot.min.map((x,i)=>x+(knot.max[i]-x)*(i===2?.27:.5));
  const capShift=[0,0,0];
  if(tied&&hairActive)cap(tied,capShift,{role:'hair'});
  function tie(point,part,fields){
    const top=smooth(point[2],part.min[2],part.max[2]);
    const blend=part.role==='knot'?.16+.84*top:1-.15*top;
    for(let i=0;i<3;i++)fields[i]=fields[i]*blend+capShift[i];
  }

  return {edit(point,part,fields,rgb){
    if(cloth)add(fields,garmentDelta(basis,part,point,p));
    if(part.role==='iris'&&eyeActive)globe(point,fields,eyes.find(e=>e.part===part)??eyeFor(point));
    if(part.role==='face'&&(eyeActive||paint))eyelids(point,fields,rgb,eyeFor(point));
    if(decalsActive&&decals.has(part.role)&&(fields.some(x=>Math.abs(x)>.00010)||lidsActive&&part.role==='brow'))
      decal(point,fields,part);
    if(age&&part.role==='face')wrinkles(point,rgb);
    if(hairPaint&&['hair','locks','knot'].includes(part.role)){
      const palette={seolo:[.052,.042,.034],hwigyeom:[.043,.034,.026],damheo:[.410,.378,.334],sodan:[.054,.041,.037]};
      for(let i=0;i<3;i++)rgb[i]=bound(rgb[i]+(rgb[i]-palette[basis.characterId][i])*.66*v('grainContrast'),0,1);
    }
    if(hairActive&&(part.role==='hair'||part.role==='locks')||part.role==='locks'&&fields.some(x=>Math.abs(x)>1e-8))
      cap(point,fields,part);
    if((hairActive||localHair.length)&&(part.role==='knot'||part.role==='ribbon')){
      tie(point,part,fields);
    }
  }, tie};
}
