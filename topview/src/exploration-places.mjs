// Chapter 15 above the clouds: where the walk begins and where company joins.
const cloud={x:20,y:70,z:6};
export const cloudTerrace={
  stage:15,
  flags:{drained:true,'narrow-open':true,greeted:true,summit:true},
  start:{x:85.6,y:60,z:9.98,look:{x:85,y:55}},
  keep:['npc-ungaek'],
  places:[
    {id:'pond',at:{x:43.4,y:36,z:12.5},radius:6.5,after:[3,7],order:['archer','occultist','knight','mage'],spots:{
      archer:{x:41.6,y:37.8,z:12.9,look:cloud},
      knight:{x:40.2,y:37.7,z:12.9,look:cloud},
      mage:{x:43.6,y:34.4,z:12.9,look:{x:41,y:33.6},sits:true},
      occultist:{x:44.4,y:34.2,z:12.9,look:{x:41,y:33.6},sits:true}}},
    {id:'pavilion',at:{x:26.8,y:39.3,z:13.6},radius:5.5,after:[3,7],order:['mage','knight','archer','occultist'],spots:{
      mage:{x:26,y:38.2,z:14.7,look:{x:23.4,y:39.5}},
      occultist:{x:26,y:38.2,z:14.7,look:{x:23.4,y:39.5}},
      knight:{x:27.8,y:41,z:13.9,look:{x:5,y:52}},
      archer:{x:27.8,y:41,z:13.9,look:{x:5,y:52}}}},
  ],
};
