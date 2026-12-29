import React, { useEffect, useRef, useState } from 'react'
import { art } from './art.mjs'
import { isSign, sceneOf } from './puzzles.mjs'

export const Icon = ({ icon }) => <svg className="rebus-icon" viewBox="0 0 32 32" aria-hidden="true" dangerouslySetInnerHTML={{ __html: art[icon] }}/>

function Scene({ name }) {
  const { water, ground, table, paper, well, items } = sceneOf(name)
  return <svg className="rebus-scene" viewBox="0 0 320 180" aria-hidden="true">
    <rect width="320" height="180" fill={water === 0 ? '#2b6ca3' : '#d9f1ff'}/>
    {water > 0 && <path d={`M0 ${water}q20-9 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0V180H0z`} fill="#2b6ca3"/>}
    {ground && <path d={`M0 ${ground}H320V180H0z`} fill="#8fcf7a"/>}
    {well && <><path d="M112 60h96v120h-96z" fill="#3a3358"/><path d="M118 150h84v30h-84z" fill="#2b6ca3"/>
      <path d="M104 46h20v134h-20zM196 46h20v134h-20z" fill="#b9b3c9" stroke="#201d35" strokeWidth="2"/>
      <path d="M104 72h20m-20 26h20m-20 26h20m-20 26h20m72-78h20m-20 26h20m-20 26h20m-20 26h20" stroke="#201d35" strokeWidth="2"/></>}
    {table && <path d={`M0 ${table}H320V180H0z`} fill="#d9a066"/>}
    {paper && <path d="M20 10h280v160H20z" fill="#fff" stroke="#201d35" strokeWidth="2"/>}
    {items.map(([icon, x, y, size, turn = 0], i) => art[icon]
      ? <g key={i} transform={`translate(${x} ${y}) rotate(${turn}) scale(${size / 29}) translate(-16 -16)`} dangerouslySetInnerHTML={{ __html: art[icon] }}/>
      : <text key={i} x={x} y={y} fontSize={size} textAnchor="middle" dominantBaseline="central" fill="#201d35" stroke="#fff" strokeWidth="6" paintOrder="stroke" fontWeight="900">{icon}</text>)}
  </svg>
}

// `words` chỉ có sau khi đã giải, để giải thích từng mảnh hình.
export function Picture({ scene, icons, words }) {
  return <div className="rebus-picture" role="img" aria-label={'Hình đố: ' + (scene ? sceneOf(scene).items.map(i => i[0]) : icons.map(i => i === '…' ? 'ô bí ẩn' : i)).join(' ')}>
    {scene ? <Scene name={scene}/> : null}
    {(!scene || words) && <ol className={scene ? 'small' : ''} aria-hidden="true">{icons.map((icon, i) => <li key={i}>
      <span className={icon === '…' ? 'unknown' : isSign(icon) ? 'sign' : ''}>{icon === '…' ? '?' : isSign(icon) ? icon : <Icon icon={icon}/>}</span>
      {words && <b>{words[i]}</b>}</li>)}</ol>}
  </div>
}

const keep = e => e.preventDefault() // Bấm nút mà không làm ô gõ mất tiêu điểm.

// Ghép mảnh vào ô, đủ ô thì tự gửi. `open`: các ô đã mở sẵn [[vị trí, mảnh]]. `gone`: mảnh thừa đã bỏ.
// `misses` tăng thêm mỗi lần sai để rung và xóa các ô đã điền. `waiting`: chờ câu sau, chỉ còn ô gõ.
// Ô gõ không bao giờ bị khóa hay dựng lại, nếu không bàn phím điện thoại sẽ tự đóng.
export function Board({ id, board, open = [], gone = [], misses, disabled, waiting, onAnswer }) {
  const [mine, setMine] = useState({ id, picks: {} })
  const picks = mine.id === id ? mine.picks : {}, setPicks = next => setMine({ id, picks: next })
  const [text, setText] = useState('')
  const { sizes, tiles, byLetter } = waiting ? { sizes: [], tiles: [] } : board
  const total = sizes.reduce((a, b) => a + b, 0)
  const fixed = new Map(open), used = new Set(gone)
  for (const unit of fixed.values()) used.add(tiles.findIndex((t, i) => t === unit && !used.has(i)))
  const placed = {}
  for (const [cell, tile] of Object.entries(picks)) if (!fixed.has(Number(cell)) && !used.has(tile)) { placed[cell] = tile; used.add(tile) }
  const cells = Array.from({ length: total }, (_, i) => fixed.get(i) ?? (i in placed ? tiles[placed[i]] : null))
  const full = total && cells.every(c => c !== null) ? cells.join(byLetter ? '' : ' ') : ''

  useEffect(() => { if (full && !disabled) onAnswer(full) }, [full])
  useEffect(() => { if (misses) setPicks({}) }, [misses])

  const pick = tile => {
    const cell = cells.indexOf(null)
    if (cell >= 0) setPicks({ ...placed, [cell]: tile })
  }
  const drop = cell => { const next = { ...placed }; delete next[cell]; setPicks(next) }
  const off = disabled || waiting
  let at = 0
  return <div className={'rebus-board' + (byLetter ? '' : ' by-word')}>
    {!waiting && <><div key={misses} className={'rebus-cells' + (misses ? ' shake' : '')} role="group" aria-label="Ô đáp án">{sizes.map((size, g) => <span key={g}>
      {Array.from({ length: size }, () => {
        const i = at++
        return <button key={i} type="button" className={fixed.has(i) ? 'fixed' : ''} disabled={disabled || fixed.has(i) || cells[i] === null}
          aria-label={`Ô ${i + 1}: ${cells[i] ?? 'trống'}`} onClick={() => drop(i)}>{cells[i]}</button>
      })}</span>)}</div>
    <div className="rebus-tiles" role="group" aria-label={byLetter ? 'Chữ cái để ghép' : 'Tiếng để ghép'}>{tiles.map((tile, i) =>
      <button key={i} type="button" disabled={disabled || used.has(i)} onClick={() => pick(i)}>{tile}</button>)}</div></>}
    <form className="rebus-type" onSubmit={e => { e.preventDefault(); if (text.trim() && !off) { onAnswer(text); setText('') } }}>
      <input type="text" aria-label="Gõ đáp án" placeholder={waiting ? 'Chờ câu tiếp theo…' : 'Hoặc gõ, không cần dấu'} maxLength="80" autoComplete="off" autoCapitalize="off" autoCorrect="off"
        spellCheck={false} enterKeyHint="send" value={text} onChange={e => setText(e.target.value)}/>
      <button disabled={off || !text.trim()} onMouseDown={keep}>Trả lời</button>
      <button type="button" disabled={off || !Object.keys(placed).length} onMouseDown={keep} onClick={()=>drop(Math.max(...Object.keys(placed).map(Number)))} aria-label="Bỏ ô đã ghép ngoài cùng bên phải">⌫</button>
      <button type="button" disabled={off || !Object.keys(placed).length} onMouseDown={keep} onClick={() => setPicks({})}>Xóa ô</button>
    </form>
  </div>
}

// Sang câu mới mà khung chơi không nằm trọn trên màn hình (điện thoại thấp) thì cuộn tới. Đang gõ thì để yên.
export function useStage(key) {
  const stage = useRef(null), seen = useRef(key)
  useEffect(() => {
    if (seen.current === key) return
    seen.current = key
    const box = stage.current?.getBoundingClientRect()
    if (!box || (box.top >= 0 && box.bottom <= innerHeight) || document.activeElement?.matches('.rebus-type input')) return
    window.scrollTo({ top: box.top + scrollY - 6, behavior: 'smooth' })
  }, [key])
  return stage
}

// Giấy màu rơi khắp màn hình một lần.
const colors = ['#ffda50', '#5fd6a4', '#7444eb', '#ff7b7b', '#8ccdf7']
export const Confetti = ({ many }) => <div className="rebus-confetti" aria-hidden="true">{Array.from({ length: many ? 60 : 22 }, (_, i) =>
  <i key={i} style={{ '--x': (i * 37 + 5) % 100 + '%', '--d': i * (many ? 25 : 18) + 'ms', '--s': (i * 53 % 120) - 60 + 'px', background: colors[i % 5] }}/>)}</div>
// Đáp án nảy lên lần lượt từng tiếng.
export const Answer = ({ text }) => <h2 className="rebus-pop">{upper(text).split(' ').map((word, i) => <React.Fragment key={i}>{i > 0 && ' '}<span style={{ '--i': i }}>{word}</span></React.Fragment>)}</h2>

export const Stars = ({ n }) => <span className="rebus-stars" role="img" aria-label={n + ' sao'}>{'★'.repeat(n)}<i>{'★'.repeat(3 - n)}</i></span>
export const upper = text => text[0].toUpperCase() + text.slice(1)
