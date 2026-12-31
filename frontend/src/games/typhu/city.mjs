import { mapFor, sizeFor, salaryFor, startCashFor, cards, cardText, themes, themeOf } from './map.mjs'
export { boardSizes, startCashes } from './map.mjs'
export { themes, themeOf, mapFor, sizeFor, salaryFor, startCashFor }

export const BAIL = 50, RAISE = 10
// sealed: đấu giá kín. speed: thêm xúc xắc tốc độ, chỉ dùng cho bàn từ 60 ô.
// board: cỡ bàn chủ phòng chọn, 0 là tự theo số người. cash: vốn đầu, 0 là tự theo cỡ bàn.
// auction, trade: false là tắt đấu giá, tắt giao dịch.
// theme: bản đồ, bỏ trống là Dọc miền Việt. takeover: được mua lại đất của đối thủ, không dùng với luật cổ điển.
export function create(n,limit=0,{sealed,speed,strict,board,cash:fund,auction,trade,theme,takeover}={}) {
  const size = board || sizeFor(n), cash = fund || startCashFor(size)
  return { boardSize:size, players:Array.from({length:n},()=>({pos:0,cash,jail:0,free:0})), turn:0, limit, phase:'roll',
    // stage đổi mỗi khi ván sang bước mới, để bỏ qua cú bấm muộn hoặc bấm đúp.
    stage:0, land:{}, dice:[], rolls:0, doubles:0, log:[], decks:{},
    // strict: luật cổ điển, đủ nhóm màu mới được xây, tiền thuê không tăng theo vòng, chỉ thế chấp chứ không bán đứt.
    ...(strict && {strict:true}), ...(sealed && {sealed:true}), ...(speed && n>=7 && size>=60 && {speed:true}),
    ...(auction===false && {noAuction:true}), ...(trade===false && {noTrade:true}),
    ...(theme!=='viet' && Object.hasOwn(themes,theme) && {theme}), ...(takeover && !strict && {takeover:true}) }
}
export const current = g => g.turn%g.players.length
export const alive = g => g.players.flatMap((p,i)=>p.out?[]:[i])
export const pledge = t => t.price/2
// Phí 10% khoản vay khi nhận đất đang thế chấp của người khác.
export const transferFee = t => Math.ceil(pledge(t)*.1)
export const redeemCost = t => Math.ceil(pledge(t)*1.1)
// Bán đứt đất cho ngân hàng được 70% giá mua. Đất đang thế chấp thì trừ luôn tiền chuộc.
export const landPrice = (t,l) => Math.floor(t.price*.7)-(l.loan ? redeemCost(t) : 0)
// Các ô cùng nhóm không đổi suốt ván nên chỉ tính một lần cho mỗi bàn.
const groups = new WeakMap()
export function district(map,i) {
  if (!groups.has(map)) groups.set(map,map.map((t,i)=>t.type==='Đất' ? map.flatMap((a,j)=>a.group===t.group?[j]:[]) : [i]))
  return groups.get(map)[i]
}
export const owns = (g,map,i,id) => district(map,i).every(j=>g.land[j]?.id===id)
// Các lô phải bán nhà cùng nhau: chủ đủ nhóm thì cả nhóm, chưa đủ thì mỗi lô riêng.
const tied = (g,map,i) => owns(g,map,i,g.land[i]?.id) ? district(map,i) : [i]
// Còn nhà thì chưa thế chấp, bán đứt hay trao đổi được.
export const built = (g,map,i) => tied(g,map,i).some(j=>g.land[j]?.level)
export function total(g,id) {
  const map = mapFor(g)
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
  const ids = tied(g,map,i)
  // Nhóm xây lệch nhau thì chỉ hạ lô này, để không đẩy nhà sang lô thấp hơn.
  if (ids.some(j=>g.land[j].level<4)) return { level:houses, cash:(5-houses)*map[i].house/2, levels:{[i]:houses} }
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
// Các mốc ×2, ×3, ... theo số ghế ban đầu. Người bị loại không làm đổi lịch.
// Bàn 7 và 10 người hay kéo dài nên sau vòng 30 cứ 3 vòng tăng một bậc. Bàn 8–9 chỉ thêm mốc muộn khi có xúc xắc tốc độ.
function rentRounds(n,speed) {
  if (n===2) return [11,21]
  if (n<=4) return [17,26,35]
  if (n<=6) return [17,24,31]
  if (n===7) return [17,22,27,32,35,38,41,44]
  if (n===10) return [17,21,25,29,32,35,38,41,44]
  if (n===8) return speed ? [17,22,27,32,36,40,44] : [17,22,27,32]
  return speed ? [17,21,25,29,33,37,41] : [17,21,25,29]
}
// Các mốc cuối ván dùng hệ số tuyệt đối, không nhân tiếp với giá đang áp dụng.
function lateRent(n,speed) {
  if (n===7) return [[81,18]]
  if (n===2 || (speed && n>6)) return []
  if (n<=9) return [[61,10],[81,18]]
  return n===10 ? [[81,18]] : []
}
export function landMultiplier(g) {
  if (g.strict) return 1
  const n = g.players.length
  const round = Math.min(1+Math.floor(g.turn/n),g.limit||Infinity)
  if (g.speed && round<=14) return .5
  let multiplier = 1
  for (const at of rentRounds(n,g.speed)) if (round>=at) multiplier++
  for (const [at,value] of lateRent(n,g.speed)) if (round>=at) multiplier=value
  return multiplier
}
const CHASE_ROUND = 46
const DEVELOPED_ROUND = 61
export function rentRule(n,speed,limit,strict) {
  if (strict) return 'Phải đủ nhóm màu mới được xây nhà. Tiền thuê giữ nguyên suốt ván. Cần tiền thì bán nhà hoặc thế chấp, không bán đất cho ngân hàng.'
  const early = speed && n>=7 ? 'Xúc xắc tốc độ giảm 50% tiền thuê đất trong 14 vòng đầu. ' : ''
  const late = speed && n>=7 && (!limit || limit>=CHASE_ROUND)
    ? ' Từ vòng '+CHASE_ROUND+', ⏩ tìm tài sản chưa thế chấp của đối thủ từ ô đích của hai xúc xắc.' : ''
  const developed = speed && n===7 && (!limit || limit>=DEVELOPED_ROUND)
    ? ' Từ vòng '+DEVELOPED_ROUND+', ⏩ chỉ tìm đất có ít nhất 3 nhà hoặc khách sạn. Không có thì đi bình thường.' : ''
  const finalRent = lateRent(n,speed).filter(([r])=>!limit || r<=limit)
    .map(([r,value])=>' Từ vòng '+r+', tiền thuê đất lên ×'+value+'.').join('')
  const stages = rentRounds(n,speed).filter(r=>!limit || r<=limit)
  return early+(stages.length ? 'Tiền thuê đất tăng từ '+stages.map((r,i)=>'vòng '+r+' (×'+(i+2)+')').join(', ')+'.' : '')+late+developed+finalRent
}
// Tiền thuê hiện tại của một ô đã có chủ.
export function fee(g,map,i) {
  const l = g.land[i], t = map[i]
  if (!l || l.loan) return 0
  if (t.type==='Đất') return Math.round(t.rents[l.level]*landMultiplier(g))*(!l.level && owns(g,map,i,l.id) ? 2 : 1)
  const count = map.filter((a,j)=>a.type===t.type && g.land[j]?.id===l.id).length
  if (t.type==='Ga') return RAIL[count-1]
  return (g.dice[0]+g.dice[1]||7)*UTILITY[count-1]
}
// Đi vào lại đất của mình thì được nâng một cấp, không cần đủ nhóm hay xây đều.
export function canVisit(g,map,id=current(g)) {
  const p = g.players[id], l = g.land[p.pos], t = map[p.pos]
  return !g.strict && !!t.house && l?.id===id && !l.loan && l.level<5 && p.cash>=t.house && stock(g,map)[l.level===4?'hotels':'houses']>0
}
// Mua lại đất: vừa trả đủ tiền thuê thì được trả chủ đất gấp đôi giá đất và nhà để lấy lô đó.
// Khách sạn, ga, tiện ích và đất đang thế chấp thì không mua lại được.
export const takeCost = (t,l) => 2*(t.price+l.level*t.house)
export function canTake(g,map,id=current(g)) {
  const p = g.players[id], l = g.land[p.pos], t = map[p.pos]
  return !!g.takeover && !!t.house && !!l && l.id!==id && !l.loan && l.level<5 && p.cash>=takeCost(t,l)
}
// Chủ đất quản lý tài sản được cả khi chưa đến lượt, trừ lúc đấu giá.
export function options(g,map,i,id=current(g)) {
  const l = g.land[i], p = g.players[id], t = map[i]
  if (!l || l.id!==id || p.out || !['deal','roll','debt','visit'].includes(g.phase)) return []
  if (l.loan) return [...(p.cash>=redeemCost(t) ? ['redeem'] : []),...(g.strict || built(g,map,i) ? [] : ['dump'])]
  const group = district(map,i).map(j=>g.land[j]), opts = []
  if (!built(g,map,i)) opts.push('loan',...(g.strict ? [] : ['dump']))
  if (l.level && tied(g,map,i).every(j=>g.land[j].level<=l.level)) opts.push('sell')
  if (g.phase==='visit' && id===current(g) && i===p.pos) { if (canVisit(g,map)) opts.push('build') }
  else if (t.house && l.level<5 && p.cash>=t.house && group.every(a=>a?.id===id && !a.loan && a.level>=l.level) && stock(g,map)[l.level===4?'hotels':'houses']) opts.push('build')
  return opts
}
// Vì sao lô của mình xây được hay chưa. lots là các lô phải xử lý trước.
export function buildHint(g,map,i) {
  const l = g.land[i], t = map[i]
  if (!l || !t.house) return null
  const ids = district(map,i), pick = fn => ids.filter(j=>fn(g.land[j]))
  if (l.level===5) return {kind:'max',lots:[]}
  if (l.loan) return {kind:'loan',lots:[i]}
  if (g.phase==='visit' && l.id===current(g) && i===g.players[l.id].pos && canVisit(g,map)) return {kind:'ready',lots:[]}
  const missing = pick(a=>a?.id!==l.id)
  if (missing.length) return {kind:'group',lots:missing}
  const loans = pick(a=>a.loan)
  if (loans.length) return {kind:'loan',lots:loans}
  const low = pick(a=>a.level<l.level)
  if (low.length) return {kind:'even',lots:low}
  if (!stock(g,map)[l.level===4?'hotels':'houses']) return {kind:'stock',lots:[]}
  return {kind:g.players[l.id].cash<t.house?'cash':'ready',lots:[]}
}
// to: người nhận tiền, để giao diện ghi rõ trả cho ai.
export function note(g,msg,id=current(g),to) { g.log = [{id,msg,...(to!==undefined && {to})},...g.log].slice(0,30) }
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
  if (canVisit(g,map)) return go(g,'visit')
  if (canTake(g,map)) return go(g,'seize')
  advance(g)
}
// Gọi sau mọi thay đổi tiền mặt. Trả đủ nợ thì ván đi tiếp.
export function settle(g,rand=Math.random) {
  if (g.phase!=='debt' || g.players[current(g)].cash<0) return
  if (g.owe?.each) for (const j of g.owe.each) { if (!g.players[j].out) g.players[j].cash += g.owe.sum }
  else if (g.owe) g.players[g.owe.to].cash += g.owe.sum
  delete g.owe
  if (g.pendingMove) {
    const steps = g.pendingMove, map = mapFor(g), p = g.players[current(g)]
    delete g.pendingMove
    const lap = forward(g,map,(p.pos+steps)%map.length)
    return land(g,map,rand,'Nộp '+BAIL+' ra tù · '+(lap?'Qua Xuất phát +'+salaryFor(map.length)+' · ':''))
  }
  arrive(g,mapFor(g))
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
  const map = mapFor(g)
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
  note(g,heir!==null ? 'Phá sản, tài sản về chủ nợ' : bust && !g.noAuction ? 'Phá sản, đất đem đấu giá' : 'Rời cuộc chơi, đất về ngân hàng',id)
  if (alive(g).length<2) { delete g.sale; delete g.queue; return go(g,'end') }
  if (g.phase==='auction') {
    if (g.sale.by===id) Object.assign(g.sale,{price:0,by:null,out:[]})
    if (g.sale.bids) g.sale.bids = g.sale.bids.filter(a=>a[0]!==id)
    closeSale(g,map)
  } else if (bust && !g.noAuction) { g.queue = lots; nextSale(g,map) }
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
export const CARD_LAP = salaryFor()
function forward(g,map,to,reward=salaryFor(map.length)) {
  const p = g.players[current(g)], lap = to<=p.pos
  p.pos = to
  if (lap) p.cash += reward
  return lap
}
// Xử lý ô vừa dừng. Thẻ có thể đưa người chơi sang ô khác rồi xử lý tiếp.
// factor: ga trả gấp mấy lần, còn ô tiện ích đến bằng thẻ thì trả thẳng mấy lần xúc xắc.
function land(g,map,rand,prefix='',factor=1) {
  const id = current(g), p = g.players[id], i = p.pos, t = map[i], l = g.land[i]
  if (t.type==='Đi tù') return imprison(g,map)
  if (l && l.id!==id) {
    const rent = t.type==='Tiện ích' && factor>1 && !l.loan ? Math.max(fee(g,map,i),(g.dice[0]+g.dice[1])*factor) : fee(g,map,i)*factor
    if (rent) {
      pay(g,id,l.id,rent)
      // Giữ lại sau lượt gieo kế tiếp để người chơi online hỏi máy chủ chậm vẫn thấy.
      g.rent = {from:id,to:l.id,sum:rent,lot:i,level:l.level,roll:g.rolls,...(g.owe && {owe:g.owe.sum})}
    }
    note(g,prefix+t.name+(rent?' · Trả thuê −'+rent:' · Đang thế chấp, miễn thuê'),id,rent?l.id:undefined)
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
  const [words,kind,value] = draw(g,t.type,rand), text = cardText(words,g)
  const showCard = extra => {
    const full = text+(extra ? ' '+extra : '')
    g.card = {id,type:t.type,text:full,roll:g.rolls}
    note(g,prefix+t.type+' · '+full)
  }
  if (kind==='jail') { showCard(); return imprison(g,map) }
  if (kind==='back') { showCard(); p.pos = (p.pos-value+map.length)%map.length; return land(g,map,rand) }
  const travel = (to,label='',factor=1) => {
    const lap = forward(g,map,to,CARD_LAP)
    showCard([label,lap ? 'Qua Xuất phát +'+CARD_LAP : ''].filter(Boolean).join(' · '))
    return land(g,map,rand,'',factor)
  }
  if (kind==='ahead') return travel((p.pos+value)%map.length)
  if (['to','last','first','side','station','utility','park','next'].includes(kind)) {
    const size = map.length
    const near = type => Array.from({length:size},(_,k)=>(p.pos+k+1)%size).find(j=>map[j].type===type)
    const to = kind==='to' ? value : kind==='last' ? map.findLastIndex(a=>a.type==='Đất')
      : kind==='first' ? map.findIndex(a=>a.type==='Ga') : kind==='side' ? size/4+1
      : kind==='park' ? size/2
      : near(kind==='next' ? value : kind==='station' ? 'Ga' : 'Tiện ích')
    return travel(to,kind==='next' ? '→ '+map[to].name : '',kind==='station'?2:kind==='utility'?10:1)
  }
  if (kind==='vacant' || kind==='cheap') {
    const size = map.length
    const target = kind==='vacant'
      ? Array.from({length:size},(_,k)=>(p.pos+k+1)%size).find(j=>map[j].price && !g.land[j])
      : map.flatMap((a,j)=>a.price && !g.land[j] ? [j] : []).sort((a,b)=>map[a].price-map[b].price)[0]
    if (target===undefined) {
      p.cash += 100
      showCard('(hết đất trống, thưởng +100)')
      return arrive(g,map)
    }
    return travel(target,'→ '+map[target].name)
  }
  if (kind==='leader') {
    const peers = alive(g).filter(j=>j!==id)
    const rich = peers.sort((a,b)=>g.players[b].cash-g.players[a].cash)[0]
    if (rich===undefined || g.players[rich].pos===p.pos) {
      p.cash += 50
      showCard('(+50)')
      return arrive(g,map)
    }
    const to = g.players[rich].pos
    return travel(to,'→ '+map[to].name)
  }
  if (kind==='bonus') { g.bonus = true; showCard(); return arrive(g,map) }
  const credit = delta => {
    p.cash += delta
    showCard((delta>0?'+':'')+delta+' xu')
  }
  if (kind==='cash') credit(value)
  else if (['pip','high','even','pair','relief'].includes(kind)) {
    const [a,b] = g.dice, sum = a+b
    const hit = kind==='high' ? sum>=8 : kind==='even' ? sum%2===0
      : kind==='pair' ? a===b : p.cash<500
    credit(kind==='pip' ? sum*value : value[hit ? 0 : 1])
  }
  else if (['asset','sets','colors','hotels','loans'].includes(kind)) {
    const held = map.flatMap((_,i)=>g.land[i]?.id===id ? [i] : [])
    const byCount = count => credit(count ? count*value : value>0 ? 30 : -10)
    if (kind==='asset') credit(held.filter(i=>map[i].type===value[0]).length*value[1])
    else if (kind==='loans') {
      const count = held.filter(i=>g.land[i].loan).length
      credit(count ? count*value : value>0 ? 35 : -10)
    }
    else if (kind==='hotels') byCount(held.filter(i=>g.land[i].level===5).length)
    else {
      const plots = held.filter(i=>map[i].type==='Đất' && (kind==='colors' || owns(g,map,i,id)))
      const count = new Set(plots.map(i=>map[i].group)).size
      if (kind==='sets') byCount(count)
      else credit(count*value)
    }
  }
  else if (kind==='free') { p.free++; showCard() }
  else if (kind==='repair') {
    let cost = 0
    for (const a of Object.values(g.land)) if (a.id===id) cost += a.level===5 ? value[1] : a.level*value[0]
    p.cash -= cost
    showCard(cost ? '(−'+cost+')' : '(0 xu)')
  }
  else if (kind==='perlot') {
    const count = Object.values(g.land).filter(a=>a.id===id).length, delta = count*value
    p.cash += delta
    showCard(delta ? '('+(delta>0?'+':'−')+Math.abs(delta)+')' : '(0 lô)')
  }
  else if (kind==='taxpct') {
    const raw = Math.round((Math.max(0,p.cash)*Math.abs(value))/1000)*10
    const delta = value>0 ? Math.min(300,Math.max(30,raw)) : -Math.min(180,raw)
    p.cash += delta
    showCard(delta ? '('+(delta>0?'+':'−')+Math.abs(delta)+')' : '(0 xu)')
  }
  else if (kind==='upgrade') {
    const left = stock(g,map)
    const pick = map.flatMap((a,j)=>{
      const lot = g.land[j]
      if (!a.house || lot?.id!==id || lot.loan || lot.level>=5) return []
      if (!left[lot.level===4?'hotels':'houses']) return []
      return [j]
    }).sort((a,b)=>(owns(g,map,b,id)-owns(g,map,a,id)) || (g.land[a].level-g.land[b].level))[0]
    if (pick!==undefined) {
      g.land[pick].level++
      showCard('(nâng '+map[pick].name+')')
    } else {
      p.cash += 100
      showCard('(chưa có đất nâng, thưởng +100)')
    }
  }
  else if (kind==='redeem1') {
    const pick = map.flatMap((a,j)=>g.land[j]?.id===id && g.land[j].loan ? [j] : [])
      .sort((a,b)=>map[b].price-map[a].price)[0]
    if (pick!==undefined) {
      delete g.land[pick].loan
      showCard('(chuộc '+map[pick].name+')')
    } else {
      p.cash += 80
      showCard('(không có đất thế chấp, thưởng +80)')
    }
  }
  else if (kind==='peer') {
    const peers = alive(g).filter(j=>j!==id)
    if (!peers.length) showCard()
    else if (value>0) {
      const rich = peers.sort((a,b)=>g.players[b].cash-g.players[a].cash)[0]
      const sum = Math.min(value,Math.max(0,g.players[rich].cash))
      p.cash += sum; g.players[rich].cash -= sum
      showCard(sum ? '(+'+sum+')' : '(0 xu)')
    } else {
      const poor = peers.sort((a,b)=>g.players[a].cash-g.players[b].cash)[0]
      pay(g,id,poor,-value)
      showCard('(−'+(-value)+')')
    }
  }
  else if (kind==='each') {
    const peers = alive(g).filter(j=>j!==id)
    const share = Math.min(Math.abs(value),Math.floor(200/Math.max(1,peers.length)))
    showCard('('+share+' xu/người)')
    if (value>0) for (const j of peers) {
      const sum = Math.min(share,Math.max(0,g.players[j].cash))
      p.cash += sum; g.players[j].cash -= sum
    } else if (peers.length) {
      const cost = share, need = cost*peers.length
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
  const map = mapFor(g), p = g.players[id]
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
  if (['loan','redeem','build','sell','dump'].includes(action)) {
    if (!Number.isInteger(value) || !options(g,map,value,id).includes(action)) return false
    const l = g.land[value], t = map[value]
    if (action==='loan') { l.loan = true; p.cash += pledge(t) }
    if (action==='dump') {
      const sum = landPrice(t,l)
      p.cash += sum
      delete g.land[value]
      note(g,'Bán '+t.name+' cho ngân hàng +'+sum,id)
    }
    if (action==='redeem') { delete l.loan; p.cash -= redeemCost(t) }
    if (action==='build') { l.level++; p.cash -= t.house }
    if (action==='sell') {
      const {levels,cash} = sale(g,map,value)
      for (const [j,lv] of Object.entries(levels)) g.land[j].level = lv
      p.cash += cash
    }
    if (action==='build') note(g,(l.level===5?'Xây khách sạn ở ':'Xây nhà '+l.level+' ở ')+t.name+' −'+t.house,id)
    if (id===current(g)) settle(g,rand)
    if (action==='build' && g.phase==='visit' && id===current(g) && value===p.pos) advance(g)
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
    } else if (action==='pass') g.noAuction ? advance(g) : openSale(g,map,p.pos)
    else return false
    return true
  }
  if (g.phase==='visit') {
    if (action!=='pass') return false
    advance(g)
    return true
  }
  if (g.phase==='seize') {
    if (action==='take' && canTake(g,map)) {
      const l = g.land[p.pos], sum = takeCost(map[p.pos],l), owner = l.id
      p.cash -= sum
      g.players[owner].cash += sum
      l.id = id
      note(g,'Mua lại '+map[p.pos].name+' −'+sum+', trả',id,owner)
    } else if (action!=='pass') return false
    advance(g)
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
  delete g.chase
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
  let steps = a+b, jump = ''
  if (g.speed && !jailed) {
    g.extra = 1+Math.floor(rand()*6)
    if (g.extra<4) steps += g.extra
    else {
      // Tìm từ ô đích của hai xúc xắc, không vượt quá một vòng.
      if (g.turn>=(CHASE_ROUND-1)*g.players.length) g.chase = true
      const developed = g.players.length===7 && g.turn>=(DEVELOPED_ROUND-1)*7
      const far = Array.from({length:map.length-steps},(_,k)=>steps+k).find(k=>{
        const i = (p.pos+k)%map.length
        if (g.chase) {
          const lot = g.land[i]
          return lot && lot.id!==id && !lot.loan && (!developed || lot.level>=3)
        }
        return map[i].price && !g.land[i]
      })
      if (g.chase) jump = far===undefined ? '⏩ Đi bình thường · '
        : developed ? '⏩ Tới đất có từ 3 nhà hoặc khách sạn · ' : '⏩ Tới tài sản đối thủ · '
      else if (far>steps) jump = '⏩ Tới lô trống · '
      steps = far ?? steps
    }
  }
  const lap = forward(g,map,(p.pos+steps)%map.length)
  land(g,map,rand,jump+(jailed && a!==b?'Nộp '+BAIL+' ra tù · ':'')+(lap?'Qua Xuất phát +'+salaryFor(map.length)+' · ':''))
  return true
}
export function timeoutSale(g) { if (g.phase==='auction') finishSale(g,mapFor(g)) }
