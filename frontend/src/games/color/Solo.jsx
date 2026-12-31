import React, { useEffect, useRef, useState } from 'react'
import { askUser } from '../../ask'
import { finishGame, gameId } from '../../results'
import Studio from './Studio'
import { HEARTS, MISS_TIME, botPainted, dayOf, empty, isDone, paint, painted, stars, timeLimit, total } from './rules.mjs'
import { clock, load, loadSave, store } from './store'

export const paces = [['easy', 'Thoải mái', 1.6], ['medium', 'Vừa', 1], ['hard', 'Gấp', .7]]
const names = { relax: 'Thư giãn', photo: 'Ảnh của bạn', timed: 'Đua giờ', careful: 'Ba trái tim', daily: 'Tranh hôm nay', bot: 'Đấu máy' }
const free = mode => mode === 'relax' || mode === 'photo'

// Một ván một người. Cha đổi `key` để mở ván mới.
export default function Solo({ mode, pic, pace, resume, player, sound, exit, again, another }) {
  const [game, setGame] = useState(() => {
    const saved = free(mode) && resume && loadSave(player, pic)
    return { board: empty(pic), ms: 0, misses: 0, ...saved, id: gameId(), over: '', best: 0 }
  })
  const [paused, setPaused] = useState(false)
  const latest = useRef(game), pausedRef = useRef(false)
  pausedRef.current = paused
  const put = next => { latest.current = next; setGame(next) }
  const { board, ms, misses, over } = game
  const canPause = !free(mode) && !over
  const limit = mode === 'timed' ? timeLimit(pic) * paces.find(p => p[0] === pace)[2] : 0
  const rival = mode === 'bot' ? botPainted(pic, pace, ms) : 0
  const keep = () => {
    const { board, ms, misses, over } = latest.current
    if (free(mode)) store(player, over ? null : { board, ms: Math.round(ms), misses }, 'save', pic.id)
  }

  // Đồng hồ chỉ cộng thời gian; tạm dừng khi người chơi bấm P/Esc hoặc ẩn tab.
  useEffect(() => {
    if (over) return
    let last = performance.now()
    const timer = setInterval(() => {
      const now = performance.now(), passed = now - last, g = latest.current
      last = now
      if (g.over || pausedRef.current || (free(mode) && document.hidden)) return
      const next = { ...g, ms: g.ms + passed }
      if (limit && next.ms >= limit || mode === 'bot' && botPainted(pic, pace, next.ms) >= total(pic)) next.over = 'loss'
      put(next)
    }, 200)
    const onKey = e => {
      if (!canPause || e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input,textarea,select') || document.querySelector('dialog[open]')) return
      if (e.code === 'KeyP' || e.code === 'Escape') { e.preventDefault(); setPaused(v => !v) }
    }
    const onHide = () => { if (document.hidden && canPause) setPaused(true) }
    window.addEventListener('keydown', onKey)
    document.addEventListener('visibilitychange', onHide)
    return () => { clearInterval(timer); window.removeEventListener('keydown', onKey); document.removeEventListener('visibilitychange', onHide) }
  }, [over, canPause])
  useEffect(() => { keep() }, [board, over])
  useEffect(() => {
    window.addEventListener('pagehide', keep)
    return () => { window.removeEventListener('pagehide', keep); keep() }
  }, [])
  useEffect(() => {
    if (!over) return
    if (mode !== 'photo') finishGame('color', over === 'win' ? 1 : -1, game.id)
    sound.play(over === 'win' ? 'win' : 'miss')
    window.scrollTo(0, 0)
  }, [over])

  function win(next) {
    const time = Math.round(next.ms), slot = mode === 'daily' ? ['daily', dayOf(Date.now())] : ['best', mode, pace || '', pic.level]
    if (mode === 'photo') return { ...next, over: 'win' }
    const records = load(player, ...slot) || {}, best = records[pic.id]
    if (!best || time < best) store(player, { ...records, [pic.id]: time }, ...slot)
    const done = load(player, 'done') || {}
    store(player, { ...done, [pic.id]: Math.max(done[pic.id] || 0, stars(pic, time, next.misses)) }, 'done')
    return { ...next, over: 'win', best: Math.min(best || time, time), fresh: Boolean(best && time < best) }
  }
  function onPaint(cells, color) {
    const g = latest.current
    if (g.over) return 'stop'
    let next = g.board, status = 'skip'
    for (const i of cells) {
      const step = paint(pic, next, i, color)
      next = step.board
      if (step.status !== 'skip') status = step.status
    }
    if (status === 'miss') {
      const hurt = { ...g, misses: g.misses + 1, ms: g.ms + (mode === 'timed' || mode === 'daily' ? MISS_TIME : 0) }
      if (mode === 'careful' && hurt.misses >= HEARTS) hurt.over = 'loss'
      put(hurt)
    }
    if (status === 'ok') {
      const moved = { ...g, board: next }
      put(isDone(pic, next) ? win(moved) : moved)
    }
    return status
  }
  async function leave() {
    if (over || free(mode) || !painted(board) || await askUser('Bỏ tranh đang tô?')) exit()
  }
  const grade = over === 'win' ? stars(pic, ms, misses) : 0
  const top = <>
    {limit ? <div className={limit - ms < 10000 ? 'tm-hot' : ''}>Giờ<b>{clock(Math.max(0, limit - ms) + 999)}</b></div> : <div>Thời gian<b>{clock(ms)}</b></div>}
    {mode === 'careful' ? <div>Tim<b aria-label={HEARTS - misses + ' tim'}>{'❤️'.repeat(HEARTS - misses)}{'🤍'.repeat(misses)}</b></div>
      : mode === 'bot' ? <div>🤖 Máy<b>{Math.floor(rival / total(pic) * 100)}%</b></div> : <div>Tô sai<b>{misses}</b></div>}
    {canPause && <button type="button" aria-label="Tạm dừng" onClick={() => setPaused(v => !v)}>{paused ? '▶' : '⏸'}</button>}
  </>
  const note = mode === 'careful' ? 'Kéo nhầm sang số khác cũng mất tim. Các ô cùng số không được tô sáng.'
    : mode === 'timed' || mode === 'daily' ? 'Tô sai cộng thêm 3 giây. Nhấn P tạm dừng.'
      : mode === 'bot' ? `Bạn ${Math.floor(painted(board) / total(pic) * 100)}% · Máy ${Math.floor(rival / total(pic) * 100)}%. Xong trước để thắng!`
        : 'Chọn màu rồi chạm hoặc kéo qua ô sáng. Phím B cọ, G đổ màu, H tìm ô.'
  return <Studio {...{ pic, board, sound, onPaint, top, note }} locked={paused} cover={paused && <div><h2>⏸ Tạm dừng</h2><button type="button" className="primary" onClick={() => setPaused(false)}>▶ Tiếp tục</button></div>} strict={mode === 'careful'} highlight={mode !== 'careful'} bucket={free(mode)}
    onHint={free(mode) ? () => {} : undefined} exit={['⚙ Đổi chế độ · ' + names[mode], leave]}
    result={over && <>
      <h2>{over === 'win' ? mode === 'bot' ? '🏆 Bạn nhanh hơn máy!' : '🎨 Tranh hoàn thành!' : mode === 'timed' ? '⏰ Hết giờ' : mode === 'bot' ? '🤖 Máy xong trước' : '💔 Hết tim'}</h2>
      {over === 'win' ? <>{mode !== 'photo' && <strong className="tm-stars" aria-label={grade + ' trên 3 sao'}>{'★'.repeat(grade)}{'☆'.repeat(3 - grade)}</strong>}
        <p>{clock(ms)} · {misses} lần tô sai{game.fresh ? ' · Kỷ lục mới!' : game.best ? ' · Tốt nhất ' + clock(game.best) : ''}</p></>
        : <p>Bạn đã tô {painted(board)}/{total(pic)} ô. Đây là bức tranh hoàn chỉnh.</p>}
      <button className="primary" onClick={again}>Chơi lại</button>
      {another && <button onClick={another}>Tranh khác</button>}
    </>}/>
}
