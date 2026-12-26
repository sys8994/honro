// The hall of the bell. Chapters 18 and 19 stand in the same room: one source,
// so not a stone moves between the fight and the farewell.
export const bell=[60,58];
export function hall(k){
  k.cave('hall',{floor:0,wall:34,shape:[[60,58,38],{line:[[20,66,12],[22,46,12]]},{line:[[92,50,14],[90,74,14]]},{line:[[49.6,90,3.4],[48.6,94.6,2.6],[47,98.4,5]]}],soft:6,
    // The rock opened for the bell, and once more over the ledge, by itself: over the ways round it one could touch the ceiling with a pole.
    roof:{neck:4.8,hall:8.6,domes:[[56,60,25,19.5],[47,98.2,5,6.6]],skylights:[{at:[44,79],r:2.7,long:1.5}],press:[{line:[[52,24],[62,25],[70,26]],half:3,clear:4.8},{line:[[22,46],[28,38]],half:3,clear:5},{line:[[90,42],[93,52]],half:2.8,clear:4.8},{line:[[30,80],[36,84]],half:2.6,clear:4.8}],teeth:44,pillars:5}});

  // The half spiral: in at the west wall, over the north, down by the east.
  k.shelf('entry',[19,68,12],{r:4.6,lip:1.8});
  k.trail('gallery',[[12,75,12.6],[19,68,12],[19.6,56,11.4],[24,43,10.4],[33.6,32.6,9.2],[47,26,8],[61,24.4,6.8],[75,27.4,5.6],[86,35,4],[92.4,46,2],[93,57,.4],[87,66,0]],{half:2.5,shoulder:1.5});
  k.shelf('north-turn',[60,25,6.9],{r:4.4,lip:1.5}).shelf('west-turn',[25,42.4,10.3],{r:4.4,lip:1.6});
  // Straight down, for people in a hurry.
  k.trail('steps',[[20,70,12],[25.6,77.4,9],[32.6,82.6,5.6],[39,83,2]],{half:1.8,shoulder:1.4,paved:true});
  k.shelf('light-ledge',[41,81.6,1.9],{shape:[{line:[[38.6,82.6,3.6],[43.4,80.4,3.6]]}],lip:1.7});
  k.trail('steps-foot',[[44.4,79.6,1.9],[48.4,76.6,.7],[51.6,73.6,0],[55,70.6,0]],{half:1.9,shoulder:1.8,paved:true});

  // Past the foot of the steps the floor goes on into the dark, and there is a gap
  // one stoops through. What hangs behind it is no bigger than a hand.
  k.trail('low-way',[[48.4,78,.6],[50.4,84,.1],[49.6,90,-.4],[48.4,94.4,-.8]],{half:1.3,shoulder:1.6}).shelf('low-room',[47,98,-.9],{r:4,lip:1.2});

  k.shelf('floor',[60,58,0],{r:19.6,lip:2.4});
  // The village people know this way in.
  k.trail('village-way',[[84,67,0],[92,70,0],[99,75,-1.4],[108,82,-4]],{half:1.8,shoulder:1,outside:true});
  k.shelf('east-floor',[84,67,0],{shape:[{line:[[78,66,5],[88,68,5]]}],lip:2.4});
  // Black water lies under the gallery where the first builders cut their stone.
  k.chasm('cut-west',{shape:[{line:[[33,66,3.4],[31.6,54,4.2],[37,42,4],[47,34.6,3.2]]}],fall:26,run:3.2,rough:1.2,soft:2});
  k.chasm('cut-east',{shape:[{line:[[70,33.6,2.8],[79,39.6,3.6],[84.6,48.6,3]]}],fall:26,run:3.2,rough:1.2,soft:2});
  k.shelf('stub',[36,49.6,3.4],{r:3.8,lip:1.4});
  k.trail('to-stub',[[43.6,67,0],[39.8,63.2,1],[38.4,58,2.5],[37.6,53.4,3.4],[36.4,49.6,3.4]],{half:1.5,shoulder:1.3});
}
/** Seat, frame and drum. `parts` adds the bell in whatever state the chapter needs. */
export const works=(k,parts)=>k.work('seat',bell,0,{seat:['act2-bell-seat'],frame:['act2-bell-frame'],'frame-axle':['act2-bell-axle'],'frame-ropes':['act2-bell-ropes'],...parts},{face:[60,90]});
