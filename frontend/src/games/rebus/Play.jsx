import React, { useEffect, useState } from 'react'
import { sceneOf } from './puzzles.mjs'

function Scene({ name }) {
  const { water, ground, well, text, items } = sceneOf(name)
  return <svg className="rebus-scene" viewBox="0 0 320 180" aria-hidden="true">
    <rect width="320" height="180" fill={water === 0 ? '#58b7ea' : '#d9f1ff'}/>
    {water > 0 && <path d={`M0 ${water}q20-9 40 0t40 0 40 0 40 0 40 0 40 0 40 0 40 0V180H0z`} fill="#58b7ea"/>}
    {ground && <path d={`M0 ${ground}H320V180H0z`} fill="#8fcf7a"/>}
    {well && <><path d="M112 60h96v120h-96z" fill="#3a3358"/><path d="M118 150h84v30h-84z" fill="#58b7ea"/>
      <path d="M104 46h20v134h-20zM196 46h20v134h-20z" fill="#b9b3c9" stroke="#201d35" strokeWidth="2"/>
      <path d="M104 72h20m-20 26h20m-20 26h20m-20 26h20m72-78h20m-20 26h20m-20 26h20m-20 26h20" stroke="#201d35" strokeWidth="2"/></>}
    {items.map(([icon, x, y, size, turn = 0], i) => <text key={i} x={x} y={y} fontSize={size} textAnchor="middle" dominantBaseline="central"
      transform={`rotate(${turn} ${x} ${y})`} {...(text && /\d/.test(icon) && { fill: '#201d35', fontWeight: 900 })}>{icon}</text>)}
  </svg>
}

// `words` chỉ có sau khi đã giải, để giải thích từng mảnh hình.
export function Picture({ scene, icons, words }) {
  return <div className="rebus-picture" role="img" aria-label={'Hình đố: ' + (scene ? sceneOf(scene).items.map(i => i[0]) : icons.map(i => i === '…' ? 'ô bí ẩn' : i)).join(' ')}>
    {scene ? <Scene name={scene}/> : null}
    {(!scene || words) && <ol className={scene ? 'small' : ''} aria-hidden="true">{icons.map((icon, i) => <li key={i}>
      <span className={/^[≈=≠>]$/.test(icon) ? 'sign' : icon === '…' ? 'unknown' : ''}>{icon === '…' ? '?' : icon}</span>
      {words && <b>{words[i]}</b>}</li>)}</ol>}
  </div>
}

// Ghép mảnh vào ô, đủ ô thì tự gửi. `open`: các ô đã mở sẵn [[vị trí, mảnh]]. `gone`: mảnh thừa đã bỏ.
// `misses` tăng thêm mỗi lần sai để rung và xóa các ô đã điền.
export function Board({ board, open = [], gone = [], misses, disabled, onAnswer }) {
  const [picks, setPicks] = useState({})
  const [text, setText] = useState('')
  const { sizes, tiles, byLetter } = board
  const total = sizes.reduce((a, b) => a + b, 0)
  const fixed = new Map(open), used = new Set(gone)
  for (const unit of fixed.values()) used.add(tiles.findIndex((t, i) => t === unit && !used.has(i)))
  const placed = {}
  for (const [cell, tile] of Object.entries(picks)) if (!fixed.has(Number(cell)) && !used.has(tile)) { placed[cell] = tile; used.add(tile) }
  const cells = Array.from({ length: total }, (_, i) => fixed.get(i) ?? (i in placed ? tiles[placed[i]] : null))
  const full = cells.every(c => c !== null) ? cells.join(byLetter ? '' : ' ') : ''

  useEffect(() => { if (full && !disabled) onAnswer(full) }, [full])
  useEffect(() => { if (misses) setPicks({}) }, [misses])

  const pick = tile => {
    const cell = cells.indexOf(null)
    if (cell >= 0) setPicks({ ...placed, [cell]: tile })
  }
  const drop = cell => { const next = { ...placed }; delete next[cell]; setPicks(next) }
  let at = 0
  return <div className={'rebus-board' + (byLetter ? '' : ' by-word')}>
    <div key={misses} className={'rebus-cells' + (misses ? ' shake' : '')} role="group" aria-label="Ô đáp án">{sizes.map((size, g) => <span key={g}>
      {Array.from({ length: size }, () => {
        const i = at++
        return <button key={i} type="button" className={fixed.has(i) ? 'fixed' : ''} disabled={disabled || fixed.has(i) || cells[i] === null}
          aria-label={`Ô ${i + 1}: ${cells[i] ?? 'trống'}`} onClick={() => drop(i)}>{cells[i]}</button>
      })}</span>)}</div>
    <div className="rebus-tiles" role="group" aria-label={byLetter ? 'Chữ cái để ghép' : 'Tiếng để ghép'}>{tiles.map((tile, i) =>
      <button key={i} type="button" disabled={disabled || used.has(i)} onClick={() => pick(i)}>{tile}</button>)}</div>
    <form className="rebus-type" onSubmit={e => { e.preventDefault(); if (text.trim()) { onAnswer(text); setText('') } }}>
      <input type="text" aria-label="Gõ đáp án" placeholder="Hoặc gõ đáp án, không cần dấu" maxLength="80" autoComplete="off" disabled={disabled} value={text} onChange={e => setText(e.target.value)}/>
      <button disabled={disabled || !text.trim()}>Trả lời</button>
      <button type="button" disabled={disabled || !Object.keys(placed).length} onClick={() => setPicks({})}>Xóa ô</button>
    </form>
  </div>
}

export const Stars = ({ n }) => <span className="rebus-stars" role="img" aria-label={n + ' sao'}>{'★'.repeat(n)}<i>{'★'.repeat(3 - n)}</i></span>
export const upper = text => text[0].toUpperCase() + text.slice(1)
