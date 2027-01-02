import React, { useEffect, useMemo, useRef, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import useSounds from '../memory/useSounds'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import {
  MASCOTS,
  MASCOT_MAP,
  MODES,
  TABLES,
  botPlaceBets,
  clearBets,
  freshGame,
  isBankrupt,
  nextRound,
  placeBet,
  refillCoins,
  rollDice,
  settleRound,
  totalBet,
} from './rules.mjs'
import { Chips, Plate, Tile, formatCoins, formatDelta } from './Table'
import BauCuaOnline from './BauCuaOnline'
import { BANKERS } from './online.mjs'
import { startCode } from '../../rooms'
import './baucua.css'

const PATH = 'bau-cua-tom-ca'

function bestKey(player, table) {
  return `baucua:best:${player?.type || 'guest'}:${player?.name || 'guest'}:${table}`
}

function readBest(player, table) {
  const n = Number(read(bestKey(player, table)))
  return Number.isFinite(n) && n > 0 ? n : 0
}

export default function BauCua({ player }) {
  const [mode, setMode] = useState('solo')
  const [online, setOnline] = useState(() => Boolean(startCode('baucua')))
  const [banker, setBanker] = useState('house')
  const [size, setSize] = useState(4)
  const [table, setTable] = useState('thuong')
  const [game, setGame] = useState(null)
  const [selectedChip, setSelectedChip] = useState(TABLES.thuong.chips[0])
  const [bowlState, setBowlState] = useState('open') // 'open' | 'shaking' | 'covered'
  const [autoOpen, setAutoOpen] = useState(false)
  const [lastBets, setLastBets] = useState(null)
  const [bestRecord, setBestRecord] = useState(() => readBest(player, 'thuong'))

  const sound = useSounds('baucua')
  const pendingDice = useRef(null)
  const shakeTimer = useRef(null)
  const gameRef = useRef(null)
  gameRef.current = game

  useEffect(() => {
    setBestRecord(readBest(player, table))
  }, [player?.type, player?.name, table])

  useEffect(() => () => clearTimeout(shakeTimer.current), [])

  function startSession() {
    if (mode === 'online') {
      sound.prepare()
      setOnline(true)
      return
    }
    clearTimeout(shakeTimer.current)
    pendingDice.current = null
    const g = freshGame({ mode, table })
    setGame(g)
    setSelectedChip(g.chips[0])
    setBowlState('open')
    setLastBets(null)
    sound.prepare()
  }

  async function backToMenu() {
    const g = gameRef.current
    const busy = bowlState !== 'open' || (g && g.mode === 'solo' && totalBet(g.bets) > 0 && g.phase === 'betting')
    if (busy) {
      const ok = await askUser('Thoát ra màn hình chọn chế độ? Ván hiện tại sẽ dừng lại.', 'Đổi chế độ', 'Ở lại')
      if (!ok) return
    }
    clearTimeout(shakeTimer.current)
    pendingDice.current = null
    setGame(null)
    setBowlState('open')
  }

  function revealDice(rolledDice) {
    const current = gameRef.current
    if (!current || current.phase !== 'betting') return
    const settled = settleRound(current, rolledDice)
    setGame(settled)
    setBowlState('open')
    pendingDice.current = null

    const net = settled.lastResult?.playerNet || 0
    if (net > 0) sound.play('win')
    else if (net < 0) sound.play('miss')
    else sound.play('match')

    const key = bestKey(player, settled.table)
    const saved = readBest(player, settled.table)
    if (settled.bestCoins > saved) {
      save(key, String(settled.bestCoins))
      setBestRecord(settled.bestCoins)
    }

  }

  function handleShake() {
    if (!game || game.phase !== 'betting' || bowlState !== 'open') return
    if (game.mode === 'solo' && totalBet(game.bets) === 0) return

    let ready = game
    if (game.mode === 'solo') {
      setLastBets({ ...game.bets })
      ready = botPlaceBets(game)
      setGame(ready)
    }

    const dice = rollDice()
    pendingDice.current = dice
    setBowlState('shaking')
    sound.play('flip')

    const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    const duration = reduced ? 180 : 880

    clearTimeout(shakeTimer.current)
    shakeTimer.current = setTimeout(() => {
      if (autoOpen) {
        revealDice(dice)
      } else {
        setBowlState('covered')
        sound.play('flip')
      }
    }, duration)
  }

  function handleOpenBowl() {
    if (bowlState !== 'covered' || !pendingDice.current) return
    revealDice(pendingDice.current)
  }

  function handleNextRound() {
    if (!game || game.phase !== 'settled') return
    const next = nextRound(game)
    setGame(next)
    setBowlState('open')
    sound.play('flip')
  }

  function handleTileClick(mascotId) {
    if (!game || game.mode !== 'solo' || game.phase !== 'betting' || bowlState !== 'open') return
    const chip = selectedChip <= game.coins ? selectedChip : game.chips.find(c => c <= game.coins)
    if (!chip) return
    const updated = placeBet(game, mascotId, chip)
    if (updated !== game) {
      setGame(updated)
      sound.play('flip')
    }
  }

  function handleClearBets() {
    if (!game || game.mode !== 'solo' || game.phase !== 'betting' || bowlState !== 'open') return
    const updated = clearBets(game)
    if (updated !== game) {
      setGame(updated)
      sound.play('flip')
    }
  }

  function handleRebet() {
    if (!game || !lastBets || game.mode !== 'solo' || game.phase !== 'betting' || bowlState !== 'open') return
    let g = clearBets(game)
    let placed = false
    for (const m of MASCOTS) {
      const amt = lastBets[m.id] || 0
      if (amt > 0 && amt <= g.coins) {
        g = placeBet(g, m.id, amt)
        placed = true
      }
    }
    if (placed) {
      setGame(g)
      sound.play('flip')
    }
  }

  function handleRefill() {
    if (!game || !isBankrupt(game)) return
    setGame(refillCoins(game))
    sound.play('win')
  }

  const playerTotalBet = useMemo(() => (game ? totalBet(game.bets) : 0), [game?.bets])
  const canRebet = Boolean(
    game &&
    game.mode === 'solo' &&
    game.phase === 'betting' &&
    bowlState === 'open' &&
    lastBets &&
    totalBet(lastBets) > 0 &&
    game.coins + playerTotalBet >= game.chips[0]
  )

  if (online) {
    return <BauCuaOnline path={PATH} values={{ banker, table, size }} back={() => { setOnline(false); setMode('online') }} sound={sound} />
  }

  if (!game) {
    return (
      <StartScreen path={PATH} start={startSession}>
        <Choices
          title="Chế độ chơi"
          value={mode}
          onChange={setMode}
          columns={3}
          options={[
            ['solo', MODES.solo.name, MODES.solo.note],
            ['banker', MODES.banker.name, MODES.banker.note],
            ['online', 'Online', '2–6 người'],
          ]}
        />
        <Choices
          title="Mức bàn"
          value={table}
          onChange={setTable}
          columns={2}
          options={[
            ['thuong', TABLES.thuong.name, TABLES.thuong.note],
            ['vip', TABLES.vip.name, TABLES.vip.note],
          ]}
        />
        {mode === 'online' && (
          <>
            <Choices title="Nhà cái" value={banker} onChange={setBanker} columns={2} options={BANKERS} />
            <Choices title="Số người · Máy bù chỗ" value={size} onChange={setSize} options={[2, 3, 4, 5, 6].map(n => [n, `${n} người`])} />
          </>
        )}
        {mode !== 'online' && bestRecord > 0 && (
          <p className="bc-note">
            🏆 Kỷ lục {TABLES[table].name}: {formatCoins(bestRecord)} xu
          </p>
        )}
      </StartScreen>
    )
  }

  const bankrupt = isBankrupt(game)
  const counts = game.phase === 'settled' ? game.lastResult?.counts : null
  const net = game.lastResult?.playerNet ?? 0
  const modeDetail = `${MODES[game.mode].name} · ${TABLES[game.table].name}`

  let bannerText = ''
  let bannerTone = ''
  if (bowlState === 'shaking') {
    bannerText = 'Đang xóc bát... Cầu may đầu xuân!'
  } else if (bowlState === 'covered') {
    bannerText = 'Đã xóc xong! Chạm vào bát hoặc bấm "Mở bát".'
  } else if (game.phase === 'settled') {
    const diceText = game.dice.map(id => MASCOT_MAP[id].name).join(' · ')
    if (net > 0) {
      bannerText = `🎉 ${diceText} — Thắng ${formatDelta(net)} xu!`
      bannerTone = 'bc-banner-win'
    } else if (net < 0) {
      bannerText = `${diceText} — Mất ${formatCoins(Math.abs(net))} xu.`
      bannerTone = 'bc-banner-lose'
    } else {
      bannerText = `${diceText} — Hòa vốn ván này!`
    }
  } else if (bankrupt) {
    bannerText = 'Hết xu rồi! Nhận lì xì đầu xuân để chơi tiếp nhé.'
  } else if (game.mode === 'solo') {
    bannerText = playerTotalBet > 0
      ? `Đã đặt ${formatCoins(playerTotalBet)} xu · Sẵn sàng xóc bát!`
      : 'Chọn mức phỉnh rồi bấm vào linh vật để đặt cược.'
  } else {
    const botPool = game.bots.reduce((s, b) => s + totalBet(b.bets), 0)
    bannerText = `3 nhà con đã đặt tổng ${formatCoins(botPool)} xu · Bấm Xóc bát!`
  }

  return (
    <main className="bc-page" aria-label="Bầu cua tôm cá 3D">
      <ModeButton onClick={backToMenu}>{`⚙ Đổi chế độ · ${modeDetail}`}</ModeButton>

      {/* Thanh thông số */}
      <div className="bc-hud">
        <div className="bc-stats">
          <span className="bc-pill bc-pill-coins" aria-label="Số xu hiện có">
            🪙 {formatCoins(game.coins)} xu
          </span>
          <span className="bc-pill" aria-label="Số xu cao nhất">
            🏆 {formatCoins(Math.max(bestRecord, game.bestCoins))}
          </span>
          <span className="bc-pill">Ván {game.round}</span>
          {game.streak >= 2 && (
            <span className="bc-pill bc-pill-streak">🔥 Chuỗi +{game.streak}</span>
          )}
        </div>
        <div className="bc-hud-right">
          <SoundButton sound={sound} />
        </div>
      </div>

      {/* Sân khấu bát đĩa 3D */}
      <div className="bc-arena">
        <div className="bc-arena-head">
          <span className="bc-role-tag">
            {game.mode === 'banker' ? '👑 Bạn làm cái' : '🎲 Bạn đặt cược'} · {TABLES[game.table].name}
          </span>
          <label className="bc-auto-toggle">
            <input
              type="checkbox"
              checked={autoOpen}
              onChange={e => setAutoOpen(e.target.checked)}
            />
            Tự mở bát
          </label>
        </div>

        <Plate dice={game.dice} bowl={bowlState} settled={game.phase === 'settled'} round={game.round} open={handleOpenBowl} />

        <div className={`bc-banner ${bannerTone}`} role="status" aria-live="polite">
          {bannerText}
        </div>

        <div className="bc-actions">
          {bankrupt && bowlState === 'open' && (
            <button type="button" className="bc-btn-refill" onClick={handleRefill}>
              🧧 Nhận lì xì +{formatCoins(game.startingCoins)} xu
            </button>
          )}

          {!bankrupt && game.phase === 'betting' && bowlState === 'open' && (
            <button
              type="button"
              className="bc-btn-main"
              disabled={game.mode === 'solo' && playerTotalBet === 0}
              onClick={handleShake}
            >
              🎲 Xóc bát
            </button>
          )}

          {bowlState === 'covered' && (
            <button type="button" className="bc-btn-main" onClick={handleOpenBowl}>
              👐 Mở bát
            </button>
          )}

          {game.phase === 'settled' && (
            <button type="button" className="bc-btn-main" onClick={handleNextRound}>
              ▶ Ván tiếp theo
            </button>
          )}
        </div>
      </div>

      {/* Thanh chọn phỉnh (chế độ Đặt cược) */}
      {game.mode === 'solo' && (
        <Chips
          chips={game.chips}
          value={selectedChip}
          change={setSelectedChip}
          disabled={chip => game.phase !== 'betting' || bowlState !== 'open' || chip > game.coins}
        >
            <button
              type="button"
              className="bc-btn-sub"
              disabled={!canRebet}
              onClick={handleRebet}
            >
              Đặt lại
            </button>
            <button
              type="button"
              className="bc-btn-sub"
              disabled={game.phase !== 'betting' || bowlState !== 'open' || playerTotalBet === 0}
              onClick={handleClearBets}
            >
              Xóa cược
            </button>
        </Chips>
      )}

      {/* Bàn cược 6 linh vật */}
      <div className="bc-board" role="group" aria-label="Bàn đặt cược 6 linh vật">
        {MASCOTS.map(m => {
          const myBet = game.bets[m.id] || 0
          const hitCount = counts ? counts[m.id] : 0
          const botChips = game.bots
            .filter(b => (b.bets[m.id] || 0) > 0)
            .map(b => ({ id: b.id, name: b.name, color: b.color, amount: b.bets[m.id] }))
          const interactive = game.mode === 'solo' && game.phase === 'betting' && bowlState === 'open' && !bankrupt

          return (
            <Tile key={m.id} mascot={m} bet={myBet} hits={hitCount} others={botChips} disabled={!interactive} onClick={() => handleTileClick(m.id)} />
          )
        })}
      </div>

      {/* Bảng 3 người chơi máy */}
      <div className="bc-bots" aria-label="Người chơi máy cùng bàn">
        {game.bots.map(bot => {
          const stake = totalBet(bot.bets)
          return (
            <div key={bot.id} className="bc-bot-card">
              <div className="bc-bot-head">
                <span className="bc-bot-dot" style={{ backgroundColor: bot.color }} aria-hidden="true" />
                <span>{bot.name}</span>
              </div>
              <div className="bc-bot-meta">
                <span>🪙 {formatCoins(bot.coins)}</span>
                {game.phase === 'settled' ? (
                  <span className={bot.lastNet > 0 ? 'bc-net-pos' : bot.lastNet < 0 ? 'bc-net-neg' : ''}>
                    {formatDelta(bot.lastNet)}
                  </span>
                ) : (
                  <span>{stake > 0 ? `Cược ${stake}` : 'Chờ xóc'}</span>
                )}
              </div>
            </div>
          )
        })}
      </div>

      {/* Lịch sử ván */}
      {game.history.length > 0 && (
        <div className="bc-history">
          <div className="bc-history-title">Lịch sử gần đây</div>
          <div className="bc-history-list">
            {game.history.map(item => (
              <div key={item.round} className="bc-history-item">
                <span>#{item.round}</span>
                <span>{item.dice.map(id => MASCOT_MAP[id].emoji).join('')}</span>
                <span className={item.net > 0 ? 'bc-net-pos' : item.net < 0 ? 'bc-net-neg' : ''}>
                  {formatDelta(item.net)}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </main>
  )
}
