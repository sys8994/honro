const naru={
  id:'act1-naru',type:'ambient',act:1,sourceStage:3,sourceMapId:'act1-03-seonangnaru-v4',locationId:'title-act1-naru',
  cameras:{
    landscape:{eye:[-6.2,3.65,65.1],target:[10,2.25,64.1],fov:49},
    portrait:{eye:[-6.15,4.48,64.95],target:[6,3.81,66.05],fov:69},
  },
  look:{preset:'dawn',strength:1.14,fill:1.17,exposure:.87,near:10,far:47,fog:0x586e7b,
    direction:[-.82,.66,-.4],backdrop:{zenith:0x324955,horizon:0x687b85,ridgeMist:0x617782,warmth:.10,stars:0}},
  shadow:{center:[2,1,63],extent:22},
  water:{current:0x4d6870,channel:0x37555f,foam:.28,normal:.65},
  ambience:{canopy:.045,river:.09},
};

export const dssScenes=[naru];
export const dssPacketPath=scene=>`data/dss-${scene.id}.json.gz`;
export function selectTitleScene({stage,act}){
  return dssScenes.find(scene=>scene.stage===stage)??
    dssScenes.find(scene=>scene.act===act&&scene.stage===undefined)??naru;
}
