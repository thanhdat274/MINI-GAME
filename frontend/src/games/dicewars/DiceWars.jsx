import React, { useEffect, useMemo, useRef, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import useSounds from '../memory/useSounds'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import { finishGame } from '../../results'
import {
  FACTIONS,
  MODES,
  DIFFICULTIES,
  freshMap,
  largestCluster,
  factionStats,
  canAttack,
  attackTerritory,
  endTurn,
  botChooseAttack,
} from './rules.mjs'
import './dicewars.css'

const MODE_OPTIONS = [
  ['mapSmall', MODES.mapSmall.label, MODES.mapSmall.note],
  ['mapMedium', MODES.mapMedium.label, MODES.mapMedium.note],
  ['mapLarge', MODES.mapLarge.label, MODES.mapLarge.note],
]

const DIFF_OPTIONS = [
  ['de', DIFFICULTIES.de.label, DIFFICULTIES.de.note],
  ['vua', DIFFICULTIES.vua.label, DIFFICULTIES.vua.note],
  ['kho', DIFFICULTIES.kho.label, DIFFICULTIES.kho.note],
]

const HEX_R = 27
const HEX_W = Math.sqrt(3) * HEX_R
const HEX_V = 1.5 * HEX_R

function hexCenter(col, row) {
  const x = HEX_W * (col + (row % 2 === 1 ? 0.5 : 0)) + HEX_W * 0.65
  const y = HEX_V * row + HEX_R * 1.15
  return { x, y }
}

function hexPoints(cx, cy, r) {
  const pts = []
  for (let i = 0; i < 6; i++) {
    const a = (Math.PI / 180) * (60 * i - 30)
    pts.push(`${(cx + r * Math.cos(a)).toFixed(1)},${(cy + r * Math.sin(a)).toFixed(1)}`)
  }
  return pts.join(' ')
}

export default function DiceWars({ player }) {
    const [page, setPage] = useState('menu') // 'menu' | 'play'
  const [mode, setMode] = useState(() => (MODES[read('dicewars:map')] ? read('dicewars:map') : 'mapMedium'))
  const [difficulty, setDifficulty] = useState(() => (DIFFICULTIES[read('dicewars:level')] ? read('dicewars:level') : 'de'))
  // Số trận thắng tách theo bản đồ và độ khó để không lẫn mức Dễ với mức Khó.
  const winsKey = ['dicewars:wins', player?.type || 'guest', player?.name || 'anon', mode, difficulty].join(':')
  const [wins, setWins] = useState(() => Number(read(winsKey)) || 0)

  useEffect(() => setWins(Number(read(winsKey)) || 0), [winsKey])

  const [state, setState] = useState(null)
  const [selectedId, setSelectedId] = useState(null)
  const [banner, setBanner] = useState({ text: 'Chọn ô Đỏ (≥2 🎲) rồi bấm ô địch kề cạnh để tấn công!', tone: 'info' })
  const [battleFlash, setBattleFlash] = useState(null) // { fromId, toId, won }
  const [reinforcedMap, setReinforcedMap] = useState(null) // { [tileId]: added }
  const [speed, setSpeed] = useState(1) // 1 | 2

  const [started, setStarted] = useState(false) // đã đánh hoặc kết thúc lượt ít nhất một lần

  const sound = useSounds('dicewars')
  const soundRef = useRef(sound)
  soundRef.current = sound

  const stateRef = useRef(state)
  stateRef.current = state

  const speedRef = useRef(speed)
  speedRef.current = speed

  const reportedRef = useRef(false)
  const botTimerRef = useRef(null)

  function clearBotTimer() {
    if (botTimerRef.current) {
      clearTimeout(botTimerRef.current)
      botTimerRef.current = null
    }
  }

  useEffect(() => () => clearBotTimer(), [])

  // Detect game end (player wins all tiles OR player loses all tiles)
  const stats = useMemo(() => (state ? factionStats(state) : []), [state])
  const playerStat = stats[0]
  const playerEliminated = Boolean(state && playerStat && playerStat.tiles === 0)
  const playerWon = Boolean(state && state.winner === 0)
  const isGameOver = Boolean(state && (state.winner !== null || playerEliminated))

  useEffect(() => {
    if (!isGameOver || reportedRef.current) return
    reportedRef.current = true
    clearBotTimer()
    if (playerWon) {
      soundRef.current.play('win')
      const next = (Number(read(winsKey)) || 0) + 1
      save(winsKey, String(next))
      setWins(next)
      finishGame('dicewars', 1)
    } else {
      soundRef.current.play('miss')
      finishGame('dicewars', -1)
    }
  }, [isGameOver, playerWon, winsKey])

  // Automated bot turns
  useEffect(() => {
    if (page !== 'play' || !state || isGameOver || state.turn === 0) return

    clearBotTimer()
    const delay = speedRef.current === 2 ? 260 : 520

    const think = () => {
      // Đang hỏi lại hoặc mở Cách chơi thì máy chờ, không đánh lén.
      if (document.hidden || document.querySelector('dialog[open]')) {
        botTimerRef.current = setTimeout(think, 300)
        return
      }
      const cur = stateRef.current
      if (!cur || cur.turn === 0 || cur.winner !== null) return
      const curStats = factionStats(cur)
      if (curStats[0]?.tiles === 0) return

      const move = botChooseAttack(cur, cur.difficulty)
      if (move) {
        const { state: next, ok, battle } = attackTerritory(cur, move.fromId, move.toId)
        if (ok && battle) {
          const atkF = FACTIONS[battle.attacker]
          const defF = FACTIONS[battle.defender]
          setBattleFlash({ fromId: battle.fromId, toId: battle.toId, won: battle.won })
          setReinforcedMap(null)
          setBanner({
            text: `${atkF.dot} ${battle.atkSum} vs ${defF.dot} ${battle.defSum}`,
            detail: battle.won
              ? `${atkF.short} chiếm ô của ${defF.short}!`
              : `${defF.short} giữ vững lãnh thổ!`,
            tone: battle.defender === 0 && battle.won ? 'loss' : 'info',
          })
          soundRef.current.play(battle.won ? 'flip' : 'miss')
          setState(next)
          return
        }
      }

      // Bot ends its turn and reinforces
      const actingFaction = FACTIONS[cur.turn]
      const { state: next, reinforce } = endTurn(cur)
      setBattleFlash(null)
      if (reinforce && reinforce.added > 0) {
        setReinforcedMap(reinforce.placements)
        setBanner({
          text: `${actingFaction.dot} ${actingFaction.short} nhận +${reinforce.added} 🎲 tiếp viện`,
          detail: next.turn === 0 ? 'Đến lượt bạn!' : `Tới lượt ${FACTIONS[next.turn].short}`,
          tone: 'reinforce',
        })
      } else if (next.turn === 0) {
        setReinforcedMap(null)
        setBanner({ text: 'Đến lượt bạn! Chọn ô Đỏ (≥2 🎲) để tấn công.', tone: 'info' })
      }
      setState(next)
    }
    botTimerRef.current = setTimeout(think, delay)

    return () => clearBotTimer()
  }, [page, state, isGameOver])

  function startNewGame(nextMode = mode, nextDiff = difficulty) {
    clearBotTimer()
    save('dicewars:map', nextMode)
    save('dicewars:level', nextDiff)
    reportedRef.current = false
    const fresh = freshMap(nextMode, { difficulty: nextDiff })
    setState(fresh)
    setStarted(false)
    setSelectedId(null)
    setBattleFlash(null)
    setReinforcedMap(null)
    setBanner({ text: 'Chọn ô Đỏ (≥2 🎲) rồi bấm ô địch kề cạnh để tấn công!', tone: 'info' })
    setPage('play')
  }

  async function backToMenu() {
    if (state && !isGameOver && (state.round > 1 || started)) {
      const ok = await askUser('Thoát ván hiện tại để đổi chế độ?', 'Thoát', 'Ở lại')
      if (!ok) return
    }
    clearBotTimer()
    setSelectedId(null)
    setPage('menu')
  }

  async function handleRestart() {
    if (state && !isGameOver && (state.round > 1 || started)) {
      const ok = await askUser('Tạo bản đồ mới ngay bây giờ?', 'Ván mới', 'Hủy')
      if (!ok) return
    }
    startNewGame(mode, difficulty)
  }

  if (page === 'menu') {
    return (
      <StartScreen path="chiem-lanh-tho" start={() => startNewGame(mode, difficulty)}>
        <Choices title="Bản đồ" options={MODE_OPTIONS} value={mode} onChange={setMode} />
        <Choices title="Độ khó" options={DIFF_OPTIONS} value={difficulty} onChange={setDifficulty} />
      </StartScreen>
    )
  }

  if (!state) return null

  const isPlayerTurn = state.turn === 0 && !isGameOver
  const currentFaction = FACTIONS[state.turn]
  const playerCluster = largestCluster(state, 0)
  const totalTiles = state.tiles.length

  const validTargets = new Set()
  if (isPlayerTurn && selectedId !== null) {
    const sel = state.tiles[selectedId]
    if (sel && sel.owner === 0 && sel.dice >= 2) {
      for (const nb of sel.neighbors) {
        if (canAttack(state, selectedId, nb)) validTargets.add(nb)
      }
    }
  }

  function handleTileClick(tile) {
    if (!isPlayerTurn) return

    // Clicking a highlighted enemy target -> execute attack!
    if (selectedId !== null && validTargets.has(tile.id)) {
      const { state: next, ok, battle } = attackTerritory(state, selectedId, tile.id)
      if (!ok || !battle) return
      setStarted(true)
      const atkF = FACTIONS[battle.attacker]
      const defF = FACTIONS[battle.defender]
      setBattleFlash({ fromId: battle.fromId, toId: battle.toId, won: battle.won })
      setReinforcedMap(null)
      setBanner({
        text: `${atkF.dot} ${battle.atkSum} vs ${defF.dot} ${battle.defSum}`,
        detail: `${battle.won ? 'Chiếm thành công!' : 'Thất bại!'} (${battle.atkRolls.join('+')} vs ${battle.defRolls.join('+')})`,
        tone: battle.won ? 'win' : 'loss',
      })
      soundRef.current.play(battle.won ? 'match' : 'miss')

      // Auto-select conquered tile if it can keep attacking
      const conquered = next.tiles[tile.id]
      if (
        battle.won &&
        next.winner === null &&
        conquered.dice >= 2 &&
        conquered.neighbors.some(nb => next.tiles[nb].owner !== 0)
      ) {
        setSelectedId(tile.id)
      } else {
        setSelectedId(null)
      }
      setState(next)
      return
    }

    // Selecting own tile with >= 2 dice
    if (tile.owner === 0) {
      if (selectedId === tile.id) {
        setSelectedId(null)
      } else if (tile.dice >= 2) {
        const hasEnemy = tile.neighbors.some(nb => state.tiles[nb].owner !== 0)
        if (hasEnemy) {
          setSelectedId(tile.id)
          soundRef.current.play('flip')
        } else {
          setBanner({ text: 'Ô này nằm sâu trong lãnh thổ, không kề địch!', tone: 'info' })
        }
      } else {
        setBanner({ text: 'Cần ít nhất 2 xúc xắc để tấn công!', tone: 'info' })
      }
    }
  }

  function handleEndTurn() {
    if (!isPlayerTurn) return
    setStarted(true)
    const { state: next, reinforce } = endTurn(state)
    setSelectedId(null)
    setBattleFlash(null)
    if (reinforce) {
      setReinforcedMap(reinforce.placements)
      setBanner({
        text: `🔴 Nhận +${reinforce.added} 🎲 tiếp viện (cụm lớn nhất: ${reinforce.bonus})`,
        detail: reinforce.wasted > 0 ? `${reinforce.wasted} xúc xắc tràn mức 8` : undefined,
        tone: 'reinforce',
      })
    }
    soundRef.current.play('flip')
    setState(next)
  }

  const svgWidth = Math.ceil(HEX_W * (state.cols + 0.8))
  const svgHeight = Math.ceil(HEX_V * state.rows + HEX_R * 1.45)

  const arrowCoords =
    battleFlash && state.tiles[battleFlash.fromId] && state.tiles[battleFlash.toId]
      ? {
          from: hexCenter(state.tiles[battleFlash.fromId].col, state.tiles[battleFlash.fromId].row),
          to: hexCenter(state.tiles[battleFlash.toId].col, state.tiles[battleFlash.toId].row),
        }
      : null

  return (
    <main className="dw-wrap">
      <ModeButton onClick={backToMenu}>
        ⚙ Đổi chế độ · {MODES[mode].label} · {DIFFICULTIES[difficulty].label}
      </ModeButton>

      {/* HUD trên cùng */}
      <div className="dw-hud">
        <div className="dw-hud-left">
          <span
            className="dw-pill dw-turn-pill"
            style={{ '--dw-turn-color': currentFaction.color }}
          >
            {currentFaction.dot} Lượt: {currentFaction.short}
          </span>
          <span className="dw-pill">Vòng {state.round}</span>
          <span className="dw-pill" title="Số trận thắng đã lưu">
            🏆 {wins}
          </span>
        </div>
        <div className="dw-hud-right">
          <button
            type="button"
            className="dw-icon-btn"
            onClick={handleRestart}
            title="Chơi bản đồ mới"
            aria-label="Chơi bản đồ mới"
          >
            ↻
          </button>
          <SoundButton sound={sound} />
        </div>
      </div>

      {/* Thanh tỷ lệ lãnh thổ các phe */}
      <div className="dw-factions" aria-label="Lãnh thổ các phe">
        <div className="dw-bar">
          {stats.map(s =>
            s.tiles > 0 ? (
              <div
                key={s.id}
                className="dw-bar-seg"
                style={{
                  width: `${(s.tiles / totalTiles) * 100}%`,
                  background: FACTIONS[s.id].color,
                }}
              />
            ) : null
          )}
        </div>
        <div className="dw-faction-list">
          {stats.map(s => {
            const f = FACTIONS[s.id]
            return (
              <span
                key={s.id}
                className="dw-faction-chip"
                data-active={state.turn === s.id && !isGameOver ? 'true' : undefined}
                data-dead={!s.alive ? 'true' : undefined}
                title={`${f.name}: ${s.tiles} ô, cụm lớn nhất ${s.cluster}`}
              >
                <i className="dw-dot" style={{ background: f.color }} />
                {f.short} {s.tiles}
                {s.alive ? ` (+${s.cluster})` : ''}
              </span>
            )
          })}
        </div>
      </div>

      {/* Thanh thông báo / kết quả xúc xắc */}
      <div className="dw-banner" data-tone={banner.tone} aria-live="polite">
        <span className="dw-roll-vs">{banner.text}</span>
        {banner.detail && <span className="dw-roll-detail">{banner.detail}</span>}
      </div>

      {/* Bản đồ lục giác tương tác */}
      <div className="dw-stage">
        <svg
          className="dw-svg"
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          role="img"
          aria-label="Bản đồ chiến thuật lục giác Chiếm lãnh thổ"
        >
          <defs>
            <marker
              id="dw-arrow"
              viewBox="0 0 10 10"
              refX="7"
              refY="5"
              markerWidth="6"
              markerHeight="6"
              orient="auto-start-reverse"
            >
              <path d="M 0 1 L 10 5 L 0 9 z" fill="#fef08a" stroke="#1b1738" strokeWidth="1" />
            </marker>
          </defs>

          {state.tiles.map(tile => {
            const { x, y } = hexCenter(tile.col, tile.row)
            const f = FACTIONS[tile.owner]
            const isSelected = selectedId === tile.id
            const isTarget = validTargets.has(tile.id)
            const isSelectable =
              isPlayerTurn &&
              tile.owner === 0 &&
              tile.dice >= 2 &&
              tile.neighbors.some(nb => state.tiles[nb].owner !== 0)
            const isBattleFrom = battleFlash?.fromId === tile.id
            const isBattleTo = battleFlash?.toId === tile.id
            const plusDice = reinforcedMap?.[tile.id] || 0

            const cls = [
              'dw-hex-group',
              isSelectable ? 'is-selectable' : '',
              isTarget ? 'is-target' : '',
              isSelected ? 'dw-hex-selected' : '',
              isBattleFrom ? 'dw-hex-battle-from' : '',
              isBattleTo ? 'dw-hex-battle-to' : '',
              plusDice > 0 ? 'dw-hex-reinforced' : '',
            ]
              .filter(Boolean)
              .join(' ')

            return (
              <g
                key={tile.id}
                className={cls}
                onClick={() => handleTileClick(tile)}
                role="button"
                tabIndex={isSelectable || isTarget ? 0 : -1}
                aria-label={`Ô ${tile.id + 1}, phe ${f.name}, ${tile.dice} xúc xắc`}
                onKeyDown={e => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    handleTileClick(tile)
                  }
                }}
              >
                {/* Đế 3D nhẹ */}
                <polygon
                  points={hexPoints(x, y + 4, HEX_R - 1)}
                  fill={f.dark}
                  stroke="#121024"
                  strokeWidth="2"
                />
                {/* Mặt ô lục giác */}
                <polygon
                  className="dw-hex-top"
                  points={hexPoints(x, y, HEX_R - 1)}
                  fill={f.color}
                  stroke="#121024"
                  strokeWidth="2"
                />
                {/* Viền nhấn khi chọn / mục tiêu */}
                {(isSelected || isTarget || isBattleTo) && (
                  <polygon
                    className="dw-hex-ring"
                    points={hexPoints(x, y, HEX_R - 3.5)}
                    fill="none"
                  />
                )}
                {/* Huy hiệu số xúc xắc */}
                <rect
                  className="dw-badge-rect"
                  x={x - 12}
                  y={y - 11}
                  width="24"
                  height="22"
                  rx="6"
                  fill="#fffdf7"
                  stroke="#1b1738"
                  strokeWidth="1.8"
                />
                <text className="dw-badge-text" x={x} y={y + 0.5}>
                  {tile.dice}
                </text>
                {plusDice > 0 && (
                  <text className="dw-plus-text" x={x} y={y - 15}>
                    +{plusDice}
                  </text>
                )}
              </g>
            )
          })}

          {/* Mũi tên giao tranh gần nhất */}
          {arrowCoords && (
            <line
              x1={arrowCoords.from.x}
              y1={arrowCoords.from.y}
              x2={arrowCoords.to.x}
              y2={arrowCoords.to.y}
              stroke="#fef08a"
              strokeWidth="3.2"
              strokeLinecap="round"
              markerEnd="url(#dw-arrow)"
              pointerEvents="none"
              opacity="0.92"
            />
          )}
        </svg>
      </div>

      {/* Kết thúc ván hoặc thanh điều khiển */}
      {isGameOver ? (
        <div className="dw-result" role="status">
          <div className="dw-result-text">
            <strong>{playerWon ? '🎉 Chiến thắng tuyệt đối!' : '💀 Thất bại! Lãnh thổ đã thất thủ'}</strong>
            <small>
              {playerWon
                ? `Bạn đã thống nhất toàn bộ ${totalTiles} ô sau ${state.round} vòng.`
                : 'Lãnh thổ Đỏ đã bị xóa sổ. Thử chiến thuật gom cụm ở ván mới nhé!'}
            </small>
          </div>
          <div className="dw-result-actions">
            <button
              type="button"
              className="dw-primary-btn"
              onClick={() => startNewGame(mode, difficulty)}
            >
              Chơi lại
            </button>
            <button type="button" onClick={() => setPage('menu')}>
              Đổi bản đồ
            </button>
          </div>
        </div>
      ) : (
        <div className="dw-controls">
          <button
            type="button"
            className="dw-end-btn"
            disabled={!isPlayerTurn}
            onClick={handleEndTurn}
          >
            {isPlayerTurn
              ? `Kết thúc lượt (+${playerCluster} 🎲)`
              : `Đang đến lượt ${currentFaction.short}...`}
          </button>
          <button
            type="button"
            className="dw-speed-btn"
            onClick={() => setSpeed(s => (s === 1 ? 2 : 1))}
            title="Tốc độ lượt máy"
            aria-label={`Tốc độ máy ${speed}x`}
          >
            {speed}×
          </button>
        </div>
      )}
    </main>
  )
}
