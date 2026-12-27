import c01 from './01.mjs';
import c02 from './02.mjs';
import c03 from './03.mjs';
import c04 from './04.mjs';
import c05 from './05.mjs';
import c06 from './06.mjs';
import c07 from './07.mjs';
import c08 from './08.mjs';
import c09 from './09.mjs';
import c10 from './10.mjs';

import {act3Chapters} from '../act3/index.mjs';
import {act4Chapters} from '../act4/index.mjs';

// Light, stone and moving scenery of acts 2 to 4, one file a chapter. A map
// finds its own by id: act2-03-g2 is chapter 3 of act 2, stage 13 of the game.
const chapters={2:[c01,c02,c03,c04,c05,c06,c07,c08,c09,c10],3:act3Chapters,4:act4Chapters};
export function actChapter(mapId){
  const [,act,n]=/^act([234])-(\d\d)(?:-g\1|$)/.exec(mapId??'')??[];
  return act?chapters[act][n-1]??null:null;
}
export const actStage=stage=>chapters[Math.ceil(stage/10)]?.[(stage-1)%10]??null;
