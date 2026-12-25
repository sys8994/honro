// 15장 · 거꾸로 흐르는 물, 그리고 운상정. A flooded gallery cut round a great
// wheel; a crack in its wall; and, at the end of the crack, noon over the clouds.
import {chapter,form} from '../act2-kit/kit.mjs';

const k=chapter({stage:15,title:'거꾸로 흐르는 물',size:[112,150],play:[8,10,104,140],cave:true});

// The works fill the south of the map. The terrace is the north, under open sky.
k.cave('works',{floor:0,wall:27,shape:[{line:[[24,120,14],[50,112,19],[82,112,17]]},{line:[[30,92,13],[56,88,17],[84,92,14]]},[74,74,8]],
  roof:{spring:17,crown:29,skylights:[],columns:[[42,101,2],[70,101,1.8]],teeth:30}});

k.shelf('landing',[23,121,1.4],{r:6.5,lip:4}).shelf('sluice-yard',[79,95,2.2],{shape:[{line:[[74,95,6],[84,95,5.4]]}],lip:2}).shelf('wheel-ledge',[34,93,7.4],{shape:[{line:[[27,93,5.6],[39,92,5.4]]}],lip:1.6}).shelf('stair-head',[92,117,6.4],{r:5,lip:2.4});
k.trail('quay',[[28,120,1.4],[40,121,.8],[54,120.6,.7],[66,117,.9],[74,108,1.4],[78,100,2.2]],{half:2.2});
k.trail('rock-way',[[22,115,1.5],[17,108,3.8],[17.6,100,6],[24,94.6,7.4]],{half:1.6,shoulder:1.8});
k.trail('over-pipe',[[40,91,7.4],[50,86,6.4],[60,86,4.6],[69,91,2.4]],{half:1.7,shoulder:2});
// Drowned until the water is let out.
k.trail('channel',[[82,104,.4],[88,109,-1.2],[93,111,1.6],[93.4,114,4.4],[92.4,117,6.4]],{half:1.7,shoulder:2,paved:true});
k.pond('basin',{shape:[{line:[[34,110,4.2],[50,107,6.4],[66,107,4.4]]}],level:-.2,depth:1.1});

// The crack: sixty paces, one body wide, climbing all the way.
k.tunnel('narrow',[[80,88,2.6],[81,80,4.4],[74,73,6.6],[70,65,8.8],[62,60,10.8],[60,53,12]],{half:1.5,height:4.6});

// 운상정. A shelf of granite over nothing.
k.shelf('sill',[60,48.6,12],{r:4.6,lip:2.4}).shelf('mirror-ground',[43,31,12.6],{shape:[{line:[[38,33,8],[48,29,8.4]]}],lip:3}).shelf('pine-foot',[57,35.4,12.4],{r:4.4,lip:2.4}).shelf('summit-ledge',[30,21,13.4],{r:4.4,lip:2});
k.trail('to-pine',[[60,45,12],[58,39,12.3]],{half:1.8}).trail('to-edge',[[37,28,12.6],[31,23,13.4]],{half:1.6});
k.pond('cloud-pond',{shape:[[43.4,29.6,3.4],[47.4,27.8,2.4]],level:12.44,depth:.7});

k.anchors({start:[22,122],'start-high':[19,99,6.4],sluice:[79,92.4],'narrow-foot':[80,87],passage:[72,69,7.8],cloudsea:[48,33],summit:[58,41],ungaek:[39.6,30.4],wheel:[29.4,20.4],'cave-mouth':[60,50],scratches:[86,107],out:[92.4,117],exit:'out',
  'trace-axle-hole':[75,92.4],'trace-old-hoist':[33,94.6,7.4],'trace-pond':[44.6,34]});
await k.build();
