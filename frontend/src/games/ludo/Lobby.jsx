import React, { useEffect, useState } from 'react'
import Invite from '../ship/Invite'
import { COLORS } from './board.mjs'
import { DEFAULT_ROOM, LIMITS } from './online.mjs'
import { errorText, ludoRequest } from './api'
import { Choice, Rules } from './Setup'
import { Grade } from './Ranking'
import { later } from '../../later'

const rulesText = ({ pawns, strictHome, fullRank, special, quick }) => (quick ? ['⚡ ván nhanh', special && 'ô đặc biệt'] : [
  `${pawns} ngựa`, strictHome && 'xếp chuồng', fullRank && 'đủ thứ hạng', special && 'ô đặc biệt'
]).filter(Boolean).join(' · ')

// Choosing a room: quick play, a new room, a code or the public list
export function Entry({ act, busy, invite = '', options }) {
  const [code, setCode] = useState(invite)
  const [rooms, setRooms] = useState(null)
  const [error, setError] = useState('')
  const settings = { ...DEFAULT_ROOM, options }

  useEffect(() => {
    let current = true
    let timer
    const load = async () => {
      try {
        const data = await ludoRequest('list', {})
        if (current) { setRooms(data); setError('') }
      } catch (err) { if (current) setError(errorText(err)) }
      if (current) timer = later(load, 5000)
    }
    load()
    return () => { current = false; timer?.() }
  }, [])

  const valid = /^\d{6}$/.test(code)
  return (
    <>
      <button type="button" className="ludo-start-btn" disabled={busy} onClick={() => act('quick', { settings })}>⚡ Chơi nhanh</button>
      <button type="button" className="ludo-start-btn online" disabled={busy} onClick={() => act('create', { settings })}>➕ Tạo phòng mời bạn</button>
      <form className="ludo-join" onSubmit={e => { e.preventDefault(); if (valid) act('join', { code }) }}>
        <input
          aria-label="Mã phòng 6 số" placeholder="Mã phòng 6 số" inputMode="numeric" autoComplete="off" maxLength={6}
          value={code} onChange={e => setCode(e.target.value.replace(/\D/g, ''))}
        />
        <button className="ludo-switch-btn" disabled={busy || !valid}>Vào</button>
        <button type="button" className="ludo-reset-btn" disabled={busy || !valid} onClick={() => act('watch', { code })}>Xem</button>
      </form>
      <h3>Phòng công khai</h3>
      {error ? <p role="alert">{error}</p>
        : !rooms ? <p>Đang tải…</p>
        : !rooms.length ? <p>Chưa có phòng nào. Bấm “Chơi nhanh” để mở phòng đầu tiên.</p>
        : (
          <ul className="ludo-rooms">
            {rooms.map(room => (
              <li key={room.code}>
                <span>
                  <strong>{room.membersOnly && '🔒 '}{room.name}</strong>
                  <small>{room.playing ? 'Đang chơi' : `${room.count}/${room.capacity} người`} · {rulesText(room.options)}</small>
                </span>
                {!room.playing && room.count < room.capacity && (
                  <button type="button" className="ludo-switch-btn" disabled={busy} onClick={() => act('join', { code: room.code })}>Vào</button>
                )}
                <button type="button" className="ludo-reset-btn" disabled={busy} onClick={() => act('watch', { code: room.code })}>Xem</button>
              </li>
            ))}
          </ul>
        )}
    </>
  )
}

export function Lobby({ room, act, busy }) {
  const { slots, settings, seat, host } = room
  const mine = seat >= 0
  const isHost = mine && host === seat
  const set = change => act('settings', { settings: { ...settings, ...change } })
  const free = settings.capacity - slots.length
  const locked = !isHost || busy
  const people = slots.filter(p => !p.bot).length

  return (
    <>
      <Invite code={room.code} path="ca-ngua" />
      <h3>Người chơi ({slots.length}/{settings.capacity})</h3>
      <div className="ludo-players-setup">
        {slots.map((slot, i) => (
          <div key={slot.color} className="ludo-slot">
            <span className="ludo-dot" style={{ background: COLORS[slot.color].hex }} />
            <strong className="ludo-score-name">
              {slot.bot ? '🤖 ' : <><Grade points={slot.points} /> </>}{slot.name}{i === seat && ' (bạn)'}{i === host && ' 👑'}
            </strong>
            {isHost && i !== seat && (
              <button type="button" className="ludo-chip" disabled={busy} aria-label={`Mời ${slot.name} ra`} onClick={() => act('kick', { color: slot.color })}>✕</button>
            )}
          </div>
        ))}
        {free > 0 && (
          <div className="ludo-slot empty">
            <span className="ludo-score-name">Còn {free} ghế trống</span>
            {isHost && <button type="button" className="ludo-chip" disabled={busy} onClick={() => act('addBot')}>🤖 Thêm máy</button>}
            {!mine && <button type="button" className="ludo-chip" disabled={busy} onClick={() => act('sit')}>Ngồi vào</button>}
          </div>
        )}
      </div>
      {mine && (
        <div className="ludo-colors" role="group" aria-label="Chọn màu ngựa">
          <strong>Màu ngựa của bạn</strong>
          {COLORS.map((color, i) => (
            <button
              key={color.id} type="button" style={{ background: color.hex }} aria-label={color.name} title={color.name}
              aria-pressed={slots[seat].color === i}
              disabled={busy || slots.some((p, j) => j !== seat && !p.bot && p.color === i)}
              onClick={() => act('color', { color: i })}
            />
          ))}
        </div>
      )}

      <h3>Luật phòng{!isHost && ' (chủ phòng chọn)'}</h3>
      <Choice label="Số ghế" value={settings.capacity} disabled={locked} onChange={capacity => set({ capacity })} options={[2, 3, 4].map(n => [n, n])} />
      <Choice label="Thời gian mỗi lượt" value={settings.limit} disabled={locked} onChange={limit => set({ limit })} options={LIMITS.map(n => [n, `${n} giây`])} />
      <Rules options={settings.options} setOptions={options => set({ options })} bots={slots.some(p => p.bot)} disabled={locked} />
      <Choice label="Ai thấy phòng" value={settings.privateRoom} disabled={locked} onChange={privateRoom => set({ privateRoom })} options={[[true, 'Chỉ người có mã'], [false, 'Công khai']]} />
      <Choice label="Ai được vào" value={settings.membersOnly} disabled={locked} onChange={membersOnly => set({ membersOnly })} options={[[false, 'Mọi người'], [true, 'Có tài khoản']]} />

      {isHost ? (
        <button type="button" className="ludo-start-btn" disabled={busy || slots.length < 2} onClick={() => act('start')}>
          {slots.length < 2 ? 'Mời bạn hoặc thêm máy để bắt đầu' : `Bắt đầu (${people} người${slots.length > people ? `, ${slots.length - people} máy` : ''})`}
        </button>
      ) : <p role="status">Đang chờ chủ phòng bắt đầu…</p>}
    </>
  )
}
