import {THREE as T} from '../../topview/characters/world-api.mjs';

// Who was never meant to walk or to step out has a coat whose front snaps from
// one thigh to the other. Here its cloth hangs across the stride, as on those
// who do (act1_npc.py, skirt). `coat` is the width of the build.
export function hangCoat(doc,coat=1){
  const scale=doc.getRoot().listNodes().find(n=>n.getName()==='hips').getTranslation()[1]/.882,rows=[[.686,.84],[.739,.88],[.797,.82],[.863,.7],[.965,.25],[1.03,0]],joints=doc.getRoot().listSkins()[0].listJoints().map(n=>n.getName()),[hips,L,R]=['hips','thighL','thighR'].map(n=>joints.indexOf(n));
  let count=0;
  for(const mesh of doc.getRoot().listMeshes())for(const prim of mesh.listPrimitives()){
    const at=prim.getAttribute('POSITION'),set=prim.getAttribute('JOINTS_0'),weight=prim.getAttribute('WEIGHTS_0');
    const spot=[],j=[],w=[];
    for(let i=0;i<at.getCount();i++){
      const [x,y,z]=at.getElement(i,spot).map(v=>v/scale);set.getElement(i,j);weight.getElement(i,w);
      const own=n=>j.reduce((sum,k,c)=>sum+(k===n?w[c]:0),0),thigh=own(L)+own(R);
      if(y<.62||y>1.03||thigh<.02||thigh+own(hips)<.99||Math.hypot(x/(.224*coat),z/.172)<.78)continue;
      let k=0;while(k<rows.length-2&&y>rows[k+1][0])k++;
      const f=T.MathUtils.clamp((y-rows[k][0])/(rows[k+1][0]-rows[k][0]),0,1),hold=rows[k][1]+(rows[k+1][1]-rows[k][1])*f,mix=Math.min(1,Math.abs(x)/.115),near=x>0?L:R;
      set.setElement(i,[near,near===L?R:L,hips,0]);
      const a=hold*(.5+.5*mix)*(1+mix)/2,b=hold*(.5+.5*mix)-a;weight.setElement(i,[a,b,1-a-b,0]);count++;
    }
  }
  return count;
}
