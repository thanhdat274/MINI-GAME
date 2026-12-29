import {ranking} from './city.mjs'
import {RANK_POINTS} from '../../progress.mjs'
// Ván kết thúc trước SHORT vòng không cộng điểm hạng. Gặp lại cùng nhóm quá REPEAT ván trong ngày thì không tính.
export const SHORT=10, REPEAT=3
// people là ghế của người thật, máy không chiếm hạng. Đồng hạng thì chia đều.
// Người phá sản có hạng ngay, vì ai còn chơi cũng xếp trên.
export function rankPoints(g,people,id,{quit,again}={}) {
  if (again) return {rp:0,why:'again'}
  if (quit) return {rp:RANK_POINTS.loss,why:'quit'}
  const rows = ranking(g).filter(r=>people.includes(r.id))
  const mine = rows.find(r=>r.id===id), tied = rows.filter(r=>r.rank===mine.rank).length
  const place = rows.findIndex(r=>r.rank===mine.rank)+(tied-1)/2
  const {win,loss} = RANK_POINTS, rp = Math.round(win-(win-loss)*place/(rows.length-1))||0
  return rp>0 && g.turn<SHORT*g.players.length ? {rp:0,why:'short'} : {rp}
}
