import {dressPost,posePost,posts} from './walking-post.mjs';
import {dressStraw,poseStraw,straw,strawSource} from './straw.mjs';

// Bodies that borrow another model's bones and gait and wear pieces of the
// chapter's own kit on them. A foe names one as its `body` in campaign.json.
export const lent={
  ...Object.fromEntries(Object.keys(straw).map(kind=>[kind,{from:strawSource(kind),dress:dressStraw,pose:poseStraw}])),
  ...Object.fromEntries(Object.keys(posts).map(kind=>[kind,{from:'warden',dress:dressPost,pose:posePost}])),
};
export function lentManifest(manifest){
  for(const [kind,{from}] of Object.entries(lent))if(manifest[from])manifest[kind]??={...manifest[from]};
}
