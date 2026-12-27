import {daylight,dusk,morning,moonlight,polar} from '../look.mjs';
const c=(...v)=>v;
export {polar};

// Act 4 is one long tide: a pearl morning, wind, a bright wet noon, slate and
// spray, bamboo dusk, an evening without a lamp, a moon, and the dawn that brings the boat home.
// Where the river ends the air itself shines: low sun behind thin mist, pale celadon under it.
export const pearl={
  ...morning,halo:.5,pool:.34,
  sun:c(1,.83,.60),strength:9.6,direction:polar(18,24),skySun:polar(18,20),shadow:.86,
  sky:c(.52,.63,.72),ground:c(.27,.25,.19),fill:1.7,environment:1.7,
  zenith:c(.13,.24,.36),middle:c(.36,.47,.54),rim:c(.78,.74,.66),glow:c(.95,.72,.46),ember:c(1.05,.66,.34),
  cloudLit:c(1.6,1.42,1.20),cloudShade:c(.36,.41,.46),sunDisk:c(30,24,16),cloudShape:[.50,.62,.55],
  earth:c(.095,.085,.062),woods:c(.070,.082,.060),
  fogColor:c(.40,.47,.50),fogGlow:c(.80,.66,.48),fogShape:[.0018,.22,0,.0006],fogPhase:[.66,.55,10],
  shaft:c(.24,.20,.14),ridgeSun:c(2.6,2.1,1.5),ridgeSky:c(.48,.60,.70),
  exposure:1.16,saturation:1.16,contrast:1.36,vignette:.28,bloom:.080,
  shadowsTint:c(-.004,.003,.009),lightsTint:c(.010,.004,-.008),aoTint:c(.46,.47,.48),outline:c(.70,.74,.72),
};
