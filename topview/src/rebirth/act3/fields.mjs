// 21장. The strips under the wall, read by the map (editable/cte/act3-01) and by the scene:
// buckwheat still standing white, the rest cut.
const strip=(x0,x1,y0,y1)=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1]];
export const FIELDS=[
  {kind:'buckwheat',poly:strip(28.4,47.8,31.4,37.2)},{kind:'buckwheat',poly:[[42.6,51.4],[48.6,51.4],[49,54.8],[42.2,55.6]]},
  {kind:'stubble',poly:strip(20.4,40.2,40.2,45.6)},{kind:'stubble',poly:strip(22.4,37.6,69.2,73.6)},
  {kind:'buckwheat',poly:strip(20.6,39.8,77.4,84.4)},{kind:'stubble',poly:strip(56.2,64,68.4,73.4)}];
