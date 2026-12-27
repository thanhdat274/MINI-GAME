import React, {useEffect,useRef} from 'react'
import { width } from './rules.mjs'
import BackToLibrary from '../../BackToLibrary'
import SoundButton from '../../SoundButton'

export function Players({game,names,mark}) {
  return <div className="players">{['X','O'].map((piece,i)=>
    <div key={piece} className={!game.done && game.turn === piece ? 'current' : ''}>
      <b className={'piece '+piece}>{piece}</b>
      <strong>{names[i]}{mark === piece && ' (Bạn)'}</strong>
      <em>{game.cells.filter(c=>c===piece).length}</em>
    </div>)}</div>
}

export function Board({game,onMove,disabled,sound,mark}) {
  const previous = useRef(game)
  useEffect(() => () => sound.stop(), [])
  useEffect(() => {
    const before = previous.current
    previous.current = game
    if (game.last < 0) {
      if (before.last >= 0) sound.stop()
      return
    }
    // Ignore undo, reconnect and unchanged room snapshots.
    if (before.cells[game.last]) return
    const piece = game.cells[game.last]
    sound.play(piece)
    if (game.done) {
      const outcome = !game.line.length ? 'draw' : mark && mark !== piece ? 'loss' : 'victory'
      sound.play(outcome, 0.52)
    }
  }, [game,mark,sound])
  return <div className="caro-frame">
    <div className="caro-board" role="group" aria-label="Bàn cờ caro" style={{'--side':width}}>
      {game.cells.map((piece,i)=><button key={i}
        disabled={Boolean(piece) || game.done || disabled}
        aria-label={'Hàng '+(Math.floor(i/width)+1)+', cột '+(i%width+1)+(piece?', '+piece:'')}
        className={'piece '+piece+(game.last===i?' latest':'')+(game.line.includes(i)?' winning':'')}
        onClick={()=>onMove(i)}>
        {piece ? <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" aria-hidden="true">
          {piece==='X' ? <><path pathLength="1" d="M7 7L25 25"/><path pathLength="1" d="M25 7L7 25"/></> :
            <circle pathLength="1" cx="16" cy="16" r="10"/>}
        </svg> : [48,56,112,168,176].includes(i) && <i/>}
      </button>)}
    </div>
  </div>
}

export function Result({game,title,mode,children,error,sound}) {
  const dialog = useRef(null)
  useEffect(()=>{
    const timer = setTimeout(()=>dialog.current?.showModal(),720)
    return ()=>clearTimeout(timer)
  },[])
  const winner = game.cells[game.last]
  return <dialog className="caro-result" ref={dialog} aria-labelledby="caro-end">
    <SoundButton sound={sound}/>
    <button aria-label="Đóng kết quả" className="close-result" onClick={()=>dialog.current.close()}>×</button>
    <div className="award" aria-hidden="true">{!game.line.length ? '🤝' : title==='Bạn thua!' ? '💪' : '🏆'}</div>
    <small>{mode}</small>
    <h2 id="caro-end">{title}</h2>
    <dl>
      <div><dt>Quân thắng</dt><dd className={game.line.length ? winner : ''}>{game.line.length ? winner : '—'}</dd></div>
      <div><dt>Số nước đi</dt><dd>{game.cells.filter(Boolean).length}</dd></div>
    </dl>
    {error && <p role="alert">{error}</p>}
    {children}
    <BackToLibrary/>
  </dialog>
}
