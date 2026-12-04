import {gzipSync} from 'node:zlib';
import {fileURLToPath} from 'node:url';
import {writeGenerated} from '../../shared/write-generated.mjs';
import {buildWorldCollision} from '../src/world3d-collision.mjs';
import {dssPacketPath,dssScenes} from '../src/dss-scenes.mjs';

const landscapeAssets=new Set(['pine_a','pine_b','rock_large','rock_small','bedrock',
  'schist','washstones','mountain-grass','fern','shrub']);

export async function buildDssScenery(stage,source,packet){
  for(const card of dssScenes.filter(scene=>scene.sourceStage===stage)){
    const location=source.locations.find(row=>row.id===card.locationId);
    if(packet.cte.mapId!==card.sourceMapId||!location?.scenery)throw Error(`DSS Location: ${card.locationId}`);
    const {x,y,width,height}=location.rect;
    if(x+width>packet.cte.playBounds[0])throw Error(`DSS Location overlaps the battlefield: ${location.id}`);
    const collision=buildWorldCollision(packet,0,{prepareSweeps:false});
    const props=location.scenery.props.map(prop=>{
      if(prop.parent)return prop;
      const [px,py]=prop.at;
      if(px<x||px>x+width||py<y||py>y+height)throw Error(`DSS prop outside Location: ${prop.id}`);
      const ground=collision.support(px,py,Infinity,face=>face.kind==='ground');
      if(!ground)throw Error(`DSS prop has no ground support: ${prop.id}`);
      return {...prop,at:[px,ground.z+(prop.lift??0),py]};
    });
    // Preserve the official surface triangles and flow fields. No combat or actor payload.
    const {version,cte,metersPerCell,bounds,elevationRevision,surfaceFields,surfaceEffects,surfaces,hydrology}=packet;
    const stageLimit=x+width+43;
    const placements=packet.placements.filter(row=>row.kind==='doodad'&&landscapeAssets.has(row.asset)&&
      row.y>=y-10&&row.y<=y+height&&row.x>=x+9&&row.x<=stageLimit&&
      !props.some(prop=>prop.at&&Math.hypot(row.x-prop.at[0],row.y-prop.at[2])<2.15));
    const scenery={version,cte,metersPerCell,bounds,elevationRevision,surfaceFields,surfaceEffects,surfaces,hydrology,
      campaign:{stage},placements,location:{id:location.id,rect:location.rect,props,mist:location.scenery.mist}};
    const target=fileURLToPath(new URL('../'+dssPacketPath(card),import.meta.url));
    await writeGenerated(target,gzipSync(JSON.stringify(scenery)+'\n',{level:6}));
  }
}
