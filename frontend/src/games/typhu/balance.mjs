import {create,current,play,mapFor,salaryFor,BAIL,alive} from './city.mjs'
import {cards} from './map.mjs'
import {think,nextBidder} from './bot.mjs'

// node balance.mjs 200 [rounds] [detail] — mỗi cỡ bàn cùng dãy hạt giống.
const runs = Number(process.argv[2] || 100)
const rounds = Number(process.argv[3] || 60)
const stats = new Map()
function record(key,delta,debt) {
  if (!stats.has(key)) stats.set(key,{n:0,sum:0,zero:0,debt:0,big:0})
  const s = stats.get(key)
  s.n++; s.sum+=delta; s.zero+=Number(!delta); s.debt+=Number(debt); s.big+=Number(Math.abs(delta)>400)
}
for (const n of [2,4,6,8,10]) {
  const size = mapFor(n).length
  let rolls=0, survivors=0
  for (let k=1;k<=runs;k++) {
    let seed=k*97+n
    const rand=()=> (seed=seed*16807%2147483647)/2147483647
    const g=create(n,rounds)
    for(let steps=0;g.phase!=='end';steps++) {
      const id=g.phase==='auction'?nextBidder(g,()=>true):current(g)
      const [action,arg]=think(g,id), p=g.players[id]
      const {cash,pos,jail}=p, last=g.log[0]
      if(steps>60000 || !play(g,id,action,arg,rand)) throw Error([n,k,g.phase,action])
      if(action!=='roll' || !g.card) continue
      // Gộp chuỗi thẻ vào thẻ đầu, trừ lương và tiền ra tù của lần gieo gốc.
      const [a,b]=g.dice
      const delta=p.cash-cash-(pos+a+b>=size?salaryFor(size):0)+(jail && a!==b?BAIL:0)
      const end=g.log.indexOf(last)
      const msg=g.log.slice(0,end<0?undefined:end).reverse().find(x=>/Cơ hội · |Khí vận · /.test(x.msg)).msg
      const type=msg.includes('Cơ hội · ')?'Cơ hội':'Khí vận'
      const [title,kind]=cards[type].find(([title])=>msg.includes(title))
      for(const key of [type,n+' '+type,type+' '+kind,...(process.argv[4]?[title]:[])])
        record(key,delta,g.phase==='debt')
    }
    rolls+=g.rolls; survivors+=alive(g).length
  }
  console.log(n,runs,rolls,survivors/runs)
}
console.log('group | draws | mean | zero | debt | abs>400')
for (const [key,s] of [...stats].sort(([a],[b])=>a.localeCompare(b)))
  console.log(key,'|',s.n,(s.sum/s.n).toFixed(1),s.zero,s.debt,s.big)
