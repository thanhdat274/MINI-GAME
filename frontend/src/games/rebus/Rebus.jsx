import { goTo } from '../../navigation.js'
import ModeButton from '../../ModeButton'
import { askUser } from '../../ask'
import React, { useRef, useState } from 'react'
import { read } from '../../storage'
import SoundButton from '../../SoundButton'
import StartScreen, { Choices } from '../../StartScreen'
import useSounds from '../memory/useSounds'
import { seatOf } from '../../rooms'
import Climb, { doneKeyOf } from './Climb'
import Blitz, { blitzKeyOf } from './Blitz'
import Room, { inviteCode } from './Room'
import { BLITZ, cleanProgress, levels, packOf } from './rules.mjs'
import './rebus.css'

const modes = [['climb', '🧗 Vượt ải'], ['blitz', '⏱️ Tính giờ'], ['room', '👥 Phòng online'], ['daily', '📅 Mỗi ngày']]

export default function Rebus({ player }) {
  const [mode, setMode] = useState(() => inviteCode() || seatOf('rebus') ? 'room' : 'climb')
  // Có link mời hoặc đang giữ ghế thì vào thẳng phòng.
  const [started, setStarted] = useState(mode === 'room')
  const [level, setLevel] = useState(null)
  const playing = useRef(false) // Lượt tính giờ đang dở thì hỏi trước khi bỏ.
  const sound = useSounds('rebus')

  function enter() {
    if (mode === 'daily') goTo('/thu-thach/rebus')
    else setStarted(true)
  }
  async function leave() {
    const question = mode === 'room'
      ? seatOf('rebus') && 'Bạn vẫn giữ chỗ trong phòng và đối thủ sẽ phải chờ. Ra ngoài chọn chế độ khác?'
      : playing.current && 'Bỏ lượt đang chơi để chọn chế độ khác?'
    if (question && !await askUser(question)) return
    playing.current = false
    setLevel(null)
    setStarted(false)
    window.scrollTo(0, 0)
  }

  const done = started ? {} : cleanProgress(read(doneKeyOf(player)))
  const solved = id => packOf(id).filter(p => p.id in done).length
  // Chưa chọn thì lấy bậc đầu tiên còn câu chưa giải.
  const chosen = level || (levels.find(l => solved(l.id) < packOf(l.id).length) || levels[0]).id

  if (!started) return <StartScreen path="duoi-hinh-bat-chu" start={() => { setLevel(chosen); enter() }}
    label={{ room: '🌐 Vào sảnh online', daily: '📅 Xem câu hôm nay' }[mode]}>
    <Choices title="Chế độ chơi" options={modes} value={mode} onChange={setMode} columns={2}/>
    {mode === 'climb' && <Choices title="Bậc" value={chosen} onChange={setLevel}
      options={levels.map(l => [l.id, l.name, solved(l.id) + '/' + packOf(l.id).length + ' câu'])}/>}
    {mode === 'blitz' && <p className="entry-note">Bạn có {BLITZ.seconds} giây. Mỗi câu đúng cộng {BLITZ.right} giây, bỏ qua mất {BLITZ.skip} giây. Đúng
      liên tiếp được thêm điểm. Kỷ lục: <b>{Number(read(blitzKeyOf(player))) || 0} điểm</b></p>}
  </StartScreen>

  return <main className="rebus">
    <header><h1>Đuổi hình bắt chữ</h1><SoundButton sound={sound}/></header>
    <ModeButton onClick={leave}>⚙ Đổi chế độ · {modes.find(([id]) => id === mode)[1]}{mode === 'climb' && ' · ' + levels.find(l => l.id === level).name}</ModeButton>
    {mode === 'climb' ? <Climb player={player} sound={sound} level={level}/> :
      mode === 'blitz' ? <Blitz player={player} sound={sound} playing={playing}/> : <Room player={player} sound={sound}/>}
  </main>
}
