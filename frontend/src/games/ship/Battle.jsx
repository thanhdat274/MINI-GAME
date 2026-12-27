import React from 'react'
import Board from './Board'
import Ranking from './Ranking'
import { fleets } from './rules.mjs'
import { Ship, kindOf, shipName } from './sprites'

const reasons = {
  sunk:['Toàn bộ tàu đối thủ đã chìm.','Toàn bộ tàu của bạn đã chìm.'],
  timeout:['Đối thủ hết giờ 3 lượt liên tiếp.','Bạn hết giờ 3 lượt liên tiếp.'],
  absent:['Đối thủ mất kết nối quá lâu.','Bạn mất kết nối quá lâu.'],
  left:['Đối thủ đã rời trận.','Bạn đã rời trận.']
}

// Ships still afloat, so players can work out what is left to find.
function Fleet({size,sunk}) {
  const down = index => sunk.some(ship=>ship.index===index)
  const left = fleets[size].length-sunk.length
  return <ul className="ship-fleet" aria-label={'Còn '+left+'/'+fleets[size].length+' tàu'}>{fleets[size].map((length,index)=>
    <li key={index} className={down(index) ? 'down' : ''} style={{'--length':length}} title={shipName(index,size)}
      aria-label={shipName(index,size)+', '+length+' ô'+(down(index) ? ', đã chìm' : '')}>
      <Ship kind={kindOf(index,size)} look={down(index) ? 'wreck' : ''}/>
    </li>)}</ul>
}

export default function Battle({room,busy,offline,shell,impact,act}) {
  const {size} = room.rules, done = room.phase==='done'
  const waiting = room.again[0] && room.again.length===1
  const at = (own,event) => event?.own===own ? event : null
  const last = own => shell ? at(own,shell)?.cell ?? -1 : room.last?.own===own ? room.last.cell : -1
  return <>
    {done && <section className={'ship-result'+(room.won ? ' won' : '')} role="status">
      <h2>{room.won===null ? 'Trận bị hủy' : room.won ? 'Bạn thắng!' : 'Bạn thua!'}</h2>
      <p>{reasons[room.reason][room.won===false ? 1 : 0]}{room.won===null ? ' Không tính điểm.' :
        !room.ranked ? ' Trận giao hữu, không tính điểm vì hai bên dùng cùng hồ sơ.' : ''}</p>
      <div className="ship-actions">
        <button onClick={()=>act('leave')} disabled={busy}>Rời phòng</button>
        <button className="main" disabled={busy || waiting || room.left} onClick={()=>act('again')}>
          {room.left ? 'Đối thủ đã rời' : waiting ? 'Chờ đối thủ đồng ý…' : room.again.length ? 'Đồng ý chơi lại' : 'Chơi lại'}
        </button>
      </div>
      <Ranking mode={room.bot ? 'bot' : 'room'}/>
    </section>}
    {(!done || room.won!==null) && <div className="ship-boards">
      <figure className={!done && room.mine ? 'turn' : ''}>
        <figcaption>Vùng biển đối thủ</figcaption>
        <Fleet size={size} sunk={room.foe.sunk}/>
        <Board size={size} label="Vùng biển đối thủ" report={room.foe} ships={room.foe.ships || []} last={last(false)} shell={at(false,shell)} impact={at(false,impact)}
          disabled={done || !room.mine || busy || offline} onShot={cell=>act('shot',{cell,round:room.round})}/>
      </figure>
      <figure className={!done && !room.mine ? 'turn' : ''}>
        <figcaption>Hạm đội của bạn</figcaption>
        <Fleet size={size} sunk={room.own.sunk}/>
        <Board size={size} label="Hạm đội của bạn" report={room.own} ships={room.own.ships} last={last(true)}
          shell={at(true,shell)} impact={at(true,impact)}/>
      </figure>
    </div>}
  </>
}
