import {startCode} from '../../rooms'
const Competition = React.lazy(()=>import('../../Competition'))
import React, { useEffect, useMemo, useRef, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import useSounds from '../memory/useSounds'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import { finishGame } from '../../results'
import {
  CARD_TYPES,
  CAT_TYPES,
  alivePlayers,
  answerNope,
  bombChance,
  botStep,
  dismissPeek,
  drawCard,
  findPairs,
  freshGame,
  giveCard,
  playCard,
  playPair,
  reinsertBomb,
} from './rules.mjs'
import './meowboom.css'

const CARD_ORDER = {
  defuse: 0,
  nope: 1,
  attack: 2,
  skip: 3,
  see: 4,
  shuffle: 5,
  favor: 6,
  cat1: 7,
  cat2: 8,
  cat3: 9,
  bomb: 10,
}

const CARD_SHORT_HINT = {
  defuse: 'Tự cứu khi rút bom',
  nope: 'Chờ người khác đánh để chặn',
  attack: 'Ép kế tiếp +2 lượt',
  skip: 'Bỏ qua rút bài',
  see: 'Xem 3 lá trên cùng',
  shuffle: 'Trộn lại bộ bài',
  favor: 'Xin 1 lá đối thủ',
  cat1: 'Cần 1 đôi để cướp',
  cat2: 'Cần 1 đôi để cướp',
  cat3: 'Cần 1 đôi để cướp',
  bomb: 'Nổ ngay!',
}

export default function MeowBoom({ player }) {
  const [online,setOnline]=useState(()=>Boolean(startCode('meowboom')))
  const sound = useSounds('meowboom')
  const winKey = JSON.stringify(['meowboom-wins', player?.type || 'guest', player?.name || 'guest'])

  const [count, setCount] = useState(4)
  const [difficulty, setDifficulty] = useState('de')
  const [game, setGame] = useState(null)
  const [wins, setWins] = useState(() => Number(read(winKey)) || 0)
  const [pendingTarget, setPendingTarget] = useState(null) // { kind: 'favor', cardId } | { kind: 'pair', catType }

  const finishedRef = useRef(false)

  function playEffectSound(action) {
    if (!action) return
    if (action.type === 'explode') sound.play('miss')
    else if (action.blocked) sound.play('miss')
    else if (action.type === 'defuse' || action.type === 'favor' || action.type === 'pair') sound.play('match')
    else sound.play('flip')
  }

  function startMatch() {
    finishedRef.current = false
    setPendingTarget(null)
    setGame(freshGame(`bot${count}`, difficulty))
    sound.play('flip')
  }

  async function leaveMatch() {
    if (game && game.phase !== 'over') {
      const ok = await askUser('Dừng ván Mèo Nổ hiện tại để đổi chế độ?')
      if (!ok) return
    }
    setPendingTarget(null)
    setGame(null)
    window.scrollTo(0, 0)
  }

  // Record win/loss once per match
  useEffect(() => {
    if (!game || game.phase !== 'over' || finishedRef.current) return
    finishedRef.current = true
    const humanWon = game.winner === 0
    if (humanWon) {
      sound.play('win')
      setWins(prev => {
        const next = prev + 1
        save(winKey, String(next))
        return next
      })
    } else {
      sound.play('miss')
    }
    finishGame('meowboom', humanWon ? 1 : -1)
  }, [game?.phase, game?.winner])

  // Bot turn scheduler
  useEffect(() => {
    if (!game || ['over', 'nope', 'give'].includes(game.phase)) return
    const current = game.players[game.turn]
    if (!current || !current.isBot) return

    let timer
    const run = () => {
      if (document.hidden || document.querySelector('dialog[open]')) {
        timer = setTimeout(run, 300)
        return
      }
      setGame(prev => {
        if (!prev || prev.phase === 'over' || !prev.players[prev.turn]?.isBot) return prev
        const next = botStep(prev)
        if (next !== prev) playEffectSound(next.lastAction)
        return next
      })
    }
    const delay = game.phase === 'defuse_place' ? 850 : 750 + Math.floor(Math.random() * 400)
    timer = setTimeout(run, delay)
    return () => clearTimeout(timer)
  }, [game?.turn, game?.phase, game?.stepCount])

  const me = game?.players[0]
  const myTurn = Boolean(game && game.phase === 'play' && game.turn === 0 && me?.alive)
  const myPairs = useMemo(() => (me ? findPairs(me.hand) : []), [me?.hand])
  const sortedHand = useMemo(() => {
    if (!me) return []
    return me.hand.slice().sort((a, b) => (CARD_ORDER[a.type] ?? 99) - (CARD_ORDER[b.type] ?? 99))
  }, [me?.hand])

  const validTargets = useMemo(() => {
    if (!game) return []
    return game.players.filter(p => p.alive && p.id !== 0 && p.hand.length > 0)
  }, [game?.players])

  if(online)return <Competition game='meowboom' back={()=>setOnline(false)}/>
  if (!game) {
    return (
      <StartScreen path="meo-no" start={startMatch}>
        <button className='primary' onClick={()=>setOnline(true)}>🌐 Chơi online</button>
        <Choices
          title="Số người chơi"
          value={count}
          onChange={setCount}
          options={[
            [3, '3 người', 'Bạn + 2 máy'],
            [4, '4 người', 'Bạn + 3 máy'],
            [5, '5 người', 'Bạn + 4 máy'],
          ]}
        />
        <Choices
          title="Độ khó"
          value={difficulty}
          onChange={setDifficulty}
          options={[
            ['de', 'Dễ', 'Máy đánh thoải mái'],
            ['kho', 'Khó', 'Máy nhớ bom & giữ thẻ thoát'],
          ]}
        />
      </StartScreen>
    )
  }

  const { bombs, total, percent } = bombChance(game)
  const highRisk = percent >= 25 || (myTurn && game.turnsLeft > 1)
  const topDiscard = game.discard[game.discard.length - 1]
  const currentActor = game.players[game.turn]
  const giving = game.phase === 'give'
  const asker = game.pending ? game.players[game.pending.actor] : null
  const defuseCount = me.hand.filter(c => c.type === 'defuse').length

  function applyNext(next) {
    if (next !== game) {
      playEffectSound(next.lastAction)
      setGame(next)
    }
  }

  function handleDraw() {
    if (!myTurn) return
    setPendingTarget(null)
    applyNext(drawCard(game, 0))
  }

  function handlePlayCard(card) {
    if (giving) return applyNext(giveCard(game, card.id))
    if (!myTurn) return
    setPendingTarget(null)

    if (CAT_TYPES.includes(card.type)) {
      if (myPairs.includes(card.type)) {
        handleStartPair(card.type)
      }
      return
    }

    if (card.type === 'favor') {
      if (validTargets.length === 0) return
      if (validTargets.length === 1) {
        applyNext(playCard(game, 0, card.id, validTargets[0].id))
      } else {
        setPendingTarget({ kind: 'favor', cardId: card.id })
      }
      return
    }

    if (card.type === 'defuse' || card.type === 'nope') return

    applyNext(playCard(game, 0, card.id))
  }

  function handleStartPair(catType) {
    if (!myTurn || validTargets.length === 0) return
    if (validTargets.length === 1) {
      setPendingTarget(null)
      applyNext(playPair(game, 0, catType, validTargets[0].id))
    } else {
      setPendingTarget({ kind: 'pair', catType })
    }
  }

  function handlePickTarget(targetId) {
    if (!pendingTarget || !myTurn) return
    if (pendingTarget.kind === 'favor') {
      applyNext(playCard(game, 0, pendingTarget.cardId, targetId))
    } else if (pendingTarget.kind === 'pair') {
      applyNext(playPair(game, 0, pendingTarget.catType, targetId))
    }
    setPendingTarget(null)
  }

  function handleReinsert(pos) {
    applyNext(reinsertBomb(game, 0, pos))
  }

  function isCardClickable(card) {
    if (giving) return true
    if (!myTurn) return false
    if (card.type === 'defuse' || card.type === 'nope') return false
    if (card.type === 'favor') return validTargets.length > 0
    if (CAT_TYPES.includes(card.type)) return myPairs.includes(card.type) && validTargets.length > 0
    return true
  }

  const opponents = game.players.slice(1)
  const winnerPlayer = game.winner !== null ? game.players[game.winner] : null

  function nopeQuestion() {
    const { kind, catType, noped, actor, target, lastBy } = game.pending
    const card = kind === 'pair' ? `đôi ${CARD_TYPES[catType].name}` : CARD_TYPES[kind].name
    const whose = actor === 0 ? 'của bạn' : `của ${asker.name}`
    if (noped) return `${game.players[lastBy].name} vừa chặn ${card} ${whose}. Chặn lại thì lá đó có hiệu lực trở lại.`
    const who = target === 0 ? 'bạn' : game.players[target]?.name
    if (kind === 'attack') return `${asker.name} Tấn Công ${who}: ${who} sẽ phải đi ${(game.turnsLeft > 1 ? game.turnsLeft : 0) + 2} lượt liền.`
    if (kind === 'favor') return `${asker.name} xin ${who} 1 lá, ${who} sẽ tự chọn lá để đưa.`
    if (kind === 'pair') return `${asker.name} đánh ${card}: ${who} sẽ bị cướp ngẫu nhiên 1 lá.`
    return `${asker.name} đánh ${card}: ${CARD_TYPES[kind].desc}`
  }

  return (
    <main className="mb2-page">
      <ModeButton onClick={leaveMatch}>
        Đổi chế độ · {count} người · {difficulty === 'kho' ? 'Khó' : 'Dễ'}
      </ModeButton>

      {/* Top HUD */}
      <header className="mb2-hud">
        <div
          className={
            'mb2-turn-pill' +
            (game.phase === 'over'
              ? ''
              : myTurn && game.turnsLeft > 1
                ? ' mb2-turn-pill--attack'
                : myTurn
                  ? ' mb2-turn-pill--me'
                  : '')
          }
        >
          {game.phase === 'over'
            ? winnerPlayer?.id === 0
              ? '🏆 Bạn chiến thắng!'
              : `🏆 ${winnerPlayer?.name} thắng!`
            : game.phase === 'defuse_place' && game.turn === 0
              ? '🛡️ Chọn chỗ nhét Mèo Nổ!'
              : giving
              ? '🎁 Chọn lá để đưa!'
              : myTurn
                ? game.turnsLeft > 1
                  ? `⚡ Lượt bạn (còn ${game.turnsLeft} lượt!)`
                  : '✨ Lượt của bạn'
                : `${currentActor.avatar} Lượt ${currentActor.name}${game.turnsLeft > 1 ? ` (×${game.turnsLeft})` : ''}…`}
        </div>
        <div className="mb2-hud-right">
          <span className="mb2-stat-badge" title="Số ván thắng">
            🏆 {wins}
          </span>
          <SoundButton sound={sound} />
        </div>
      </header>

      {/* Opponent seats */}
      <section className="mb2-opponents" aria-label="Đối thủ">
        {opponents.map(bot => {
          const isTurn = game.phase !== 'over' && game.turn === bot.id
          const canTarget = Boolean(pendingTarget && bot.alive && bot.hand.length > 0)
          const Tag = canTarget ? 'button' : 'div'
          return (
            <Tag
              key={bot.id}
              type={canTarget ? 'button' : undefined}
              onClick={canTarget ? () => handlePickTarget(bot.id) : undefined}
              className={
                'mb2-seat' +
                (isTurn ? ' mb2-seat--active' : '') +
                (!bot.alive ? ' mb2-seat--dead' : '') +
                (canTarget ? ' mb2-seat--targetable' : '')
              }
            >
              {isTurn && <span className="mb2-seat-badge">Đang đi</span>}
              <span className="mb2-seat-avatar" aria-hidden="true">
                {bot.alive ? bot.avatar : '💥'}
              </span>
              <span className="mb2-seat-name">{bot.name}</span>
              <span className="mb2-seat-meta">
                {bot.alive ? `🃏 ${bot.hand.length} lá` : 'Bị loại'}
              </span>
            </Tag>
          )
        })}
      </section>

      {/* Center table: draw deck + discard pile */}
      <section className="mb2-table" aria-label="Bàn bài">
        <button
          type="button"
          className={'mb2-pile mb2-deck-btn' + (highRisk && game.phase !== 'over' ? ' mb2-deck-btn--danger' : '')}
          disabled={!myTurn}
          onClick={handleDraw}
        >
          <span className="mb2-deck-icon" aria-hidden="true">
            {highRisk ? '💣' : '🃏'}
          </span>
          <span className="mb2-deck-count">Bộ bài rút: {total} lá</span>
          <span className="mb2-bomb-hint">
            💣 {bombs} bom · {percent}% nổ
          </span>
        </button>

        <div className="mb2-pile mb2-discard" aria-label="Chồng bài bỏ">
          {topDiscard ? (
            <div className="mb2-discard-card">
              <span className="mb2-discard-icon" aria-hidden="true">
                {CARD_TYPES[topDiscard.type].icon}
              </span>
              <span className="mb2-discard-name">{CARD_TYPES[topDiscard.type].name}</span>
              <span className="mb2-discard-label">Bài bỏ ({game.discard.length})</span>
            </div>
          ) : (
            <div className="mb2-discard-card">
              <span className="mb2-discard-icon" aria-hidden="true">
                🐾
              </span>
              <span className="mb2-discard-name">Chưa có bài bỏ</span>
              <span className="mb2-discard-label">Còn {alivePlayers(game).length} người sống</span>
            </div>
          )}
        </div>
      </section>

      {/* Action log */}
      <section className="mb2-log" aria-live="polite">
        <div className="mb2-log-latest">{game.log[0]}</div>
        {game.log.length > 1 && (
          <ul className="mb2-log-list">
            {game.log.slice(1, 8).map((entry, idx) => (
              <li key={idx}>{entry}</li>
            ))}
          </ul>
        )}
      </section>

      {/* Game over banner */}
      {game.phase === 'over' && (
        <section
          className={
            'mb2-over-banner ' + (game.winner === 0 ? 'mb2-over-banner--win' : 'mb2-over-banner--lose')
          }
        >
          <strong>
            {game.winner === 0
              ? '🎉 Xuất sắc! Bạn là người sống sót cuối cùng!'
              : `💥 Bạn đã bị loại! ${winnerPlayer?.name} giành chiến thắng.`}
          </strong>
          <div className="mb2-over-actions">
            <button type="button" className="mb2-btn mb2-btn--primary" onClick={startMatch}>
              🔄 Chơi ván mới
            </button>
            <button type="button" className="mb2-btn" onClick={leaveMatch}>
              ⚙ Đổi chế độ
            </button>
          </div>
        </section>
      )}

      {/* Target chooser bar for Favor / Cat Pair */}
      {pendingTarget && myTurn && (
        <section className="mb2-target-bar" role="region" aria-label="Chọn đối thủ">
          <div className="mb2-target-title">
            {pendingTarget.kind === 'favor'
              ? '🎁 Chọn đối thủ để xin 1 lá (họ tự chọn lá đưa):'
              : '🎯 Chọn đối thủ để cướp 1 lá ngẫu nhiên:'}
          </div>
          <div className="mb2-target-btns">
            {validTargets.map(bot => (
              <button
                key={bot.id}
                type="button"
                className="mb2-btn mb2-btn--accent"
                onClick={() => handlePickTarget(bot.id)}
              >
                {bot.avatar} {bot.name} ({bot.hand.length})
              </button>
            ))}
            <button type="button" className="mb2-btn" onClick={() => setPendingTarget(null)}>
              Hủy
            </button>
          </div>
        </section>
      )}

      {/* Bị xin bài: chọn lá trên tay để đưa */}
      {giving && (
        <section className="mb2-target-bar" role="alert">
          <div className="mb2-target-title">
            🎁 {asker.name} xin bạn 1 lá. Chạm lá bạn muốn đưa.
          </div>
        </section>
      )}

      {/* Player hand & actions */}
      <section className="mb2-hand-area" aria-label="Bài trên tay bạn">
        <div className="mb2-hand-head">
          <div className="mb2-hand-title">
            <span>{me.alive ? '😎 Bài của bạn' : '💥 Bạn đã nổ'}</span>
            <span>({me.hand.length} lá · 🛡️×{defuseCount})</span>
          </div>
          <div className="mb2-actions-row">
            {myTurn && (
              <button
                type="button"
                className={'mb2-btn ' + (highRisk ? 'mb2-btn--danger' : 'mb2-btn--primary')}
                onClick={handleDraw}
              >
                🃏 Rút bài ({percent}% 💣)
              </button>
            )}
            {myTurn &&
              validTargets.length > 0 &&
              myPairs.map(catType => (
                <button
                  key={catType}
                  type="button"
                  className="mb2-btn mb2-btn--accent"
                  onClick={() => handleStartPair(catType)}
                >
                  Đánh đôi {CARD_TYPES[catType].icon} {CARD_TYPES[catType].name}
                </button>
              ))}
          </div>
        </div>

        <div className="mb2-hand" role="list">
          {sortedHand.map(card => {
            const meta = CARD_TYPES[card.type]
            const clickable = isCardClickable(card)
            const pairReady = CAT_TYPES.includes(card.type) && myPairs.includes(card.type)
            return (
              <button
                key={card.id}
                type="button"
                role="listitem"
                disabled={!clickable}
                onClick={() => handlePlayCard(card)}
                title={meta.desc}
                className={
                  `mb2-card mb2-card--${meta.tone}` +
                  (giving || (pairReady && myTurn) ? ' mb2-card--pair-ready' : '')
                }
              >
                <span className="mb2-card-icon" aria-hidden="true">
                  {meta.icon}
                </span>
                <span className="mb2-card-name">{meta.name}</span>
                <span className="mb2-card-hint">
                  {giving ? 'Chạm để đưa lá này' : pairReady ? 'Chạm để đánh đôi!' : CARD_SHORT_HINT[card.type]}
                </span>
              </button>
            )
          })}
        </div>
      </section>

      {/* Hỏi có dùng Chặn Đòn không */}
      {game.phase === 'nope' && (
        <div className="mb2-overlay" role="dialog" aria-modal="true" aria-label="Dùng Chặn Đòn?">
          <div className="mb2-modal">
            <h2>🚫 Dùng Chặn Đòn?</h2>
            <p>
              {nopeQuestion()}
            </p>
            <p>Bạn đang có {me.hand.filter(c => c.type === 'nope').length} lá Chặn Đòn.</p>
            <div className="mb2-ask">
              <button
                type="button"
                className="mb2-btn mb2-btn--primary"
                autoFocus
                onClick={() => applyNext(answerNope(game, true))}
              >
                🚫 Chặn
              </button>
              <button type="button" className="mb2-btn" onClick={() => applyNext(answerNope(game, false))}>
                Không chặn
              </button>
              {game.pending.target !== 0 && game.pending.actor !== 0 && (
                <button
                  type="button"
                  className="mb2-btn mb2-ask-wide"
                  onClick={() => applyNext(answerNope(game, false, Math.random, true))}
                >
                  Bỏ qua hết lượt này
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Peek-3 Modal */}
      {game.peekCards && (
        <div className="mb2-overlay" role="dialog" aria-modal="true" aria-label="Tiên Tri 3 lá trên cùng">
          <div className="mb2-modal">
            <h2>👁️ Tiên Tri — 3 lá trên cùng</h2>
            <p>Thứ tự từ trái sang phải là các lá sắp được rút tiếp theo.</p>
            <div className="mb2-peek-row">
              {game.peekCards.map((c, idx) => {
                const meta = CARD_TYPES[c.type]
                return (
                  <div
                    key={c.id}
                    className={'mb2-peek-card' + (c.type === 'bomb' ? ' mb2-peek-card--bomb' : '')}
                  >
                    <span className="mb2-peek-pos">#{idx + 1}</span>
                    <span className="mb2-card-icon" aria-hidden="true">
                      {meta.icon}
                    </span>
                    <span className="mb2-card-name">{meta.name}</span>
                  </div>
                )
              })}
            </div>
            <button
              type="button"
              className="mb2-btn mb2-btn--primary"
              onClick={() => setGame(prev => dismissPeek(prev))}
            >
              Đã nhớ!
            </button>
          </div>
        </div>
      )}

      {/* Bomb Re-insert Modal */}
      {game.phase === 'defuse_place' && game.turn === 0 && (
        <div className="mb2-overlay" role="dialog" aria-modal="true" aria-label="Chọn vị trí nhét lại Mèo Nổ">
          <div className="mb2-modal mb2-modal--danger">
            <h2>🛡️ Đã Gỡ Bom!</h2>
            <p>Chọn vị trí bí mật để nhét lại lá 💣 Mèo Nổ vào bộ bài rút ({total} lá):</p>
            <div className="mb2-pos-grid">
              <button type="button" className="mb2-btn mb2-btn--danger" onClick={() => handleReinsert('top')}>
                ⬆️ Trên cùng (#1)
              </button>
              <button type="button" className="mb2-btn mb2-btn--accent" onClick={() => handleReinsert('second')}>
                2️⃣ Vị trí thứ 2
              </button>
              <button type="button" className="mb2-btn" onClick={() => handleReinsert('third')}>
                3️⃣ Vị trí thứ 3
              </button>
              <button type="button" className="mb2-btn" onClick={() => handleReinsert('bottom')}>
                ⬇️ Dưới đáy
              </button>
              <button type="button" className="mb2-btn mb2-btn--primary" onClick={() => handleReinsert('random')}>
                🎲 Nhét ngẫu nhiên
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  )
}
