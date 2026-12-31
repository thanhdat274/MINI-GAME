import React, {useEffect,useMemo,useRef,useState} from 'react'
import { sideOf, forbiddenCells } from './rules.mjs'
import BackToLibrary from '../../BackToLibrary'
import SoundButton from '../../SoundButton'
import {read,save} from '../../storage'

const STARS = {
  12: [],
  15: [48, 56, 112, 168, 176],
  19: [60, 66, 72, 174, 180, 186, 288, 294, 300]
}

export function Players({game,names,mark}) {
  return <div className="players">{['X','O'].map((piece,i)=>
    <div key={piece} className={!game.done && game.turn === piece ? 'current' : ''}>
      <b className={'piece '+piece}>{piece}</b>
      <strong>{names[i]}{mark === piece && ' (Bạn)'}</strong>
      <em>{game.cells.filter(c=>c===piece).length}</em>
    </div>)}</div>
}

export function Board({game,onMove,disabled,sound,mark,tip=-1}) {
  const side = sideOf(game)
  const stars = STARS[side] || []
  const banned = useMemo(()=>new Set(forbiddenCells(game)),[game]) // Ô cấm của X theo luật Renju.
  const previous = useRef(game)
  // Trên điện thoại ô nhỏ hơn đầu ngón tay: chạm lần đầu để ngắm, lần hai mới đặt quân.
  const [touch] = useState(()=>matchMedia('(pointer:coarse)').matches)
  const [careful,setCareful] = useState(()=>read('caro:careful') !== 'false')
  const [aim,setAim] = useState(-1)
  const aiming = touch && careful
  const target = aiming && !disabled && !game.done && !game.cells[aim] && !banned.has(aim) ? aim : -1
  function choose(i) {
    if (aiming && i !== target) return setAim(i)
    setAim(-1)
    onMove(i)
  }
  useEffect(()=>setAim(-1),[game.last])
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
    <div className="caro-board" role="group" aria-label="Bàn cờ caro" style={{'--side':side}}>
      {game.cells.map((piece,i)=><button key={i}
        disabled={Boolean(piece) || banned.has(i) || game.done || disabled}
        aria-label={'Hàng '+(Math.floor(i/side)+1)+', cột '+(i%side+1)+(piece ? ', '+piece : banned.has(i) ? ', ô cấm' : '')}
        className={'piece '+(piece || (target===i ? game.turn+' aim' : target>=0 && (i%side===target%side || Math.floor(i/side)===Math.floor(target/side)) ? 'aim-line' : ''))+(game.last===i?' latest':'')+(tip===i?' tip':'')+(banned.has(i)?' banned':'')+(game.line.includes(i)?' winning':'')}
        onClick={()=>choose(i)}>
        {piece || target===i ? <svg viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" aria-hidden="true">
          {(piece || game.turn)==='X' ? <><path pathLength="1" d="M7 7L25 25"/><path pathLength="1" d="M25 7L7 25"/></> :
            <circle pathLength="1" cx="16" cy="16" r="10"/>}
        </svg> : stars.includes(i) && <i/>}
      </button>)}
    </div>
    {touch && <div className="caro-aim">
      {careful && <button className="primary" disabled={target<0} onClick={()=>choose(target)}>{target<0 ? 'Chạm một ô để ngắm' : 'Đặt quân ở đây'}</button>}
      <label><input type="checkbox" checked={careful} onChange={e=>{
        setCareful(e.target.checked); save('caro:careful',e.target.checked); setAim(-1)
      }}/> Ngắm trước khi đặt</label>
    </div>}
  </div>
}

export function Result({game,title,mode,children,error,sound,winner=game.line.length ? game.cells[game.last] : ''}) {
  const dialog = useRef(null)
  useEffect(()=>{
    const timer = setTimeout(()=>dialog.current?.showModal(),720)
    return ()=>clearTimeout(timer)
  },[])
  return <dialog className="caro-result" ref={dialog} aria-labelledby="caro-end">
    <SoundButton sound={sound}/>
    <button aria-label="Đóng kết quả" className="close-result" onClick={()=>dialog.current.close()}>×</button>
    <div className="award" aria-hidden="true">{!winner ? '🤝' : title==='Bạn thua!' ? '💪' : '🏆'}</div>
    <small>{mode}</small>
    <h2 id="caro-end">{title}</h2>
    <dl>
      <div><dt>Quân thắng</dt><dd className={winner}>{winner || '—'}</dd></div>
      <div><dt>Số nước đi</dt><dd>{game.cells.filter(Boolean).length}</dd></div>
    </dl>
    {error && <p role="alert">{error}</p>}
    {children}
    <BackToLibrary/>
  </dialog>
}
