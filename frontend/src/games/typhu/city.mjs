import { mapFor, sizeFor, salaryFor, startCashFor, cards } from './map.mjs'
export { mapFor, sizeFor, salaryFor, startCashFor }

export const BAIL = 50, RAISE = 10
// sealed: đấu giá kín. speed: thêm xúc xắc tốc độ, chỉ dùng cho bàn từ 64 ô.
export function create(n,limit=0,{sealed,speed}={}) {
  const cash = startCashFor(sizeFor(n))
  return { players:Array.from({length:n},()=>({pos:0,cash,jail:0,free:0})), turn:0, limit, phase:'roll',
    // stage đổi mỗi khi ván sang bước mới, để bỏ qua cú bấm muộn hoặc bấm đúp.
    stage:0, land:{}, dice:[], rolls:0, doubles:0, log:[], decks:{},
    ...(sealed && {sealed:true}), ...(speed && sizeFor(n)>=64 && {speed:true}) }
}
export const current = g => g.turn%g.players.length
export const alive = g => g.players.flatMap((p,i)=>p.out?[]:[i])
export const pledge = t => t.price/2
// Phí 10% khoản vay khi nhận đất đang thế chấp của người khác.
export const transferFee = t => Math.ceil(pledge(t)*.1)
export const redeemCost = t => Math.ceil(pledge(t)*1.1)
// Các ô cùng nhóm không đổi suốt ván nên chỉ tính một lần cho mỗi bàn.
const groups = new WeakMap()
export function district(map,i) {
  if (!groups.has(map)) groups.set(map,map.map((t,i)=>t.type==='Đất' ? map.flatMap((a,j)=>a.group===t.group?[j]:[]) : [i]))
  return groups.get(map)[i]
}
export const owns = (g,map,i,id) => district(map,i).every(j=>g.land[j]?.id===id)
export function total(g,id) {
  const map = mapFor(g.players.length)
  return g.players[id].cash+Object.entries(g.land).reduce((sum,[i,l])=>
    sum+(l.id===id ? (l.loan?pledge(map[i]):map[i].price)+l.level*(map[i].house||0) : 0),0)
}
// Nhà và khách sạn ngân hàng còn lại. Bàn 22 lô có 32 nhà, 12 khách sạn như ngoài đời, bàn lớn tăng theo số lô.
export function stock(g,map) {
  const plots = map.filter(t=>t.type==='Đất').length, built = Object.values(g.land).map(l=>l.level)
  return {
    houses:Math.max(0,Math.round(plots*32/22)-built.reduce((n,v)=>n+(v<5?v:0),0)),
    hotels:Math.max(0,Math.round(plots*12/22)-built.filter(v=>v===5).length)
  }
}
// Bán một cấp. Khách sạn đổi về 4 nhà; ngân hàng thiếu nhà thì hạ đều cả nhóm màu.
export function sale(g,map,i) {
  const {level} = g.land[i], houses = stock(g,map).houses
  if (level<5 || houses>=4) {
    const next = level-1
    return { level:next, cash:map[i].house/2, levels:{[i]:next} }
  }
  const ids = district(map,i)
  const avail = Math.min(4*ids.length-1,houses+ids.reduce((s,j)=>s+(g.land[j].level<5?g.land[j].level:0),0))
  const base = Math.floor(avail/ids.length)
  let rem = avail%ids.length, sold = 0
  const levels = {}
  for (const j of [...ids.filter(j=>j!==i),i]) {
    const next = base+(rem>0?(rem--,1):0)
    levels[j] = next
    sold += g.land[j].level-next
  }
  return { level:levels[i], cash:sold*map[i].house/2, levels }
}
export function leaders(g) {
  const ids = alive(g), top = Math.max(...ids.map(i=>total(g,i)))
  return ids.filter(i=>total(g,i)===top)
}
// Bảng xếp hạng cuối ván: còn chơi thì so tài sản, đã loại thì ai trụ lâu hơn xếp trên.
export function ranking(g) {
  const rows = g.players.map((p,id)=>({id,out:!!p.out,sum:p.out?0:total(g,id),fell:p.fell||0}))
    .sort((a,b)=>a.out-b.out || b.sum-a.sum || b.fell-a.fell)
  const same = (a,b) => a && a.out===b.out && a.sum===b.sum && a.fell===b.fell
  rows.forEach((r,i)=>{ r.rank = same(rows[i-1],r) ? rows[i-1].rank : i+1 })
  return rows
}
// Mức thu theo số ga hoặc số công ty tiện ích đang có.
export const RAIL = [25,50,100,200,250,300,350,400], UTILITY = [4,10,15,20]
// Tiền thuê hiện tại của một ô đã có chủ.
export function fee(g,map,i) {
  const l = g.land[i], t = map[i]
  if (!l || l.loan) return 0
  if (t.type==='Đất') return t.rents[l.level]*(!l.level && owns(g,map,i,l.id) ? 2 : 1)
  const count = map.filter((a,j)=>a.type===t.type && g.land[j]?.id===l.id).length
  if (t.type==='Ga') return RAIL[count-1]
  return (g.dice[0]+g.dice[1]||7)*UTILITY[count-1]
}
// Chủ đất quản lý tài sản được cả khi chưa đến lượt, trừ lúc đấu giá.
export function options(g,map,i,id=current(g)) {
  const l = g.land[i], p = g.players[id], t = map[i]
  if (!l || l.id!==id || p.out || !['deal','roll','debt'].includes(g.phase)) return []
  if (l.loan) return p.cash>=redeemCost(t) ? ['redeem'] : []
  const group = district(map,i).map(j=>g.land[j]), opts = []
  if (!group.some(a=>a?.level)) opts.push('loan')
  if (l.level && group.every(a=>a.level<=l.level)) opts.push('sell')
  if (t.house && l.level<5 && p.cash>=t.house && group.every(a=>a?.id===id && !a.loan && a.level>=l.level) && stock(g,map)[l.level===4?'hotels':'houses']) opts.push('build')
  return opts
}
export function note(g,msg,id=current(g)) { g.log = [{id,msg},...g.log].slice(0,30) }
function go(g,phase) { g.phase = phase; g.stage++ }

function advance(g) {
  delete g.owe
  delete g.pendingMove
  if (alive(g).length<=1) return go(g,'end')
  if (!g.bonus || g.players[current(g)].out) {
    g.doubles = 0
    do g.turn++; while (g.players[current(g)].out)
  }
  g.bonus = false
  go(g,g.limit && g.turn>=g.limit*g.players.length ? 'end' : 'roll')
}
// Sau khi mọi khoản của ô vừa đến đã tính xong: còn nợ, được mua, hoặc tự qua lượt.
function arrive(g,map) {
  const p = g.players[current(g)]
  if (p.cash<0) return go(g,'debt')
  if (map[p.pos].price && !g.land[p.pos]) return go(g,'deal')
  advance(g)
}
// Gọi sau mọi thay đổi tiền mặt. Trả đủ nợ thì ván đi tiếp.
export function settle(g,rand=Math.random) {
  if (g.phase!=='debt' || g.players[current(g)].cash<0) return
  if (g.owe?.each) for (const j of g.owe.each) { if (!g.players[j].out) g.players[j].cash += g.owe.sum }
  else if (g.owe) g.players[g.owe.to].cash += g.owe.sum
  delete g.owe
  if (g.pendingMove) {
    const steps = g.pendingMove, map = mapFor(g.players.length), p = g.players[current(g)]
    delete g.pendingMove
    const lap = forward(g,map,(p.pos+steps)%map.length)
    return land(g,map,rand,'Nộp '+BAIL+' ra tù · '+(lap?'Qua Xuất phát +'+salaryFor(map.length)+' · ':''))
  }
  arrive(g,mapFor(g.players.length))
}
function pay(g,from,to,sum) {
  const p = g.players[from], ready = Math.max(0,Math.min(p.cash,sum))
  p.cash -= sum
  g.players[to].cash += ready
  if (ready<sum) g.owe = {to,sum:sum-ready}
}

// Phá sản hoặc bỏ cuộc. Nhà bán lại nửa giá; đang nợ ai thì đất và tiền còn lại về người đó,
// nợ ngân hàng thì đấu giá từng lô, còn bỏ cuộc giữa chừng thì đất thành ô trống.
export function drop(g,id) {
  const p = g.players[id]
  if (g.phase==='end' || p.out) return
  const map = mapFor(g.players.length)
  const heir = id===current(g) && g.phase==='debt' && g.owe?.to!==undefined && !g.players[g.owe.to].out ? g.owe.to : null
  const bust = heir===null && id===current(g) && g.phase==='debt', lots = []
  let tax = 0
  p.fell = g.players.filter(a=>a.out).length+1 // Thứ tự bị loại, để xếp hạng cuối ván.
  p.out = true
  for (const i in g.land) if (g.land[i].id===id) {
    p.cash += g.land[i].level*(map[i].house||0)/2
    if (heir===null) { delete g.land[i]; lots.push(+i) }
    else {
      g.land[i] = {...g.land[i],id:heir,level:0}
      if (g.land[i].loan) tax += transferFee(map[i])
    }
  }
  if (heir!==null) {
    const h = g.players[heir]
    h.cash += Math.max(0,g.owe.sum+p.cash)
    h.cash -= Math.min(h.cash,tax)
    g.players[heir].free += p.free
  } else if (bust && g.owe?.each) {
    const peers = g.owe.each.filter(j=>!g.players[j].out)
    const avail = Math.min(g.owe.each.length*g.owe.sum,Math.max(0,g.owe.each.length*g.owe.sum+p.cash))
    const share = peers.length ? Math.floor(avail/peers.length) : 0
    if (share) for (const j of peers) g.players[j].cash += share
  }
  p.cash = p.free = 0
  if (id===current(g)) delete g.pendingMove
  // Chủ nợ rời bàn trước khi được trả: khoản còn lại thuộc về ngân hàng.
  if (g.owe?.to===id) delete g.owe
  note(g,heir!==null ? 'Phá sản, tài sản về chủ nợ' : bust ? 'Phá sản, đất đem đấu giá' : 'Rời cuộc chơi, đất về ngân hàng',id)
  if (alive(g).length<2) { delete g.sale; delete g.queue; return go(g,'end') }
  if (g.phase==='auction') {
    if (g.sale.by===id) Object.assign(g.sale,{price:0,by:null,out:[]})
    if (g.sale.bids) g.sale.bids = g.sale.bids.filter(a=>a[0]!==id)
    closeSale(g,map)
  } else if (bust) { g.queue = lots; nextSale(g,map) }
  else if (id===current(g)) advance(g)
}

// Đấu giá công khai: ai cũng được trả thêm cho đến khi chỉ còn một người.
// Đấu giá kín (có sale.bids): mỗi người trả một lần rồi thôi, mở giá khi tất cả đã xong.
export const bidders = g => alive(g).filter(i=>i!==g.sale.by && !g.sale.out.includes(i) && g.players[i].cash>=g.sale.price+RAISE)
function finishSale(g,map) {
  // Giá kín cao nhất thắng, bằng nhau thì người trả trước thắng.
  for (const [id,sum] of g.sale.bids||[]) if (sum>g.sale.price) Object.assign(g.sale,{price:sum,by:id})
  const {lot,by,price} = g.sale
  if (by===null) note(g,'Không ai mua '+map[lot].name)
  else {
    g.players[by].cash -= price
    g.land[lot] = {id:by,level:0}
    note(g,'Đấu giá được '+map[lot].name+' −'+price,by)
  }
  delete g.sale
  nextSale(g,map)
}
function openSale(g,map,lot) {
  g.sale = {lot,price:0,by:null,out:[],last:current(g),...(g.sealed && {bids:[]})}
  go(g,'auction')
  closeSale(g,map)
}
// Còn đất của người phá sản thì đấu giá tiếp, hết thì qua lượt.
function nextSale(g,map) {
  if (g.queue?.length) return openSale(g,map,g.queue.shift())
  delete g.queue
  advance(g)
}
function closeSale(g,map) { if (!bidders(g).length) finishSale(g,map) }

function draw(g,type,rand) {
  if (!g.decks[type]?.length) {
    const other = type==='Cơ hội' ? 'Khí vận' : 'Cơ hội'
    const held = g.players.reduce((n,p)=>n+p.free,0)
    const inOther = g.decks[other] ? g.decks[other].some(i=>cards[other][i][1]==='free') : true
    const skipFree = held+(inOther?1:0)>=2
    g.decks[type] = cards[type].flatMap((c,i)=>c[1]==='free' && skipFree ? [] : [i])
  }
  const deck = g.decks[type]
  return cards[type][deck.splice(Math.floor(rand()*deck.length),1)[0]]
}
function imprison(g,map) {
  const p = g.players[current(g)]
  p.jail = 1; p.pos = map.length/4; g.bonus = false
  note(g,'Vào tù')
  advance(g)
}
function forward(g,map,to) {
  const p = g.players[current(g)], lap = to<=p.pos
  p.pos = to
  if (lap) p.cash += salaryFor(map.length)
  return lap
}
// Xử lý ô vừa dừng. Thẻ có thể đưa người chơi sang ô khác rồi xử lý tiếp.
// factor: ga trả gấp mấy lần, còn ô tiện ích đến bằng thẻ thì trả thẳng mấy lần xúc xắc.
function land(g,map,rand,prefix='',factor=1) {
  const id = current(g), p = g.players[id], i = p.pos, t = map[i], l = g.land[i]
  if (t.type==='Đi tù') return imprison(g,map)
  if (l && l.id!==id) {
    const rent = t.type==='Tiện ích' && factor>1 && !l.loan ? Math.max(fee(g,map,i),(g.dice[0]+g.dice[1])*factor) : fee(g,map,i)*factor
    if (rent) pay(g,id,l.id,rent)
    note(g,prefix+t.name+(rent?' · Trả thuê −'+rent:' · Đang thế chấp, miễn thuê'))
    return arrive(g,map)
  }
  if (t.tax) {
    p.cash -= t.tax
    note(g,prefix+t.name+' −'+t.tax)
    return arrive(g,map)
  }
  if (!cards[t.type]) {
    note(g,prefix+t.name)
    return arrive(g,map)
  }
  const [text,kind,value] = draw(g,t.type,rand)
  g.card = {id,type:t.type,text:text+(kind==='cash'?(value>0?' +':' ')+value:''),roll:g.rolls}
  note(g,prefix+t.type+' · '+g.card.text)
  if (kind==='jail') return imprison(g,map)
  if (kind==='back') { p.pos = (p.pos-value+map.length)%map.length; return land(g,map,rand) }
  if (['to','last','first','side','station','utility'].includes(kind)) {
    const size = map.length
    const near = type => Array.from({length:size},(_,k)=>(p.pos+k+1)%size).find(j=>map[j].type===type)
    const to = kind==='to' ? value : kind==='last' ? map.findLastIndex(a=>a.type==='Đất')
      : kind==='first' ? map.findIndex(a=>a.type==='Ga') : kind==='side' ? size/4+1
      : near(kind==='station' ? 'Ga' : 'Tiện ích')
    const lap = forward(g,map,to)
    return land(g,map,rand,lap?'Qua Xuất phát +'+salaryFor(size)+' · ':'',kind==='station'?2:kind==='utility'?10:1)
  }
  if (kind==='cash') p.cash += value
  if (kind==='free') p.free++
  if (kind==='repair') for (const a of Object.values(g.land)) if (a.id===id) p.cash -= a.level===5 ? value[1] : a.level*value[0]
  if (kind==='each') {
    const peers = alive(g).filter(j=>j!==id)
    if (value>0) for (const j of peers) {
      const sum = Math.min(value,Math.max(0,g.players[j].cash))
      p.cash += sum; g.players[j].cash -= sum
    } else if (peers.length) {
      const cost = -value, need = cost*peers.length
      if (p.cash>=need) {
        p.cash -= need
        for (const j of peers) g.players[j].cash += cost
      } else if (peers.length===1) pay(g,id,peers[0],cost)
      else { p.cash -= need; g.owe = {each:peers,sum:cost} }
    }
  }
  arrive(g,map)
}

// Đổi trực tiếp g. Trả false nếu nước đi không hợp lệ. Online thì chỉ máy chủ gieo xúc xắc.
export function play(g,id,action,value,rand=Math.random) {
  const map = mapFor(g.players.length), p = g.players[id]
  if (!p || p.out || g.phase==='end') return false
  if (g.phase==='auction') {
    if (!bidders(g).includes(id)) return false
    if (action==='fold') g.sale.out.push(id)
    else if (action==='bid' && Number.isInteger(value) && value>=g.sale.price+RAISE && value<=p.cash) {
      if (g.sale.bids) { g.sale.bids.push([id,value]); g.sale.out.push(id) }
      else Object.assign(g.sale,{price:value,by:id})
    }
    else return false
    g.sale.last = id
    closeSale(g,map)
    return true
  }
  if (['loan','redeem','build','sell'].includes(action)) {
    if (!Number.isInteger(value) || !options(g,map,value,id).includes(action)) return false
    const l = g.land[value], t = map[value]
    if (action==='loan') { l.loan = true; p.cash += pledge(t) }
    if (action==='redeem') { delete l.loan; p.cash -= redeemCost(t) }
    if (action==='build') { l.level++; p.cash -= t.house }
    if (action==='sell') {
      const {levels,cash} = sale(g,map,value)
      for (const [j,lv] of Object.entries(levels)) g.land[j].level = lv
      p.cash += cash
    }
    if (action==='build') note(g,(l.level===5?'Xây khách sạn ở ':'Xây nhà '+l.level+' ở ')+t.name+' −'+t.house,id)
    if (id===current(g)) settle(g,rand)
    return true
  }
  if (id!==current(g)) return false
  if (g.phase==='debt') {
    if (action!=='quit') return false
    drop(g,id)
    return true
  }
  if (g.phase==='deal') {
    const t = map[p.pos]
    if (action==='buy' && p.cash>=t.price) {
      p.cash -= t.price
      g.land[p.pos] = {id,level:0}
      note(g,'Mua '+t.name+' −'+t.price)
      advance(g)
    } else if (action==='pass') openSale(g,map,p.pos)
    else return false
    return true
  }
  if (g.phase!=='roll') return false
  if (action==='bail' && p.jail && (p.cash>=BAIL)) { p.jail = 0; p.cash -= BAIL; note(g,'Nộp '+BAIL+' để ra tù'); go(g,'roll'); return true }
  if (action==='card' && p.jail && p.free) { p.jail = 0; p.free--; note(g,'Dùng thẻ ra tù'); go(g,'roll'); return true }
  if (action!=='roll') return false
  const [a,b] = g.dice = [1+Math.floor(rand()*6),1+Math.floor(rand()*6)]
  g.rolls++
  g.roller = id
  delete g.card
  delete g.extra
  const jailed = p.jail
  if (jailed && a!==b && jailed<3) { p.jail++; note(g,'Chưa gieo được đôi, ở lại tù'); advance(g); return true }
  if (jailed && a!==b) {
    p.cash -= BAIL
    p.jail = 0
    if (p.cash<0) {
      g.pendingMove = a+b
      note(g,'Nợ tiền nộp phạt ra tù −'+BAIL)
      go(g,'debt')
      return true
    }
  }
  p.jail = 0
  g.bonus = !jailed && a===b
  if (g.bonus) g.doubles++
  if (g.doubles===3) { imprison(g,map); return true }
  let steps = a+b, jump = false
  if (g.speed && !jailed) {
    g.extra = 1+Math.floor(rand()*6)
    if (g.extra<4) steps += g.extra
    else {
      // Mặt ⏩: đi tiếp tới lô trống gần nhất, không vượt quá một vòng.
      const far = Array.from({length:map.length-steps},(_,k)=>steps+k).find(k=>{
        const i = (p.pos+k)%map.length
        return map[i].price && !g.land[i]
      })
      jump = far>steps
      steps = far ?? steps
    }
  }
  const lap = forward(g,map,(p.pos+steps)%map.length)
  land(g,map,rand,(jump?'⏩ Tới lô trống · ':'')+(jailed && a!==b?'Nộp '+BAIL+' ra tù · ':'')+(lap?'Qua Xuất phát +'+salaryFor(map.length)+' · ':''))
  return true
}
export function timeoutSale(g) { if (g.phase==='auction') finishSale(g,mapFor(g.players.length)) }
