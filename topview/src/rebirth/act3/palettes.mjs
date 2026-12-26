import {daylight,dusk,polar} from '../look.mjs';
import {cavern} from '../act2/palettes.mjs';

// One night, from a low sun to the frost of the next morning. The town is
// granite, lime and paper: it takes the colour of whatever lights it.
const c=(...v)=>v;
export {cavern,polar};

// Under a lid of cloud the sun looks in once more, level with the wall.
export const lowSun={
  ...daylight,halo:.6,pool:.5,
  sun:c(1,.66,.36),strength:7.6,direction:polar(163,19),skySun:polar(163,12),shadow:1,
  sky:c(.34,.42,.58),ground:c(.25,.21,.17),fill:1.55,environment:1.55,
  zenith:c(.045,.062,.098),middle:c(.105,.125,.165),rim:c(.42,.34,.29),glow:c(.95,.50,.20),ember:c(1.1,.44,.12),
  cloudLit:c(1.25,.70,.42),cloudShade:c(.070,.078,.105),sunDisk:c(30,16,7),cloudShape:[.30,.90,.46],
  earth:c(.075,.060,.044),woods:c(.052,.060,.048),
  fogColor:c(.120,.125,.150),fogGlow:c(.56,.34,.19),fogShape:[.0050,.12,-3,.0010],fogPhase:[.72,.60,3],
  shaft:c(.26,.16,.08),ridgeSun:c(2.2,1.25,.62),ridgeSky:c(.22,.26,.36),
  exposure:1.24,saturation:1.08,contrast:1.24,vignette:.38,bloom:.09,
  shadowsTint:c(-.002,.001,.012),lightsTint:c(.012,.004,-.009),aoTint:c(.44,.44,.50),outline:c(.70,.64,.60),
};
