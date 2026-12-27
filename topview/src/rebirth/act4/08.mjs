import {grotto,moonsea} from './palettes.mjs';
import {createSea} from './sea.mjs';
import {createSkylight} from '../act2/skylight.mjs';
import {farTower,rigging} from './coast.mjs';

// 38장. No fire lights this place. The water does, wherever it touches something, and the moon does, through two holes.
let far,rig,glows;
const shores=[[52,99,.4],[44,84,.4],[90,70,.4],[92,49,.5],[104,48,.4],[108,63,.4],[98,66,.3],[146,33,.3]];
export default {
  profile:'act4-08',palette:[{...grotto},{...moonsea,sun:[.50,.72,1],strength:5.4,cloudLit:[.30,.38,.46],cloudShape:[.78,.84,.38],exposure:1.6,fogColor:[.020,.060,.085]}],
  blend(b,app,ctx){const at=ctx.anchor('exit');return at?ctx.near(ctx.eye(b,app),[at.x,at.y,13,12]):0;},
  traits:{village:true,underground:true,rock:'wet',cover:false,lamp:{power:1.4,reach:1.2}},
  dress(ctx){far=farTower(ctx,{at:[152,-50],size:.8,height:20,long:100,wide:46,yaw:.4,lamp:()=>1});
    createSea(ctx,{deep:[.002,.030,.050],shallow:[.003,.080,.100],foam:[.10,.95,1.05],sun:[.03,.07,.09],swell:.05,chop:.05,clear:2.6,surf:.5,mud:0,seconds:9,slate:{shelf:2.2,pools:.9,moss:.35,face:[.075,.090,.100]}});
    for(const at of ['skylight','skylight-2'])createSkylight(ctx,{at,bounce:1.6,color:0xbfe2ff});
    glows=shores.map(([x,y,z])=>ctx.light({at:[x,y,z],color:0x2fe0e6,intensity:9,reach:13}));
    rig=rigging(ctx,{ropes:[[[134,17,16],[141,14,7.4],1.2,.13],[[134,17,14],[143,18,6.4],1,.11],[[158,15,19],[151,14,8],1.6,.13],[[158,15,16],[150,18,6.6],1.2,.11],[[147,6,17],[146,13,9],.8,.12],[[134,17,16],[158,15,19],3.4,.10],[[134,17,15.4],[147,6,17],2,.09]],
      nets:[{a:[136,16,12.6],b:[156,15.4,14],drop:10,sag:3},{a:[137,18,8],b:[153,19,8.4],drop:7,sag:1.6},{a:[140,12,8],b:[150,10,9],drop:6,sag:1}]});
  },
  update(ctx){far?.update();ctx.sea?.update();rig?.update();for(const [i,l] of (glows??[]).entries())if(l)l.intensity=7+3*Math.sin(ctx.time*.7+i*1.9);},
  dispose(){far=rig=glows=null;},
};
