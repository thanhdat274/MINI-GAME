import {prompt,illustrate,guess} from './bots.mjs'
export const levels=['3 lượt','5 lượt','7 lượt'],maps=['Nhanh','Vừa','Thong thả']
export const valid=(v,n)=>Number.isInteger(v)&&v>=0&&v<n
export const side=(g,i)=>i
export const bookOf=(g,i)=>(i+g.books.length*8-g.round)%g.books.length
export const seconds=(g)=>g.round===g.total?90:(g.round%2?[40,70,100]:[20,35,50])[g.map]
export const isArt=data=>Array.isArray(data)&&data.length>=2&&data.length<=4000&&data[0]>65025&&data.every(n=>valid(n,65050)&&n>0)&&data.some(n=>n<=65025)
function begin(g,now){
 g.begin=now;g.deadline=now+seconds(g)*1000
 g.ready=g.books.map(()=>false);g.drafts=g.books.map(()=>null)
}
export function start(n,mode,map,bots,now,match=1,random=Math.random){
 const g={mode,map,match,bots,round:0,total:3+2*mode,phase:'play',seed:Math.floor(random()*1000000),books:Array.from({length:n},()=>[]),votes:Array(n).fill(null)}
 begin(g,now)
 return g
}
function add(g,i,value,auto=false){
 const book=g.books[bookOf(g,i)]
 book.push({i,value,auto})
 g.ready[i]=true;g.drafts[i]=null
}
function fill(g,i){
 if(g.round===g.total){
  const choices=[]
  g.books.forEach((book,b)=>book.forEach((page,k)=>{
   if(page.i!==i&&!page.auto)choices.push({b,k})
  }))
  if(choices.length)g.votes[i]=choices[(g.seed+i*19)%choices.length]
  g.ready[i]=true
  return
 }
 const seed=g.seed+i*29+g.round*17
 const prev=g.books[bookOf(g,i)].at(-1)?.value
 const value=g.round===0?prompt(seed):g.round%2?illustrate(prev,seed):guess(prev,seed)
 add(g,i,value,!g.bots.includes(i))
}
function next(g,now){
 if(!g.ready.every(Boolean))return
 if(g.round<g.total){g.round++;begin(g,now);return}
 const scores=g.books.map(()=>0)
 for(const v of g.votes)if(v)scores[g.books[v.b][v.k].i]++
 const max=Math.max(...scores)
 g.scores=scores
 g.winner=max&&scores.indexOf(max)===scores.lastIndexOf(max)?scores.indexOf(max):-1
 g.phase='end';g.endedAt=now
}
export function advance(g,now){
 if(g.phase!=='play'||g.paused)return false
 const timeout=now>=g.deadline
 let changed=false
 for(let i=0;i<g.books.length;i++){
  if(g.ready[i])continue
  if(timeout){
   if(g.drafts[i]!=null)add(g,i,g.drafts[i])
   else if(g.round===g.total)g.ready[i]=true
   else fill(g,i)
  }else if(g.bots.includes(i)&&now-g.begin>=1100+i*130)fill(g,i)
  else continue
  changed=true
 }
 if(changed)next(g,now)
 return changed
}
export function input(g,i,a,now){
 if(!a||g.phase!=='play'||g.paused||now>=g.deadline||a.round!==g.round||!valid(i,g.books.length)||g.bots.includes(i)||g.ready[i])return false
 if(g.round===g.total){
  if(a.type!=='vote'||!valid(a.b,g.books.length)||!valid(a.k,g.total))return false
  const page=g.books[a.b][a.k]
  if(page.i===i||page.auto)return false
  g.votes[i]={b:a.b,k:a.k};g.ready[i]=true
 }else{
  if(!['draft','submit'].includes(a.type))return false
  let v=a.value
  if(a.type==='draft'&&(v===null||v===''||Array.isArray(v)&&!v.length)){
   g.drafts[i]=null;return true
  }
  if(g.round%2){if(!isArt(v))return false}
  else{
   if(typeof v!=='string'||v.length>100||!v.trim())return false
   v=v.trim()
  }
  if(a.type==='draft'){g.drafts[i]=v;return true}
  add(g,i,v)
 }
 next(g,now)
 return true
}
export function snapshot(g,i,album){
 if(!g)return {}
 const {phase,match,mode,map,round,total,ready,begin,deadline,bots,winner,scores,endedAt}=g
 const view={phase,match,mode,map,round,total,ready,begin,deadline,bots,winner,scores,endedAt}
 if(round===total){
  if(album!==match)view.books=g.books
  view.vote=g.votes[i]
  if(phase==='end')view.votes=g.votes
 }else{
  view.previous=g.books[bookOf(g,i)][round-1]?.value
  view.draft=g.drafts[i]
  view.suggestion=(g.seed+i*29)%1000000
 }
 return view
}
