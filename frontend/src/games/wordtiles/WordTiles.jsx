import React, { useEffect, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import { Frame, useBest, useSounds } from '../kit/kit'
import words from '../words/words.txt?raw'
import { N, CENTRE, TURNS, POINTS, dictionary, createGame, judge, play, swap, choose } from './rules.mjs'

const dict = dictionary(words)
const MODES = [['ai', 'Đấu máy'], ['solo', 'Một mình', 'Phá kỷ lục'], ['two', '2 người', 'Chung máy']]
const HARD = [['easy', 'Dễ'], ['hard', 'Khó']]

export default function WordTiles({ player }) {
  const [started, setStarted] = useState(false)
  const [mode, setMode] = useState('ai')
  const [level, setLevel] = useState('easy')
  const [game, setGame] = useState(() => createGame(2))
  const [placed, setPlaced] = useState([])
  const [pick, setPick] = useState(null)
  const [note, setNote] = useState('')
  const sound = useSounds('wordtiles')
  const [best, record] = useBest('wordtiles', player, 'solo')
  const ai = mode === 'ai', solo = mode === 'solo'
  const names = solo ? ['Điểm'] : ai ? ['Bạn', 'Máy'] : ['Người 1', 'Người 2']
  const mine = !game.over && !(ai && game.turn === 1)

  function commit(next) {
    setGame(next)
    setPlaced([])
    setPick(null)
    if (next.over) { sound.play(ai && next.scores[1] > next.scores[0] ? 'miss' : 'win'); if (solo) record(next.scores[0]) }
  }
  useEffect(() => {
    if (!started || !ai || game.turn !== 1 || game.over) return
    const timer = setTimeout(() => {
      const move = choose(game, dict, level)
      const next = move ? play(game, move.placed, dict) : swap(game)
      setNote(move ? 'Máy xếp “' + next.words.join(', ') + '” được ' + move.score + ' điểm.' : 'Máy đổi chữ.')
      sound.play('flip')
      commit(next)
    }, 600)
    return () => clearTimeout(timer)
  }, [started, ai, game, level])
  const begin = () => { setGame(createGame(solo ? 1 : 2)); setPlaced([]); setPick(null); setNote(''); setStarted(true) }

  if (!started) return <StartScreen path="xep-chu" start={begin}>
    <Choices title="Chế độ" options={MODES} value={mode} onChange={setMode} />
    {ai && <Choices title="Độ khó" options={HARD} value={level} onChange={setLevel} />}
  </StartScreen>

  // Khay của người đang chơi, trừ các chữ đã đặt thử lên bàn.
  const rack = [...game.racks[ai ? 0 : game.turn]]
  for (const [, c] of placed) rack.splice(rack.indexOf(c), 1)
  function tap(i) {
    if (!mine) return
    if (placed.some(p => p[0] === i)) { setPlaced(placed.filter(p => p[0] !== i)); setPick(null); return }
    if (pick === null || game.board[i]) return
    setPlaced([...placed, [i, rack[pick]]])
    setPick(null)
    setNote('')
  }
  function send() {
    const result = judge(game, placed, dict)
    if (result.error) { setNote(result.error); return sound.play('miss') }
    setNote('“' + result.words.join(', ') + '” được ' + result.score + ' điểm.')
    sound.play('match')
    commit(play(game, placed, dict))
  }
  const shown = Object.fromEntries(placed)
  return <Frame label={ai ? 'Đấu máy · ' + (level === 'hard' ? 'Khó' : 'Dễ') : solo ? 'Một mình' : '2 người'} sound={sound}
    busy={!game.over && game.moves > 0} leave={() => setStarted(false)}
    stats={[...names.map((n, i) => [n, game.scores[i]]), ['Lượt còn', Math.max(0, TURNS - Math.floor(game.moves / names.length))], ...(solo ? [['Kỷ lục', best || '—']] : [])]}>
    <svg className="kit-stage" viewBox="0 0 9 9" style={{ aspectRatio: 1, maxWidth: 'min(100%,46vh)' }} role="grid" aria-label="Bàn xếp chữ">
      {game.board.map((c, i) => {
        const x = i % N, y = Math.floor(i / N), letter = c || shown[i]
        return <g key={i} role="gridcell" aria-label={`Hàng ${y + 1} cột ${x + 1}: ${letter || 'trống'}`} onClick={() => tap(i)}>
          <rect x={x + 0.03} y={y + 0.03} width="0.94" height="0.94" rx="0.1" fill={shown[i] ? '#fde68a' : game.last.includes(i) ? '#bbf7d0' : letter ? '#f1ddb0' : i === CENTRE ? '#fecaca' : 'var(--surface)'} stroke="var(--divider)" strokeWidth="0.03" />
          {letter && <><text x={x + 0.45} y={y + 0.52} textAnchor="middle" dominantBaseline="central" fontSize="0.56" fontWeight="700" fill="#1f2937">{letter.toUpperCase()}</text>
            <text x={x + 0.82} y={y + 0.82} textAnchor="middle" fontSize="0.22" fill="#1f2937">{POINTS[letter]}</text></>}
        </g>
      })}
    </svg>
    <p className="kit-hint" aria-live="polite">{note || (game.over ? '' : 'Chọn chữ rồi chạm ô. Không cần dấu thanh: “TRƯƠNG” tính là “trường”.')}</p>
    {game.over ? <div className="kit-result" role="status">
      {solo ? 'Hết lượt, được ' + game.scores[0] + ' điểm.' : game.scores[0] === game.scores[1] ? 'Hòa!' : ai && game.scores[0] > game.scores[1] ? '🎉 Bạn thắng!' : names[game.scores[0] > game.scores[1] ? 0 : 1] + ' thắng!'}
      <button type="button" className="kit-btn primary" onClick={begin}>▶ Chơi lại</button>
    </div> : <>
      <div className="kit-row" role="group" aria-label={'Khay chữ ' + (names[game.turn] || '')} style={{ gap: 4, flexWrap: 'nowrap' }}>
        {mine && rack.map((c, i) => <button key={i} type="button" className="kit-btn" style={{ minWidth: 0, flex: '0 1 46px', padding: 0 }} aria-pressed={i === pick} onClick={() => setPick(i === pick ? null : i)}>{c.toUpperCase()}<sub>{POINTS[c]}</sub></button>)}
      </div>
      <div className="kit-row">
        <button type="button" className="kit-btn" disabled={!placed.length} onClick={() => { setPlaced([]); setPick(null) }}>Thu lại</button>
        <button type="button" className="kit-btn" disabled={!mine || !!placed.length} onClick={() => { setNote('Đã đổi chữ.'); commit(swap(game)) }}>Đổi chữ</button>
        <button type="button" className="kit-btn primary wide" disabled={!mine || !placed.length} onClick={send}>Xếp tiếng</button>
      </div>
    </>}
  </Frame>
}
