import React, { useState } from 'react'
import { read, save } from '../../storage'
import { cleanRules, defaults, levels, limits, seriesLengths, sizes, winsNeeded } from './rules.mjs'
import { Ship } from './sprites'
import Ranking from './Ranking'
import Profile from './Profile'
import Campaign from './Stages'

const limitName = limit => !limit ? 'Không giới hạn' : limit===60 ? '1 phút' : limit+' giây'
export const seriesName = series => series>1 ? 'Loạt '+series+' trận' : '1 trận'
export const describe = rules => [rules.mode==='skill' ? 'Kỹ năng' : 'Cổ điển',rules.events && 'Sự kiện trên biển',rules.series>1 && seriesName(rules.series),rules.size+'×'+rules.size,limitName(rules.limit),rules.again ? 'Trúng bắn tiếp' : 'Mỗi lượt một phát',
  rules.touch ? 'Tàu được chạm nhau' : 'Tàu không chạm nhau'].filter(Boolean).join(' · ')

function Toggle({label,value,onChange,disabled}) {
  return <label className="ship-row">{label}
    <input type="checkbox" role="switch" checked={value} disabled={disabled} onChange={e=>onChange(e.target.checked)}/>
  </label>
}

export function RuleFields({rules,onChange,disabled}) {
  const set = change => onChange({...rules,...change})
  return <fieldset disabled={disabled}>
    <label className="ship-row">Chế độ
      <select value={rules.mode || 'classic'} onChange={e=>set({mode:e.target.value,events:e.target.value==='skill'})}>
        <option value="classic">Cổ điển</option><option value="skill">Kỹ năng</option>
      </select>
    </label>
    {rules.mode==='skill' && <p>Bắn trúng để tích năng lượng, rồi dùng radar, khiên hoặc bom.</p>}
    {rules.mode==='skill' && <>
      <Toggle label="Sự kiện trên biển" value={!!rules.events} onChange={events=>set({events})}/>
      {rules.events && <p>Thùng tiếp tế cho 2 năng lượng, thủy lôi làm người bắn trúng mất lượt kế, bão đổi chỗ một tàu chưa trúng đạn của mỗi bên.</p>}
    </>}
    <label className="ship-row">Số trận
      <select value={rules.series || 1} onChange={e=>set({series:+e.target.value})}>
        {seriesLengths.map(n=><option key={n} value={n}>{seriesName(n)}</option>)}
      </select>
    </label>
    {rules.series>1 && <p>Ai thắng {winsNeeded(rules)} trận trước thì thắng cả loạt.</p>}
    <label className="ship-row">Kích thước bàn
      <select value={rules.size} onChange={e=>set({size:+e.target.value})}>
        {sizes.map(n=><option key={n} value={n}>{n}×{n}</option>)}
      </select>
    </label>
    <label className="ship-row">Thời gian mỗi lượt
      <select value={rules.limit} onChange={e=>set({limit:+e.target.value})}>
        {limits.map(n=><option key={n} value={n}>{limitName(n)}</option>)}
      </select>
    </label>
    <Toggle label="Trúng bắn tiếp" value={rules.again} onChange={again=>set({again})}/>
    <Toggle label="Tàu được chạm nhau" value={rules.touch} onChange={touch=>set({touch})}/>
  </fieldset>
}

export function BotLevels({busy,start}) {
  const [selected, choose] = useState('easy')
  return <div className="ship-bots"><h2>Đấu với máy</h2>
    <div className="ship-actions">{Object.entries(levels).map(([level,name])=>
      <button key={level} disabled={busy} aria-pressed={level===selected} onClick={()=>choose(level)}>{name}</button>)}</div>
    <button className="main" disabled={busy} onClick={()=>start(selected)}>▶ Bắt đầu chơi</button>
  </div>
}

function savedRules() {
  try { return cleanRules(JSON.parse(read('ship:rules'))) || defaults } catch { return defaults }
}

export default function Setup({player,busy,error,act}) {
  const [rules,setRules] = useState(savedRules)
  const [hidden,setHidden] = useState(false)
  const [members,setMembers] = useState(false)
  const [code,setCode] = useState('')
  const guest = player.type==='guest'
  const options = {rules,members,private:hidden}
  return <section className="ship-panel ship-setup" aria-labelledby="ship-title">
    <div className="ship-panel-title"><div><Ship kind={2}/></div><h1 id="ship-title">Bắn tàu</h1></div>
    <div className="ship-setup-grid">
      <div className="ship-setup-col">
        <div className="ship-rules-title"><h2>Luật</h2><span>Vẫn đổi được sau khi tạo phòng</span></div>
        <RuleFields rules={rules} onChange={next=>{setRules(next);save('ship:rules',JSON.stringify(next))}}/>
        <Toggle label="Phòng riêng tư" value={hidden} onChange={setHidden}/>
        <Toggle label="Chặn vãng lai" value={members} onChange={setMembers} disabled={guest}/>
        <p>{guest ? 'Đăng nhập ở góc trên để dùng Chặn vãng lai.' : 'Chặn vãng lai: chỉ người có tài khoản vào được.'}</p>
        <div className="ship-actions">
          <button disabled={busy} onClick={()=>act('quick',options)}>Chơi nhanh</button>
          <button disabled={busy} className="main" onClick={()=>act('create',options)}>Tạo phòng</button>
        </div>
        <p>Chơi nhanh tìm phòng cùng chế độ, ưu tiên phòng cùng luật.</p>
      </div>
      <div className="ship-setup-col">
        <Profile/>
        <Campaign busy={busy} start={stage=>act('campaign',{stage})}/>
        <BotLevels busy={busy} start={level=>act('computer',{...options,level})}/>
        <form onSubmit={e=>{e.preventDefault();act('join',{code})}}>
          <input aria-label="Mã phòng" inputMode="numeric" required pattern="[0-9]{6}" placeholder="Mã phòng 6 số" value={code}
            onChange={e=>setCode(e.target.value.replace(/\D/g,'').slice(0,6))}/>
          <button disabled={busy || code.length!==6}>Vào phòng</button>
        </form>
        <Ranking/>
      </div>
    </div>
    {error && <p role="alert">{error}</p>}
  </section>
}
