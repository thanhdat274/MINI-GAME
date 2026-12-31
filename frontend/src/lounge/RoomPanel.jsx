import React from 'react'
import GameSelect from '../ui/GameSelect'
import './room.css'

const colors = ['#7444eb', '#0f766e', '#b4400e', '#1d4ed8', '#a21caf', '#3f6212', '#9f1239', '#374151']
const textOf = (value, options) => options === true ? value ? 'Có' : 'Không' : options?.find(o => o[0] === value)?.[1] ?? value

// Phòng chờ chung: ai tạo phòng, ai đang ngồi, còn mấy chỗ, và luật của phòng.
// people: tên, hoặc {name, tag, bot, off}. host, me: số ghế. size: sức chứa.
// rules: [nhãn, giá trị, lựa chọn, khóa]. Lựa chọn là [[giá trị, chữ]], hoặc true nếu chỉ bật tắt.
// change({khóa: giá trị}): chỉ truyền cho chủ phòng, khi đó mục có khóa sẽ đổi được.
export default function RoomPanel({ people, host = 0, me, size, rules = [], change, busy, note }) {
  const seats = people.map(p => typeof p === 'object' && p ? p : { name: p }), taken = seats.filter(p => p.name)
  const free = size ? Math.max(0, size - taken.length) : 0, boss = seats[host]?.name
  return <>
    <section className="room-box" aria-label="Người trong phòng">
      <h3>Phòng của {host === me ? 'bạn' : boss || 'bạn'}<b>{taken.length}{size ? '/' + size : ''}</b></h3>
      <ul className="room-seats">
        {seats.map((p, i) => p.name && <li key={i} className={i === me ? 'room-me' : undefined}>
          <i aria-hidden="true" style={{ background: colors[i % colors.length] }}>{p.bot ? '🤖' : [...p.name.trim()][0]?.toUpperCase()}</i>
          <span><b>{p.name}</b>{(i === host || i === me || p.tag || p.off) && <small>{[i === host && 'Chủ phòng', i === me && 'Bạn', p.tag, p.off && 'Mất kết nối'].filter(Boolean).join(' · ')}</small>}</span>
          {i === host && <em title="Chủ phòng" aria-hidden="true">🔑</em>}
        </li>)}
        {free > 0 && (free <= 3 ? Array.from({ length: free }, (_, i) => <li key={'e' + i} className="room-free">Chỗ trống</li>) : <li className="room-free">Còn {free} chỗ trống</li>)}
      </ul>
    </section>
    {rules.length > 0 && <section className="room-box" aria-label="Luật phòng">
      <h3>Luật phòng<small>{change ? 'Đổi được trước khi bắt đầu' : 'Do chủ phòng chọn'}</small></h3>
      <div className="room-rules">{rules.filter(Boolean).map(([label, value, options, key]) => <div key={label}>
        <span>{label}</span>
        {!change || !key ? <b>{textOf(value, options)}</b>
          : options === true ? <button type="button" className="room-switch" role="switch" aria-checked={!!value} aria-label={label} disabled={busy} onClick={() => change({ [key]: !value })}><i/></button>
            : <GameSelect ariaLabel={label} disabled={busy} value={value} options={options.map(o => [o[0], String(o[1])])} onChange={v => change({ [key]: v })}/>}
      </div>)}</div>
      {note && <p className="room-note">{note}</p>}
    </section>}
  </>
}
