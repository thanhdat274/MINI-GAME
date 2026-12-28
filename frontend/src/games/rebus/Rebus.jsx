import React, { useState } from 'react'
import SoundButton from '../../SoundButton'
import useSounds from '../memory/useSounds'
import { seatOf } from '../../rooms'
import Climb from './Climb'
import Blitz from './Blitz'
import Room, { inviteCode } from './Room'
import './rebus.css'

const modes = [['climb', '🧗', 'Vượt ải'], ['blitz', '⏱️', 'Tính giờ'], ['room', '👥', 'Phòng online']]

export default function Rebus({ player }) {
  const [mode, setMode] = useState(() => inviteCode() || seatOf('rebus') ? 'room' : 'climb')
  const sound = useSounds()
  const Mode = { climb: Climb, blitz: Blitz, room: Room }[mode]
  return <main className="rebus">
    <header><h1>Đuổi hình bắt chữ</h1><SoundButton sound={sound}/></header>
    <div className="rebus-chips rebus-modes" role="group" aria-label="Chế độ chơi">{modes.map(([id, icon, label]) =>
      <button key={id} aria-pressed={mode === id} onClick={() => setMode(id)}><i aria-hidden="true">{icon} </i>{label}</button>)}<a href="#/thu-thach/rebus"><i aria-hidden="true">📅 </i>Mỗi ngày</a></div>
    <Mode player={player} sound={sound}/>
  </main>
}
