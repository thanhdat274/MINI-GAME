import React from 'react'
import { check, clockText, DIRS, GRID, linesOf, press } from './rules.mjs'

function Dials({ symbols, value, set }) {
  const digits = value || '0'.repeat(symbols.length)
  const turn = (i, by) => set(digits.slice(0, i) + (+digits[i] + by + 10) % 10 + digits.slice(i + 1))
  return <div className="esc-dials">{symbols.map((s, i) => <div key={s} role="group" aria-label={'Ô ' + s}>
    <span aria-hidden="true">{s}</span>
    <button type="button" aria-label={`${s} tăng`} onClick={() => turn(i, 1)}>▲</button>
    <output>{digits[i]}</output>
    <button type="button" aria-label={`${s} giảm`} onClick={() => turn(i, -1)}>▼</button>
  </div>)}</div>
}

function Clock({ value, set }) {
  const time = +(value || 0), turn = by => set(String((time + by + 720) % 720))
  const hand = (deg, length, width, color) => <line x2={Math.sin(deg * Math.PI / 180) * length} y2={-Math.cos(deg * Math.PI / 180) * length} stroke={color} strokeWidth={width} strokeLinecap="round"/>
  return <div className="esc-clock">
    <svg viewBox="-60 -60 120 120" role="img" aria-label={'Đồng hồ chỉ ' + clockText(time)}>
      <circle r="56" fill="#fff" stroke="#2b2440" strokeWidth="4"/>
      {Array.from({ length: 12 }, (_, i) => <text key={i} x={Math.sin((i + 1) * Math.PI / 6) * 44} y={-Math.cos((i + 1) * Math.PI / 6) * 44} textAnchor="middle" dominantBaseline="central" fontSize="11" fontWeight="bold" fill="#2b2440">{i + 1}</text>)}
      {hand(time / 2, 24, 6, '#2b2440')}{hand(time % 60 * 6, 36, 4, '#e2607a')}<circle r="4" fill="#2b2440"/>
    </svg>
    <output>{clockText(time)}</output>
    <div>{[[-60, '−1 giờ'], [60, '+1 giờ'], [-5, '−5 phút'], [5, '+5 phút']].map(([by, name]) => <button type="button" key={by} onClick={() => turn(by)}>{name}</button>)}</div>
  </div>
}

const intro = {
  cipher: 'Mỗi ký hiệu ứng với một chữ số.', order: 'Bấm các món theo đúng thứ tự từ trái sang phải.', path: 'Nhập đường đi bằng mũi tên.', clock: 'Đặt kim đồng hồ đúng giờ.',
  switch: 'Bật sáng tất cả bóng. Mỗi bóng làm đổi cả các bóng sát bên.', weights: 'Chọn các quả cân sao cho tổng đúng bằng số trên cân.',
  count: 'Khóa hỏi: trong phòng có bao nhiêu hình mỗi loại? Đóng bảng này để đếm, số đã nhập vẫn còn.', door: 'Ghép các mảnh mã rồi nhập theo đúng thứ tự hình.'
}

// Mặt khóa và cách nhập. `value` là chuỗi đang nhập, `send` gửi đáp án đi kiểm tra.
export default function Puzzle({ lock, value, set, send, busy, tools, tool }) {
  const { type, face } = lock
  if (type === 'key') return <div className="esc-lock">
    <p>{tool.problem}</p>
    {tools.length ? <div className="esc-tools">{tools.map(t => <button type="button" key={t.id} disabled={busy} onClick={() => send(t.id)}><b aria-hidden="true">{t.icon}</b>{t.name}</button>)}</div> : <p className="esc-empty">Túi chưa có đồ nghề nào. Hãy lục thêm trong phòng.</p>}
  </div>
  let body, ready = true, answer = value
  if (['cipher', 'count', 'door'].includes(type)) {
    answer = value || '0'.repeat(face.symbols.length)
    body = <Dials symbols={face.symbols} value={value} set={set}/>
  } else if (type === 'order') {
    ready = value.length === face.things.length
    body = <>
      <div className="esc-slots" aria-label="Thứ tự đã xếp">{face.things.map((_, i) => <button type="button" key={i} disabled={!value[i]} aria-label={value[i] ? `Bỏ ${face.things[value[i]]} ở vị trí ${i + 1}` : `Vị trí ${i + 1} trống`} onClick={() => set(value.replace(value[i], ''))}>{value[i] ? face.things[value[i]] : i + 1}</button>)}</div>
      <div className="esc-picks">{face.things.map((s, i) => <button type="button" key={s} disabled={value.includes(i)} aria-label={'Xếp ' + s} onClick={() => set(value + i)}>{s}</button>)}</div>
    </>
  } else if (type === 'path') {
    ready = value.length === face.steps
    body = <>
      <div className="esc-slots" aria-label="Đường đã nhập">{Array.from({ length: face.steps }, (_, i) => <span key={i}>{value[i] ? DIRS[value[i]][2] : '·'}</span>)}</div>
      <div className="esc-arrows">{['L', 'U', 'D', 'R'].map(d => <button type="button" key={d} disabled={ready} aria-label={'Đi ' + DIRS[d][3]} onClick={() => set(value + d)}>{DIRS[d][2]}</button>)}<button type="button" disabled={!value} aria-label="Xóa bước cuối" onClick={() => set(value.slice(0, -1))}>⌫</button></div>
    </>
  } else if (type === 'clock') {
    answer = value || '0'
    body = <Clock value={value} set={set}/>
  } else if (type === 'switch') {
    answer = value || '0'.repeat(face.lit.length)
    const lit = [...answer].reduce((s, v, i) => +v ? press(face.cols, s, i) : s, face.lit)
    ready = check(lock, answer)
    body = <div className="esc-bulbs" style={{ '--cols': face.cols }}>{[...lit].map((v, i) => <button type="button" key={i} aria-pressed={v === '1'} aria-label={`Bóng ${i + 1}, ${v === '1' ? 'sáng' : 'tắt'}`} onClick={() => set(answer.slice(0, i) + (1 - answer[i]) + answer.slice(i + 1))}><span aria-hidden="true">💡</span>{i + 1}</button>)}</div>
  } else {
    answer = value || '0'.repeat(face.weights.length)
    const sum = face.weights.reduce((n, w, i) => n + w * answer[i], 0)
    ready = sum === face.target
    body = <>
      <p className="esc-scale" role="status">⚖️ <b>{sum}</b> / {face.target} kg</p>
      <div className="esc-picks">{face.weights.map((w, i) => <button type="button" key={i} aria-pressed={answer[i] === '1'} aria-label={`Quả ${w} kg`} onClick={() => set(answer.slice(0, i) + (1 - answer[i]) + answer.slice(i + 1))}>{w}</button>)}</div>
    </>
  }
  return <div className="esc-lock">
    <p>{intro[type]}</p>
    {body}
    <button type="button" className="primary" disabled={!ready || busy} onClick={() => send(answer)}>Mở khóa</button>
  </div>
}

// Mảnh giấy tìm được: vài dòng chữ hoặc một tấm bản đồ.
const titles = { cipher: 'Bảng ký hiệu', order: 'Lời dặn xếp đồ', path: 'Bản đồ', clock: 'Giấy hẹn' }
export function Note({ item, spotName }) {
  const { map } = item
  let at = map && [map.x, map.y]
  const points = map && [at, ...[...map.dirs].map(d => at = [at[0] + DIRS[d][0], at[1] + DIRS[d][1]])]
  return <article className={'esc-note' + (item.used ? ' used' : '')}>
    <h4>📜 {item.rule ? 'Lời dặn bản đồ' : titles[item.type]}{item.used && ' · đã dùng'}</h4>
    {linesOf(item).map(line => <p key={line}>{line}</p>)}
    {map && <svg viewBox={`-.6 -.6 ${GRID + .2} ${GRID + .2}`} role="img" aria-label={'Đường đi: ' + [...map.dirs].map(d => DIRS[d][3]).join(', ')}>
      {Array.from({ length: GRID ** 2 }, (_, i) => <rect key={i} x={i % GRID - .46} y={Math.floor(i / GRID) - .46} width=".92" height=".92" rx=".1" fill="#f3e2b4"/>)}
      <polyline points={points.join(' ')} fill="none" stroke="#e2607a" strokeWidth=".14" strokeLinejoin="round" strokeLinecap="round"/>
      {points.slice(1, -1).map((p, i) => <circle key={i} cx={p[0]} cy={p[1]} r=".1" fill="#e2607a"/>)}
      <circle cx={points[0][0]} cy={points[0][1]} r=".2" fill="#2b2440"/>
      <text x={at[0]} y={at[1]} fontSize=".6" textAnchor="middle" dominantBaseline="central">🚩</text>
    </svg>}
    {spotName && <small>Dùng cho: {spotName}</small>}
  </article>
}
