import { goTo } from '../navigation.js'
import React, { useEffect, useRef, useState } from 'react'
import { GAMES } from '../progress.mjs'
import { ROOM_GAMES, enterRoom, quickRoom, seatOf, watchRoom } from '../rooms'
import { errorText, post } from '../site'
import GameIcon from './icons'
import './lounge.css'

// Sảnh ở trang chủ: tìm trận, vào bằng mã, phòng chờ và trận đang diễn ra.
export default function Lounge({ player }) {
  const [game, setGame] = useState('caro')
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
    let active = true, timer
    const load = async () => {
      if (!document.hidden) {
        try {
          const next = await post('lounge/rooms')
          if (active) { setData(next); setOffline('') }
        } catch (err) { if (active) setOffline(errorText(err)) }
      }
      if (active) timer = setTimeout(load, matchMedia('(max-width: 760px)').matches && !running.current ? 10000 : 5000)
    }
    load()
    return () => { active = false; clearTimeout(timer) }
  }, [])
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
  const enterCode = () => run(async () => {
    const found = await post('lounge/code', { code })
    if (found.game === 'party') goTo('/dem-hoi?phong=' + found.code)
    else await enterRoom(found.game, found.code)
  })
  const rooms = (data?.[tab] || []).filter(r => !only || r.game === only)
  const tabs = [['waiting', 'Phòng chờ'], ['playing', 'Đang diễn ra']]

  function action(room) {
    if (room.locked) return <span className="lounge-note">Phòng riêng</span>
    if (room.mine) return room.game === 'guess' || room.game === 'prism' || seatOf(room.game)?.code === room.code ? <button className="primary" disabled={busy} onClick={() => run(() => enterRoom(room.game, room.code))}>Về phòng</button> : <span className="lounge-note">Phòng của bạn</span>
    if (room.playing && !room.watch) return <span className="lounge-note">Đang đấu</span>
    if (room.membersOnly && player.type === 'guest') return <span className="lounge-note">Cần tài khoản</span>
    return room.playing ? <button disabled={busy} onClick={() => run(() => watchRoom(room.game, room.code))}>Xem</button>
      : <button className="primary" disabled={busy} onClick={() => run(() => enterRoom(room.game, room.code))}>Vào</button>
  }

  return <section className="lounge" aria-labelledby="lounge-title">
    <h2 id="lounge-title">Chơi cùng mọi người</h2>
    <div className="lounge-play">
      <div className="lounge-match">
        <div className="lounge-games" role="group" aria-label="Chọn trò để tìm trận">{ROOM_GAMES.map(id =>
          <button key={id} aria-pressed={game === id} onClick={() => setGame(id)}><GameIcon game={id}/>{GAMES[id].name}</button>)}</div>
        <label className="skill-limit"><input type="checkbox" checked={strict} onChange={e=>setStrict(e.target.checked)}/> Chỉ ghép khi chênh lệch không quá 60 RP</label>
        <div className="lounge-go">
          <p>Ưu tiên chủ phòng gần điểm mùa của bạn nhất. {strict?'Không có phòng phù hợp thì dừng tìm.':'Nếu không có phòng, hệ thống sẽ tìm nhanh như thường lệ.'}</p>
          <a className="lounge-link" href="/bang-xep-hang">Bảng xếp hạng</a>
          <button className="lounge-find" disabled={busy} onClick={() => run(match)}>{busy ? 'Đang vào…' : 'Tìm trận'}</button>
        </div>
      </div>
      <form className="lounge-code" onSubmit={e => { e.preventDefault(); enterCode() }}>
        <label htmlFor="lounge-code">Có mã phòng?</label>
        <input id="lounge-code" autoComplete="off" placeholder="6 ký tự hoặc 8 số" value={code} onChange={e => setCode(e.target.value.toUpperCase().replace(/[^0-9A-Z]/g, '').slice(0, 8))}/>
        <button disabled={busy || !/^(?:[0-9A-Z]{6}|\d{8})$/.test(code)}>Vào phòng</button>
        <small>Đoán từ dùng 8 số. Các trò khác và Đêm hội dùng 6 ký tự.</small>
      </form>
    </div>
    {error && <p role="alert">{error}</p>}
    <div className="lounge-rooms">
      <div className="lounge-bar">
        <div role="group" aria-label="Loại phòng">{tabs.map(([key, label]) => <button key={key} aria-pressed={tab === key} onClick={() => setTab(key)}>
          {label}{data && <b>{data[key].length}</b>}</button>)}</div>
        <select aria-label="Lọc theo trò" value={only} onChange={e => setOnly(e.target.value)}><option value="">Tất cả trò</option>
          {ROOM_GAMES.map(id => <option key={id} value={id}>{GAMES[id].name}</option>)}</select>
      </div>
      {rooms.length > 0 ? <ul>{rooms.map((room, i) => <li key={room.code ? room.game + room.code : 'kin' + i} className={room.locked ? 'locked' : ''}>
        <GameIcon game={room.game}/>
        <div><strong>{GAMES[room.game].name}</strong><small>{room.locked ? 'Cần mã để vào' : (room.hostTier ? room.hostTier.icon + ' ' : '') + room.host}</small></div>
        <span className="lounge-count">{room.count}/{room.capacity}{room.viewers > 0 && <small>{room.viewers} người xem</small>}</span>
        {action(room)}</li>)}</ul>
        : <p className="lounge-empty">{offline || (!data ? 'Đang tải…' : tab === 'waiting' ? 'Chưa có phòng nào đang chờ. Bấm “Tìm trận” để mở phòng đầu tiên.' : 'Chưa có trận nào đang diễn ra.')}</p>}
      {data && <p className="lounge-online"><i aria-hidden="true"/>{data.online} người đang online</p>}
    </div>
  </section>
}
