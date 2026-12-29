import {create,current} from './city.mjs'
import {act,robotSale} from './bot.mjs'
import {hustle} from './trade.mjs'

// node duration.mjs 100 speed mixed eight start=1201 — dừng đo sau 120 vòng.
const runs=Number(process.argv[2]||100), speed=process.argv.includes('speed')
const mixed=process.argv.includes('mixed'), sealed=process.argv.includes('sealed')
const start=Number(process.argv.find(s=>s.startsWith('start='))?.slice(6)??1)
const seats={seven:7,eight:8,nine:9,ten:10}[process.argv.find(s=>['seven','eight','nine','ten'].includes(s))]
console.log({runs,speed,auction:mixed?'mixed':sealed?'sealed':'open',start})
console.log('seats | first by 10/16 (%) | median first | end p50/p90 | over 60/120 (%) | median rolls | count over 120')
for(let n=seats??(speed?7:3);n<=(seats??10);n++){
  const first=[], end=[], rolls=[]
  for(let k=start;k<start+runs;k++){
    let seed=k*97+n
    const rand=()=> (seed=seed*16807%2147483647)/2147483647
    const g=create(n,0,{speed,sealed:mixed?k%2===0:sealed})
    const room={game:g,trades:[],players:g.players.map((_,i)=>({bot:true,name:String(i)}))}
    let loss=Infinity
    for(let step=0;g.phase!=='end' && g.turn<n*120;step++){
      if(step>100000) throw Error([n,k,g.phase])
      const id=current(g), round=1+Math.floor(g.turn/n)
      if(g.phase==='auction') robotSale(g,()=>true)
      else {
        hustle(room,id,0,rand)
        act(g,id,rand)
      }
      if(g.players[id].out) loss=Math.min(round,loss)
    }
    first.push(loss)
    end.push(g.phase==='end'?1+Math.floor(g.turn/n):Infinity)
    rolls.push(g.rolls)
  }
  const pct=(a,fn)=>+(100*a.filter(fn).length/runs).toFixed(1)
  const q=(a,p=.5)=>a.sort((x,y)=>x-y)[Math.ceil(runs*p)-1]
  console.log(n,pct(first,x=>x<=10),pct(first,x=>x<=16),q(first),q(end),q(end,.9),pct(end,x=>x>60),pct(end,x=>x>120),q(rolls),end.filter(x=>x>120).length)
}
