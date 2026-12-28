import React, { useEffect, useState } from 'react'
import { gain, goals, puzzle, styles } from './challenges.mjs'
import { moves } from './rules.mjs'
import { Table, Ways, useFilm, wayOf } from './Table'

export function Daily({ day, sound, earn, solved }) {
  const [{ game, target }] = useState(() => puzzle(day))
  const [chosen, select] = useState(0)
  const [result, setResult] = useState(null)
  const film = useFilm(sound, 'normal', (next, frames) => {
    const score = gain(frames)
    setResult({ next, score })
    if (score >= target) earn('puzzle', day, null, { at: frames[0].at, dir: frames[1].at === frames[0].at + 1 ? 1 : -1 })
  })
  const active = result || film.frame ? [] : [...new Set(moves(game).map(([at]) => at))]
  function go(at, way) {
    if (!active.includes(at)) return
    select(0)
    film.roll(game, at, wayOf(at, way))
  }
  return <>
    <div className="oaq-lesson" role="status">
      <strong>Ăn {target} điểm trong một nước</strong>
      <p>{result ? (result.score >= target ? 'Giải đúng! ' : 'Bạn ăn được ' + result.score + ' điểm. Thử hướng khác nhé! ') :
        'Chọn một ô hàng dưới. Chỉ tính quân ăn trực tiếp, kể cả ăn liên tiếp. '}
        {solved ? '✓ Đã nhận 2 sao hôm nay.' : 'Giải đúng nhận 2 sao.'}</p>
      {result && <button onClick={() => setResult(null)}>Thử lại</button>}
    </div>
    <Table game={result?.next || game} over={!!result} names={['Bạn', 'Đối thủ']} frame={film.frame}
      active={active} chosen={chosen} onChoose={at => select(at === chosen ? 0 : at)} onPlay={go}/>
    {!result && <Ways chosen={chosen} go={go}/>}
  </>
}

function Weekly() {
  const [rows, setRows] = useState(null)
  const [attempt, retry] = useState(0)
  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/hall/points/week', { signal: controller.signal })
      .then(r => r.ok ? r.json() : Promise.reject())
      .then(data => setRows(data.boards.find(b => b.board === 'mandarin').rows))
      .catch(() => { if (!controller.signal.aborted) setRows(false) })
    return () => controller.abort()
  }, [attempt])
  if (rows === false) return <button onClick={() => { setRows(null); retry(attempt + 1) }}>Tải lại bảng tuần</button>
  if (!rows) return <p>Đang tải…</p>
  return <>
    <p>Online · Thắng 3 điểm, hòa 1 điểm, thua 0 điểm.</p>
    {!rows.length && <p>Chưa có người ghi điểm tuần này.</p>}
    {rows.map((r, i) => <div className="oaq-line" key={i}><b>#{r.position}</b>
      <span>{r.name}{!!r.mine && ' (Bạn)'}</span><strong>{r.value} điểm</strong></div>)}
  </>
}

export function Rewards({ state, equip, status, sync }) {
  const [panel, set] = useState('')
  const title = styles.findLast(s => state.stars >= s[2])[3]
  return <section className="oaq-rewards">
    <div className="oaq-tabs">
      {[['goals', '★ ' + state.stars + ' · Nhiệm vụ ' + state.done.length + '/' + goals.length],
        ['skins', title + ' · Đổi bàn'], ['week', '🏆 Hạng tuần']].map(([id, label]) =>
        <button key={id} aria-expanded={panel === id} onClick={() => set(panel === id ? '' : id)}>{label}</button>)}
    </div>
    {status && (panel || !status.startsWith("✓")) && <div className="oaq-sync" role="status">{status} <button onClick={sync}>Đồng bộ lại</button></div>}
    {panel && <div className="oaq-panel">
      {panel === 'week' ? <Weekly/> : <>
        <strong>{title} · {state.stars} sao</strong>
        <p>Chuỗi thắng máy {state.streak} · Kỷ lục {state.best}</p>
        {panel === 'goals' ? goals.map(([key, label, stars]) =>
          <div className="oaq-line" key={key}><span>{label}</span><b>{state.done.includes(key) ? '✓ Đã nhận' : '+' + stars + ' ★'}</b></div>) :
          styles.map(([id, label, cost, rank]) => <div className="oaq-line" key={id}>
            <span>{label} · {rank}</span>
            <button disabled={cost > state.stars || state.style === id} onClick={() => equip(id)}>
              {cost > state.stars ? cost + ' ★' : state.style === id ? 'Đang dùng' : 'Chọn'}</button></div>)}
        <small>Nhiệm vụ đổi lúc 0 giờ Việt Nam. {status ? 'Sao, danh hiệu và chuỗi thắng theo tài khoản.' : 'Khách chỉ lưu tiến độ trên trình duyệt này.'}</small>
      </>}
    </div>}
  </section>
}
