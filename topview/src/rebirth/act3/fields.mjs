// 21장. The strips under the wall, read by the map (editable/cte/act3-01) and by the scene:
// buckwheat still standing white, the rest cut.
const strip=(x0,x1,y0,y1)=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1]];
// Between the houses, whatever scrap of ground would hold a crop.
export const FIELDS=[
  {kind:'buckwheat',poly:strip(28.4,47.8,31.4,37.2)},
  {kind:'stubble',poly:strip(20.4,40.2,40.2,45.6)},{kind:'stubble',poly:strip(22.4,37.6,69.2,73.6)},
  {kind:'stubble',poly:strip(22.6,36.6,78,84.4)},
  {kind:'reed',poly:[[9.6,27],[13,28],[13.4,40],[12.4,52],[12.6,62],[9.4,64]]},{kind:'reed',poly:[[9.6,75],[14.4,75.4],[13.6,80],[10,80.6]]},
  {kind:'reed',poly:[[58.6,64.6],[65.4,65],[64.6,69],[65,79],[60.6,80.6],[58.6,74]]},{kind:'reed',poly:[[21,92.4],[32,92.6],[42,96.6],[24,97.6]]},
  {kind:'stubble',poly:[[118.2,69.4],[126.6,68.8],[126,70.4],[118.6,72.6]]},{kind:'reed',poly:[[21,76.4],[27,77.4],[34,77.6],[34,74.8],[27.4,74.2],[21.6,73.6]]},{kind:'reed',poly:[[82,63],[85.4,61.6],[92,59.4],[92.4,60.6],[86,63.4],[84.4,70],[84.2,76],[81.8,76]]},{kind:'buckwheat',poly:[[101,33.8],[109.6,34.4],[109.8,37.4],[101.2,38]]},{kind:'stubble',poly:[[86.4,95],[91.4,97.4],[90.6,98.4],[86.8,98]]}];
