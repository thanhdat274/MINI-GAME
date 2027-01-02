import {games,roundPoints} from '../festival/rules.mjs'

export function schedule(count){
 const order=games.map((_,i)=>i)
 for(let i=order.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1))
  ;[order[i],order[j]]=[order[j],order[i]]
 }
 return order.slice(0,count)
}
export function record(cup,score){
 const scores=[...cup.scores]
 scores[(cup.round+cup.turn)%scores.length]=score
 if(cup.turn+1<scores.length)return {...cup,scores,turn:cup.turn+1,phase:'ready'}
 const points=roundPoints(scores)
 const totals=cup.totals.map((v,i)=>v+points[i])
 return {...cup,scores,points,totals,phase:cup.round+1===cup.order.length?'end':'board',
  history:[...cup.history,{scores,points}]}
}
