import {act,actor,anchor,archer,knight,mage,occultist,shot} from '../act2-cutscenes/kit.mjs';

const start=anchor('start'),pole=anchor('banner-yard'),parcels=anchor('parcels'),bar=anchor('bar'),inlet=anchor('inlet'),quay=anchor('quay'),porter=actor('porter-1');
// Across the black water: three lamps, a quay, storehouses going up into the fog.
const river={anchor:quay,eye:[35,19,2.2],look:[-8,-22,4.6],fov:52,to:{eye:[31,17.6,3.2],look:[-8,-22,5],fov:46},over:14};
const flag={anchor:pole,eye:[-5.4,5.6,1.1],look:[.6,.6,3.2],fov:50,to:{eye:[-4.2,5,1],look:[.6,.4,3],fov:44},over:9};
const linen={anchor:parcels,eye:[-3.6,2.8,1.7],look:[.6,-2.4,.5],fov:44,to:{eye:[-2.4,1.8,1.4],look:[.8,-2.4,.45],fov:36},over:13};
const roost={anchor:bar,eye:[4.4,8.4,1.25],look:[-2.2,2.4,-.1],fov:38,to:{eye:[3.6,7.7,1.2],look:[-2.2,2.4,-.05],fov:34},over:12};
const flight={anchor:bar,eye:[5.6,9.4,1.2],look:[-4,1.6,.2],fov:50,to:{eye:[5.2,9,1.2],look:[-12,.4,3.2],fov:46},over:7};
const arch={anchor:inlet,eye:[-5.6,8,1.6],look:[1,-9,4],fov:52,to:{eye:[-3.6,5.6,1.6],look:[1,-9,3.6],fov:46},over:12};
const lamps={anchor:parcels,eye:[4.6,-1.6,1.3],look:[-6,-2.6,1.4],fov:46,to:{eye:[6.6,-1.2,1.9],look:[-6,-2.6,1.6],fov:46},over:10};

export default [
  {id:'23-1',source:'23.story',beats:[
    {at:-1,shot:shot([quay],1,{cut:true,view:river}),gate:2},
    {at:0,shot:shot([porter],1.1,{near:9,cut:true}),gate:1},
    {at:1,shot:shot([knight],1.14,{near:8,cut:true}),acts:[act(knight,porter,'point')]},
    {at:2,shot:shot([pole],1,{cut:true,view:flag}),acts:[act(archer,pole,'point')],gate:1.2},
    {at:3,shot:shot([mage],1.16,{near:8,cut:true}),acts:[act(mage,pole,'inspect')]},
  ]},
  {id:'23-2',source:'23.beats.porter',beats:[{at:0,shot:shot([porter],1.16,{near:7,cut:true}),gate:1},{at:1,shot:shot([knight],1.14,{near:8,cut:true})}]},
  {id:'23-3',source:'23.beats.parcels',beats:[
    {at:0,shot:shot([parcels],1,{cut:true,view:linen}),acts:[act(archer,parcels,'inspect')],gate:2},
    {at:1,shot:shot([mage],1.18,{near:7,cut:true}),acts:[act(mage,parcels,'lower-bow')]},
    {at:2,shot:shot([archer],1.18,{near:7,cut:true})},
    {at:3,shot:shot([occultist],1.2,{near:7,cut:true}),acts:[act(occultist,parcels,'inspect')],gate:1},
  ]},
  {id:'23-4',source:'23.events.cranes',beats:[{at:0,shot:shot([bar],1,{cut:true,view:roost}),gate:3},{at:2,shot:shot([bar],1,{cut:true,view:flight}),gate:4}]},
  {id:'23-5',source:'23.beats.inlet',beats:[
    {at:0,shot:shot([porter],1.12,{near:8,cut:true})},
    {at:1,shot:shot([inlet],1,{cut:true,view:arch}),gate:1.4},
    {at:2,shot:shot([mage],1.16,{near:8,cut:true})},
    {at:3,shot:shot([knight],1.2,{near:7,cut:true})},
  ]},
  {id:'23-6',source:'23.outro',beats:[{at:0,shot:shot([porter],1.12,{near:9,cut:true})},{at:2,shot:shot([parcels],1,{cut:true,view:lamps}),gate:2.4}]},
];
