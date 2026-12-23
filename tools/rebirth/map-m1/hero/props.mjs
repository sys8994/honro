// Everything of the pass that stands still: name -> model, three tiers each.
import {bakeAO,Model} from './kit.mjs';
import {reduce} from './timber.mjs';
import {granite} from './stones.mjs';
import {dangjip,heap,seonang} from './shrine.mjs';
import * as camp from './camp.mjs';

export function kitModels(simplifier,{fast=false,only=null}={}){
  const out={},rays=fast?10:26;
  const put=(name,make,{mid=.34,far=.09,reach=.5,floor=.14,error=.03}={})=>{
    if(only&&!only.some(k=>name.includes(k)))return;
    const made=make(),{body,cloth}=made.body?made:{body:made,cloth:null};
    bakeAO(body,{rays,reach,floor,skip:/fringe|needle|HR_ash/});
    out[name+'__lod0']=body;out[name+'__lod1']=reduce(simplifier,body,mid,error);out[name+'__lod2']=reduce(simplifier,body,far,error*4);
    if(cloth)out[name+'_cloth__lod0']=cloth;
  };
  put('seonang_dol',seonang,{reach:.45,mid:.30,far:.06});
  put('pass_cairn_v1',()=>heap(21,{radius:.62,height:.80,count:90,big:.18,small:.065,crownStone:.24,keep:.34}),{reach:.3});
  put('pass_cairn_v2',()=>heap(34,{radius:.50,height:.52,count:54,big:.17,small:.065,crownStone:.20,keep:.36}),{reach:.3});
  put('dangjip',dangjip,{reach:.8,mid:.40});
  for(const [name,[make,options]] of Object.entries(camp.models))put(name,make,options);
  return out;
}
