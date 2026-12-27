// Which field a spot belongs to. A chapter's land (lands/NN.mjs) lists them as
// `crops:[{kind:'rice'|'stubble'|'buckwheat',poly:[[x,y]…],between:[low,high]?}]`.
// The last row that holds a spot decides, so a mown strip is written after the
// field it was cut from, and a row of kind null leaves a yard bare. `between`
// keeps a row to one step of a terraced slope.
const inside=(poly,x,y)=>{
  let hit=false;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
    const [ax,ay]=poly[i],[bx,by]=poly[j];
    if(ay>y!==by>y&&x<(bx-ax)*(y-ay)/(by-ay)+ax)hit=!hit;
  }
  return hit;
};
const roll=(i,j,k)=>{const v=Math.sin(i*127.1+j*311.7+k*74.7)*43758.5453;return v-Math.floor(v);};
function ringed(x,y,gap){
  const a=Math.floor(x/gap),b=Math.floor(y/gap);
  for(let i=a-1;i<=a+1;i++)for(let j=b-1;j<=b+1;j++){const r=gap*(.20+.62*roll(i,j,3));if(roll(i,j,4)<.86&&Math.hypot(x-(i+.15+.7*roll(i,j,1))*gap,y-(j+.15+.7*roll(i,j,2))*gap)<r)return true;}
  return false;
}
export function sownBy(crops=[],height=null){
  const rows=crops.map(row=>({...row,box:[Math.min(...row.poly.map(p=>p[0])),Math.min(...row.poly.map(p=>p[1])),Math.max(...row.poly.map(p=>p[0])),Math.max(...row.poly.map(p=>p[1]))]}));
  return (x,y)=>{
    let found=null,z;
    for(const row of rows)if(x>row.box[0]&&x<row.box[2]&&y>row.box[1]&&y<row.box[3]&&inside(row.poly,x,y)){
      if(row.between){z??=height(x,y);if(z<row.between[0]||z>row.between[1])continue;}
      // Wild stands have holes in them: `patch` 0..1 is how much of the ground they leave.
      if(row.patch&&.5+.5*Math.sin(x*.31+Math.sin(y*.23)*1.9)*Math.sin(y*.37-Math.sin(x*.19)*1.6)+.22*Math.sin(x*1.3+y*.9)<row.patch)continue;
      // Reeds spread from single roots: round stands, growing into each other. `rings`: metres between two roots.
      if(row.rings&&!ringed(x,y,row.rings))continue;
      found=row;
    }
    return found?.kind?found:null;
  };
}
