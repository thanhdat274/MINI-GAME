import { goTo } from '../navigation.js'
import { pollVisible } from '../later.js'
import React, { useEffect, useRef, useState } from 'react'
import { GAMES } from '../progress.mjs'
import { ROOM_GAMES, enterRoom, quickRoom, seatOf, watchRoom } from '../rooms'
import { errorText, post } from '../site'
import GameIcon from './icons'
import GameSelect from '../ui/GameSelect'
import './lounge.css'

function invitation(text) {
  const raw=text.trim()
  if (/^(?:[0-9a-z]{6}|\d{8})$/i.test(raw)) return {code:raw.toUpperCase()}
  try {
    const url=new URL(raw,location.origin)
    if (!['http:','https:'].includes(url.protocol)) return
    const path=url.pathname.slice(1).replace(/-[23]d$/,'')
    const game=path==='dem-hoi'?'party':ROOM_GAMES.find(id=>GAMES[id].path===path)
    const code=(url.searchParams.get('phong')||url.searchParams.get('room')||'').toUpperCase()
    if (game && /^(?:[0-9A-Z]{6}|\d{8})$/.test(code)) return {game,code,id:game==='typhu'?url.searchParams.get('id'):null}
  } catch { return }
}

// Sảnh ở trang chủ: tìm trận, vào bằng mã, phòng chờ và trận đang diễn ra.
export default function Lounge({ player }) {
  const [game, setGame] = useState('caro')
  const [query, setQuery] = useState('')
  const [expanded, setExpanded] = useState(false)
  const [code, setCode] = useState('')
  const [data, setData] = useState(null)
  const [tab, setTab] = useState('waiting')
  const [only, setOnly] = useState('')
  const [strict,setStrict]=useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [offline, setOffline] = useState('')
  const running = useRef(false)
  useEffect(() => {
    setData(null)
    return pollVisible(()=>post('lounge/rooms'),next=>{setData(next);setOffline('')},
      matchMedia('(max-width: 760px)').matches ? 10000 : 5000,err=>setOffline(errorText(err)))
  }, [player.type,player.name])
  async function run(task) {
    if (running.current) return
    running.current = true
    setBusy(true)
    setError('')
    try { await task() } catch (err) { setError(errorText(err)) } finally { running.current = false; setBusy(false) }
  }
  async function match(){
    const {code,rp}=await post('lounge/match',{game,strict})
    if(code) return enterRoom(game,code)
    if(strict){
      setError('Chưa có phòng phù hợp với '+rp+' RP. Thử lại sau hoặc bỏ giới hạn để tìm rộng hơn.')
      return
    }
    return quickRoom(game)
  }
  const invite=invitation(code)
  const enterCode = () => invite && run(async () => {
    const found = await post('lounge/code', {game:invite.game,code:invite.code})
    if (found.game === 'party') goTo('/dem-hoi?phong=' + found.code)
    else await enterRoom(found.game, found.code, false, invite.id)
  })
  const rooms = (data?.[tab] || []).filter(r => !only || r.game === only)
  const tabs = [['waiting', 'Phòng chờ'], ['playing', 'Đang diễn ra']]

  function action(room) {
    if (room.locked) return <span className="lounge-note">Phòng riêng</span>
    if (room.mine) return room.game === 'guess' || room.game === 'prism' || seatOf(room.game)?.code === room.code ? <button className="primary" disabled={busy} onClick={() => run(() => enterRoom(room.game, room.code))}>Về phòng</button> : <span className="lounge-note">Phòng của bạn</span>
    if (room.playing && !room.watch) return <span className="lounge-note">Đang đấu</span>
    return room.playing ? <button disabled={busy} onClick={() => run(() => watchRoom(room.game, room.code))}>Xem</button>
      : <button className="primary" disabled={busy} onClick={() => run(() => enterRoom(room.game, room.code))}>Vào</button>
  }

  return <section className="lounge" aria-labelledby="lounge-title">
    <h2 id="lounge-title">Chơi cùng mọi người</h2>
    <div className="lounge-play">
      <div className="lounge-match">
        <div className="lounge-picker-head">
          <input type="search" aria-label="Tìm nhanh trò online" placeholder="Tìm nhanh trò online…" value={query} onChange={e => setQuery(e.target.value)}/>
          {!query.trim() && <button type="button" className="lounge-expand" onClick={() => setExpanded(v => !v)}>
            {expanded ? 'Thu gọn ▴' : 'Xem tất cả (' + ROOM_GAMES.length + ') ▾'}
          </button>}
        </div>
        <div className={'lounge-games' + (expanded || query.trim() ? ' is-expanded' : '')} role="group" aria-label="Chọn trò để tìm trận">
          {ROOM_GAMES.filter(id => !query.trim() || GAMES[id].name.toLowerCase().includes(query.trim().toLowerCase())).map(id =>
            <button key={id} aria-pressed={game === id} onClick={() => setGame(id)}><GameIcon game={id}/>{GAMES[id].name}</button>)}
        </div>
        <label className="skill-limit"><input type="checkbox" checked={strict} onChange={e=>setStrict(e.target.checked)}/> Chỉ ghép khi chênh lệch không quá 60 RP</label>
        <div className="lounge-go">
          <p>Ưu tiên chủ phòng gần điểm mùa của bạn nhất. {strict?'Không có phòng phù hợp thì dừng tìm.':'Nếu không có phòng, hệ thống sẽ tìm nhanh như thường lệ.'}</p>
          <a className="lounge-link" href="/bang-xep-hang">Bảng xếp hạng</a>
          <button className="lounge-find" disabled={busy} onClick={() => run(match)}>{busy ? 'Đang vào…' : 'Tìm trận'}</button>
        </div>
      </div>
      <form className="lounge-code" onSubmit={e => { e.preventDefault(); enterCode() }}>
        <label htmlFor="lounge-code">Có mã phòng?</label>
        <input id="lounge-code" autoComplete="off" maxLength={1024} placeholder="Mã hoặc link mời" value={code} onChange={e => {setCode(e.target.value);setError('')}}/>
        <button disabled={busy || !invite}>Vào phòng</button>
        <small>{invite?.game ? (GAMES[invite.game]?.name || 'Đêm hội')+' · '+invite.code : 'Dán link mời hoặc nhập mã 6 ký tự. Đoán từ dùng 8 số.'}</small>
      </form>
    </div>
    {error && <p role="alert">{error}</p>}
    <div className="lounge-rooms">
      {data && <div className="lounge-now">
        <p className="lounge-online"><i aria-hidden="true"/>{data.online} người đang online · {data.waiting.length} phòng chờ · {data.playing.length} trận đang đấu</p>
        {Object.keys(data.places || {}).length > 0 && <p className="lounge-places">Đang ở: {Object.entries(data.places).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([id, n]) => <a key={id} href={GAMES[id].path}>{GAMES[id].name} <b>{n}</b></a>)}</p>}
      </div>}
      <div className="lounge-bar">
        <div role="group" aria-label="Loại phòng">{tabs.map(([key, label]) => <button key={key} aria-pressed={tab === key} onClick={() => setTab(key)}>
          {label}{data && <b>{data[key].length}</b>}</button>)}</div>
        <GameSelect
          ariaLabel="Lọc theo trò"
          value={only}
          options={[['', 'Tất cả trò'], ...ROOM_GAMES.map(id => [id, GAMES[id].name])]}
          onChange={setOnly}
        />
      </div>
      {offline && rooms.length>0 && <p role="status">Đang kết nối lại. Danh sách phòng có thể đã thay đổi.</p>}
      {rooms.length > 0 ? <ul>{rooms.map((room, i) => <li key={room.code ? room.game + room.code : 'kin' + i} className={room.locked ? 'locked' : ''}>
        <GameIcon game={room.game}/>
        <div><strong>{GAMES[room.game].name}</strong><small>{room.locked ? 'Cần mã để vào' : (room.hostTier ? room.hostTier.icon + ' ' : '') + room.host}</small></div>
        <span className="lounge-count">{room.count}/{room.capacity}{room.viewers > 0 && <small>{room.viewers} người xem</small>}</span>
        {action(room)}</li>)}</ul>
        : <p className="lounge-empty">{offline || (!data ? 'Đang tải…' : tab === 'waiting' ? 'Chưa có phòng nào đang chờ. Bấm “Tìm trận” để mở phòng đầu tiên.' : 'Chưa có trận nào đang diễn ra.')}</p>}
    </div>
  </section>
}
