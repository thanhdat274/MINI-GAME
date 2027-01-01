import React, { useEffect, useRef, useState } from 'react'
import ModeButton from '../../ModeButton'
import StartScreen, { Choices } from '../../StartScreen'
import { post, errorText } from '../../site'
import { holdSeat, joinAny, startCode } from '../../rooms'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import { finishGame } from '../../results'
import { launch } from '../../returnPlay'
import SoundButton from '../../SoundButton'
import useSounds from '../memory/useSounds'
import { Entering, FindRoom } from '../../RoomLobby'
import Invite from '../ship/Invite'
import Room from './art'
import Puzzle, { Note } from './Puzzle'
import { doorX, place } from './themes.mjs'
import { act, daily, elapsed, levels, limitOf, nameOf, newSeed, pack, start, themes, tick, timeText, unpack, view } from './rules.mjs'
import './escape.css'

const path = 'giai-ma-can-phong'
const parse = text => { try { return JSON.parse(text) } catch { return null } }
const today = () => { const d = new Date(); return [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(n => String(n).padStart(2, '0')).join('-') }
const Stars = ({ n }) => <span className="esc-stars" role="img" aria-label={n + ' trên 3 sao'}>{'⭐'.repeat(n)}{'☆'.repeat(3 - n)}</span>

function Settings({ setup, set }) {
  return <>
    <Choices title="Căn phòng" columns={2} value={setup.theme} onChange={theme => set({ theme })}
      options={[[-1, '🎲 Ngẫu nhiên', 'Bốc một trong bốn phòng'], ...themes.map((t, i) => [i, t.icon + ' ' + t.short])]}/>
    <Choices title="Độ khó" value={setup.level} onChange={level => set({ level })} options={levels.map(l => [l.id, l.name, `${l.locks} khóa · ${l.hints} gợi ý`])}/>
    <Choices title="Thời gian" value={setup.timed} onChange={timed => set({ timed })} options={[[true, 'Tính giờ', levels[setup.level].limit + ' phút'], [false, 'Thong thả', 'Không giới hạn']]}/>
  </>
}

export default function Escape({ player }) {
  const sound = useSounds('escape')
  const key = (...tag) => JSON.stringify(['escape', ...tag, player.type, player.name])
  const [code, type] = useState(() => startCode('escape'))
  const [page, go] = useState(code ? 'enter' : 'menu')
  const [saved, setSaved] = useState(() => unpack(read(key('game')), Date.now()))
  const [kind, choose] = useState('solo'), [resume, setResume] = useState(true)
  const [setup, configure] = useState({ theme: -1, level: 0, timed: true })
  const [s, set] = useState(null)
  const [error, warn] = useState(''), [busy, wait] = useState(false)
  const [spot, pick] = useState(null), [drafts, draft] = useState({}), [said, say] = useState(''), [paused, setPaused] = useState(false)
  const [, beat] = useState(0)
  // game: trạng thái đầy đủ của ván chơi trên máy. Ở phòng online chỉ có những gì máy chủ gửi về.
  const game = useRef(null), offset = useRef(0), seq = useRef(0), pending = useRef(false), request = useRef(), shown = useRef(null), talk = useRef(0), pausedAt = useRef(0)
  const clock = () => pausedAt.current ? pausedAt.current + offset.current : Date.now() + offset.current
  function togglePause(force) {
    const g = game.current
    if (!g || shown.current?.code || g.phase !== 'play') return
    const next = typeof force === 'boolean' ? force : !pausedAt.current
    if (next && !pausedAt.current) {
      pausedAt.current = Date.now()
      store()
      setPaused(true)
    } else if (!next && pausedAt.current) {
      game.current = { ...g, begin: g.begin + Date.now() - pausedAt.current }
      pausedAt.current = 0
      present(game.current)
      setPaused(false)
    }
  }

  // Mọi trạng thái mới đều đi qua đây để phát tiếng và dọn bảng của ván trước.
  function show(next) {
    const old = shown.current
    if (next?.phase !== 'lobby' && next && (old?.match !== next.match || old?.code !== next.code || old?.phase === 'lobby')) { pick(null); draft({}); say('') }
    else if (old?.phase === 'play' && next) {
      if (next.phase === 'end') { pick(null); sound.play(next.winner === 0 ? 'win' : 'miss') }
      else if (next.penalty > old.penalty) sound.play('miss')
      else if (next.open.length > old.open.length) sound.play(next.locks.filter(l => l.open).length > old.locks.filter(l => l.open).length ? 'match' : 'flip')
    }
    shown.current = next
    set(next)
  }
  const present = g => show({ ...view(g), me: 0, host: 0, names: [player.name || 'Bạn'], gone: [false] })
  function store() {
    const g = game.current
    if (g) save(key('game'), g.phase === 'play' && g.open.length ? pack(g, Date.now()) : '')
  }
  function menu() {
    store()
    seq.current++; pending.current = false; offset.current = 0; game.current = null; pausedAt.current = 0; setPaused(false)
    show(null); go('menu'); wait(false); warn(''); type(''); setResume(true)
    setSaved(unpack(read(key('game')), Date.now()))
    holdSeat('escape', '')
    if (location.search) history.replaceState(null, '', '/' + path)
  }

  function settle(g) {
    store()
    if (g.phase !== 'end') return
    finishGame('escape', g.winner === 0 ? 1 : -1)
    if (g.winner !== 0) return
    const v = view(g), slot = g.day ? key('day', g.day) : key('best', g.theme, g.level), best = parse(read(slot)), time = elapsed(g, g.end)
    if (!best || v.stars > best.stars || v.stars === best.stars && time < best.time) save(slot, JSON.stringify({ stars: v.stars, time }))
  }
  function open(g) { offset.current = 0; game.current = g; present(g); store() }
  function fresh(from) {
    if (from?.day) return open(start({ ...daily(from.day), day: from.day, now: Date.now(), match: (game.current?.match || 0) + 1 }))
    open(start({ ...setup, theme: setup.theme < 0 ? Math.floor(Math.random() * themes.length) : setup.theme, seed: newSeed(), now: Date.now(), match: (game.current?.match || 0) + 1 }))
  }
  async function begin() {
    sound.prepare()
    if (kind === 'online') return go('online')
    if (kind === 'solo' && saved && resume) return open(unpack(read(key('game')), Date.now()) || saved)
    if (saved && !await askUser('Bỏ ván đang chơi dở?')) return
    fresh(kind === 'daily' ? { day: today() } : null)
  }

  async function send(op, data = {}) {
    if (pending.current) return
    const online = Boolean(shown.current?.code), id = ++seq.current
    if (op !== 'sync') { pending.current = true; wait(true) }
    try {
      const body = { ...setup, code: online ? shown.current.code : code, match: shown.current?.match, ...data }
      const r = op === 'quick' ? await joinAny('escape', body) : await post('escape/' + op, body)
      if (id !== seq.current) return
      if (r.left) return menu()
      if (!online) { type(r.code); holdSeat('escape', r.code); history.replaceState(null, '', '/' + path + '?phong=' + r.code) }
      offset.current = r.now - Date.now()
      show(r); warn('')
      if (r.result) say(r.result.text || '')
      return r.result
    } catch (e) {
      if (id !== seq.current) return
      if (!online || [403, 404].includes(e.status)) { menu(); go('online') }
      warn(errorText(e))
    } finally { if (id === seq.current) { pending.current = false; wait(false) } }
  }
  request.current = send

  // Một thao tác trong phòng: chơi một mình thì tính ngay, chơi online thì máy chủ quyết định.
  async function move(action) {
    say('')
    if (s.code) return send('act', { act: action })
    const g = structuredClone(game.current), result = act(g, 0, action, Date.now())
    game.current = g
    present(g); settle(g)
    say(result?.text || '')
    return result
  }
  function touch(id) {
    if (s.phase !== 'play') return
    say(''); pick(id)
    if (!s.open.includes(id) && !s.locks.some(l => l.spot === id)) move({ type: 'search', spot: id })
  }
  async function attempt(answer) {
    const target = spot, result = await move({ type: 'try', spot: target, answer })
    if (result?.ok) draft(d => ({ ...d, [target]: '' }))
  }

  useEffect(() => {
    if (page === 'enter') send('join')
    else if (launch('tiep') && saved) { history.replaceState(null, '', '/' + path); open(saved) }
  }, [])
  useEffect(() => {
    if (!s?.code) return
    let stop = false, timer
    async function poll() {
      await request.current('sync')
      if (!stop) timer = setTimeout(poll, 1300)
    }
    timer = setTimeout(poll, 1300)
    return () => { stop = true; clearTimeout(timer) }
  }, [s?.code])
  useEffect(() => {
    if (s?.phase !== 'play') return
    const timer = setInterval(() => {
      beat(n => n + 1)
      const g = game.current
      if (s.code || !g || document.hidden || pausedAt.current) return
      const next = structuredClone(g)
      if (tick(next, Date.now())) { game.current = next; present(next); settle(next) }
    }, 500)
    const onKey = e => {
      if (e.code !== 'KeyP' || e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.target.closest?.('input,textarea,select') || document.querySelector('dialog[open]')) return
      if (!s.code) { e.preventDefault(); togglePause() }
    }
    window.addEventListener('keydown', onKey)
    return () => { clearInterval(timer); window.removeEventListener('keydown', onKey) }
  }, [s?.phase, s?.match, s?.code])
  // Chơi một mình: rời khỏi trang thì đồng hồ dừng lại.
  useEffect(() => {
    let left = 0
    function change() {
      const g = game.current
      if (!g || g.phase !== 'play') return
      if (document.hidden) { left = Date.now(); store() }
      else if (left) { game.current = { ...g, begin: g.begin + Date.now() - left }; left = 0; present(game.current) }
    }
    document.addEventListener('visibilitychange', change)
    window.addEventListener('pagehide', store)
    return () => { document.removeEventListener('visibilitychange', change); window.removeEventListener('pagehide', store); store() }
  }, [])

  if (!s && page === 'enter') return <Entering/>
  if (!s && page === 'online') return <main className="esc-wrap"><h2>Giải mã căn phòng</h2>
    <p>Từ 2 đến 8 người cùng giải một căn phòng.</p>
    <FindRoom code={code} type={type} busy={busy} request={send} back={menu}>{error && <p role="alert">{error}</p>}</FindRoom></main>
  if (!s) {
    const best = setup.theme >= 0 && parse(read(key('best', setup.theme, setup.level))), done = parse(read(key('day', today()))), day = daily(today())
    return <StartScreen path={path} start={begin}>
      <Choices title="Cách chơi" value={kind} onChange={choose} options={[['solo', 'Một mình'], ['daily', 'Hôm nay', 'Chung một phòng'], ['online', 'Online', '2–8 người']]}/>
      {kind === 'solo' && saved && <Choices title="Ván đang dở" value={resume} onChange={setResume} options={[[true, 'Chơi tiếp', themes[saved.theme].short + ' · ' + timeText(elapsed(saved, Date.now()))], [false, 'Ván mới']]}/>}
      {kind === 'solo' && !(saved && resume) && <Settings setup={setup} set={patch => configure({ ...setup, ...patch })}/>}
      {kind === 'solo' && !(saved && resume) && best && <p className="entry-note">🏅 Kỷ lục: <Stars n={best.stars}/> {timeText(best.time)}</p>}
      {kind === 'daily' && <p className="entry-note">{themes[day.theme].icon} {themes[day.theme].name}, mức {levels[day.level].name}, {levels[day.level].limit} phút. Hôm nay ai cũng gặp đúng căn phòng này.{done && <> Tốt nhất: <Stars n={done.stars}/> {timeText(done.time)}</>}</p>}
      {kind === 'online' && <p className="entry-note">Cả đội chung túi đồ, chung đồng hồ. Chủ phòng chọn căn phòng và độ khó trong sảnh.</p>}
    </StartScreen>
  }

  const leave = async () => {
    if (s.code) { if (s.phase !== 'play' || await askUser('Rời phòng khi cả đội đang giải mã?')) send('leave') }
    else if (s.phase !== 'play' || await askUser('Dừng ở đây? Ván đang chơi sẽ được lưu lại.', 'Dừng')) menu()
  }
  const exit = <ModeButton disabled={busy} onClick={leave}>{s.code ? 'Rời phòng' : '⚙ Đổi chế độ'}</ModeButton>
  const alert = error && <p role="alert">{error}</p>
  const name = i => i === s.me ? 'Bạn' : s.names[i]

  if (s.phase === 'lobby') return <main className="esc-wrap">{alert}
    <h2>Phòng {s.code}</h2>
    <Invite code={s.code} path={path} people={s.names} host={s.host} me={s.me} size={s.size} busy={busy} change={s.me === s.host ? v => send('configure', { ...s.setup, ...v }) : undefined}
      rules={[['Căn phòng', s.setup.theme, [[-1, '🎲 Ngẫu nhiên'], ...themes.map((t, i) => [i, t.icon + ' ' + t.short])], 'theme'], ['Độ khó', s.setup.level, levels.map(l => [l.id, l.name]), 'level'],
        ['Tính giờ', s.setup.timed, true, 'timed']]} note={`${levels[s.setup.level].locks} khóa, ${levels[s.setup.level].hints} gợi ý, ${s.setup.timed ? levels[s.setup.level].limit + ' phút' : 'không giới hạn giờ'}.`}/>
    {s.me === s.host ? <button className="primary" disabled={s.names.length < 2 || busy} onClick={() => send('start')}>{s.names.length < 2 ? 'Đợi thêm một người nữa' : 'Bắt đầu giải mã'}</button> :
      <p>Đợi chủ phòng bắt đầu.</p>}
    {exit}
  </main>

  const theme = themes[s.theme], used = elapsed(s, clock()), left = limitOf(s) - used, opened = s.locks.filter(l => l.open).length
  const notes = s.items.filter(i => i.kind === 'note'), pieces = s.items.filter(i => i.kind === 'piece'), tools = s.items.filter(i => i.kind === 'tool' && !i.used)
  const call = s.log.at(-1)?.kind === 'ping' ? s.log.at(-1).spot : null
  const news = l => {
    const where = nameOf(s.theme, l.spot)
    return { found: `đã lục ${where}, tìm được đồ`, empty: `đã lục ${where}, không có gì`, open: `đã mở khóa ${where}`, wrong: `thử sai ở ${where}`, hint: `đã xin gợi ý cho ${where}`, ping: `gọi cả đội tới ${where}` }[l.kind]
  }
  const paper = item => <Note key={item.id} item={item} spotName={item.to && nameOf(s.theme, item.to)}/>
  const bag = <>
    {pieces.length > 0 && <div className="esc-pieces" aria-label="Mảnh mã cửa ra">{pieces.map(p => <span key={p.id}>{p.shape} = <b>{p.digit}</b></span>)}</div>}
    {tools.length > 0 && <div className="esc-kit">{tools.map(t => <span key={t.id}>{t.icon} {t.name}</span>)}</div>}
  </>

  if (s.phase === 'end') {
    const win = s.winner === 0
    return <main className="esc-wrap esc-end">{alert}
      <h2>{win ? '🎉 Thoát ra rồi!' : '⏰ Hết giờ mất rồi!'}</h2>
      {win && <p className="esc-big"><Stars n={s.stars}/></p>}
      <p>{theme.icon} {theme.name} · {levels[s.level].name} · ⏱ {timeText(elapsed(s, s.end))}</p>
      <p>Gợi ý {s.hints.length} · Thử sai {s.penalty}{win && s.stars < 3 && `. Đủ 3 sao khi xong trong ${levels[s.level].par} phút và không dùng gợi ý`}.</p>
      {s.code && <ul className="esc-team">{s.players.map((p, i) => <li key={i}><b>{name(i)}</b> mở {p.solved} khóa, tìm được {p.found} món{s.gone[i] && ' · đã rời'}</li>)}</ul>}
      {!win && s.solution.length > 0 && <details><summary>Xem đáp án các khóa còn lại</summary><ul>{s.solution.map(x => <li key={x.spot}><b>{nameOf(s.theme, x.spot)}:</b> {x.text}</li>)}</ul></details>}
      {s.host === s.me ? <button className="primary" disabled={busy} onClick={() => s.code ? send('start') : fresh(game.current)}>{s.day ? 'Chơi lại phòng hôm nay' : 'Chơi lại'}</button> : <p>Đợi chủ phòng mở ván mới.</p>}
      {exit}
    </main>
  }

  const lock = s.locks.find(l => l.spot === spot), place_ = theme.spots.find(x => x.id === spot), isOpen = s.open.includes(spot)
  const inside = s.items.filter(i => i.at === spot), hints = s.hints.filter(h => h.spot === spot)
  return <main className="esc-game">{alert}
    <div className="esc-hud">
      <b className={s.timed && left < 60000 ? 'late' : ''} role="timer">⏱ {timeText(s.timed ? left : used)}</b>
      <b aria-label={`Đã mở ${opened} trên ${s.total} khóa`}>🔓 {opened}/{s.total}</b>
      <b aria-label={`Còn ${s.hintsLeft} gợi ý`}>💡 {s.hintsLeft}</b>
      {!s.code && <button type="button" aria-label="Tạm dừng" onClick={() => togglePause()}>{paused ? '▶' : '⏸'}</button>}
      <SoundButton sound={sound}/>
    </div>
    <div className="esc-stage">
      <Room theme={theme} place={place} door={doorX(s.theme)} locks={s.locks} open={s.open} stickers={s.stickers} call={call} pick={touch}
        talk={() => { pick(null); say(theme.talk[talk.current++ % theme.talk.length]) }}/>
      <p className="esc-say" role="status">{!spot && said ? `${theme.icon} “${said}”` : s.open.length ? 'Bấm vào đồ vật để lục tìm hoặc mở khóa.' : theme.story}</p>
    </div>
    <aside className="esc-side">
      <section><h3>🎒 Túi đồ</h3>{s.items.length ? <>{bag}<div className="esc-notes">{notes.map(paper)}</div></> : <p className="esc-empty">Chưa có gì. Hãy lục những chỗ không có 🔒 trước.</p>}</section>
      {s.code && <section><h3>👥 Cả đội</h3>
        <ul className="esc-team">{s.names.map((n, i) => <li key={i} className={s.gone[i] ? 'gone' : ''}>{i === s.host && '👑 '}{name(i)} · {s.players[i].solved} khóa</li>)}</ul>
        <ol className="esc-log">{[...s.log].reverse().map(l => <li key={l.n}><b>{name(l.who)}</b> {news(l)}</li>)}</ol></section>}
      {exit}
    </aside>
    {paused && <Sheet title="Tạm dừng" close={() => togglePause(false)}>
      <p>Đồng hồ đã được tạm dừng. Ván chơi của bạn luôn được tự lưu.</p>
      <button type="button" className="primary" onClick={() => togglePause(false)}>▶ Tiếp tục</button>
    </Sheet>}
    {!paused && spot && <Sheet title={nameOf(s.theme, spot)} close={() => { pick(null); say('') }}>
      {said && <p className="esc-result" role="status">{said}</p>}
      {isOpen ? <>
        {place_ && <p>{place_.joke}</p>}
        {inside.length ? <><h3>Bạn có thêm</h3><div className="esc-found">
          {inside.map(i => i.kind === 'note' ? paper(i) : <p key={i.id} className="esc-item">{i.kind === 'piece' ? <>🧩 Mảnh mã cửa: {i.shape} = <b>{i.digit}</b></> : <>{i.icon} {i.name}</>}</p>)}</div></> : <p className="esc-empty">Không có gì ở đây cả.</p>}
        <button type="button" className="primary" onClick={() => { pick(null); say('') }}>Tìm tiếp</button>
      </> : !lock ? <p>Đang lục…</p> : <>
        <Puzzle key={spot} lock={lock} value={drafts[spot] || ''} set={v => { say(''); draft(d => ({ ...d, [spot]: v })) }} send={attempt} busy={busy} tools={tools} tool={place_?.tool}/>
        {hints.length > 0 && <ul className="esc-hints">{hints.map(h => <li key={h.text}>💡 {h.text}</li>)}</ul>}
        {spot === 'door' ? <><h3>Mảnh mã đã có {pieces.length}/{lock.parts}</h3>{pieces.length ? <div className="esc-pieces">{pieces.map(p => <span key={p.id}>{p.shape} = <b>{p.digit}</b></span>)}</div> : <p className="esc-empty">Các mảnh nằm trong những chỗ đang khóa.</p>}</> :
          lock.parts > 0 && <><h3>Giấy trong túi <small>khóa này cần {lock.parts} tờ</small></h3>
            {notes.some(n => !n.used) ? <div className="esc-notes">{notes.filter(n => !n.used).sort((a, b) => (b.to === spot) - (a.to === spot)).map(paper)}</div> : <p className="esc-empty">Chưa có tờ nào. Hãy lục thêm trong phòng.</p>}</>}
        <div className="esc-row">
          <button type="button" disabled={busy || !s.hintsLeft} onClick={() => move({ type: 'hint', spot })}>💡 Gợi ý (còn {s.hintsLeft})</button>
          {s.code && <button type="button" disabled={busy} onClick={() => move({ type: 'ping', spot })}>📣 Gọi cả đội</button>}
        </div>
      </>}
    </Sheet>}
  </main>
}

// Bảng nổi cho từng đồ vật. Là <dialog> để phím Esc và trình đọc màn hình dùng được.
function Sheet({ title, close, children }) {
  const box = useRef()
  useEffect(() => { box.current.showModal(); return () => box.current?.close() }, [])
  return <dialog ref={box} className="esc-sheet" aria-label={title} onCancel={e => { e.preventDefault(); close() }} onClick={e => { if (e.target === box.current) close() }}>
    <div><header><h2>{title}</h2><button type="button" aria-label="Đóng" onClick={close}>✕</button></header>{children}</div>
  </dialog>
}
