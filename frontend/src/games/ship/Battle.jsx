import React, { useEffect, useMemo, useRef, useState } from 'react'
import Board from './Board'
import Ranking from './Ranking'
import Profile from './Profile'
import SkillBar from './SkillBar'
import { afloat, gradeOf, grades, honour, matchStats, missionLabel } from './progress.mjs'
import { stages } from './campaign.mjs'
import { Stars } from './Stages'
import Replay from './Rewind'
import { sharePoster } from './poster'
import { rewind } from './replay.mjs'
import { fleets } from './rules.mjs'
import { Ship, kindOf, shipName } from './sprites'

const reasons = {
  sunk:['Toàn bộ tàu đối thủ đã chìm.','Toàn bộ tàu của bạn đã chìm.'],
  ammo:['Đối thủ đã hết đạn.','Bạn đã hết đạn.'],
  timeout:['Đối thủ hết giờ 3 lượt liên tiếp.','Bạn hết giờ 3 lượt liên tiếp.'],
  absent:['Đối thủ mất kết nối quá lâu.','Bạn mất kết nối quá lâu.'],
  left:['Đối thủ đã rời trận.','Bạn đã rời trận.']
}

// Ships still afloat, so players can work out what is left to find.
function Fleet({size,sunk,skin}) {
  const down = index => sunk.some(ship=>ship.index===index)
  const left = fleets[size].length-sunk.length
  return <ul className="ship-fleet" aria-label={'Còn '+left+'/'+fleets[size].length+' tàu'}>{fleets[size].map((length,index)=>
    <li key={index} className={down(index) ? 'down' : ''} style={{'--length':length}} title={shipName(index,size)}
      aria-label={shipName(index,size)+', '+length+' ô'+(down(index) ? ', đã chìm' : '')}>
      <Ship kind={kindOf(index,size)} skin={skin} look={down(index) ? 'wreck' : ''}/>
    </li>)}</ul>
}

function Report({room}) {
  const {size} = room.rules, total = fleets[size].length
  const sides = [room.foe,room.own].map(matchStats), left = [afloat(room.own,size),afloat(room.foe,size)]
  const titles = [0,1].map(i=>honour({stats:sides[i],won:room.won===(i===0),left:left[i],foeLeft:left[1-i],total,reason:room.reason}))
  const rows = [['Danh hiệu',titles],['Tỉ lệ trúng',sides.map(s=>s.accuracy+'%')],['Combo dài nhất',sides.map(s=>'×'+s.combo)],
    ['Số ô đã bắn',sides.map(s=>s.shots)],['Tàu đã hạ',sides.map(s=>s.sunk+'/'+total)]]
  return <table className="ship-stats">
    <thead><tr><td/><th scope="col">Bạn</th><th scope="col">{room.names[1-room.seat]}</th></tr></thead>
    <tbody>{rows.map(([label,values])=><tr key={label}><th scope="row">{label}</th>{values.map((v,i)=><td key={i}>{v}</td>)}</tr>)}</tbody>
  </table>
}

function Gain({gain,look}) {
  const lines = [gain.points>0 && '+'+gain.points+' điểm',...gain.missions.map(key=>'⭐ '+missionLabel(key)),
    gain.streak && '🔥 '+gain.streak.days+' ngày liên tiếp: +'+gain.streak.stars+' ⭐',
    gain.promoted && look && 'Lên cấp '+grades[gradeOf(look.points)].name+'!'].filter(Boolean)
  return !!lines.length && <ul className="ship-gain">{lines.map(line=><li key={line}>{line}</li>)}</ul>
}

export default function Battle({room,busy,offline,shell,impact,act}) {
  const {size} = room.rules, done = room.phase==='done', skill = room.rules.mode==='skill'
  const [tool,setTool] = useState(null)
  const skins = [room.seat,1-room.seat].map(seat=>room.looks?.[seat]?.skin)
  const locked = done || !room.mine || busy || offline
  useEffect(()=>{if (!room.mine || room.used) setTool(null)},[room.mine,room.used])
  const [step,setStep] = useState(null)
  const [saving,setSaving] = useState('')
  const [storm,setStorm] = useState(false)
  const storms = useRef(room.storms)
  const boards = useRef(null)
  useEffect(()=>{setStep(null);setSaving('')},[room.round])
  useEffect(()=>{
    const fresh = room.phase==='battle' && room.storms>storms.current
    storms.current = room.storms
    if (!fresh) return
    setStorm(true)
  },[room.storms])
  useEffect(()=>{
    if (!storm) return
    const timer = setTimeout(()=>setStorm(false),4000)
    return ()=>clearTimeout(timer)
  },[storm])
  const replaying = done && step!==null && !!room.history
  const past = useMemo(()=>replaying ? rewind(room,step) : null,[replaying,room,step])
  const shown = past?.room || room
  const aim = matchStats(shown.foe)
  const hit = replaying ? past.impact && {...past.impact,id:'replay'+step} : impact
  const {series=1} = room.rules, scored = series>1 && room.score[0]+room.score[1]>0
  const title = room.won===null ? scored ? 'Loạt kết thúc' : 'Trận bị hủy' : room.won ? 'Bạn thắng!' : 'Bạn thua!'
  const nextStage = room.campaign>0 && room.won && stages[room.campaign] ? room.campaign+1 : 0
  function replay() {
    setStep(0)
    boards.current.scrollIntoView({behavior:'smooth',block:'start'})
  }
  function savePoster() {
    setSaving('busy')
    sharePoster(room).then(()=>setSaving(''),()=>setSaving('failed'))
  }
  const waiting = room.again[0] && room.again.length===1
  const at = (own,event) => event?.own===own ? event : null
  const last = own => shell ? at(own,shell)?.cell ?? -1 : shown.last?.own===own ? shown.last.cell : -1
  return <>
    {done && <section className={'ship-result'+(room.won ? ' won' : '')} role="status">
      <h2>{title}</h2>
      {room.gain?.stars>0 && <Stars count={room.gain.stars}/>}
      {scored && <p className="ship-score"><b>{room.score[0]} – {room.score[1]}</b> {room.champion===null ? 'Loạt '+series+' trận, đấu tiếp nhé.' : room.champion ? 'Bạn thắng cả loạt!' : 'Đối thủ thắng cả loạt.'}</p>}
      <p>{reasons[room.reason][room.won===false ? 1 : 0]}{room.won===null ? ' Trận này không tính điểm.' :
        !room.ranked ? ' Trận giao hữu, không tính điểm vì hai bên dùng cùng hồ sơ.' : ''}</p>
      {room.gain && <Gain gain={room.gain} look={room.looks?.[room.seat]}/>}
      {room.won!==null && <Report room={room}/>}
      {room.history && <div className="ship-actions">
        <button onClick={replay}>Xem lại trận</button>
        <button disabled={saving==='busy'} onClick={savePoster}>Lưu ảnh kết quả</button>
      </div>}
      {saving==='failed' && <p role="alert">Không tạo được ảnh. Hãy thử lại.</p>}
      {nextStage>0 && <button className="main wide" disabled={busy} onClick={()=>act('campaign',{stage:nextStage})}>Màn {nextStage}: {stages[nextStage-1].name}</button>}
      <div className="ship-actions">
        <button onClick={()=>act('leave')} disabled={busy}>Rời phòng</button>
        <button className={nextStage ? '' : 'main'} disabled={busy || waiting || room.left} onClick={()=>act('again')}>
          {room.left ? 'Đối thủ đã rời' : waiting ? 'Chờ đối thủ đồng ý…' : room.again.length ? 'Đồng ý chơi tiếp' : series>1 ? room.champion===null ? 'Trận tiếp theo' : 'Loạt mới' : 'Chơi lại'}
        </button>
      </div>
      <Profile compact/>
      {!room.campaign && <Ranking mode={room.bot ? 'bot' : 'room'}/>}
    </section>}
    {skill && !done && <SkillBar room={room} tool={tool} setTool={setTool} disabled={locked} act={act}/>}
    {storm && <p className="ship-storm" role="status">⛈️ Bão! Mỗi bên có một tàu chưa trúng đạn bị đổi chỗ.</p>}
    {(!done || room.won!==null) && <div ref={boards} className="ship-boards">
      {replaying && <Replay room={room} step={step} setStep={setStep}/>}
      <figure className={!done && room.mine ? 'turn' : ''}>
        <figcaption>Vùng biển đối thủ{aim.shots > 0 && <small> · Trúng {aim.hits}/{aim.shots} ({aim.accuracy}%)</small>}</figcaption>
        {room.rules.fog && !done ? <p className="ship-fog">Sương mù: không báo tàu chìm</p> : <Fleet size={size} sunk={shown.foe.sunk} skin={skins[1]}/>}
        <Board size={size} label="Vùng biển đối thủ" report={shown.foe} ships={shown.foe.ships || []} last={last(false)} shell={at(false,shell)} impact={at(false,hit)}
          skin={skins[1]} tool={tool} disabled={locked}
          onShot={cell=>{setTool(null);act(tool ? 'skill' : 'shot',{cell,round:room.round,...(tool && {skill:tool})})}}/>
      </figure>
      <figure className={!done && !room.mine ? 'turn' : ''}>
        <figcaption>Hạm đội của bạn</figcaption>
        <Fleet size={size} sunk={shown.own.sunk} skin={skins[0]}/>
        <Board size={size} label="Hạm đội của bạn" report={shown.own} ships={shown.own.ships} last={last(true)}
          skin={skins[0]} shell={at(true,shell)} impact={at(true,hit)}/>
      </figure>
    </div>}
  </>
}
