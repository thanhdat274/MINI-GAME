import {create,current} from './city.mjs'
import {act,robotSale} from './bot.mjs'
import {hustle} from './trade.mjs'

// node duel.mjs [số ván] [kín] [hạt giống đầu]
const runs=Number(process.argv[2]||500), sealed=process.argv[3]==='sealed'
const start=Number(process.argv[4]||1), rounds=[], wins=[0,0]
for(let k=start;k<start+runs;k++){
  let seed=k*97+2
  const rand=()=> (seed=seed*16807%2147483647)/2147483647
  const g=create(2,0,{sealed})
  const room={game:g,trades:[],players:[0,1].map(i=>({bot:true,name:String(i)}))}
  for(let step=0;g.phase!=='end' && g.turn<300;step++){
    if(step>10000) throw Error([k,g.phase])
    const id=current(g)
    if(g.phase==='auction') robotSale(g,()=>true)
    else {
      hustle(room,id,0,rand)
      act(g,id,rand)
    }
  }
  if(g.phase==='end'){
    rounds.push(1+Math.floor(g.turn/2))
    wins[g.players[0].out?1:0]++
  }
}
rounds.sort((a,b)=>a-b)
const percentile=q=>rounds[Math.ceil(runs*q)-1]??'>150'
console.log({runs,sealed,wins,median:percentile(.5),p90:percentile(.9),p95:percentile(.95),ended:Object.fromEntries([10,16,30,40,50,60,90,150].map(r=>[r,rounds.filter(x=>x<=r).length]))})
