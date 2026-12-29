const names = ['Bến đi','Sa Pa','Hà Nội','Vận may','Hạ Long','Trạm vé','Huế','Đà Nẵng','Hội An','Phí cầu','Vận may','Đà Lạt','Nha Trang','Trạm vé','Mũi Né','Lễ hội','Sài Gòn','Cần Thơ','Vận may','Phú Quốc']
const prices = [0,100,140,0,120,0,120,160,140,0,0,140,180,0,160,0,160,180,0,200]
export const tiles = names.map((name,i)=>({name,price:prices[i],zone:Math.floor(i/5)}))
export function fresh(bot=true,limit=16){
  return {bot,limit,turn:0,phase:'roll',die:0,log:[],land:{},
    players:[0,1].map(()=>({cash:700,pos:0,tickets:2}))}
}
export function worth(g,id){
  return g.players[id].cash + tiles.reduce((sum,t,i)=>sum+(g.land[i]?.id===id?t.price+80*g.land[i].level:0),0)
}
export function rent(g,i){
  const lot=g.land[i], t=tiles[i]
  const pair=tiles.filter((a,j)=>a.zone===t.zone && g.land[j]?.id===lot.id).length>=2
  return t.price/2+60*lot.level+(pair?40:0)
}
export function offer(g){
  const id=g.turn%2,p=g.players[id],i=p.pos,lot=g.land[i]
  const cost=lot?80:tiles[i].price
  if(!cost || (lot && (lot.id!==id || lot.level>=2))) return null
  return {cost,label:lot?'Xây thêm':'Mua đất',after:rent({...g,land:{...g.land,[i]:{id,level:lot?lot.level+1:0}}},i)}
}
const cards=[['Trúng thưởng',150],['Sửa xe',-80],['Bán đặc sản',100],['Lỡ chuyến',-50]]
export function step(state,action,random=0){
  const g=structuredClone(state),id=g.turn%2,p=g.players[id],other=g.players[1-id]
  function note(msg){ g.log=[{id,msg},...g.log].slice(0,3) }
  if(g.phase==='roll' && action==='roll'){
    g.die=1+Math.floor(random*6)
    g.phase='move'
  }else if(g.phase==='move' && (action==='move'||(action==='extra' && p.tickets>0))){
    const extra=action==='extra'
    if(extra) p.tickets--
    const dest=p.pos+g.die+Number(extra)
    if(dest>=20){ p.cash+=180; p.tickets++ }
    const i=p.pos=dest%20,t=tiles[i],lot=g.land[i]
    let msg=t.name
    if(lot && lot.id!==id){
      const fee=rent(g,i)
      p.cash-=fee
      other.cash+=fee
      msg+=' · Trả thuê '+fee
    }else if(t.name==='Trạm vé'){ p.tickets++; msg+=' +1 vé' }
    else if(!t.price && i){
      const [event,delta]=i===9?[t.name,-70]:i===15?[t.name,120]:cards[Math.floor(random*4)]
      p.cash+=delta
      msg=event+' '+(delta>0?'+':'')+delta
    }
    note(msg+(dest>=20?' · Qua bến +180 và 1 vé':''))
    g.phase=p.cash<0?'end':'deal'
  }else if(g.phase==='deal' && ['buy','pass'].includes(action)){
    if(action==='buy'){
      const o=offer(g)
      if(!o || p.cash<o.cost) return state
      p.cash-=o.cost
      g.land[p.pos]={id,level:(g.land[p.pos]?.level??-1)+1}
      note(o.label+' tại '+tiles[p.pos].name+' −'+o.cost)
    }
    g.turn++
    g.phase=g.turn===2*g.limit?'end':'roll'
  }else return state
  return g
}
export function winner(g){
  if(g.players[0].cash<0) return 1
  if(g.players[1].cash<0) return 0
  const diff=worth(g,0)-worth(g,1)
  return diff===0?-1:diff>0?0:1
}
export function auto(g){
  if(g.phase==='roll') return 'roll'
  if(g.phase==='move'){
    const value=a=>{
      const s=step(g,a)
      return s.players[1].cash+(offer(s)?55:0)
    }
    return g.players[1].tickets && value('extra')>value('move')+30?'extra':'move'
  }
  const o=offer(g)
  return o && g.players[1].cash>=o.cost+120?'buy':'pass'
}
