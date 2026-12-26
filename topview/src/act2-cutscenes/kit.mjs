// The few words a scene card is written in. Every chapter file imports these;
// ../act2-cutscenes.mjs explains them with an example.
const place=key=>(id,options)=>({[key]:id,...options});

export const actor=place('actor'),anchor=place('anchor'),marker=place('marker');
export const spot=(x,y,z)=>({at:[x,y,z]});
// `{still:true}` keeps the pose for as long as the line stands.
export const act=(who,towards,pose,step=0,rest)=>({actor:who,towards,pose,step,...rest});
export const walk=(who,to,options)=>({actor:who,to,...options});
export const shot=(at,zoom=1,options)=>({at,zoom,...options});
export const [archer,mage,knight,occultist]=['archer','mage','knight','occultist'].map(cls=>actor('p-'+cls));
