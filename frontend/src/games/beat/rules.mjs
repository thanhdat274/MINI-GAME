import {songs,chartFor} from './songs.mjs'
export const maps=songs.map(s=>s.name),levels=['Dễ','Vừa','Khó'],keys=['D','F','J','K']
export const valid=(n,max)=>Number.isInteger(n)&&n>=0&&n<max
export const side=(g,i)=>i
export const snapshot=g=>g||{}
const pattern=[0,1,3,2,1,0,2,3,1,2,0,3,2,1,3,0]
const neon=levels.map((_,mode)=>Array.from({length:183},(_,i)=>i).filter(i=>i%2===0||mode===2||mode===1&&i%8===7).map((i,j)=>({t:1500+250*i,lane:pattern[(j+Math.floor(j/16)*4)%16]})))
// charts[bài][độ khó]
export const charts=songs.map((song,map)=>map?levels.map((_,mode)=>chartFor(song,mode)):neon)
export function start(n,mode,map,bots,now,match=1){
 return {mode,map,bots,match,phase:'play',begin:now+4000,players:Array.from({length:n},()=>({score:0,combo:0,best:0,perfect:0,miss:0,index:0}))}
}
export function grade(p,points){
 p.index++
 p.combo=points?p.combo+1:0
 p.best=Math.max(p.best,p.combo)
 p.score+=points?points+Math.min(20,p.combo-1):0
 if(points===100)p.perfect++
 if(!points)p.miss++
 return points===100?'Perfect':points===70?'Great':points?'Good':'Miss'
}
export function tap(p,chart,lane,t){
 while(chart[p.index]?.t<t-155)grade(p,0)
 const note=chart[p.index]
 if(!note||t<0)return ''
 const delta=Math.abs(note.t-t)
 if(delta>155){p.combo=0;return 'Sớm'}
 return grade(p,lane!==note.lane?0:delta<=55?100:delta<=105?70:40)
}
export function input(g,i,hits,now){
 if(g.phase!=='play'||!Array.isArray(hits)||hits.length>24)return false
 const p=g.players[i],elapsed=now-g.begin
 let dirty=false
 for(const h of hits){
  if(!valid(h?.lane,4)||!Number.isFinite(h.t)||h.t<0||h.t<elapsed-1800||h.t>elapsed+180||h.t<=(p.last??-1))continue
  p.last=h.t
  tap(p,charts[g.map][g.mode],h.lane,h.t);dirty=true
 }
 return dirty
}
export function advance(g,now){
 if(g.phase!=='play')return false
 if(g.paused)return false
 const t=now-g.begin,chart=charts[g.map][g.mode]
 let dirty=false
 g.players.forEach((p,i)=>{
  const bot=g.bots.includes(i)
  while(chart[p.index]&&chart[p.index].t<=(t-(bot||t>=49000?0:1960))){
   const r=(p.index*73+i*37+g.match*17)%101+g.mode*10
   grade(p,!bot||r<22?0:r<40?40:r<72?70:100)
   dirty=true
  }
 })
 if(t>=49000){
  g.phase='end'
  const scores=g.players.map(p=>p.score),high=Math.max(...scores)
  g.winner=scores.indexOf(high)===scores.lastIndexOf(high)?scores.indexOf(high):-1
  dirty=true
 }
 return dirty
}
