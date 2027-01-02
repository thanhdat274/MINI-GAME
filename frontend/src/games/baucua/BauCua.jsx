import React, { useEffect, useRef, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import useSounds from '../memory/useSounds'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import { MASCOTS, MASCOT_MAP, PICKS, ROUNDS, addPick, botGuess, clearPicks, countDice, freshGame, isOver, nextRound, rollDice, settleRound, totalPicks } from './rules.mjs'
import { PickBar, Plate, Tile } from './Table'
import BauCuaOnline from './BauCuaOnline'
import { startCode } from '../../rooms'
import './baucua.css'

const PATH = 'bau-cua-tom-ca'

function bestKey(player, rounds) {
  return `baucua:score:${player?.type || 'guest'}:${player?.name || 'guest'}:${rounds}`
}

function readBest(player, rounds) {
  const n = Number(read(bestKey(player, rounds)))
  return Number.isFinite(n) && n > 0 ? n : 0
}

export default function BauCua({ player }) {
  const [mode, setMode] = useState('solo')
  const [online, setOnline] = useState(() => Boolean(startCode('baucua')))
  const [size, setSize] = useState(4)
  const [rounds, setRounds] = useState(ROUNDS[0])
  const [game, setGame] = useState(null)
  const [bowlState, setBowlState] = useState('open') // 'open' | 'shaking' | 'covered'
  const [autoOpen, setAutoOpen] = useState(false)
  const [lastPicks, setLastPicks] = useState(null)
  const [bestRecord, setBestRecord] = useState(() => readBest(player, ROUNDS[0]))

  const sound = useSounds('baucua')
  const pendingDice = useRef(null)
  const shakeTimer = useRef(null)
  const gameRef = useRef(null)
  gameRef.current = game

  useEffect(() => {
    setBestRecord(readBest(player, game?.rounds || rounds))
  }, [player?.type, player?.name, rounds])

  useEffect(() => () => clearTimeout(shakeTimer.current), [])

  function reset(next) {
    clearTimeout(shakeTimer.current)
    pendingDice.current = null
    setGame(next)
    setBowlState('open')
    setLastPicks(null)
  }

  function startSession() {
    sound.prepare()
    if (mode === 'online') setOnline(true)
    else reset(freshGame({ rounds }))
  }

  async function backToMenu() {
    const g = gameRef.current
    const busy = bowlState !== 'open' || (g && !isOver(g) && (g.round > 1 || g.phase === 'settled' || totalPicks(g.picks) > 0))
    if (busy && !await askUser('Thoát ra màn hình chọn chế độ? Ván đang chơi sẽ bỏ.', 'Đổi chế độ', 'Ở lại')) return
    reset(null)
  }

  function revealDice(rolledDice) {
    const current = gameRef.current
    if (!current || current.phase !== 'picking') return
    const settled = settleRound(current, rolledDice)
    setGame(settled)
    setBowlState('open')
    pendingDice.current = null
    sound.play(settled.net > 0 ? 'win' : 'miss')

    if (isOver(settled) && settled.score > readBest(player, settled.rounds)) {
      save(bestKey(player, settled.rounds), String(settled.score))
      setBestRecord(settled.score)
    }
  }

  function handleShake() {
    if (!game || game.phase !== 'picking' || bowlState !== 'open' || totalPicks(game.picks) === 0) return
    setLastPicks(game.picks)
    setGame(botGuess(game))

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

  // Đổi bàn chỉ được khi bát còn mở, chưa xóc.
  function change(next) {
    if (bowlState !== 'open' || next === game) return
    setGame(next)
    sound.play('flip')
  }

  function handleNext() {
    if (isOver(game)) reset(freshGame({ rounds: game.rounds }))
    else change(nextRound(game))
  }

  if (online) {
    return <BauCuaOnline path={PATH} values={{ rounds, size }} back={() => { setOnline(false); setMode('online') }} sound={sound} />
  }

  if (!game) {
    return (
      <StartScreen path={PATH} start={startSession}>
        <Choices
          title="Chế độ chơi"
          value={mode}
          onChange={setMode}
          columns={2}
          options={[
            ['solo', 'Đấu máy', 'Đua điểm với 3 bạn máy'],
            ['online', 'Online', '2–6 người'],
          ]}
        />
        <Choices title="Số ván" value={rounds} onChange={setRounds} columns={3} options={ROUNDS.map(n => [n, `${n} ván`])} />
        {mode === 'online' && (
          <Choices title="Số người · Máy bù chỗ" value={size} onChange={setSize} options={[2, 3, 4, 5, 6].map(n => [n, `${n} người`])} />
        )}
        {mode !== 'online' && bestRecord > 0 && (
          <p className="bc-note">🏆 Kỷ lục {rounds} ván: {bestRecord} điểm</p>
        )}
      </StartScreen>
    )
  }

  const settled = game.phase === 'settled', over = isOver(game)
  const counts = settled ? countDice(game.dice) : null
  const used = totalPicks(game.picks)
  const free = !settled && bowlState === 'open'

  let bannerText = ''
  let bannerTone = ''
  if (bowlState === 'shaking') {
    bannerText = 'Đang xóc bát...'
  } else if (bowlState === 'covered') {
    bannerText = 'Đã xóc xong! Chạm vào bát hoặc bấm "Mở bát".'
  } else if (over) {
    const best = Math.max(...game.bots.map(bot => bot.score))
    bannerText = game.score > best ? `🏆 Bạn nhất với ${game.score} điểm!` : game.score === best ? `Đồng hạng nhất với ${game.score} điểm!` : `Hết ván — bạn được ${game.score} điểm, người nhất ${best} điểm.`
    if (game.score > best) bannerTone = 'bc-banner-win'
  } else if (settled) {
    const diceText = game.dice.map(id => MASCOT_MAP[id].name).join(' · ')
    bannerText = game.net > 0 ? `🎉 ${diceText} — Được ${game.net} điểm!` : `${diceText} — Chưa trúng.`
    if (game.net > 0) bannerTone = 'bc-banner-win'
  } else {
    bannerText = used > 0 ? 'Bấm Xóc bát khi đã đoán xong.' : 'Bấm vào linh vật bạn đoán sẽ ra.'
  }

  return (
    <main className="bc-page" aria-label="Bầu cua tôm cá 3D">
      <ModeButton onClick={backToMenu}>{`⚙ Đổi chế độ · Đấu máy · ${game.rounds} ván`}</ModeButton>

      {/* Thanh thông số */}
      <div className="bc-hud">
        <div className="bc-stats">
          <span className="bc-pill bc-pill-score" aria-label="Điểm của bạn">⭐ {game.score} điểm</span>
          <span className="bc-pill" aria-label="Kỷ lục">🏆 {bestRecord}</span>
          <span className="bc-pill">Ván {game.round}/{game.rounds}</span>
        </div>
        <div className="bc-hud-right">
          <SoundButton sound={sound} />
        </div>
      </div>

      {/* Sân khấu bát đĩa 3D */}
      <div className="bc-arena">
        <div className="bc-arena-head">
          <span className="bc-role-tag">🎲 Đoán mặt xúc xắc</span>
          <label className="bc-auto-toggle">
            <input
              type="checkbox"
              checked={autoOpen}
              onChange={e => setAutoOpen(e.target.checked)}
            />
            Tự mở bát
          </label>
        </div>

        <Plate dice={game.dice} bowl={bowlState} settled={settled} round={game.round} open={handleOpenBowl} />

        <div className={`bc-banner ${bannerTone}`} role="status" aria-live="polite">
          {bannerText}
        </div>

        <div className="bc-actions">
          {free && (
            <button type="button" className="bc-btn-main" disabled={used === 0} onClick={handleShake}>
              🎲 Xóc bát
            </button>
          )}

          {bowlState === 'covered' && (
            <button type="button" className="bc-btn-main" onClick={handleOpenBowl}>
              👐 Mở bát
            </button>
          )}

          {settled && (
            <button type="button" className="bc-btn-main" onClick={handleNext}>
              {over ? '↻ Chơi lại' : '▶ Ván tiếp theo'}
            </button>
          )}
        </div>
      </div>

      <PickBar left={PICKS - used}>
        <button type="button" className="bc-btn-sub" disabled={!free || !lastPicks} onClick={() => change({ ...game, picks: lastPicks })}>
          Đoán như trước
        </button>
        <button type="button" className="bc-btn-sub" disabled={!free || used === 0} onClick={() => change(clearPicks(game))}>
          Xóa
        </button>
      </PickBar>

      {/* 6 linh vật */}
      <div className="bc-board" role="group" aria-label="Bàn đoán 6 linh vật">
        {MASCOTS.map(m => (
          <Tile key={m.id} mascot={m} mine={game.picks[m.id]} hits={counts?.[m.id] || 0} disabled={!free || used >= PICKS}
            onClick={() => change(addPick(game, m.id))}
            others={game.bots.filter(b => b.picks[m.id]).map(b => ({ id: b.id, name: b.name, color: b.color, count: b.picks[m.id] }))} />
        ))}
      </div>

      {/* Bảng 3 người chơi máy */}
      <div className="bc-bots" aria-label="Người chơi máy cùng bàn">
        {game.bots.map(bot => (
          <div key={bot.id} className="bc-bot-card">
            <div className="bc-bot-head">
              <span className="bc-bot-dot" style={{ backgroundColor: bot.color }} aria-hidden="true" />
              <span>{bot.name}</span>
            </div>
            <div className="bc-bot-meta">
              <span>⭐ {bot.score}</span>
              {settled && <span className={bot.net > 0 ? 'bc-net-pos' : ''}>+{bot.net}</span>}
            </div>
          </div>
        ))}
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
                <span className={item.net > 0 ? 'bc-net-pos' : ''}>+{item.net}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </main>
  )
}
