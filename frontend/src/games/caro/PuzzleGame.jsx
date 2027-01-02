import React, {useEffect,useState} from 'react'
import {Board} from './Table'
import SoundButton from '../../SoundButton'
import {Choices} from '../../StartScreen'
import {read,save} from '../../storage'
import {MOVES, answer, solve, threats, toGame, place} from './puzzle.mjs'
import {PUZZLES} from './puzzles.mjs'

const doneKey = player => JSON.stringify(['caro-puzzles',player.type,player.name])
export function readDone(player) {
  try { const list = JSON.parse(read(doneKey(player))); return Array.isArray(list) ? list : [] } catch { return [] }
}

export function PuzzleChoices({player,index,onIndex}) {
  const done = readDone(player)
  return <Choices title={`Chọn thế · đã giải ${done.length}/${PUZZLES.length}`} columns={6} value={index} onChange={onIndex}
    options={PUZZLES.map((_,i)=>[i,i+1,done.includes(i)?'✓':'·'])}/>
}

export default function Puzzle({index,onIndex,player,sound,playing}) {
  const [game,setGame] = useState(()=>toGame(PUZZLES[index]))
  const [left,setLeft] = useState(MOVES)
  const [note,setNote] = useState('')
  const [tip,setTip] = useState(-1)
  const [reply,setReply] = useState(-1) // Ô O sắp chặn.
  const won = game.done
  playing.current = left<MOVES && !won

  useEffect(()=>{
    if (reply<0) return
    const timer = setTimeout(()=>{ setGame(g=>place(g,reply) || g); setReply(-1) },500)
    return ()=>clearTimeout(timer)
  },[reply])

  function move(i) {
    const after = place(game,i)
    if (!after) return
    setTip(-1)
    if (after.done) {
      setGame(after)
      setNote('Giải được rồi!')
      const done = readDone(player)
      if (!done.includes(index)) save(doneKey(player),JSON.stringify([...done,index]))
      return
    }
    const next = answer(game.cells,i,left)
    if (!next) return setNote(threats(after.cells,'X').length ? 'Nước này ép được nhưng không kịp thắng trong '+MOVES+' nước. Thử nước khác.' : 'Nước này chưa tạo bốn quân nên O không phải chặn. Thử nước khác.')
    setGame(after)
    setLeft(left-1)
    setReply(next.reply)
    setNote('')
  }
  const again = () => { setGame(toGame(PUZZLES[index])); setLeft(MOVES); setReply(-1); setTip(-1); setNote('') }

  return <>
    <aside>
      <p className="turn" role="status">Thế {index+1} · {won ? 'Bạn thắng!' : `Còn ${left} nước`}</p>
      <p role="status">{note || 'Bạn cầm X. Mỗi nước tạo bốn quân để ép O chặn, thắng trong 3 nước.'}</p>
      <div className="row">
        <button disabled={won || reply>=0} onClick={()=>setTip(solve(game.cells,left))}>💡 Gợi ý</button>
        <button onClick={again}>↻ Làm lại</button>
        <button className="primary" onClick={()=>onIndex((index+1)%PUZZLES.length)}>Thế tiếp ▶</button>
        <SoundButton sound={sound}/>
      </div>
    </aside>
    <Board game={game} tip={tip} sound={sound} mark="X" disabled={won || reply>=0} onMove={move}/>
  </>
}
