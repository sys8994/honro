// Intelligence describes search and memory, independent of body and assignment.
export function temperament(u){
  return u.tvBehavior?.mind??(u.boss||u.honroMidboss||u.id==='boss'?'command':
    u.honroType==='beast'?'instinct':'tactical');
}
