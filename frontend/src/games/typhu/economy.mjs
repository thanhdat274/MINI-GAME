import {create,current,alive,mapFor,salaryFor} from './city.mjs'
import {act,robotSale} from './bot.mjs'
import {hustle} from './trade.mjs'

// node economy.mjs [số ván mỗi bàn] [vòng cuối] [speed]
const runs=Number(process.argv[2]||100), limit=Number(process.argv[3]||60)
const speed=process.argv[4]==='speed'
const checkpoints=[...new Set([16,30,60,limit])].filter(v=>v<=limit)
console.log('players tiles salary | rounds: games with bankruptcy %, mean survivors | median first loss (affected games)')
for(let n=speed?7:2;n<=10;n++){
  const size=mapFor(n).length, first=[], counts=checkpoints.map(()=>[])
  for(let k=1;k<=runs;k++){
    let seed=k*97+n
    const rand=()=> (seed=seed*16807%2147483647)/2147483647
    const g=create(n,limit,{speed})
    const room={game:g,trades:[],players:g.players.map((_,i)=>({bot:true,name:String(i)}))}
    let lost=false, next=0
    for(let step=0;g.phase!=='end';step++){
      if(step>100000) throw Error([n,k,g.phase])
      const id=current(g), round=1+Math.floor(g.turn/n)
      if(g.phase==='auction') robotSale(g,()=>true)
      else {
        hustle(room,id,0,rand)
        act(g,id,rand)
      }
      if(!lost && g.players[id].out){first.push(round);lost=true}
      while(next<counts.length && (g.phase==='end'||g.turn>=n*checkpoints[next]))
        counts[next++].push(alive(g).length)
    }
  }
  first.sort((a,b)=>a-b)
  console.log(n,size,salaryFor(size),...counts.map((c,i)=>'| '+checkpoints[i]+': '+(100*c.filter(x=>x<n).length/runs).toFixed(1)+'% '+(c.reduce((a,b)=>a+b,0)/runs).toFixed(2)),'|',first[Math.floor(first.length/2)]??'-')
}
