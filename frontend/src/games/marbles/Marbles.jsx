import { finishGame } from '../../results'
import React, { useEffect, useMemo, useRef, useState } from 'react'
import SoundButton from '../../SoundButton'
import StartScreen, { Choices } from '../../StartScreen'
import { read, save } from '../../storage'
import { CAST, byLevel } from '../../bots.mjs'
import BotSay from '../../site/BotSay'
import Board from './Board'
import Room, { hasSeat, inviteCode } from './Room'
import useMarbleSounds from './sound'
import { LEVELS } from './levels.mjs'
import { SKINS, newGame, remainingCount, simulateShot, soloStars, winner } from './rules.mjs'
import { chooseShot } from './ai.mjs'
import './marbles.css'

const MODES = [
  ['bot', '🤖 Đấu máy', 'Thi bắn bi với máy'],
  ['local', '👥 Cùng máy', 'Hai người, một thiết bị'],
  ['solo', '⭐ Vượt màn', LEVELS.length + ' màn thử thách'],
  ['online', '🌐 Chơi online', 'Tìm trận hoặc mời bạn']
]

const LEVELS_DIFF = [
  ['easy', 'Dễ'],
  ['medium', 'Vừa'],
  ['hard', 'Khó']
]

export default function Marbles({ player }) {
  const sound = useMarbleSounds()
  // Có link mời hoặc đang giữ ghế thì vào thẳng phòng, còn lại chọn chế độ ở màn hình bắt đầu.
  const [playing, setPlaying] = useState(() => Boolean(inviteCode() || hasSeat()))
  const [mode, setMode] = useState(() => {
    if (playing) return 'online'
    const last = read('marbles-mode')
    return MODES.some(([id]) => id === last) ? last : 'bot'
  })
  const [difficulty, setDifficulty] = useState(() => read('marbles-diff') || 'medium')
  const [ringFoul, setRingFoul] = useState(true)
  const [obstacles, setObstacles] = useState(false)
  const [levelIdx, setLevelIdx] = useState(0)

  const starsKey = JSON.stringify(['marbles-stars', player.type, player.name])
  const skinKey = JSON.stringify(['marbles-skin', player.type, player.name])

  const [starMap, setStarMap] = useState(() => {
    try { return JSON.parse(read(starsKey)) || {} } catch { return {} }
  })
  const totalStars = useMemo(() => Object.values(starMap).reduce((a, b) => a + b, 0), [starMap])
  const [skin, setSkin] = useState(() => read(skinKey) || 'jade')
  const [showSkins, setShowSkins] = useState(false)

  const [game, setGame] = useState(() => newGame({ count: 9, ringFoul: true }))
  const [playback, setPlayback] = useState(null)
  const [news, setNews] = useState('Kéo ngược từ bi cái để canh góc và lực bắn!')
  const [botMood, setBotMood] = useState({ mood: 'start', beat: 0 })
  const botTimer = useRef(null)

  const botId = byLevel[difficulty] || 'meo'
  const bot = CAST[botId]

  function startMatch(nextMode = mode, opts = {}) {
    clearTimeout(botTimer.current)
    setPlayback(null)
    const rf = opts.ringFoul ?? ringFoul
    const obs = opts.obstacles ?? obstacles
    const idx = opts.levelIdx ?? levelIdx

    if (nextMode === 'solo') {
      const lv = LEVELS[idx]
      setGame(newGame({ mode: 'solo', level: lv, ringFoul: false }))
      setNews(`Màn ${lv.id}: ${lv.name} — ${lv.note}`)
      setBotMood({ mood: '', beat: 0 })
    } else {
      setGame(newGame({ mode: 'versus', count: 9, ringFoul: rf, obstacles: obs }))
      setNews('Kéo ngược từ bi cái để canh góc và lực bắn!')
      setBotMood({ mood: nextMode === 'bot' ? 'start' : '', beat: Date.now() })
    }
  }

  function enter() {
    save('marbles-mode', mode)
    save('marbles-diff', difficulty)
    if (mode !== 'online') startMatch(mode)
    setPlaying(true)
  }

  function leave() {
    const question = mode === 'online'
      ? hasSeat() && 'Bạn vẫn giữ chỗ trong phòng và đối thủ sẽ phải chờ. Ra ngoài chọn chế độ khác?'
      : !game.done && (game.turns > 0 || playback) && 'Bỏ ván đang chơi để chọn chế độ khác?'
    if (question && !window.confirm(question)) return
    clearTimeout(botTimer.current)
    setPlayback(null)
    setPlaying(false)
    window.scrollTo(0, 0)
  }

  function executeShot(shot, isBot = false) {
    const res = simulateShot(game, shot, { record: true })
    if (!res) return
    if (isBot) sound.play('shoot', shot.power)

    setPlayback({
      frames: res.frames,
      events: res.events,
      foul: res.foul,
      onDone: () => {
        setPlayback(null)
        setGame(res.next)

        const who = mode === 'solo'
          ? 'Bạn'
          : mode === 'bot'
            ? (game.turn === 0 ? player.nick : bot.name)
            : (game.turn === 0 ? 'Người 1' : 'Người 2')

        if (res.eaten > 0 && res.foul) setNews(`${who} ăn ${res.eaten} bi nhưng chết vòng — đổi lượt!`)
        else if (res.eaten > 0) setNews(`${who} ăn ${res.eaten} bi${res.keepTurn ? ' · Được bắn tiếp!' : '!'}`)
        else if (res.foul) setNews(`${who} bị chết trong vòng!`)
        else setNews(`${who} bắn trượt.`)

        if (res.next.done) {
          const w = winner(res.next)
          finishGame('marbles', Math.sign(w))
          if (mode === 'solo') {
            const s = soloStars(res.next)
            if (s > 0) {
              sound.play('victory')
              setStarMap(prev => {
                const updated = { ...prev, [LEVELS[levelIdx].id]: Math.max(prev[LEVELS[levelIdx].id] || 0, s) }
                save(starsKey, JSON.stringify(updated))
                return updated
              })
            } else {
              sound.play('loss')
            }
          } else {
            if (w === 0) sound.play('draw')
            else if (mode === 'bot') {
              sound.play(w === 1 ? 'victory' : 'loss')
              setBotMood({ mood: w === 1 ? 'lose' : 'win', beat: Date.now() })
            } else {
              sound.play('victory')
            }
          }
        } else if (mode === 'bot' && res.eaten >= 2) {
          setBotMood({ mood: isBot ? 'good' : 'bad', beat: Date.now() })
        }
      }
    })
  }

  // Lượt máy bắn tự động
  useEffect(() => {
    if (!playing || mode !== 'bot' || playback || game.done || game.turn !== 1) return
    botTimer.current = setTimeout(() => {
      const shot = chooseShot(game, difficulty)
      if (shot) executeShot(shot, true)
    }, 650)
    return () => clearTimeout(botTimer.current)
  }, [playing, mode, game, playback, difficulty])

  function pickSkin(s) {
    if (totalStars < s.unlock) return
    setSkin(s.id)
    save(skinKey, s.id)
  }

  const canShoot = mode !== 'online' && !playback && !game.done && (mode !== 'bot' || game.turn === 0)
  const lv = LEVELS[levelIdx]
  const w = game.done ? winner(game) : null

  if (!playing) return <StartScreen path="ban-bi" start={enter} label={mode === 'online' ? '🌐 Vào sảnh online' : undefined}>
    <Choices title="Chế độ chơi" options={MODES} value={mode} onChange={setMode} columns={2}/>
    {mode === 'bot' && <Choices title="Độ khó" options={LEVELS_DIFF} value={difficulty} onChange={setDifficulty}/>}
    {mode === 'solo' && <Choices title="Chọn màn" columns={5} value={levelIdx} onChange={setLevelIdx}
      options={LEVELS.map((item, idx) => [idx, 'Màn ' + item.id, '★'.repeat(starMap[item.id] || 0) || '☆'])}/>}
    {(mode === 'bot' || mode === 'local') && <div className="entry-choices">
      <h2>Luật chơi</h2>
      <label><input type="checkbox" checked={ringFoul} onChange={e => setRingFoul(e.target.checked)}/> Chết vòng: bi cái nằm lại trong vòng thì phạm luật</label>
      <label><input type="checkbox" checked={obstacles} onChange={e => setObstacles(e.target.checked)}/> Thêm gạch chắn trên sân</label>
    </div>}
  </StartScreen>

  return <main className="marbles">
    <div className="mb-head">
      <div>
        <h1>Bắn bi</h1>
        <p className="mb-sub">Canh góc và lực để đẩy bi mục tiêu văng ra khỏi vòng phấn!</p>
      </div>
      <div className="mb-tools">
        <button className={showSkins ? 'active' : ''} onClick={() => setShowSkins(v => !v)}>
          🔮 Bi cái ({totalStars}★)
        </button>
        <button onClick={leave}>⚙ Đổi chế độ</button>
        <SoundButton sound={sound}/>
      </div>
    </div>

    {showSkins && <section className="mb-skins" aria-label="Chọn mẫu bi cái">
      {SKINS.map(s => {
        const locked = totalStars < s.unlock
        return <button
          key={s.id}
          disabled={locked}
          aria-pressed={skin === s.id}
          className={`mb-skin ${skin === s.id ? 'active' : ''}`}
          onClick={() => pickSkin(s)}
        >
          <i className="mb-orb" style={{ background: `radial-gradient(circle at 32% 32%, ${s.core}, ${s.base} 55%, ${s.swirl})` }}/>
          <span>{s.name}</span>
          {locked && <small>Cần {s.unlock}★</small>}
        </button>
      })}
    </section>}

    {mode === 'online' ? (
      <Room sound={sound} skin={skin}/>
    ) : <>
      <div className="mb-bar">
        <strong>{mode === 'solo' ? `⭐ Vượt màn · Màn ${lv.id}` : [
          mode === 'bot' ? '🤖 Đấu máy · ' + LEVELS_DIFF.find(([id]) => id === difficulty)?.[1] : '👥 Cùng máy',
          ringFoul && 'Chết vòng', obstacles && 'Gạch chắn'].filter(Boolean).join(' · ')}</strong>
        <button onClick={() => startMatch(mode)}>🔄 Chơi lại</button>
      </div>

      {mode === 'solo' ? (
        <div className="mb-scoreboard">
          <div className="mb-player active">
            <strong>Màn {lv.id}: {lv.name}</strong>
            <span>Còn {remainingCount(game)} bi</span>
          </div>
          <div className="mb-mid">
            <small>Số lượt bắn</small>
            <span>{game.turns} / {game.maxShots} (Chuẩn 3★: ≤ {game.par})</span>
          </div>
        </div>
      ) : (
        <div className="mb-scoreboard">
          <div className={`mb-player ${game.turn === 0 && !game.done ? 'active' : ''}`}>
            <strong>{mode === 'bot' ? player.nick : 'Người 1'}</strong>
            <span>{game.scores[0]} / {game.goal}</span>
            <div className="mb-pouch" aria-hidden="true">
              {Array.from({ length: game.scores[0] }, (_, i) => <i key={i}/>)}
            </div>
          </div>
          <div className="mb-mid">
            <small>Còn trong vòng: {remainingCount(game)} bi</small>
            <span>{game.done ? 'Kết thúc' : game.turn === 0 ? (mode === 'bot' ? 'Lượt của bạn' : 'Lượt Người 1') : (mode === 'bot' ? `${bot.name} đang ngắm…` : 'Lượt Người 2')}</span>
          </div>
          <div className={`mb-player ${game.turn === 1 && !game.done ? 'active' : ''}`}>
            <strong>{mode === 'bot' ? `${bot.icon} ${bot.name}` : 'Người 2'}</strong>
            <span>{game.scores[1]} / {game.goal}</span>
            <div className="mb-pouch" aria-hidden="true">
              {Array.from({ length: game.scores[1] }, (_, i) => <i key={i}/>)}
            </div>
          </div>
        </div>
      )}

      {mode === 'bot' && botMood.mood && <BotSay bot={botId} mood={botMood.mood} beat={botMood.beat}/>}
      <p className="mb-news" role="status" aria-live="polite">{news}</p>

      <Board
        game={game}
        canShoot={canShoot}
        activeSeat={game.turn}
        skins={[skin, skin === 'ruby' ? 'cobalt' : 'ruby']}
        aimGuide={mode === 'bot' && difficulty === 'hard' ? 'short' : 'full'}
        playback={playback}
        onShoot={shot => executeShot(shot, false)}
        sound={sound}
      />

      {game.done && !playback && <div className="mb-result" role="status">
        {mode === 'solo' ? <>
          <h3>{w === 1 ? `Hoàn thành màn ${lv.id}! ${'★'.repeat(soloStars(game))}` : 'Hết lượt bắn rồi!'}</h3>
          <p>{w === 1 ? `Bạn dọn sạch sân trong ${game.turns} lượt.` : `Còn ${remainingCount(game)} viên bi trong vòng.`}</p>
          <div className="mb-actions">
            <button onClick={() => startMatch('solo')}>Chơi lại màn này</button>
            {w === 1 && levelIdx < LEVELS.length - 1 && (
              <button className="primary" onClick={() => {
                const next = levelIdx + 1
                setLevelIdx(next)
                startMatch('solo', { levelIdx: next })
              }}>Màn tiếp theo →</button>
            )}
          </div>
        </> : <>
          <h3>{w === 0 ? 'Hòa nhau! 🤝' : w === 1 ? (mode === 'bot' ? 'Bạn thắng rồi! 🏆' : 'Người 1 thắng! 🏆') : (mode === 'bot' ? `${bot.name} thắng!` : 'Người 2 thắng! 🏆')}</h3>
          <p>Tỉ số: {game.scores[0]} – {game.scores[1]} · Combo cao nhất: {Math.max(...game.bestCombo)} bi/lượt</p>
          <div className="mb-actions">
            <button className="primary" onClick={() => startMatch(mode)}>🔄 Ván mới</button>
          </div>
        </>}
      </div>}
    </>}
  </main>
}
