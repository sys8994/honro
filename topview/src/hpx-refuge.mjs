// Which floors belong to the chapter (TERRAIN-PLAY 2026-12-26). A place counts
// when a leap, a climb or a walk leads from it back to somewhere the chapter
// uses. The bottom of a cloud sea is modelled ground too, but nothing leads out
// of it: to the game it is a void, whatever triangles lie there. The answer is
// read from the shared collision columns, so no stage lists its own chasms.
const cell=1,climb=1.1,headroom=1.5;
const around=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1],[2,0],[-2,0],[0,2],[0,-2]];

export function createRefuge(world,seeds){
  const {collision,movement}=world,bounds=movement?.playBounds??collision.bounds;
  if(!bounds||!collision.supportSpans||!seeds.length)return null;
  const [left,top,right,bottom]=bounds,width=Math.ceil((right-left)/cell),height=Math.ceil((bottom-top)/cell);
  const columns=new Map(),reached=new Map();
  const solid=f=>f.kind!=='water';
  const index=(x,y)=>[Math.floor((x-left)/cell),Math.floor((y-top)/cell)];
  function floors(col,row){
    if(col<0||row<0||col>=width||row>=height)return [];
    const key=row*width+col;
    let list=columns.get(key);
    if(!list)columns.set(key,list=collision.supportSpans(left+(col+.5)*cell,top+(row+.5)*cell,f=>solid(f)&&f.landable&&f.kind!=='prop',f=>solid(f)&&f.kind!=='prop')
      .filter(s=>!(s.ceilingZ-s.z<headroom)).map(s=>s.z).sort((a,b)=>a-b));
    return list;
  }
  const landing=(list,z)=>{let best=-1;for(let i=0;i<list.length&&list[i]<=z;i++)best=i;return best;};
  const queue=[];
  const add=(col,row,i)=>{const key=row*width+col,mask=reached.get(key)??0;if(mask&1<<i)return;reached.set(key,mask|1<<i);queue.push(col,row,i);};
  function* flood(){
    for(const {x,y,z} of seeds){
      const [c,r]=index(x,y);
      for(let oy=-1;oy<=1;oy++)for(let ox=-1;ox<=1;ox++){const list=floors(c+ox,r+oy);list.forEach((v,i)=>{if(i<30&&(!Number.isFinite(z)||Math.abs(v-z)<=climb))add(c+ox,r+oy,i);});}
    }
    let n=0;
    for(let head=0;head<queue.length;head+=3){
      const col=queue[head],row=queue[head+1],i=queue[head+2],list=floors(col,row);
      for(const [ox,oy] of around){
        const other=floors(col+ox,row+oy);
        for(let k=0;k<other.length&&k<30;k++){
          if(reached.get((row+oy)*width+col+ox)>>k&1)continue;
          // From there one lands here, by a leap or by simply stepping off.
          if(landing(list,other[k]+climb)===i||landing(list,other[k]+.1)===i)add(col+ox,row+oy,k);
        }
      }
      if(!(++n%16))yield;
    }
  }
  let steps=flood(),done=false;
  return {
    get ready(){return done;},
    /** Works for about `ms`; the whole map takes a few hundred milliseconds once. */
    work(ms){
      if(done)return true;
      const until=performance.now()+ms;
      do if(steps.next().done){done=true;steps=null;queue.length=0;}while(!done&&performance.now()<until);
      return done;
    },
    /** A floor of the chapter that a body here stands on, or can still drop to. */
    holds({x,y,z},reach=3){
      const [c,r]=index(x,y);
      for(let oy=-reach;oy<=reach;oy++)for(let ox=-reach;ox<=reach;ox++){
        const col=c+ox,row=r+oy;if(col<0||row<0||col>=width||row>=height)continue;
        const mask=reached.get(row*width+col);
        if(mask)for(const [i,v] of floors(col,row).entries())if(mask>>i&1&&v<=z+climb)return true;
      }
      return false;
    },
    /** The nearest floor of the chapter, for a body no floor leads home from. */
    nearest({x,y},fits){
      const [c,r]=index(x,y),rows=[];
      for(let ring=0;ring<=60;ring++){
        for(let oy=-ring;oy<=ring;oy++)for(let ox=-ring;ox<=ring;ox+=Math.abs(oy)===ring||!ring?1:ring*2){
          const mask=reached.get((r+oy)*width+c+ox);
          if(mask&&c+ox>=0&&c+ox<width)floors(c+ox,r+oy).forEach((z,i)=>{if(mask>>i&1)rows.push({x:left+(c+ox+.5)*cell,y:top+(r+oy+.5)*cell,z});});
        }
        const hit=rows.find(fits);
        if(hit)return hit;
        rows.length=0;
      }
      return null;
    },
  };
}
