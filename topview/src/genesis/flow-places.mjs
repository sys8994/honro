// Where a chapter is simply walked. World metres of the authored map.
const cloud={x:20,y:70},board={x:23.4,y:39.5},water={x:42.2,y:31},wheel={x:21.2,y:23.4};
export const flowSites={
  15:{
    // The only way up: from the mouth of the narrow cave down to its foot by the
    // sluice. Metres are counted from the mouth.
    road:[[71,41.6,12.5],[77.4,48.2,12.3],[83,54,11.1],[85.4,60,9.6],[85.4,69,8.5],[87.4,73,6.6],[86.2,78,5.6],[85.8,88,3.5],[84.2,92,2.5],[84.2,94,2.3]],
    width:6,floor:10.4,
    // Walked freely from `enter`; turns go on at `leave` once everybody is there,
    // at the latest at `last`. What waits by the sluice begins at 7 m from the foot.
    enter:46,leave:47.6,last:51.3,
    // Who walks along: near enough, and nobody has to pass a foe for it.
    reach:34,danger:13,
    walker:'archer',near:16,
    // One line from the mouth to the great wheel; neighbours see each other.
    chain:[['mouth',70.4,41.4],['rock',60.4,38.4],['pond',46.4,36.2],['bank',35.2,36.9],['pavilion',28.4,38.4],['wheel',23.8,28.6]],
    places:{
      rock:{node:'rock',at:[57,37.4],radius:6,spots:{
        occultist:{at:[56.2,38.7],look:cloud},knight:{at:[58.9,38.9],look:cloud},mage:{at:[61.2,39],look:{x:40,y:33}}}},
      pond:{node:'pond',at:[43,35.4],radius:7,spots:{
        occultist:{at:[44.4,34.2],look:water,sits:true},knight:{at:[40.2,37.7],look:cloud},mage:{at:[46.6,34.2],look:water}}},
      pavilion:{node:'pavilion',at:[26.8,39.3],radius:5.6,spots:{
        mage:{at:[27.2,37.6],look:board,sits:true},occultist:{at:[29.4,37.5],look:board},knight:{at:[28.2,41],look:{x:5,y:52}}}},
      wheel:{node:'wheel',at:[23,26],radius:4.6,spots:{
        knight:{at:[24.3,27.6],look:wheel},occultist:{at:[22.2,29.2],look:cloud}}},
      // Nobody is called here; they are where someone goes who has time.
      blossom:{node:'pond',spots:{occultist:{at:[48.4,33.4],look:{x:49.6,y:23.8}},knight:{at:[47.6,35],look:{x:49.6,y:23.8}}}},
      brink:{node:'bank',spots:{knight:{at:[34.2,37.3],look:cloud},mage:{at:[37.4,36],look:water}}},
      mouth:{node:'mouth',spots:{occultist:{at:[68.6,41],look:{x:43,y:35}}}}
    },
    // Three people. `lag`: metres behind on the road; `hold`: how far inside they
    // stay while the walker steps out alone; `emerge`, `back`, `join`: seconds.
    company:{
      occultist:{lag:4.7,hold:5,emerge:4.5,back:1.4,pace:3,join:{rock:0,pond:1.6,pavilion:3.4,wheel:2.4},
        leisure:[['pond',46],['blossom',26],['rock',30]],last:['mouth',2.6]},
      knight:{lag:6.4,hold:7,emerge:7.5,back:.3,pace:2.5,join:{rock:0,pond:5.5,pavilion:6.5,wheel:3.2},
        leisure:[['brink',34],['blossom',22],['pavilion',38]]},
      mage:{lag:8.3,hold:9,emerge:11,back:.9,pace:2.2,join:{rock:0,pond:8,pavilion:2.2},
        leisure:[['pavilion',120],['brink',24]]}
    },
    // Words nobody has to stop for. `split`: rows that belong together. A row of
    // `서술` that only says what is in the picture is left to the picture.
    words:{
      summit:{unsaid:['서술'],split:[2],patience:80},
      ungaek:{patience:10},'ungaek-on':{patience:14},
      wheel:{unsaid:['서술'],split:[1],asks:1,overtakes:true,patience:5},
      stone:{heard:'stone'}
    },
    hands:{wheel:{seconds:3,at:{x:21.2,y:23.4},stand:{x:22.1,y:24.7}}},
    // The stone is set down when one has already turned one's back.
    inward:{behind:2.1}
  }
};
