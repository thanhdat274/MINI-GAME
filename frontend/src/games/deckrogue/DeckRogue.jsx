import React, { useEffect, useRef, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import useSounds from '../memory/useSounds'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import { finishGame } from '../../results'
import { CARD_BY_ID } from './cards.mjs'
import {
  MAX_FLOORS,
  SKIP_HEAL,
  CAMPFIRE_HEAL,
  CAMPFIRE_STRENGTH,
  freshRun,
  playCard,
  endPlayerTurn,
  pickReward,
  skipReward,
  campfireRest,
  campfireTrain,
  getCardDamage,
  formatIntent,
} from './rules.mjs'
import './deckrogue.css'

const CLASS_OPTIONS = [
  ['knight', '⚔️ Hiệp sĩ', 'Thiên Công & Giáp'],
  ['mage', '🔮 Pháp sư', 'Thiên Độc & Rút bài'],
]

const DIFF_OPTIONS = [
  ['thuong', 'Thường', 'Cân bằng'],
  ['kho', 'Khó', 'Quái mạnh hơn'],
]

function intentKind(intent) {
  if (!intent) return 'info'
  if (intent.type === 'attack' || intent.type === 'multi_attack' || intent.type === 'attack_block' || intent.type === 'weaken') {
    return 'attack'
  }
  if (intent.type === 'block') return 'block'
  if (intent.type === 'poison') return 'poison'
  return 'buff'
}

function cardLiveDesc(card, player) {
  if (!card) return ''
  if (card.damage || card.damageFromBlock) {
    const live = getCardDamage(card, player)
    if (card.hits && card.hits > 1) {
      return `Đánh ${card.hits} lần, mỗi lần ${live} ST.`
    }
    if (card.damageFromBlock) {
      return `Gây ${live} ST (3 + Giáp).`
    }
    if (card.poison) {
      return `Gây ${live} ST và ${card.poison} Độc.`
    }
    if (card.weak) {
      return `Gây ${live} ST, địch Yếu ${card.weak} lượt.`
    }
    if (card.heal) {
      return `Gây ${live} ST, hồi ${card.heal} HP.`
    }
    if (card.selfDamage) {
      return `Gây ${live} ST, tự mất ${card.selfDamage} HP.`
    }
    if (card.draw) {
      return `Gây ${live} ST, rút ${card.draw} lá.`
    }
    return `Gây ${live} sát thương.`
  }
  return card.desc
}

export default function DeckRogue({ player }) {
  const storageBase = `deckrogue:${player?.type || 'guest'}:${player?.name || 'anon'}`
  const [page, setPage] = useState('menu') // 'menu' | 'play'
  const [heroClass, setHeroClass] = useState(() => (CLASS_OPTIONS.some(([id]) => id === read('deckrogue:class')) ? read('deckrogue:class') : 'knight'))
  const [difficulty, setDifficulty] = useState(() => (DIFF_OPTIONS.some(([id]) => id === read('deckrogue:level')) ? read('deckrogue:level') : 'thuong'))
  const [state, setState] = useState(null)
  const [enemyFx, setEnemyFx] = useState(null) // 'hit' | 'shield' | null
  const [heroFx, setHeroFx] = useState(null) // 'hit' | 'shield' | null

  const sound = useSounds('deckrogue')
  const soundRef = useRef(sound)
  soundRef.current = sound
  const fxTimerRef = useRef(null)
  const finishedRef = useRef(false)

  const recordKey = `${storageBase}:${heroClass}:${difficulty}`
  const bestFloor = Number(read(`${recordKey}:bestFloor`)) || 0
  const clearedRuns = Number(read(`${recordKey}:clears`)) || 0

  useEffect(() => () => {
    if (fxTimerRef.current) clearTimeout(fxTimerRef.current)
  }, [])

  function triggerFx(target, kind) {
    if (fxTimerRef.current) clearTimeout(fxTimerRef.current)
    if (target === 'enemy') setEnemyFx(kind)
    if (target === 'hero') setHeroFx(kind)
    fxTimerRef.current = setTimeout(() => {
      setEnemyFx(null)
      setHeroFx(null)
    }, 320)
  }

  function recordProgress(nextState) {
    if (nextState.floor > bestFloor) {
      save(`${recordKey}:bestFloor`, String(nextState.floor))
    }
    if ((nextState.phase === 'victory' || nextState.phase === 'defeat') && !finishedRef.current) {
      finishedRef.current = true
      if (nextState.phase === 'victory') {
        save(`${recordKey}:clears`, String(clearedRuns + 1))
        save(`${recordKey}:bestFloor`, String(MAX_FLOORS))
      }
      finishGame('deckrogue', nextState.phase === 'victory' ? 1 : -1)
    }
  }

  function startRun() {
    finishedRef.current = false
    const seed = (Date.now() & 0x7fffffff) || 1
    const run = freshRun({ mode: heroClass, difficulty, seed })
    setState(run)
    setEnemyFx(null)
    setHeroFx(null)
    setPage('play')
    recordProgress(run)
  }

  async function backToMenu() {
    if (state && state.phase !== 'victory' && state.phase !== 'defeat') {
      const ok = await askUser('Thoát hành trình hiện tại để đổi chế độ?', 'Thoát', 'Ở lại')
      if (!ok) return
    }
    setPage('menu')
  }

  if (page === 'menu') {
    return (
      <StartScreen path="hanh-trinh-the-bai" start={startRun}>
        <Choices title="Lớp anh hùng" options={CLASS_OPTIONS} value={heroClass} onChange={id => { setHeroClass(id); save('deckrogue:class', id) }} />
        <Choices title="Độ khó" options={DIFF_OPTIONS} value={difficulty} onChange={id => { setDifficulty(id); save('deckrogue:level', id) }} />
      </StartScreen>
    )
  }

  if (!state) return null

  const { enemy, player: hero } = state
  const lastLog = state.lastEvents[state.lastEvents.length - 1]?.text || 'Chọn thẻ bài để hành động!'
  const modeLabel = `${heroClass === 'mage' ? 'Pháp sư' : 'Hiệp sĩ'} · ${difficulty === 'kho' ? 'Khó' : 'Thường'}`

  function handlePlayCard(idx) {
    if (state.phase !== 'combat') return
    const next = playCard(state, idx)
    if (!next.lastAction?.ok) {
      soundRef.current.play('miss')
      return
    }
    const card = CARD_BY_ID[next.lastAction.cardId]
    if (next.phase === 'victory' || next.phase === 'reward') {
      soundRef.current.play('win')
      triggerFx('enemy', 'hit')
    } else if (next.phase === 'defeat') {
      soundRef.current.play('miss')
      triggerFx('hero', 'hit')
    } else if (card?.damage || card?.damageFromBlock || card?.poison) {
      soundRef.current.play('match')
      triggerFx('enemy', 'hit')
    } else if (card?.block || card?.heal) {
      soundRef.current.play('flip')
      triggerFx('hero', 'shield')
    } else {
      soundRef.current.play('flip')
    }
    setState(next)
    recordProgress(next)
  }

  function handleEndTurn() {
    if (state.phase !== 'combat') return
    const prevHp = state.player.hp
    const prevEnemyBlock = state.enemy.block
    const next = endPlayerTurn(state)

    if (next.phase === 'victory' || next.phase === 'reward') {
      soundRef.current.play('win')
      triggerFx('enemy', 'hit')
    } else if (next.phase === 'defeat') {
      soundRef.current.play('miss')
      triggerFx('hero', 'hit')
    } else if (next.player.hp < prevHp) {
      soundRef.current.play('miss')
      triggerFx('hero', 'hit')
    } else if (next.enemy.block > prevEnemyBlock) {
      soundRef.current.play('flip')
      triggerFx('enemy', 'shield')
    } else {
      soundRef.current.play('flip')
    }
    setState(next)
    recordProgress(next)
  }

  function handlePickReward(idx) {
    const next = pickReward(state, idx)
    if (next.lastAction?.ok) {
      soundRef.current.play('match')
      setState(next)
      recordProgress(next)
    }
  }

  function handleSkipReward() {
    const next = skipReward(state)
    if (next.lastAction?.ok) {
      soundRef.current.play('flip')
      setState(next)
      recordProgress(next)
    }
  }

  function handleCampfire(action) {
    const next = action === 'rest' ? campfireRest(state) : campfireTrain(state)
    if (next.lastAction?.ok) {
      soundRef.current.play('match')
      setState(next)
      recordProgress(next)
    }
  }

  const enemyHpPct = enemy ? Math.max(0, Math.round((enemy.hp / enemy.maxHp) * 100)) : 0
  const heroHpPct = Math.max(0, Math.round((hero.hp / hero.maxHp) * 100))

  return (
    <main className="dr-wrap">
      <ModeButton onClick={backToMenu}>Đổi chế độ · {modeLabel}</ModeButton>

      {/* Thanh tiến trình tầng 1..6 + âm thanh */}
      <div className="dr-hud">
        <div className="dr-floors" aria-label={`Tiến trình tầng ${state.floor} trên ${MAX_FLOORS}`}>
          {Array.from({ length: MAX_FLOORS }, (_, i) => {
            const f = i + 1
            const st = f < state.floor || state.phase === 'victory' ? 'done' : f === state.floor ? 'now' : 'todo'
            return (
              <span
                key={f}
                className="dr-floor-step"
                data-state={st}
                data-boss={f === MAX_FLOORS ? '1' : undefined}
                title={f === MAX_FLOORS ? 'Tầng 6: Boss Rồng Lửa' : `Tầng ${f}`}
              >
                {f === MAX_FLOORS ? '🐉' : f}
              </span>
            )
          })}
        </div>
        <div className="dr-hud-right">
          <span className="dr-deck-badge" title="Tổng số lá trong bộ bài">
            🃏 {state.deck.length} lá
          </span>
          <SoundButton sound={sound} />
        </div>
      </div>

      {/* Màn hình Phần thưởng sau khi thắng tầng 1..5 */}
      {state.phase === 'reward' && (
        <div className="dr-panel">
          <h2>🎁 Phần thưởng Tầng {state.floor}</h2>
          <p>Chọn 1 lá bài để thêm vào bộ bài, hoặc bỏ qua để hồi {SKIP_HEAL} HP (hiện có {hero.hp}/{hero.maxHp} HP).</p>
          <div className="dr-reward-grid">
            {state.rewards.map((cardId, idx) => {
              const card = CARD_BY_ID[cardId]
              return (
                <button
                  key={cardId}
                  type="button"
                  className="dr-card"
                  data-type={card.type}
                  onClick={() => handlePickReward(idx)}
                >
                  <span className="dr-card-cost">{card.cost}</span>
                  <span className="dr-card-icon">{card.icon}</span>
                  <span className="dr-card-name">{card.name}</span>
                  <span className="dr-card-desc">{card.desc}</span>
                </button>
              )
            })}
          </div>
          <button type="button" className="dr-btn dr-btn-accent" onClick={handleSkipReward}>
            💚 Bỏ qua & Hồi +{SKIP_HEAL} HP
          </button>
        </div>
      )}

      {/* Màn hình Trại Lửa trước Boss Rồng tầng 6 */}
      {state.phase === 'campfire' && (
        <div className="dr-panel">
          <h2>🔥 Trại Lửa Trước Hang Rồng</h2>
          <p>Phía trước là Boss Hỏa Long Cổ Đại! Hãy chuẩn bị cho trận quyết chiến (HP: {hero.hp}/{hero.maxHp}).</p>
          <div className="dr-camp-actions">
            <button type="button" className="dr-btn dr-btn-primary" onClick={() => handleCampfire('rest')}>
              🏕️ Nghỉ ngơi (+{CAMPFIRE_HEAL} HP)
            </button>
            <button type="button" className="dr-btn dr-btn-accent" onClick={() => handleCampfire('train')}>
              ⚒️ Rèn luyện (+{CAMPFIRE_STRENGTH} Sức mạnh)
            </button>
          </div>
        </div>
      )}

      {/* Màn hình Chiến thắng / Thất bại */}
      {(state.phase === 'victory' || state.phase === 'defeat') && (
        <div className="dr-panel">
          <h2>{state.phase === 'victory' ? '🏆 Chiến Thắng Huy Hoàng!' : '💀 Hành Trình Kết Thúc'}</h2>
          <p>
            {state.phase === 'victory'
              ? `Bạn đã chinh phục cả ${MAX_FLOORS} tầng và đánh bại Hỏa Long Cổ Đại với bộ bài ${state.deck.length} lá!`
              : `Bạn dừng bước tại Tầng ${state.floor}/${MAX_FLOORS} trước ${enemy?.name}.`}
          </p>
          <p className="dr-record">
            Kỷ lục: Tầng {Math.max(bestFloor, state.floor)}/{MAX_FLOORS} · Số lần phá đảo: {clearedRuns}
          </p>
          <div className="dr-over-actions">
            <button type="button" className="dr-btn dr-btn-primary" onClick={startRun}>
              🔄 Chơi lại
            </button>
            <button type="button" className="dr-btn" onClick={() => setPage('menu')}>
              ⚙ Đổi chế độ
            </button>
          </div>
        </div>
      )}

      {/* Giao diện Chiến đấu chính */}
      {state.phase === 'combat' && enemy && (
        <>
          <div className="dr-arena" data-boss={enemy.isBoss ? '1' : undefined}>
            <div className="dr-intent" data-kind={intentKind(enemy.intent)} title="Ý định lượt tới của quái vật">
              {formatIntent(enemy.intent, enemy)}
            </div>

            <div className="dr-enemy-avatar" data-fx={enemyFx || undefined}>
              <span className="dr-enemy-icon" aria-hidden="true">{enemy.icon}</span>
              <div className="dr-enemy-name">
                <span>{enemy.name}</span>
                {enemy.isBoss && <span className="dr-boss-tag">BOSS</span>}
              </div>
            </div>

            <div className="dr-bar-wrap">
              <div className="dr-hp-track" role="progressbar" aria-valuenow={enemy.hp} aria-valuemax={enemy.maxHp}>
                <div className="dr-hp-fill" style={{ width: `${enemyHpPct}%` }} />
                <span className="dr-hp-text">❤️ {enemy.hp} / {enemy.maxHp}</span>
              </div>
              <div className="dr-statuses">
                {enemy.block > 0 && <span className="dr-status" data-kind="block">🛡️ {enemy.block}</span>}
                {enemy.poison > 0 && <span className="dr-status" data-kind="poison">☠️ Độc {enemy.poison}</span>}
                {enemy.strength > 0 && <span className="dr-status" data-kind="strength">🔥 +{enemy.strength} Công</span>}
                {enemy.weak > 0 && <span className="dr-status" data-kind="weak">🕸️ Yếu {enemy.weak}</span>}
              </div>
            </div>
          </div>

          <div className="dr-log" role="status" aria-live="polite">
            {lastLog}
          </div>

          {/* Thanh Anh hùng: Năng lượng + HP/Giáp/Hiệu ứng + Kết lượt */}
          <div className="dr-hero-bar" data-fx={heroFx || undefined}>
            <div className="dr-energy-orb" aria-label={`Năng lượng ${state.energy} trên ${state.maxEnergy}`}>
              <strong>{state.energy}/{state.maxEnergy}</strong>
              <small>⚡ NL</small>
            </div>

            <div className="dr-hero-mid">
              <div className="dr-hero-head">
                <span>{heroClass === 'mage' ? '🔮 Pháp sư' : '⚔️ Hiệp sĩ'} · Lượt {state.turn}</span>
                <span className="dr-piles">
                  <span>📥 {state.drawPile.length}</span>
                  <span>📤 {state.discardPile.length}</span>
                </span>
              </div>
              <div className="dr-hp-track" role="progressbar" aria-valuenow={hero.hp} aria-valuemax={hero.maxHp}>
                <div className="dr-hp-fill" data-side="player" style={{ width: `${heroHpPct}%` }} />
                <span className="dr-hp-text">❤️ {hero.hp} / {hero.maxHp}</span>
              </div>
              <div className="dr-statuses">
                {hero.block > 0 && <span className="dr-status" data-kind="block">🛡️ {hero.block}</span>}
                {hero.strength > 0 && <span className="dr-status" data-kind="strength">💪 +{hero.strength} Công</span>}
                {hero.thorns > 0 && <span className="dr-status" data-kind="thorns">🌵 Gai {hero.thorns}</span>}
                {hero.poison > 0 && <span className="dr-status" data-kind="poison">☠️ Độc {hero.poison}</span>}
                {hero.weak > 0 && <span className="dr-status" data-kind="weak">🕸️ Yếu {hero.weak}</span>}
              </div>
            </div>

            <button type="button" className="dr-btn dr-btn-primary dr-end-btn" onClick={handleEndTurn}>
              Kết lượt ⏭
            </button>
          </div>

          {/* Bài trên tay */}
          <div className="dr-hand" aria-label="Bài trên tay">
            {state.hand.map((inst, idx) => {
              const card = CARD_BY_ID[inst.cardId]
              const canPlay = state.energy >= card.cost
              return (
                <button
                  key={inst.uid}
                  type="button"
                  className="dr-card"
                  data-type={card.type}
                  disabled={!canPlay}
                  onClick={() => handlePlayCard(idx)}
                  aria-label={`${card.name}, tốn ${card.cost} năng lượng. ${cardLiveDesc(card, hero)}`}
                >
                  <span className="dr-card-cost">{card.cost}</span>
                  <span className="dr-card-icon" aria-hidden="true">{card.icon}</span>
                  <span className="dr-card-name">{card.name}</span>
                  <span className="dr-card-desc">{cardLiveDesc(card, hero)}</span>
                </button>
              )
            })}
          </div>
        </>
      )}

      <div className="dr-record">
        Kỷ lục: Tầng {Math.max(bestFloor, state.floor)}/{MAX_FLOORS} · Phá đảo: {clearedRuns} lần
      </div>
    </main>
  )
}
