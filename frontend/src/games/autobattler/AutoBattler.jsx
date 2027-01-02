import React, { useEffect, useRef, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import useSounds from '../memory/useSounds'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import { finishGame } from '../../results'
import { UNIT_BY_ID, TRAITS, getUnitStats } from './units.mjs'
import {
  BOARD_ROWS,
  BOARD_COLS,
  PLAYER_MIN_ROW,
  CAMPAIGN_ROUNDS,
  REROLL_COST,
  XP_COST,
  MAX_LEVEL,
  createGame,
  createRng,
  buyUnit,
  sellUnit,
  moveUnit,
  autoDeploy,
  rerollShop,
  buyXp,
  computeSynergies,
  simulateBattle,
  resolveRound,
  getMaxUnits,
  getXpToNext,
  getSellValue,
} from './rules.mjs'
import './autobattler.css'

const MODE_OPTIONS = [
  ['campaign', '10 Vòng', 'Vượt 10 đợt địch'],
  ['endless', 'Vô tận', 'Sống sót dài nhất'],
]

const DIFF_OPTIONS = [
  ['thuong', 'Thường', 'Cân bằng'],
  ['kho', 'Khó', 'Địch mạnh hơn'],
]

const starsText = star => '★'.repeat(star)

export default function AutoBattler({ player }) {
  const bestKey = `autobattler:best:${player?.type || 'guest'}:${player?.name || 'anon'}`
  const [page, setPage] = useState('menu') // 'menu' | 'play'
  const [mode, setMode] = useState('campaign')
  const [difficulty, setDifficulty] = useState('thuong')

  const sound = useSounds('autobattler')
  const soundRef = useRef(sound)
  soundRef.current = sound

  const gameRef = useRef(null)
  const rngRef = useRef(createRng(1))
  const [, setTick] = useState(0)
  const refresh = () => setTick(n => n + 1)

  const [selected, setSelected] = useState(null) // { zone: 'board', uid } | { zone: 'bench', index }
  const [banner, setBanner] = useState(null) // { text, tone }
  const [speed, setSpeed] = useState(1) // 1 | 2
  const speedRef = useRef(1)
  speedRef.current = speed

  // Trạng thái phát lại trận đấu
  const [battleView, setBattleView] = useState(null)
  const battleTimerRef = useRef(null)
  const simRef = useRef(null)

  const recordKey = `${bestKey}:${mode}:${difficulty}`
  const bestRound = Number(read(recordKey)) || 0

  function saveBest(roundReached) {
    if (roundReached > bestRound) {
      save(recordKey, String(roundReached))
    }
  }

  function clearBattleTimer() {
    if (battleTimerRef.current) {
      clearTimeout(battleTimerRef.current)
      battleTimerRef.current = null
    }
  }

  useEffect(() => () => clearBattleTimer(), [])

  function startNewGame() {
    clearBattleTimer()
    const seed = (Date.now() & 0x7fffffff) || 1
    rngRef.current = createRng(seed + 17)
    gameRef.current = createGame({ mode, difficulty, seed })
    setSelected(null)
    setBattleView(null)
    setBanner({ text: 'Mua tướng và xếp lên 2 hàng dưới, rồi bấm Chiến đấu!', tone: 'info' })
    setPage('play')
    refresh()
  }

  async function backToMenu() {
    const g = gameRef.current
    if (g && g.phase !== 'over' && g.round > 1) {
      const ok = await askUser('Thoát ván hiện tại để đổi chế độ?', 'Thoát', 'Ở lại')
      if (!ok) return
    }
    clearBattleTimer()
    setBattleView(null)
    setSelected(null)
    setPage('menu')
  }

  if (page === 'menu') {
    return (
      <StartScreen path="co-tu-dong" start={startNewGame}>
        <Choices title="Chế độ chơi" options={MODE_OPTIONS} value={mode} onChange={setMode} />
        <Choices title="Độ khó" options={DIFF_OPTIONS} value={difficulty} onChange={setDifficulty} />
      </StartScreen>
    )
  }

  const g = gameRef.current
  if (!g) return null

  const maxUnits = getMaxUnits(g.level)
  const xpNeed = getXpToNext(g.level)
  const synergies = computeSynergies(g.board)

  // Đếm số bản sao hiện có để đánh dấu "Ghép!" trên thẻ cửa hàng
  const ownedCounts = {}
  for (const u of g.board) {
    if (u.star === 1) ownedCounts[u.unitId] = (ownedCounts[u.unitId] || 0) + 1
  }
  for (const u of g.bench) {
    if (u && u.star === 1) ownedCounts[u.unitId] = (ownedCounts[u.unitId] || 0) + 1
  }

  function findSelectedUnit() {
    if (!selected) return null
    if (selected.zone === 'bench') {
      const u = g.bench[selected.index]
      return u ? { ...u, location: selected } : null
    }
    const u = g.board.find(item => item.uid === selected.uid)
    return u ? { ...u, location: selected } : null
  }

  const selectedUnit = g.phase === 'prep' ? findSelectedUnit() : null

  function handleBuy(shopIndex) {
    if (g.phase !== 'prep') return
    const res = buyUnit(g, shopIndex)
    if (!res.ok) {
      if (res.reason === 'no-gold') setBanner({ text: 'Chưa đủ vàng để mua tướng này.', tone: 'loss' })
      else if (res.reason === 'bench-full') setBanner({ text: 'Hàng chờ đã đầy! Hãy đặt lên bàn hoặc bán bớt.', tone: 'loss' })
      soundRef.current.play('miss')
      return
    }
    if (res.merged.length > 0) {
      const top = res.merged[res.merged.length - 1]
      const def = UNIT_BY_ID[top.unitId]
      setBanner({ text: `✨ Nâng cấp thành công: ${def.icon} ${def.name} ${starsText(top.star)}!`, tone: 'win' })
      soundRef.current.play('match')
    } else {
      soundRef.current.play('flip')
    }
    setSelected(null)
    refresh()
  }

  function handleReroll() {
    if (g.phase !== 'prep') return
    const res = rerollShop(g, rngRef.current)
    if (!res.ok) {
      setBanner({ text: `Cần ${REROLL_COST} vàng để đổi cửa hàng.`, tone: 'loss' })
      soundRef.current.play('miss')
      return
    }
    soundRef.current.play('flip')
    refresh()
  }

  function handleBuyXp() {
    if (g.phase !== 'prep') return
    const res = buyXp(g)
    if (!res.ok) {
      if (res.reason === 'no-gold') setBanner({ text: `Cần ${XP_COST} vàng để mua kinh nghiệm.`, tone: 'loss' })
      soundRef.current.play('miss')
      return
    }
    if (res.leveled) {
      setBanner({ text: `⬆️ Lên cấp ${g.level}! Tối đa ${getMaxUnits(g.level)} tướng trên bàn.`, tone: 'win' })
      soundRef.current.play('match')
    } else {
      soundRef.current.play('flip')
    }
    refresh()
  }

  function handleSellSelected() {
    if (!selectedUnit || g.phase !== 'prep') return
    const res = sellUnit(g, selectedUnit.location)
    if (res.ok) {
      const def = UNIT_BY_ID[res.unit.unitId]
      setBanner({ text: `Đã bán ${def.name} (+${res.refund} vàng).`, tone: 'info' })
      soundRef.current.play('flip')
      setSelected(null)
      refresh()
    }
  }

  function handleBoardClick(row, col) {
    if (g.phase !== 'prep' || row < PLAYER_MIN_ROW) return
    const occupant = g.board.find(u => u.row === row && u.col === col)

    if (!selected) {
      if (occupant) {
        setSelected({ zone: 'board', uid: occupant.uid })
        soundRef.current.play('flip')
      }
      return
    }

    if (selected.zone === 'board' && occupant && occupant.uid === selected.uid) {
      setSelected(null)
      return
    }

    const res = moveUnit(g, selected, { zone: 'board', row, col })
    if (!res.ok) {
      if (res.reason === 'board-full') {
        setBanner({ text: `Đội hình đã đủ ${maxUnits}/${maxUnits} tướng! Hãy lên cấp hoặc đổi chỗ tướng đang đứng.`, tone: 'loss' })
      }
      soundRef.current.play('miss')
      return
    }
    soundRef.current.play('flip')
    setSelected(null)
    refresh()
  }

  function handleBenchClick(index) {
    if (g.phase !== 'prep') return
    const occupant = g.bench[index]

    if (!selected) {
      if (occupant) {
        setSelected({ zone: 'bench', index })
        soundRef.current.play('flip')
      }
      return
    }

    if (selected.zone === 'bench' && selected.index === index) {
      setSelected(null)
      return
    }

    const res = moveUnit(g, selected, { zone: 'bench', index })
    if (res.ok) {
      soundRef.current.play('flip')
      setSelected(null)
      refresh()
    }
  }

  function finishBattlePlayback(sim) {
    clearBattleTimer()
    simRef.current = null
    const prevRound = g.round
    const outcome = resolveRound(g, sim, rngRef.current)
    setBattleView(null)

    if (outcome.over) {
      saveBest(prevRound)
      finishGame('autobattler', outcome.won ? 1 : -1)
      soundRef.current.play(outcome.won ? 'win' : 'miss')
      setBanner({
        text: outcome.won
          ? `🏆 Chiến thắng! Bạn đã vượt qua cả ${CAMPAIGN_ROUNDS} vòng đấu!`
          : `💀 Hết máu ở vòng ${prevRound}.`,
        tone: outcome.won ? 'win' : 'loss',
      })
    } else {
      saveBest(prevRound)
      const inc = outcome.income
      const wonRound = sim.winner === 'player'
      soundRef.current.play(wonRound ? 'win' : 'miss')
      const parts = [`+${inc.base} cơ bản`]
      if (inc.interest > 0) parts.push(`+${inc.interest} lãi`)
      if (inc.streakBonus > 0) parts.push(`+${inc.streakBonus} chuỗi`)
      if (inc.winBonus > 0) parts.push(`+${inc.winBonus} thắng`)
      setBanner({
        text: wonRound
          ? `✅ Thắng vòng ${prevRound}! Thu nhập +${inc.total} vàng (${parts.join(', ')}).`
          : `💥 Thua vòng ${prevRound} (-${sim.damage} máu). Thu nhập +${inc.total} vàng (${parts.join(', ')}).`,
        tone: wonRound ? 'win' : 'loss',
      })
    }
    refresh()
  }

  function startBattle() {
    if (g.phase !== 'prep') return
    setSelected(null)
    // Tự động đưa tướng từ hàng chờ lên bàn nếu còn chỗ trống
    autoDeploy(g)
    if (g.board.length === 0) {
      setBanner({ text: 'Hãy mua ít nhất 1 tướng trước khi chiến đấu!', tone: 'loss' })
      soundRef.current.play('miss')
      return
    }

    g.phase = 'battle'
    const sim = simulateBattle(g.board, g.enemies, g.seed + g.round * 97)
    simRef.current = sim

    const actorsMap = new Map()
    for (const a of sim.initialActors) {
      actorsMap.set(a.uid, { ...a, alive: true, acting: null })
    }

    setBattleView({
      actors: Array.from(actorsMap.values()),
      popups: [],
    })
    setBanner({ text: `⚔️ Vòng ${g.round} đang giao tranh...`, tone: 'info' })
    refresh()

    // Gom sự kiện theo từng tick để phát lại mượt mà
    const byTick = new Map()
    for (const ev of sim.events) {
      if (!byTick.has(ev.tick)) byTick.set(ev.tick, [])
      byTick.get(ev.tick).push(ev)
    }
    const ticks = Array.from(byTick.keys()).sort((a, b) => a - b)
    let cursor = 0
    let popupId = 1

    function step() {
      if (cursor >= ticks.length) {
        battleTimerRef.current = setTimeout(() => finishBattlePlayback(sim), 520)
        return
      }

      const evs = byTick.get(ticks[cursor++])
      for (const a of actorsMap.values()) a.acting = null
      const popups = []

      for (const ev of evs) {
        if (ev.type === 'move') {
          const actor = actorsMap.get(ev.unitId)
          if (actor) {
            actor.row = ev.toRow
            actor.col = ev.toCol
          }
        } else if (ev.type === 'attack') {
          const atk = actorsMap.get(ev.attackerId)
          const tgt = actorsMap.get(ev.targetId)
          if (atk) atk.acting = 'attack'
          if (tgt) {
            tgt.hp = ev.targetHp
            tgt.acting = 'hit'
            popups.push({
              id: popupId++,
              row: tgt.row,
              col: tgt.col,
              text: ev.crit ? `-${ev.damage}!` : `-${ev.damage}`,
              crit: ev.crit,
            })
          }
        } else if (ev.type === 'death') {
          const dead = actorsMap.get(ev.unitId)
          if (dead) {
            dead.alive = false
            dead.hp = 0
          }
        }
      }

      setBattleView({
        actors: Array.from(actorsMap.values()).map(a => ({ ...a })),
        popups,
      })

      const delay = speedRef.current === 2 ? 110 : 220
      battleTimerRef.current = setTimeout(step, delay)
    }

    battleTimerRef.current = setTimeout(step, 260)
  }

  function skipBattle() {
    if (g.phase === 'battle' && simRef.current) {
      finishBattlePlayback(simRef.current)
    }
  }

  // Dữ liệu hiển thị trên lưới 4x5
  const gridActors = new Map()
  if (g.phase === 'battle' && battleView) {
    for (const a of battleView.actors) {
      const key = `${a.row},${a.col}`
      // Nếu ô có tướng sống, ưu tiên hiển thị tướng sống hơn xác đã hạ
      const existing = gridActors.get(key)
      if (!existing || (!existing.alive && a.alive)) {
        gridActors.set(key, a)
      }
    }
  } else {
    for (const e of g.enemies) {
      const stats = getUnitStats(e.unitId, e.star)
      gridActors.set(`${e.row},${e.col}`, {
        uid: e.uid,
        unitId: e.unitId,
        name: stats.name,
        icon: stats.icon,
        star: e.star,
        side: 'enemy',
        hp: stats.maxHp,
        maxHp: stats.maxHp,
        alive: true,
      })
    }
    for (const p of g.board) {
      const stats = getUnitStats(p.unitId, p.star)
      gridActors.set(`${p.row},${p.col}`, {
        uid: p.uid,
        unitId: p.unitId,
        name: stats.name,
        icon: stats.icon,
        star: p.star,
        side: 'player',
        hp: stats.maxHp,
        maxHp: stats.maxHp,
        alive: true,
      })
    }
  }

  const modeLabel = `${mode === 'campaign' ? '10 Vòng' : 'Vô tận'} · ${difficulty === 'kho' ? 'Khó' : 'Thường'}`

  return (
    <main className="ab-wrap">
      <ModeButton onClick={backToMenu}>Đổi chế độ · {modeLabel}</ModeButton>

      {/* Thanh chỉ số chính */}
      <div className="ab-hud">
        <div className="ab-hud-stats">
          <span className="ab-pill">
            ⚔️ Vòng {g.round}{mode === 'campaign' ? `/${CAMPAIGN_ROUNDS}` : ''}
          </span>
          <span className="ab-pill ab-pill-hp">❤️ {g.hp}</span>
          <span className="ab-pill ab-pill-gold">🪙 {g.gold}</span>
          <span className="ab-pill">
            ⭐ Cấp {g.level} ({g.board.length}/{maxUnits})
          </span>
          {g.streak !== 0 && (
            <span className="ab-pill ab-pill-streak">
              {g.streak > 0 ? `🔥+${g.streak}` : `❄️${g.streak}`}
            </span>
          )}
        </div>
        <div className="ab-hud-actions">
          <SoundButton sound={sound} />
        </div>
      </div>

      {/* Tộc / Hệ đang kích hoạt */}
      <div className="ab-synergies" aria-label="Tộc hệ kích hoạt">
        {synergies.list.length === 0 ? (
          <span className="ab-trait-empty">
            Đặt 2 hoặc 4 tướng cùng tộc/hệ lên bàn để kích hoạt hiệu ứng
          </span>
        ) : (
          synergies.list.map(t => (
            <span
              key={t.id}
              className="ab-trait"
              data-tier={t.tier}
              title={`${t.id} (${t.count}/${t.tiers[1]}): ${t.desc}`}
            >
              <span>{t.icon}</span>
              <span>{t.id}</span>
              <span>
                {t.count}/{t.count >= t.tiers[0] ? t.tiers[1] : t.tiers[0]}
              </span>
            </span>
          ))
        )}
      </div>

      {banner && (
        <div className="ab-banner" data-tone={banner.tone} role="status">
          {banner.text}
        </div>
      )}

      {/* Bàn cờ 4x5 */}
      <div className="ab-board" role="grid" aria-label="Bàn cờ 4 hàng 5 cột">
        {Array.from({ length: BOARD_ROWS * BOARD_COLS }, (_, idx) => {
          const row = Math.floor(idx / BOARD_COLS)
          const col = idx % BOARD_COLS
          const isPlayerSide = row >= PLAYER_MIN_ROW
          const actor = gridActors.get(`${row},${col}`)
          const isSelected =
            g.phase === 'prep' &&
            selected?.zone === 'board' &&
            actor?.side === 'player' &&
            selected.uid === actor.uid
          const isTarget = g.phase === 'prep' && isPlayerSide && !!selected && !isSelected
          const cellPopups =
            battleView?.popups.filter(p => p.row === row && p.col === col) || []

          return (
            <button
              key={`${row}-${col}`}
              type="button"
              className="ab-tile"
              data-side={isPlayerSide ? 'player' : 'enemy'}
              data-selected={isSelected ? '1' : undefined}
              data-target={isTarget ? '1' : undefined}
              onClick={() => handleBoardClick(row, col)}
              aria-label={
                actor
                  ? `${actor.name} ${actor.star} sao hàng ${row + 1} cột ${col + 1}`
                  : `Ô hàng ${row + 1} cột ${col + 1}`
              }
            >
              {actor && (
                <div
                  className="ab-unit"
                  data-side={actor.side}
                  data-star={actor.star}
                  data-acting={actor.acting || undefined}
                  data-dead={!actor.alive ? '1' : undefined}
                >
                  <span className="ab-unit-stars">{starsText(actor.star)}</span>
                  <span className="ab-unit-icon">{actor.icon}</span>
                  <span className="ab-unit-name">{actor.name}</span>
                  {g.phase === 'battle' && (
                    <div className="ab-hpbar">
                      <div
                        className="ab-hpbar-fill"
                        style={{ width: `${Math.max(0, Math.round((actor.hp / actor.maxHp) * 100))}%` }}
                      />
                    </div>
                  )}
                </div>
              )}
              {cellPopups.map(p => (
                <span key={p.id} className="ab-dmg" data-crit={p.crit ? '1' : undefined}>
                  {p.text}
                </span>
              ))}
            </button>
          )
        })}
      </div>

      {/* Màn hình kết thúc ván */}
      {g.phase === 'over' ? (
        <div className="ab-gameover">
          <h2>{g.won ? '🏆 Đại Thắng!' : '💀 Kết Thúc'}</h2>
          <p>
            Đạt vòng <strong>{g.round}</strong> · Kỷ lục: <strong>vòng {Math.max(bestRound, g.round)}</strong>
          </p>
          <div className="ab-gameover-actions">
            <button type="button" className="ab-btn ab-btn-primary" onClick={startNewGame}>
              🔄 Chơi lại
            </button>
            <button type="button" className="ab-btn" onClick={() => setPage('menu')}>
              ⚙ Đổi chế độ
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Thanh nút Chiến đấu / Tốc độ */}
          <div className="ab-controls">
            {g.phase === 'prep' ? (
              <>
                <button
                  type="button"
                  className="ab-btn"
                  disabled={g.level >= MAX_LEVEL || g.gold < XP_COST}
                  onClick={handleBuyXp}
                >
                  ⬆️ Cấp ({XP_COST}🪙) {g.level < MAX_LEVEL ? `${g.xp}/${xpNeed}` : 'Tối đa'}
                </button>
                <button
                  type="button"
                  className="ab-btn ab-btn-primary ab-fight-btn"
                  onClick={startBattle}
                >
                  ⚔️ Chiến đấu!
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  className="ab-btn ab-btn-accent"
                  onClick={() => setSpeed(s => (s === 1 ? 2 : 1))}
                >
                  ⏩ Tốc độ {speed}×
                </button>
                <button
                  type="button"
                  className="ab-btn ab-fight-btn"
                  onClick={skipBattle}
                >
                  ⏭ Bỏ qua hoạt ảnh
                </button>
              </>
            )}
          </div>

          {/* Thông tin tướng đang chọn + nút Bán */}
          {selectedUnit && (() => {
            const st = getUnitStats(selectedUnit.unitId, selectedUnit.star)
            const refund = getSellValue(selectedUnit.unitId, selectedUnit.star)
            return (
              <div className="ab-inspect">
                <div className="ab-inspect-meta">
                  <strong>
                    {st.icon} {st.name} {starsText(st.star)} ({st.traits.join(' · ')})
                  </strong>
                  <span>
                    ❤️ {st.maxHp} · ⚔️ {st.atk} · 🎯 Tầm {st.range} · ⚡ {st.speed}/s
                  </span>
                </div>
                <button type="button" className="ab-btn ab-btn-danger" onClick={handleSellSelected}>
                  💰 Bán (+{refund}🪙)
                </button>
              </div>
            )
          })()}

          {/* Hàng chờ 5 ô */}
          <div className="ab-section-head">
            <span>Hàng chờ (chạm tướng rồi chạm ô bàn cờ để xếp)</span>
            <span>Kỷ lục: Vòng {bestRound}</span>
          </div>
          <div className="ab-bench" aria-label="Hàng chờ 5 ô">
            {g.bench.map((u, idx) => {
              const isSel = selected?.zone === 'bench' && selected.index === idx
              const def = u ? UNIT_BY_ID[u.unitId] : null
              return (
                <button
                  key={idx}
                  type="button"
                  className="ab-bench-slot"
                  data-selected={isSel ? '1' : undefined}
                  onClick={() => handleBenchClick(idx)}
                  disabled={g.phase !== 'prep'}
                  aria-label={def ? `${def.name} ${u.star} sao ở hàng chờ ${idx + 1}` : `Ô chờ trống ${idx + 1}`}
                >
                  {u && def && (
                    <div className="ab-unit" data-side="player" data-star={u.star}>
                      <span className="ab-unit-stars">{starsText(u.star)}</span>
                      <span className="ab-unit-icon">{def.icon}</span>
                      <span className="ab-unit-name">{def.name}</span>
                    </div>
                  )}
                </button>
              )
            })}
          </div>

          {/* Cửa hàng 4 thẻ */}
          <div className="ab-shop-box">
            <div className="ab-shop-actions">
              <span className="ab-section-head">
                🏪 Cửa hàng · Lãi: +{Math.min(3, Math.floor(g.gold / 10))}🪙
              </span>
              <button
                type="button"
                className="ab-btn ab-btn-accent"
                disabled={g.phase !== 'prep' || g.gold < REROLL_COST}
                onClick={handleReroll}
              >
                🎲 Đổi ({REROLL_COST}🪙)
              </button>
            </div>
            <div className="ab-shop-grid">
              {g.shop.map((slot, idx) => {
                if (!slot || slot.bought) {
                  return (
                    <button key={idx} type="button" className="ab-card" disabled>
                      <span className="ab-card-icon">·</span>
                      <span className="ab-card-name">Đã mua</span>
                    </button>
                  )
                }
                const def = UNIT_BY_ID[slot.unitId]
                const owned = ownedCounts[slot.unitId] || 0
                const canAfford = g.gold >= def.cost
                return (
                  <button
                    key={idx}
                    type="button"
                    className="ab-card"
                    data-cost={def.cost}
                    data-pair={owned >= 1 ? '1' : undefined}
                    disabled={g.phase !== 'prep' || !canAfford}
                    onClick={() => handleBuy(idx)}
                  >
                    {owned >= 1 && (
                      <span className="ab-card-pair">{owned >= 2 ? 'GHÉP!' : '×1'}</span>
                    )}
                    <span className="ab-card-cost">{def.cost}🪙</span>
                    <span className="ab-card-icon">{def.icon}</span>
                    <span className="ab-card-name">{def.name}</span>
                    <span className="ab-card-traits">
                      {TRAITS[def.traits[0]].icon} {TRAITS[def.traits[1]].icon}
                    </span>
                  </button>
                )
              })}
            </div>
          </div>
        </>
      )}
    </main>
  )
}
