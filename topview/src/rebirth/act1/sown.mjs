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
export function sownBy(crops=[],height=null){
  const rows=crops.map(row=>({...row,box:[Math.min(...row.poly.map(p=>p[0])),Math.min(...row.poly.map(p=>p[1])),Math.max(...row.poly.map(p=>p[0])),Math.max(...row.poly.map(p=>p[1]))]}));
  return (x,y)=>{
    let found=null,z;
    for(const row of rows)if(x>row.box[0]&&x<row.box[2]&&y>row.box[1]&&y<row.box[3]&&inside(row.poly,x,y)){
      if(row.between){z??=height(x,y);if(z<row.between[0]||z>row.between[1])continue;}
      found=row;
    }
    return found?.kind?found:null;
  };
}
