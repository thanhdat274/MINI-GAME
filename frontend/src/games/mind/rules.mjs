import {questions,maps} from './questions.mjs'
export {maps}
export const levels=['3 câu','5 câu','10 câu']
export const valid=(v,n)=>Number.isInteger(v)&&v>=0&&v<n
export const side=(g,i)=>g.scores.length===2?0:g.phase==='end'&&g.scores[i]===Math.max(...g.scores)?g.winner:i
function shuffle(values,random){
 for(let i=values.length-1;i>0;i--){
  const j=Math.floor(random()*(i+1))
  ;[values[i],values[j]]=[values[j],values[i]]
 }
 return values
}
function begin(g,now){
 g.begin=now;g.deadline=now+20000;g.reveal=false
 g.answers=g.scores.map(()=>-1);g.ready=g.scores.map(()=>false)
 g.gains=g.scores.map(()=>0)
}
export function start(n,mode,map,bots,now,match=1,random=Math.random){
 const total=[3,5,10][mode]
 const pool=questions.filter(q=>!map||q.topic===map)
 const deck=shuffle(pool,random).slice(0,total).map(q=>{
  const options=shuffle([...q.options],random)
  // Choose in advance so bots never react to a player's answer.
  const picks=Array.from({length:n},()=>{
   const r=random()
   return options.indexOf(q.options[r<.42?0:r<.7?1:r<.88?2:3])
  })
  return {title:q.title,topic:q.topic,options,picks}
 })
 const g={phase:'play',round:0,total,mode,map,bots,match,deck,history:[],scores:Array(n).fill(0)}
 begin(g,now)
 return g
}
function resolve(g,now){
 if(!g.reveal){
  g.gains=g.answers.map(a=>a<0?0:g.answers.filter(b=>a===b).length-1)
  g.scores=g.scores.map((v,i)=>v+g.gains[i])
  g.history.push({title:g.deck[g.round].title,options:g.deck[g.round].options,answers:g.answers})
  g.reveal=true
  if(g.round+1===g.total){
   const max=Math.max(...g.scores)
   if(g.scores.length===2){
    g.duoWin=2*max>=g.total
    g.winner=g.duoWin?0:1
   }else g.winner=g.scores.every(v=>v===max)?-1:g.scores.indexOf(max)
   g.phase='end';g.endedAt=now
  }else{
   g.begin=now;g.deadline=now+10000;g.ready=g.scores.map(()=>false)
  }
 }else{g.round++;begin(g,now)}
}
export function advance(g,now){
 if(g.phase!=='play'||g.paused)return false
 let changed=false
 for(const i of g.bots){
  if(g.ready[i]||now-g.begin<1050+i*160)continue
  if(!g.reveal)g.answers[i]=g.deck[g.round].picks[i]
  g.ready[i]=true;changed=true
 }
 if(now>=g.deadline||g.ready.every(Boolean)){resolve(g,now);return true}
 return changed
}
export function input(g,i,a,now){
 if(!a||g.phase!=='play'||g.paused||now>=g.deadline||a.round!==g.round||!valid(i,g.scores.length)||g.bots.includes(i)||g.ready[i])return false
 if(g.reveal){
  if(a.type!=='next')return false
 }else{
  if(a.type!=='pick'||!valid(a.value,4))return false
  g.answers[i]=a.value
 }
 g.ready[i]=true
 if(g.ready.every(Boolean))resolve(g,now)
 return true
}
export function snapshot(g,i){
 if(!g)return {}
 const {phase,match,mode,map,round,total,ready,begin,deadline,bots,winner,scores,endedAt,reveal,gains,duoWin}=g
 const {title,topic,options}=g.deck[round]
 const view={phase,match,mode,map,round,total,ready,begin,deadline,bots,winner,scores,endedAt,reveal,gains,duoWin,title,topic,options,mine:g.answers[i]}
 if(reveal)view.answers=g.answers
 if(phase==='end')view.history=g.history
 return view
}
