import React, { useEffect, useMemo, useRef, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import useSounds from '../memory/useSounds'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import { finishGame } from '../../results'
import {
  MODES,
  SUIT_COLOR,
  SUIT_SYMBOL,
  TABLES,
  bankerInspect,
  clearBet,
  dealRound,
  evalHand,
  freshTable,
  hitCard,
  isBankrupt,
  nextRound,
  placeBet,
  refillCoins,
  settleRound,
  standHand,
} from './rules.mjs'
import './xidach.css'

const PATH = 'xi-dach'

function bestKey(player, table) {
  return `xidach:best:${player?.type || 'guest'}:${player?.name || 'guest'}:${table}`
}

function readBest(player, table) {
  const n = Number(read(bestKey(player, table)))
  return Number.isFinite(n) && n > 0 ? n : 0
}

function formatCoins(n) {
  return Number(n || 0).toLocaleString('vi-VN')
}

function formatDelta(n) {
  if (n > 0) return `+${formatCoins(n)}`
  if (n < 0) return `-${formatCoins(Math.abs(n))}`
  return '0'
}

function PlayingCard({ card, hidden = false, small = false, flipped = false }) {
  if (hidden) {
    return (
      <div
        className={`xd-card xd-card-back${small ? ' xd-card-sm' : ''}`}
        aria-label="Lá bài úp"
      />
    )
  }
  const color = SUIT_COLOR[card.suit]
  const symbol = SUIT_SYMBOL[card.suit]
  return (
    <div
      className={`xd-card xd-card-${color}${small ? ' xd-card-sm' : ''}${flipped ? ' xd-card-flip' : ''}`}
      aria-label={`${card.rank} ${symbol}`}
    >
      <div className="xd-card-corner">
        <span className="xd-card-rank">{card.rank}</span>
        <span className="xd-card-suit-sm">{symbol}</span>
      </div>
      <span className="xd-card-center" aria-hidden="true">
        {symbol}
      </span>
      <div className="xd-card-corner xd-card-corner-br" aria-hidden="true">
        <span className="xd-card-rank">{card.rank}</span>
      </div>
    </div>
  )
}

function HandBadge({ handEval, hidden = false, count = 0 }) {
  if (hidden) {
    return <span className="xd-badge xd-badge-hidden">{count > 0 ? `${count} lá úp` : 'Chờ chia'}</span>
  }
  if (!handEval || handEval.cardCount === 0) {
    return <span className="xd-badge xd-badge-hidden">Chờ chia</span>
  }
  const label =
    handEval.rank === 'xi_bang'
      ? '✨ XÌ BÀNG! (2×)'
      : handEval.rank === 'xi_dach'
        ? '🔥 XÌ DÁCH! (2×)'
        : handEval.rank === 'ngu_linh'
          ? `🐉 NGŨ LINH (${handEval.score})`
          : handEval.rank === 'quac'
            ? `💥 QUẮC (${handEval.score})`
            : handEval.rank === 'non'
              ? `Non (${handEval.score})`
              : `${handEval.score} điểm`

  return <span className={`xd-badge xd-badge-${handEval.rank}`}>{label}</span>
}

function OutcomePill({ outcome, net, perspective = 'seat' }) {
  if (!outcome) return null
  // perspective === 'banker' đảo góc nhìn thắng/thua cho chủ bàn
  const viewOutcome =
    perspective === 'banker'
      ? outcome === 'win'
        ? 'lose'
        : outcome === 'lose'
          ? 'win'
          : 'draw'
      : outcome
  const viewNet = perspective === 'banker' ? -net : net
  const text =
    viewOutcome === 'win'
      ? `Thắng ${formatDelta(viewNet)}`
      : viewOutcome === 'lose'
        ? `Thua ${formatDelta(viewNet)}`
        : 'Hòa'
  return <span className={`xd-outcome xd-outcome-${viewOutcome}`}>{text}</span>
}

export default function XiDach({ player }) {
  const [mode, setMode] = useState(() => (read('xidach:mode') === 'banker' ? 'banker' : 'player'))
  const [table, setTable] = useState(() => (TABLES[read('xidach:table')] ? read('xidach:table') : 'thuong'))
  const [game, setGame] = useState(null)
  const [lastBet, setLastBet] = useState(0)
  const [bestRecord, setBestRecord] = useState(() => readBest(player, table))

  const sound = useSounds('xidach')
  const gameRef = useRef(null)
  gameRef.current = game

  useEffect(() => {
    setBestRecord(readBest(player, table))
  }, [player?.type, player?.name, table])

  function recordSettled(settled) {
    if (!settled || settled.phase !== 'settled' || !settled.lastResult) return
    const net = settled.lastResult.playerNet
    if (net > 0) sound.play('win')
    else if (net < 0) sound.play('miss')
    else sound.play('match')

    const key = bestKey(player, settled.table)
    const saved = readBest(player, settled.table)
    if (settled.bestCoins > saved) {
      save(key, String(settled.bestCoins))
      setBestRecord(settled.bestCoins)
    }

    if (settled.lastResult.totalStake > 0) {
      finishGame('xidach', net > 0 ? 1 : net < 0 ? -1 : 0)
    }
  }

  function startSession() {
    const g = freshTable({ mode, table })
    setGame(g)
    setLastBet(0)
    sound.prepare()
  }

  async function backToMenu() {
    const g = gameRef.current
    const humanSeat = g?.seats?.find(s => s.isHuman)
    const busy =
      g &&
      (g.phase === 'player_turn' ||
        g.phase === 'banker_turn' ||
        (g.mode === 'player' && g.phase === 'betting' && (humanSeat?.bet || 0) > 0))
    if (busy) {
      const ok = await askUser('Thoát ra màn hình chọn chế độ? Ván hiện tại sẽ dừng lại.', 'Đổi chế độ', 'Ở lại')
      if (!ok) return
    }
    setGame(null)
  }

  function handlePlaceChip(amount) {
    if (!game || game.mode !== 'player' || game.phase !== 'betting') return
    const updated = placeBet(game, amount)
    if (updated !== game) {
      setGame(updated)
      sound.play('flip')
    }
  }

  function handleClearBet() {
    if (!game || game.mode !== 'player' || game.phase !== 'betting') return
    const updated = clearBet(game)
    if (updated !== game) {
      setGame(updated)
      sound.play('flip')
    }
  }

  function handleRebet() {
    if (!game || game.mode !== 'player' || game.phase !== 'betting' || lastBet <= 0) return
    let g = clearBet(game)
    g = placeBet(g, lastBet)
    if (g !== game) {
      setGame(g)
      sound.play('flip')
    }
  }

  function handleDeal() {
    if (!game || game.phase !== 'betting') return
    if (game.mode === 'player') {
      const human = game.seats.find(s => s.isHuman)
      if (!human || human.bet < game.minBet) return
      setLastBet(human.bet)
    }
    const dealt = dealRound(game)
    if (dealt === game) return
    setGame(dealt)
    sound.play('flip')
    if (dealt.phase === 'settled') {
      recordSettled(dealt)
    }
  }

  function handleHit() {
    if (!game) return
    if (game.mode === 'player' && game.phase === 'player_turn') {
      const next = hitCard(game, 'human')
      if (next === game) return
      sound.play('flip')
      const human = next.seats.find(s => s.isHuman)
      if (human?.stood) {
        // Quắc, đủ 5 lá (Ngũ linh) hoặc chạm 21 -> tự xét ván luôn
        const settled = settleRound(next)
        setGame(settled)
        recordSettled(settled)
      } else {
        setGame(next)
      }
      return
    }

    if (game.mode === 'banker' && game.phase === 'banker_turn') {
      const next = hitCard(game, 'banker')
      if (next === game) return
      sound.play('flip')
      setGame(next)
    }
  }

  function handleStand() {
    if (!game || game.mode !== 'player' || game.phase !== 'player_turn') return
    const stood = standHand(game, 'human')
    if (stood === game) return
    sound.play('flip')
    const settled = settleRound(stood)
    setGame(settled)
    recordSettled(settled)
  }

  function handleInspectSeat(seatId) {
    if (!game || game.mode !== 'banker' || game.phase !== 'banker_turn') return
    const updated = bankerInspect(game, seatId)
    if (updated === game) return
    const seat = updated.seats.find(s => s.id === seatId)
    if (seat) {
      if (seat.net < 0) sound.play('win')
      else if (seat.net > 0) sound.play('miss')
      else sound.play('match')
    }
    setGame(updated)
    if (updated.phase === 'settled') {
      recordSettled(updated)
    }
  }

  function handleInspectAll() {
    if (!game || game.mode !== 'banker' || game.phase !== 'banker_turn') return
    const settled = settleRound(game)
    if (settled === game) return
    setGame(settled)
    recordSettled(settled)
  }

  function handleNextRound() {
    if (!game || game.phase !== 'settled') return
    setGame(nextRound(game))
    sound.play('flip')
  }

  function handleRefill() {
    if (!game || !isBankrupt(game)) return
    setGame(refillCoins(game))
    sound.play('win')
  }

  const humanSeat = useMemo(() => game?.seats?.find(s => s.isHuman) || null, [game])
  const botSeats = useMemo(() => (game ? game.seats.filter(s => !s.isHuman) : []), [game])

  if (!game) {
    return (
      <StartScreen path={PATH} start={startSession}>
        <Choices
          title="Chế độ chơi"
          value={mode}
          onChange={id => { setMode(id); save('xidach:mode', id) }}
          columns={2}
          options={[
            ['player', MODES.player.name, MODES.player.note],
            ['banker', MODES.banker.name, MODES.banker.note],
          ]}
        />
        <Choices
          title="Mức bàn"
          value={table}
          onChange={id => { setTable(id); save('xidach:table', id) }}
          columns={2}
          options={[
            ['thuong', TABLES.thuong.name, TABLES.thuong.note],
            ['vip', TABLES.vip.name, TABLES.vip.note],
          ]}
        />
        {bestRecord > 0 && (
          <p className="xd-note">
            🏆 Kỷ lục {TABLES[table].name}: {formatCoins(bestRecord)} xu
          </p>
        )}
      </StartScreen>
    )
  }

  const bankrupt = isBankrupt(game)
  const bankerEval = evalHand(game.banker.cards)
  const humanEval = humanSeat ? evalHand(humanSeat.cards) : null
  const totalBotStakes = botSeats.reduce((s, b) => s + b.bet, 0)
  const modeCaption = `${MODES[game.mode].name} · ${TABLES[game.table].name}`

  const phaseHint =
    game.phase === 'betting'
      ? game.mode === 'player'
        ? 'Chọn chip đặt cược rồi bấm Chia bài'
        : 'Các tay con đã đặt cược — bấm Chia bài'
      : game.phase === 'player_turn'
        ? humanEval && !humanEval.canStand
          ? 'Đang Non (< 16 điểm) — phải rút thêm!'
          : 'Rút thêm hoặc Dằn bài'
        : game.phase === 'banker_turn'
          ? !bankerEval.canStand
            ? 'Nhà cái đang Non (< 16) — rút bài trước khi xét!'
            : 'Rút thêm hoặc bấm Xét bài từng tụ'
          : 'Ván đã chốt — xem kết quả!'

  return (
    <main className="xd-page">
      <ModeButton onClick={backToMenu}>{`Đổi chế độ · ${modeCaption}`}</ModeButton>

      {/* Thanh HUD */}
      <header className="xd-hud">
        <div className="xd-stats">
          <span className="xd-pill xd-pill-coins" aria-label="Số xu hiện tại">
            🪙 {formatCoins(game.coins)} xu
          </span>
          <span className="xd-pill">Ván {game.round}</span>
          <span className="xd-pill xd-pill-best">🏆 {formatCoins(Math.max(bestRecord, game.bestCoins))}</span>
        </div>
        <div className="xd-hud-right">
          <SoundButton sound={sound} />
        </div>
      </header>

      {/* Mặt bàn nỉ xanh */}
      <section className="xd-table" aria-label="Bàn chơi Xì dách">
        <div className="xd-table-head">
          <span className="xd-role-tag">
            {game.mode === 'banker' ? '👑 Bạn làm Nhà cái' : '🃏 Bạn làm Tay con'}
          </span>
          <span className="xd-phase-hint">{phaseHint}</span>
        </div>

        {/* CHẾ ĐỘ TAY CON: Nhà cái máy ở trên, 2 bot ở giữa, Bạn ở dưới */}
        {game.mode === 'player' && (
          <>
            <div className="xd-zone">
              <div className="xd-zone-head">
                <span className="xd-seat-title">
                  {game.banker.avatar} {game.banker.name}
                </span>
                <HandBadge
                  handEval={bankerEval}
                  hidden={game.phase !== 'settled'}
                  count={game.banker.cards.length}
                />
              </div>
              <div className="xd-cards">
                {game.banker.cards.length === 0 ? (
                  <span className="xd-cards-empty">Chờ chia bài...</span>
                ) : (
                  game.banker.cards.map((card, i) => (
                    <PlayingCard
                      key={card.id}
                      card={card}
                      hidden={game.phase !== 'settled' && i > 0}
                      flipped={game.phase === 'settled' && i > 0}
                    />
                  ))
                )}
              </div>
            </div>

            <div className="xd-bots-row">
              {botSeats.map(bot => {
                const ev = evalHand(bot.cards)
                const revealed = game.phase === 'settled'
                return (
                  <div
                    key={bot.id}
                    className={`xd-bot-seat${revealed && bot.outcome ? ` xd-seat-${bot.outcome}` : ''}`}
                  >
                    <div className="xd-bot-meta">
                      <span className="xd-bot-name">
                        {bot.avatar} {bot.name}
                      </span>
                      <span className="xd-bet-tag">{formatCoins(bot.bet)}</span>
                    </div>
                    <div className="xd-cards xd-cards-sm">
                      {bot.cards.length === 0 ? (
                        <span className="xd-cards-empty">—</span>
                      ) : (
                        bot.cards.map(card => (
                          <PlayingCard
                            key={card.id}
                            card={card}
                            small
                            hidden={!revealed}
                            flipped={revealed}
                          />
                        ))
                      )}
                    </div>
                    <HandBadge handEval={ev} hidden={!revealed} count={bot.cards.length} />
                    {revealed && <OutcomePill outcome={bot.outcome} net={bot.net} />}
                  </div>
                )
              })}
            </div>

            {humanSeat && (
              <div className="xd-zone xd-zone-human">
                <div className="xd-zone-head">
                  <span className="xd-seat-title">
                    {humanSeat.avatar} {humanSeat.name}
                    {humanSeat.bet > 0 && (
                      <span className="xd-bet-tag">Cược {formatCoins(humanSeat.bet)}</span>
                    )}
                  </span>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <HandBadge handEval={humanEval} />
                    {game.phase === 'settled' && (
                      <OutcomePill outcome={humanSeat.outcome} net={humanSeat.net} />
                    )}
                  </div>
                </div>
                <div className="xd-cards">
                  {humanSeat.cards.length === 0 ? (
                    <span className="xd-cards-empty">Đặt cược bên dưới để bắt đầu</span>
                  ) : (
                    humanSeat.cards.map(card => <PlayingCard key={card.id} card={card} />)
                  )}
                </div>
              </div>
            )}
          </>
        )}

        {/* CHẾ ĐỘ LÀM NHÀ CÁI: 3 tay con bot ở trên (có nút Xét bài từng tụ), Bạn (Nhà cái) ở dưới */}
        {game.mode === 'banker' && (
          <>
            <div className="xd-bots-row xd-bots-three">
              {botSeats.map(bot => {
                const ev = evalHand(bot.cards)
                const revealed = bot.inspected || game.phase === 'settled'
                const canInspect =
                  game.phase === 'banker_turn' && !bot.inspected && bankerEval.canStand
                return (
                  <div
                    key={bot.id}
                    className={`xd-bot-seat${revealed && bot.outcome ? ` xd-seat-${bot.outcome === 'win' ? 'lose' : bot.outcome === 'lose' ? 'win' : 'draw'}` : ''}`}
                  >
                    <div className="xd-bot-meta">
                      <span className="xd-bot-name">
                        {bot.avatar} {bot.name}
                      </span>
                      <span className="xd-bet-tag">{formatCoins(bot.bet)}</span>
                    </div>
                    <div className="xd-cards xd-cards-sm">
                      {bot.cards.length === 0 ? (
                        <span className="xd-cards-empty">—</span>
                      ) : (
                        bot.cards.map(card => (
                          <PlayingCard
                            key={card.id}
                            card={card}
                            small
                            hidden={!revealed}
                            flipped={revealed}
                          />
                        ))
                      )}
                    </div>
                    <HandBadge handEval={ev} hidden={!revealed} count={bot.cards.length} />
                    {revealed ? (
                      <OutcomePill outcome={bot.outcome} net={bot.net} perspective="banker" />
                    ) : (
                      game.phase === 'banker_turn' && (
                        <button
                          type="button"
                          className="xd-inspect-btn"
                          disabled={!canInspect}
                          onClick={() => handleInspectSeat(bot.id)}
                        >
                          🔍 Xét bài
                        </button>
                      )
                    )}
                  </div>
                )
              })}
            </div>

            <div className="xd-zone xd-zone-human">
              <div className="xd-zone-head">
                <span className="xd-seat-title">
                  {game.banker.avatar} {game.banker.name}
                </span>
                <HandBadge handEval={bankerEval} />
              </div>
              <div className="xd-cards">
                {game.banker.cards.length === 0 ? (
                  <span className="xd-cards-empty">Bấm Chia bài để đấu 3 tay con</span>
                ) : (
                  game.banker.cards.map(card => <PlayingCard key={card.id} card={card} />)
                )}
              </div>
            </div>
          </>
        )}
      </section>

      {/* Bảng điều khiển: đặt cược / rút-dằn / xét bài / kết quả / lì xì */}
      <section className="xd-panel" aria-label="Điều khiển ván bài">
        {bankrupt && (
          <>
            <div className="xd-banner xd-banner-lose">
              <span>💸 Hết xu mất rồi! Nhận lì xì để chơi tiếp nhé.</span>
            </div>
            <div className="xd-actions">
              <button type="button" className="xd-btn xd-btn-refill" onClick={handleRefill}>
                🧧 Nhận lì xì (+{formatCoins(TABLES[game.table].startCoins)} xu)
              </button>
            </div>
          </>
        )}

        {!bankrupt && game.phase === 'betting' && game.mode === 'player' && (
          <>
            <div className="xd-bet-summary">
              <span>Đang cược: {formatCoins(humanSeat?.bet || 0)} xu</span>
              <span>
                Tối thiểu {formatCoins(game.minBet)} · Tối đa {formatCoins(game.maxBet)}
              </span>
            </div>
            <div className="xd-chips-row">
              {game.chips.map(chip => {
                const disabled =
                  game.coins < chip || (humanSeat?.bet || 0) >= game.maxBet
                return (
                  <button
                    key={chip}
                    type="button"
                    className="xd-chip"
                    disabled={disabled}
                    onClick={() => handlePlaceChip(chip)}
                  >
                    +{formatCoins(chip)}
                  </button>
                )
              })}
            </div>
            <div className="xd-actions">
              <button
                type="button"
                className="xd-btn"
                disabled={(humanSeat?.bet || 0) === 0}
                onClick={handleClearBet}
              >
                Xóa cược
              </button>
              {lastBet > 0 && (
                <button
                  type="button"
                  className="xd-btn"
                  disabled={game.coins + (humanSeat?.bet || 0) < game.minBet}
                  onClick={handleRebet}
                >
                  Cược lại ({formatCoins(lastBet)})
                </button>
              )}
              <button
                type="button"
                className="xd-btn xd-btn-primary"
                disabled={(humanSeat?.bet || 0) < game.minBet}
                onClick={handleDeal}
              >
                🃏 Chia bài
              </button>
            </div>
          </>
        )}

        {!bankrupt && game.phase === 'betting' && game.mode === 'banker' && (
          <>
            <div className="xd-bet-summary">
              <span>Tổng cược 3 tay con: {formatCoins(totalBotStakes)} xu</span>
              <span>Xì bàng / Xì dách ăn 2×</span>
            </div>
            <div className="xd-actions">
              <button type="button" className="xd-btn xd-btn-primary" onClick={handleDeal}>
                👑 Chia bài
              </button>
            </div>
          </>
        )}

        {game.phase === 'player_turn' && (
          <>
            <div className="xd-actions">
              <button
                type="button"
                className="xd-btn xd-btn-hit"
                disabled={!humanEval?.canHit}
                onClick={handleHit}
              >
                ➕ Rút bài
              </button>
              <button
                type="button"
                className="xd-btn xd-btn-stand"
                disabled={!humanEval?.canStand}
                onClick={handleStand}
              >
                ✋ Dằn ({humanEval?.score || 0})
              </button>
            </div>
            {humanEval && !humanEval.canStand && (
              <p className="xd-tip">Cần đủ 16 điểm trở lên mới được dằn bài.</p>
            )}
          </>
        )}

        {game.phase === 'banker_turn' && (
          <>
            <div className="xd-actions">
              <button
                type="button"
                className="xd-btn xd-btn-hit"
                disabled={!bankerEval.canHit}
                onClick={handleHit}
              >
                ➕ Rút bài
              </button>
              <button
                type="button"
                className="xd-btn xd-btn-stand"
                disabled={!bankerEval.canStand}
                onClick={handleInspectAll}
              >
                🔍 Xét tất cả
              </button>
            </div>
            <p className="xd-tip">
              {bankerEval.canStand
                ? 'Bạn có thể bấm Xét bài từng tụ ở trên hoặc Xét tất cả cùng lúc.'
                : 'Nhà cái cần đủ 16 điểm trở lên mới được xét bài.'}
            </p>
          </>
        )}

        {!bankrupt && game.phase === 'settled' && game.lastResult && (
          <>
            <div
              className={`xd-banner ${
                game.lastResult.playerNet > 0
                  ? 'xd-banner-win'
                  : game.lastResult.playerNet < 0
                    ? 'xd-banner-lose'
                    : 'xd-banner-draw'
              }`}
            >
              <span>
                {game.lastResult.playerNet > 0
                  ? '🎉 Thắng ván này!'
                  : game.lastResult.playerNet < 0
                    ? '😅 Thua ván này!'
                    : '🤝 Hòa bàn!'}
              </span>
              <span>{formatDelta(game.lastResult.playerNet)} xu</span>
            </div>
            <div className="xd-actions">
              <button type="button" className="xd-btn xd-btn-primary" onClick={handleNextRound}>
                ▶ Ván mới
              </button>
            </div>
          </>
        )}
      </section>
    </main>
  )
}
