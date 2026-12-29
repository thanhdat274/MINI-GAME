import { mapFor, settle, note, transferFee, district } from './city.mjs'
import { agrees, pitch } from './bot.mjs'

// cash dương: người gửi trả thêm cho người nhận. cash âm: người gửi xin thêm.
// card đếm thẻ ra tù theo cùng cách: dương là người gửi đưa, âm là người gửi nhận.
export const fees = (g,map,ids) => ids.reduce((n,i)=>n+(g.land[i]?.loan ? transferFee(map[i]) : 0),0)
export function valid(g,t) {
  const {from,to,give,take,cash,card=0} = t
  const active = i => Number.isInteger(i) && g.players[i] && !g.players[i].out
  if (!active(from) || !active(to) || from===to || !Number.isSafeInteger(cash) || !Number.isSafeInteger(card)) return false
  if (g.players[from].free<card || g.players[to].free< -card) return false
  const map = mapFor(g.players.length)
  // Đất thế chấp vẫn đổi được như ngoài đời, chỉ cấm khi trong nhóm còn nhà.
  const owns = (ids,owner) => Array.isArray(ids) && new Set(ids).size===ids.length && ids.every(i =>
    Number.isInteger(i) && g.land[i]?.id===owner && !built(g,map,i))
  if (!owns(give,from) || !owns(take,to)) return false
  const affords = (id,sum) => sum<=0 || g.players[id].cash>=sum
  return affords(from,cash+fees(g,map,take)) && affords(to,fees(g,map,give)-cash) &&
    (give.length>0 || cash>0 || card>0) && (take.length>0 || cash<0 || card<0)
}
export const built = (g,map,i) => map[i].type==='Đất' && district(map,i).some(j=>g.land[j]?.level)

export function prune(r,now) {
  r.trades = !r.game || r.game.phase==='end' ? [] : (r.trades||[]).filter(t=>t.expires>now && valid(r.game,t))
}
function swap(r,t) {
  const g = r.game, map = mapFor(g.players.length), card = t.card||0
  g.players[t.from].cash -= t.cash+fees(g,map,t.take)
  g.players[t.to].cash += t.cash-fees(g,map,t.give)
  g.players[t.from].free -= card
  g.players[t.to].free += card
  for (const i of t.give) g.land[i].id = t.to
  for (const i of t.take) g.land[i].id = t.from
  const side = (ids,amount,n) => [...ids.map(i=>map[i].name),...(n>0?[n>1?n+' thẻ ra tù':'thẻ ra tù']:[]),...(amount>0?[amount+' xu']:[])].join(', ')
  note(g,'Đổi '+side(t.give,t.cash,card)+' lấy '+side(t.take,-t.cash,-card)+' với '+r.players[t.to].name,t.from)
  settle(g)
}
// r cần có game, trades và players (name, bot). Trả về câu báo lỗi, hoặc undefined khi xong.
export function trade(r,seat,b,now) {
  const g = r.game
  if (!g || g.phase==='end' || g.players[seat].out) return 'Bạn không thể giao dịch lúc này.'
  prune(r,now)
  const t = r.trades.find(a=>a.id===b.id)
  if (b.id!==undefined && (!t || ![t.from,t.to].includes(seat))) return 'Đề nghị đã hết hạn hoặc bị hủy.'
  if (b.op==='offer') {
    const next = {from:seat,to:b.to,give:b.give,take:b.take,cash:b.cash,card:b.card??0,id:now.toString(36)+'-'+(r.offers = (r.offers||0)+1),expires:now+120000}
    if (!valid(g,next)) return 'Kiểm tra số xu, thẻ, quyền sở hữu và tình trạng các lô đất.'
    const pending = r.trades.find(a=>(a.from===seat && a.to===b.to) || (a.from===b.to && a.to===seat))
    if (pending!==t) return 'Đã có đề nghị giữa hai người. Hãy chọn trả giá hoặc rút đề nghị.'
    if (r.players[b.to].bot) {
      if (g.phase==='auction') return 'Chờ đấu giá kết thúc rồi hỏi máy.'
      if (!agrees(g,next)) return r.players[b.to].name+' chưa đồng ý. Thử trả thêm xu hoặc đổi lô khác.'
      r.trades = r.trades.filter(a=>a!==t)
      return swap(r,next)
    }
    r.trades = [...r.trades.filter(a=>a!==t),next]
    return
  }
  if (!t) return 'Không tìm thấy đề nghị.'
  if (b.op==='accept' && seat===t.to) {
    if (g.phase==='auction') return 'Chờ đấu giá kết thúc để xác nhận giao dịch.'
    swap(r,t)
  } else if (b.op!=='cancel') return 'Bạn không thể xác nhận đề nghị này.'
  r.trades = r.trades.filter(a=>a!==t)
}
// Đầu lượt, máy thỉnh thoảng hỏi mua lô cuối của nhóm. Mỗi lô chỉ hỏi lại sau vài vòng.
export function hustle(r,id,now,rand=Math.random) {
  const g = r.game
  if (g.phase!=='roll' || rand()>.35) return
  const asked = r.asked ||= {}, n = g.players.length
  const next = pitch(g,id,i=>r.players[g.land[i].id].left || asked[i]!==undefined && g.turn-asked[i]<4*n)
  if (!next) return
  asked[next.lot] = g.turn
  trade(r,id,{op:'offer',...next},now)
}
