// Sân kéo, nút KÉO và vòng nhịp, dùng chung cho chơi tại chỗ và phòng online.
import React, { useEffect } from 'react'
import flip from '../memory/audio/flip.mp3'
import match from '../memory/audio/match.mp3'
import miss from '../memory/audio/miss.mp3'
import win from '../memory/audio/win.mp3'
import { END, LIMIT, beatAt, beatTime, gap } from './rules.mjs'

// Tiếng trống ngắn tự tạo (WAV 8 bit), khỏi cần thêm tệp âm thanh.
function drum() {
  const rate = 8000, size = 1200
  const bytes = new Uint8Array(44 + size), view = new DataView(bytes.buffer)
  const text = (at, s) => [...s].forEach((c, i) => { bytes[at + i] = c.charCodeAt(0) })
  text(0, 'RIFF'); view.setUint32(4, 36 + size, true); text(8, 'WAVEfmt ')
  view.setUint32(16, 16, true); view.setUint16(20, 1, true); view.setUint16(22, 1, true)
  view.setUint32(24, rate, true); view.setUint32(28, rate, true)
  view.setUint16(32, 1, true); view.setUint16(34, 8, true)
  text(36, 'data'); view.setUint32(40, size, true)
  for (let i = 0; i < size; i++) {
    const t = i / rate
    bytes[44 + i] = 128 + 110 * Math.exp(-t * 28) * Math.sin(2 * Math.PI * (90 * t + 3 * (1 - Math.exp(-t * 30))))
  }
  return 'data:audio/wav;base64,' + btoa(String.fromCharCode(...bytes))
}
export const files = { drum: drum(), flip, match, miss, win }

export const teams = ['Đỏ', 'Xanh']
const marks = { perfect: '★', good: '✓', slip: '✗', miss: '·' }
export const words = { perfect: 'Chuẩn!', good: 'Được', slip: 'Trượt chân!', miss: 'Lỡ nhịp' }
export const tones = { perfect: 'match', good: 'flip', slip: 'miss' }

function Puller({ team, index, hit, beat, you, gap }) {
  const x = team ? 259 + index * gap : 141 - index * gap
  const color = team ? '#3f8cff' : '#f0476a'
  return <g transform={`translate(${x} 128) scale(${team ? 1 : -1} 1)`}>
    <g key={beat} className={'tug-man tug-' + (hit || 'idle')}>
      <g stroke="#201d35" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
        <path d="M7 -22L-4 -9L-9 0M9 -21L12 -8L7 0" fill="none" strokeWidth="7"/>
        <path d="M2 -46Q14 -50 17 -40L15 -20Q9 -15 2 -20Z" fill={color}/>
        <path d="M7 -39L-14 -33" fill="none" strokeWidth="6"/>
        <circle cx="14" cy="-59" r="12" fill="#ffd9b8"/>
        <path d="M3 -63Q14 -70 26 -61" fill="none" stroke={color} strokeWidth="5"/>
      </g>
      <circle cx="8" cy="-58" r="1.8" fill="#201d35"/>
    </g>
    <g transform={`scale(${team ? 1 : -1} 1)`} textAnchor="middle" fontWeight="700">
      {hit && <text x={team ? 14 : -14} y="-79" fontSize="17" className={'tug-mark tug-mark-' + hit}>{marks[hit]}</text>}
      {you && <text x={team ? 14 : -14} y="15" fontSize="11" fill="#201d35">BẠN</text>}
    </g>
  </g>
}

// shown(đội, người): kết quả đang hiện trên đầu. you: [đội, người] của mình.
export function Arena({ game: { rope, last, beat, cheer, status }, shown, you, side }) {
  return <svg viewBox="0 0 400 165" role="img" aria-label={'Khăn đang ở ' + (rope ? 'phía ' + side(rope < 0 ? 0 : 1) : 'giữa sân')}>
    <rect width="400" height="165" fill="#a9dcf7"/>
    <circle cx="352" cy="28" r="14" fill="#ffda50"/>
    <path d="M0 96Q60 66 130 92T270 88T400 92V165H0Z" fill="#8fd19a"/>
    <rect y="121" width="400" height="44" fill="#e8c58c"/>
    <path d="M200 121V152" stroke="#201d35" strokeWidth="2" strokeDasharray="4 4"/>
    <path d="M155 121V152" stroke="#c92549" strokeWidth="5"/><path d="M245 121V152" stroke="#2367d1" strokeWidth="5"/>
    <g className="tug-rope" style={{ transform: `translateX(${rope * .45}px)` }}>
      <path d="M40 95H360" stroke="#201d35" strokeWidth="8" strokeLinecap="round"/>
      <path d="M40 95H360" stroke="#c98d4b" strokeWidth="4" strokeLinecap="round" strokeDasharray="7 3"/>
      {last.map((list, team) => list.map((_, i) => <Puller key={team + '-' + i} team={team} index={i}
        hit={shown(team, i)} beat={beat} gap={list.length > 3 ? 26 : 33} you={you?.[0] === team && you[1] === i}/>))}
      <path d="M194 91H206V101L209 121L200 115L191 121L194 101Z" fill="#e63e64" stroke="#201d35" strokeWidth="2.5" strokeLinejoin="round"/>
    </g>
    {cheer.map((on, team) => on && status === 'play' && <text key={team + '-' + beat} className="tug-cheer"
      x={team ? 305 : 95} y="24" textAnchor="middle" fontSize="18" fontWeight="900">HÒ DÔ!</text>)}
  </svg>
}

export function PullButton({ team, disabled, label, hint, hit, word, pull, release, kind = 'tap', held }) {
  return <div className={'tug-side tug-team' + team}>
    <button type="button" className="tug-pull" disabled={disabled} aria-label={label}
      data-kind={kind} data-held={held || undefined}
      onPointerDown={e => {
        if (e.button !== 0) return
        if (release) e.currentTarget.setPointerCapture(e.pointerId)
        pull(e.timeStamp)
      }}
      onPointerUp={e => release?.(e.timeStamp)} onPointerCancel={e => release?.(e.timeStamp)}
      onClick={e => { if (!e.detail) pull(e.timeStamp) }}
      onContextMenu={e => e.preventDefault()}>
      {{ tap: 'KÉO', double: '2 LẦN', hold: 'GIỮ' }[kind]}<small>{hint}</small>
      <i aria-hidden="true"/>
    </button>
    <p className={'tug-word tug-mark-' + hit}>{word}</p>
  </div>
}

// Nút KÉO bị khuất (điện thoại nhỏ hoặc xoay ngang, kể cả xoay giữa trận) thì cuộn qua đầu trang để thấy cả sân và nút.
export function useFit(active) {
  useEffect(() => {
    if (!active) return
    const fit = () => { if (document.querySelector('.tug-pull')?.getBoundingClientRect().bottom > innerHeight) document.querySelector('.tug').scrollIntoView() }
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [active])
}

// Chỉ đổi transform của vòng: đặt biến CSS ở khung cha thì cả cụm nút phải tính lại kiểu mỗi khung hình.
export function shrink(area, ring) {
  for (const i of area?.querySelectorAll('.tug-pull i') || []) i.style.transform = `scale(${1 + ring * .55})`
}

// Thu vòng tròn và gõ trống theo giờ trong hiệp.
export function track(area, time, drummed, sound) {
  const next = beatAt(time), wait = beatTime(next) - time, span = gap(Math.max(0, next - 1))
  shrink(area, Math.max(0, Math.min(1, wait / span)))
  if (wait < 120 && drummed !== next) {
    drummed = next
    sound.play('drum', wait / 1000)
  }
  return { drummed, ready: wait > span, left: Math.max(0, Math.min(LIMIT / 1000, Math.ceil((END - time) / 1000))) }
}
