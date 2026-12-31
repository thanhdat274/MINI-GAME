import { bidders, built, canTake, takeCost, current, district, landPrice, options, owns, pledge, play, timeoutSale, transferFee } from './city.mjs'
import { mapFor } from './map.mjs'

// Giá trị của một ô với một người: đủ nhóm thì quý hơn nhiều, chặn đối thủ đủ nhóm cũng có giá.
export function worth(g,map,i,id) {
  const t = map[i], rest = district(map,i).filter(j=>j!==i)
  if (t.type==='Ga') return t.price*(1+.15*map.filter((a,j)=>a.type==='Ga' && g.land[j]?.id===id).length)
  if (t.type==='Tiện ích') return t.price
  if (rest.every(j=>g.land[j]?.id===id)) return t.price*2
  const opp = g.land[rest[0]]?.id
  if (opp!==undefined && opp!==id && rest.every(j=>g.land[j]?.id===opp)) return t.price*1.5
  return t.price*(rest.some(j=>g.land[j]?.id===id) ? 1.3 : 1.05)
}
const lots = (g,id) => Object.keys(g.land).map(Number).filter(i=>g.land[i].id===id)

// Bán hoặc cầm cố món ít thiệt nhất trước.
export function raise(g,map,id) {
  const mine = lots(g,id), can = (i,a) => options(g,map,i,id).includes(a)
  const loan = mine.filter(i=>can(i,'loan')).sort((a,b)=>worth(g,map,a,id)-worth(g,map,b,id))[0]
  const sell = mine.filter(i=>can(i,'sell')).sort((a,b)=>map[a].price-map[b].price)[0]
  if (loan!==undefined && (sell===undefined || !owns(g,map,loan,id))) return ['loan',loan]
  if (sell!==undefined) return ['sell',sell]
  // Hết cách khác mới bán đứt đất, và chỉ khi bán xong thì đủ trả nợ.
  const dump = mine.filter(i=>can(i,'dump')).sort((a,b)=>worth(g,map,a,id)-worth(g,map,b,id))
  if (dump.length && g.players[id].cash+dump.reduce((n,i)=>n+landPrice(map[i],g.land[i]),0)>=0) return ['dump',dump[0]]
}
export function think(g,id) {
  const map = mapFor(g), p = g.players[id]
  if (g.phase==='auction') {
    const {lot,price,bids} = g.sale, cap = Math.min(worth(g,map,lot,id)*.95,p.cash-60)
    if (bids) {
      // Giá kín: mỗi máy trả lệch nhau một chút để không đoán trước được.
      const sum = Math.floor(cap*(.75+(id*7+g.stage*13)%21/100)/10)*10
      return sum>=10 ? ['bid',sum] : ['fold']
    }
    const next = price+Math.max(10,Math.floor(map[lot].price/100)*10)
    return next<=cap ? ['bid',next] : price+10<=cap ? ['bid',price+10] : ['fold']
  }
  if (g.phase==='debt') return raise(g,map,id) || ['quit']
  if (g.phase==='deal') {
    const spare = p.cash-map[p.pos].price
    return spare>=(worth(g,map,p.pos,id)>map[p.pos].price*1.2 ? 0 : 60) ? ['buy'] : ['pass']
  }
  if (g.phase==='seize') {
    // Chỉ bỏ tiền gấp đôi khi lô đó ghép đủ nhóm cho mình hoặc phá nhóm của đối thủ.
    const i = p.pos, l = g.land[i], rest = district(map,i).filter(j=>j!==i)
    const good = canTake(g,map,id) && (owns(g,map,i,l.id) || rest.every(j=>g.land[j]?.id===id))
    return good && p.cash-takeCost(map[i],l)>=300*map.length/40 ? ['take'] : ['pass']
  }
  const mine = lots(g,id), scale = map.length/40
  const buildKeep = Math.round(250*scale), redeemKeep = Math.round(400*scale)
  const build = mine.filter(i=>p.cash>=map[i].house+buildKeep && options(g,map,i,id).includes('build'))
    .sort((a,b)=>g.land[a].level-g.land[b].level || map[b].price-map[a].price)[0]
  if (build!==undefined) return ['build',build]
  if (g.phase==='visit') return ['pass']
  const redeem = mine.filter(i=>p.cash>=pledge(map[i])+redeemKeep && options(g,map,i,id).includes('redeem'))[0]
  if (redeem!==undefined) return ['redeem',redeem]
  // Đầu ván ra tù sớm để mua đất, cuối ván ngồi lại cho an toàn.
  const open = map.some((t,i)=>t.price && !g.land[i])
  if (p.jail && open && p.free) return ['card']
  if (p.jail && open && p.cash>=buildKeep) return ['bail']
  return ['roll']
}
// Chơi trọn một bước của máy, gồm cả các lần xây hoặc cầm cố đi kèm.
export function act(g,id,rand=Math.random) {
  for (const stage = g.stage; g.stage===stage && g.phase!=='end';) {
    const [action,value] = think(g,id)
    if (!play(g,id,action,value,rand) || g.phase==='auction') return
  }
}
// Hết giờ: người vắng tay gieo xúc xắc, bỏ mua, hoặc tự xoay tiền trả nợ.
export function timeout(g,rand=Math.random) {
  const id = current(g)
  if (g.phase==='auction') timeoutSale(g)
  else if (g.phase==='debt') act(g,id,rand)
  else play(g,id,g.phase==='roll'?'roll':'pass',undefined,rand)
}
// Nút Tự xoay tiền: cầm cố, bán nhà đến khi đủ trả, không tự phá sản.
export function cover(g,id) {
  if (g.phase!=='debt' || id!==current(g)) return false
  const map = mapFor(g)
  let done = false
  for (let next; g.phase==='debt' && id===current(g) && (next = raise(g,map,id));) { play(g,id,...next); done = true }
  return done
}
// Người trả lời thay cho các ghế máy trong phiên đấu giá.
export const nextBidder = (g,robot) => bidders(g).find(robot)
// Máy trả giá một lần. Không còn người thật nào được trả thì máy đấu với nhau xong luôn, khỏi bắt cả bàn chờ.
// bot: ghế nào được tiêu tiền; ghế khác chỉ là người vắng nên bỏ qua.
export function robotSale(g,robot,bot=robot) {
  const {stage} = g
  do {
    const id = nextBidder(g,robot)
    if (id===undefined) return
    play(g,id,...(bot(id)?think(g,id):['fold']))
  } while (g.stage===stage && (g.sale.bids || bidders(g).every(robot)))
}

// Máy bỏ tiền mua lại lô lẻ thì trả thấp hơn giá ngân hàng và luôn giữ lại một ít xu,
// để không ai mua của ngân hàng rồi bán lại kiếm lời hoặc vét sạch tiền của máy.
const KEEP = 150
function resale(g,map,i,id) {
  const t = map[i], value = worth(g,map,i,id)
  if (t.type==='Ga') return Math.round(value-t.price*.25)
  if (t.type==='Tiện ích') return t.price*.9
  return value>t.price*1.05 ? value : t.price*.9
}
// Máy nhận đề nghị khi không lỗ, và đòi thêm nếu lô bán đi giúp đối thủ đủ nhóm.
export function agrees(g,t,id=t.to) {
  const map = mapFor(g), mine = id===t.to
  const get = mine ? t.give : t.take, lose = mine ? t.take : t.give, peer = mine ? t.from : t.to
  // Thẻ ra tù đáng gần bằng tiền nộp. Nhận đất thế chấp thì trừ phí 10%.
  const card = (mine ? 1 : -1)*(t.card||0), tax = get.reduce((n,i)=>n+(g.land[i].loan ? transferFee(map[i]) : 0),0)
  const cash = (mine ? t.cash : -t.cash)-tax
  const land = structuredClone(g.land)
  const paying = cash<0
  const sum = (ids,who,state,price=worth) => ids.reduce((v,i)=>v+price(state,map,i,who)*(g.land[i].loan?.5:1),0)
  for (const i of [...get,...lose]) delete land[i]
  for (const i of get) land[i] = {id,level:0}
  const after = {...g,land}
  const danger = lose.reduce((v,i)=>v+(worth({...g,land:{...land,...Object.fromEntries(lose.map(j=>[j,{id:peer,level:0}]))}},map,i,peer)>=map[i].price*2 ? map[i].price*.4 : 0),0)
  return sum(get,id,after,paying?resale:worth)+cash+card*(card>0?40:50) >= sum(lose,id,{...g})+danger && g.players[id].cash+cash>=(paying ? KEEP : 0)
}
// Máy chủ động hỏi mua hoặc đổi 1-1 (+ xu chênh lệch) lô cuối để đủ nhóm.
export function pitch(g,id,skip=()=>false) {
  const map = mapFor(g)
  const spare = lots(g,id).filter(k=>map[k].type==='Đất' && !g.land[k].loan &&
    !owns(g,map,k,id) && !built(g,map,k))
  for (const i of map.keys()) {
    const l = g.land[i]
    if (map[i].type!=='Đất' || !l || l.id===id || l.loan || skip(i)) continue
    const group = district(map,i)
    if (built(g,map,i) || !group.every(j=>j===i || g.land[j]?.id===id)) continue
    // Ưu tiên đề nghị đổi 1-1 (+ xu chênh lệch hợp lý) nếu mình có lô giúp đối thủ ghép nhóm.
    const candidates = spare.filter(k=>map[k].group!==map[i].group)
      .sort((a,b)=>worth(g,map,b,l.id)-worth(g,map,a,l.id))
    const trySwap = giveLot => {
      const peerRest = district(map,giveLot).filter(j=>j!==giveLot)
      const peerMono = peerRest.every(j=>g.land[j]?.id===l.id)
      const gainPeer = peerMono ? map[giveLot].price*2 : peerRest.some(j=>g.land[j]?.id===l.id) ? map[giveLot].price*1.3 : map[giveLot].price*1.05
      const maxPay = map[i].price*2-worth(g,map,giveLot,id)-(peerMono?map[giveLot].price*.4:0)
      const minAsk = worth(g,map,i,l.id)+map[i].price*.4-gainPeer
      if (minAsk>maxPay) return
      const target = Math.round((minAsk+maxPay)/20)*10
      const cash = target>=0
        ? Math.min(target,Math.floor((g.players[id].cash-150)/10)*10)
        : -Math.min(-target,Math.floor(g.players[l.id].cash/10)*10)
      if (target>0 && cash<target) return
      const offer = {from:id,to:l.id,give:[giveLot],take:[i],cash,lot:i}
      if (agrees(g,offer,id) && agrees(g,offer,l.id)) return offer
    }
    for (const giveLot of candidates) {
      if (!district(map,giveLot).some(j=>j!==giveLot && g.land[j]?.id===l.id)) continue
      const offer = trySwap(giveLot)
      if (offer) return offer
    }
    const cash = Math.min(Math.round(map[i].price*.18)*10,Math.floor((g.players[id].cash-150)/10)*10)
    if (cash>=map[i].price*1.4) return {from:id,to:l.id,give:[],take:[i],cash,lot:i}
    // Nếu không đủ tiền mua đứt, thử đổi 1-1 kèm xu với lô lẻ bất kỳ.
    for (const giveLot of candidates) {
      const offer = trySwap(giveLot)
      if (offer) return offer
    }
  }
}
