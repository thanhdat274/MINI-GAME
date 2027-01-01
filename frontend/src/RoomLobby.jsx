import React from 'react'
import ModeButton from './ModeButton'

// Sảnh và lối vào phòng dùng chung cho các game nhận người chơi bằng cookie khách, không cần khóa ghế.
export function FindRoom({ code, type, busy, request, back, children }) {
  return <section className="room-find">
    {children}
    <button className="primary" disabled={busy} onClick={() => request('quick')}>{busy ? 'Đang vào…' : 'Tìm trận nhanh'}</button>
    <button disabled={busy} onClick={() => request('create')}>Tạo phòng riêng</button>
    <form onSubmit={event => { event.preventDefault(); request('join') }}>
      <input aria-label="Mã phòng" placeholder="Mã phòng 6 số" inputMode="numeric" maxLength={6} value={code}
        onChange={event => type(event.target.value.replace(/\D/g, ''))}/>
      <button disabled={busy || code.length !== 6}>Vào phòng</button>
    </form>
    <ModeButton disabled={busy} onClick={back}>⚙ Đổi chế độ</ModeButton>
  </section>
}

export const Entering = () => <main className="room-entering"><p role="status">Đang vào phòng…</p></main>
