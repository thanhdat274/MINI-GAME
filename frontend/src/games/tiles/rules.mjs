export const size = 7
export function adjacent(a,b) {
  return Number.isInteger(b) && b>=0 && b<size*size &&
    Math.abs(a%size-b%size)+Math.abs(Math.floor(a/size)-Math.floor(b/size))===1
}
export function choices(game, player=game.turn) {
  const from=game.at[player]
  return [from-size,from+size,from-1,from+1].filter(to=>
    adjacent(from,to) && !game.gone.includes(to) && !game.at.includes(to))
}
export const start=()=>({at:[21,27],gone:[],turn:0,winner:null})
export function step(game,to) {
  if(game.winner!==null || !choices(game).includes(to)) return game
  const {turn,at,gone}=game
  const next={turn:1-turn,at:at.with(turn,to),gone:[...gone,at[turn]],winner:null}
  if(!choices(next).length) next.winner=turn
  return next
}
export function bot(game) {
  function score(move) {
    const after=step(game,move)
    if(after.winner!==null) return 100
    return Math.min(...choices(after).map(reply=>{
      const last=step(after,reply)
      return last.winner!==null ? -100 : choices(last).length*2-choices(last,after.turn).length
    }))
  }
  return choices(game).sort((a,b)=>score(b)-score(a))[0]
}
