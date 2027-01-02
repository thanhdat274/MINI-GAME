import React, { useEffect, useRef, useState } from 'react'
import { read, save } from '../../storage'
import { getPlayer } from '../../site'
import { askUser } from '../../ask'
import { DAILY_MOST, canPour, gameFrom, hasValidMove, pourTube, replay, undoMove } from './rules.mjs'
import Rack from './Rack'
import './watersort.css'

// Bàn chung mỗi ngày: đi lại và làm lại thoải mái, chỉ tính số bước của bài nộp.
export default function DailyWater({ run, act, busy }) {
  const player = getPlayer(), key = JSON.stringify(['watersort-daily', player.type, player.name, run.day])
  const [state, setState] = useState(() => {
    let game = gameFrom(run.tubes)
    try { for (const [from, to] of JSON.parse(read(key)) || []) game = pourTube(game, from, to) } catch { /* bản lưu hỏng thì chơi từ đầu */ }
    return game
  })
  const [selected, setSelected] = useState(null)
  const [shakeIdx, setShakeIdx] = useState(null)
  const [symbols, setSymbols] = useState(false)
  const timer = useRef()
  useEffect(() => () => clearTimeout(timer.current), [])
  const moves = state.history.map(h => [h.from, h.to])
  useEffect(() => {
    if (run.over) return
    save(key, JSON.stringify(moves))
    if (state.won) act({ moves })
  }, [state])
  function tap(i) {
    if (busy || run.over || state.won) return
    if (selected === i) return setSelected(null)
    if (selected === null) return state.tubes[i].length ? setSelected(i) : undefined
    setSelected(null)
    if (state.moves < DAILY_MOST && canPour(state.tubes, selected, i)) return setState(pourTube(state, selected, i))
    setShakeIdx(i)
    clearTimeout(timer.current)
    timer.current = setTimeout(() => setShakeIdx(null), 320)
  }
  async function restart() {
    if (!await askUser('Làm lại bàn này từ đầu? Đồng hồ vẫn chạy tiếp.')) return
    setSelected(null)
    setState(gameFrom(run.tubes))
  }
  const shown = run.over ? { tubes: replay(run.tubes, run.moves), won: true } : state
  const stuck = !run.over && !state.won && !hasValidMove(state.tubes)
  return <div className="ws-daily">
    <p className={'ws-note' + (stuck ? ' ws-warn' : '')} role="status">{run.over ? `Bạn tách hết màu trong ${run.moves.length} bước.`
      : stuck ? 'Hết nước rót. Hãy đi lại vài bước.' : `${state.moves} bước · Chạm ống để nhấc, chạm ống khác để rót.`}</p>
    <section className="ws-stage" aria-label="Bàn Rót nước mỗi ngày">
      <Rack state={shown} selected={selected} shakeIdx={shakeIdx} symbols={symbols} tap={tap}/></section>
    {!run.over && <div className="ws-tools">
      <button type="button" disabled={!state.moves || state.won} onClick={() => { setSelected(null); setState(undoMove(state)) }}>↶ Đi lại</button>
      <button type="button" disabled={!state.moves || state.won} onClick={restart}>⟳ Làm lại</button>
      <button type="button" aria-pressed={symbols} onClick={() => setSymbols(v => !v)}>◐ Ký hiệu</button>
      {state.won && <button type="button" className="primary" disabled={busy} onClick={() => act({ moves })}>Nộp bài</button>}
    </div>}
  </div>
}
