// An authored walk is drawn past the places it is about; what stands on the way is
// often set out later. This leads such a line round it: sideways only, no farther
// than it must, and eased in and out so nobody swerves.
const REACH=1.1,STEP=.04,EASE=1.5;
const ease=t=>{const u=Math.max(0,Math.min(1,t));return u*u*(3-2*u);};

/**
 * points: [{x,y,...}] close together. `free(x,y)`: may a body stand here.
 * Both ends stay, with `hold` metres of the line next to them.
 * Returns the points as given where nothing is in the way, or null when there is no way round.
 */
export function walkRound(points,free,{hold=.5,reach=REACH}={}){
  const last=points.length-1,along=[0];
  for(let i=1;i<=last;i++)along.push(along[i-1]+Math.hypot(points[i].x-points[i-1].x,points[i].y-points[i-1].y));
  const total=along[last],normal=points.map((_,i)=>{
    const a=points[Math.max(0,i-2)],b=points[Math.min(last,i+2)],l=Math.hypot(b.x-a.x,b.y-a.y)||1;
    return [-(b.y-a.y)/l,(b.x-a.x)/l];
  });
  const to=(i,s)=>[points[i].x+normal[i][0]*s,points[i].y+normal[i][1]*s];
  const loose=i=>along[i]>hold&&along[i]<total-hold,barred=(i,s)=>loose(i)&&!free(...to(i,s));
  const shift=points.map(()=>0);
  for(let turn=0;turn<12;turn++){
    const first=points.findIndex((_,i)=>barred(i,shift[i]));
    if(first<0)return turn?points.map((p,i)=>{const [x,y]=to(i,shift[i]);return shift[i]?{...p,x,y}:p;}):points;
    let end=first;
    // One thing in the way may bar the line twice; half a metre on it is another.
    for(let i=first;i<=last&&along[i]<along[end]+.5;i++)if(barred(i,shift[i]))end=i;
    let way=null;
    for(const side of [1,-1]){
      const need=[];
      for(let i=first;i<=end;i++){
        let s=shift[i];
        while(barred(i,s)&&Math.abs(s)<=reach)s+=side*STEP;
        need.push(s);
      }
      const far=side>0?Math.max(...need):Math.min(...need);
      if(Math.abs(far)<=reach&&(!way||Math.abs(far)<Math.abs(way.far)))way={far,side};
    }
    if(!way)return null;
    const lead=Math.max(EASE,Math.abs(way.far)*3);
    for(let i=0;i<=last;i++){
      if(!loose(i))continue;
      const away=i<first?along[first]-along[i]:i>end?along[i]-along[end]:0;
      const ends=Math.min(along[i]-hold,total-hold-along[i]),k=ease(1-away/lead)*ease(ends/.4);
      shift[i]+=(way.far-shift[i])*k*(away||Math.abs(shift[i])<Math.abs(way.far)?1:0);
    }
  }
  return null;
}

/** The first steps off a seat bend instead of turning on a corner. Never into anything. */
export function softenStart(points,free,{over=2.8,turns=60}={}){
  let run=0,end=1;
  while(end<points.length-1&&run<over){run+=Math.hypot(points[end].x-points[end-1].x,points[end].y-points[end-1].y);end++;}
  // Evenly spaced first: one long step beside short ones would hold its corner.
  const line=[],count=Math.ceil(run/.15);
  for(let k=0,i=1,gone=0;k<count;k++){
    let l;
    while(i<end&&gone+(l=Math.hypot(points[i].x-points[i-1].x,points[i].y-points[i-1].y))<run*k/count){gone+=l;i++;}
    const a=points[i-1],b=points[i],t=(run*k/count-gone)/(Math.hypot(b.x-a.x,b.y-a.y)||1);
    line.push({...a,x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t});
  }
  const rest=points.slice(end-1);line.push(rest[0]);
  for(let turn=0;turn<turns;turn++)for(let i=1;i<line.length-1;i++){
    const a=line[i-1],p=line[i],b=line[i+1],x=p.x*.4+(a.x+b.x)*.3,y=p.y*.4+(a.y+b.y)*.3;
    if(free(x,y)||!free(p.x,p.y))line[i]={...p,x,y};
  }
  return [...line,...rest.slice(1)];
}
