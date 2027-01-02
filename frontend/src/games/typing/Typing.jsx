import React, { useEffect, useRef, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import useSounds from '../memory/useSounds'
import {
  DIFFS,
  EMP_MAX,
  LANGS,
  calcAccuracy,
  calcWpm,
  createGame,
  spawnMeteor,
  stepGame,
  triggerEmp,
  typeChar,
} from './rules.mjs'
import './typing.css'

const LANG_OPTIONS = Object.values(LANGS).map(l => [l.id, l.name, l.note])
const DIFF_OPTIONS = Object.values(DIFFS).map(d => [d.id, d.name, d.note])

export default function Typing({ player }) {
  const [lang, setLang] = useState('vi_plain')
  const [diff, setDiff] = useState('normal')
  const [playing, setPlaying] = useState(false)
  const [game, setGame] = useState(() => createGame('vi_plain', 'normal'))
  const [laser, setLaser] = useState(null) // { x, y, until }
  const [empWave, setEmpWave] = useState(0)
  const [inputVal, setInputVal] = useState('')
  const sound = useSounds('typing')

  const inputRef = useRef(null)
  const spawnAccRef = useRef(0)

  const bestKey = JSON.stringify(['typing-best', player?.type || 'guest', player?.name || 'guest', lang, diff])
  const [best, setBest] = useState(() => Number(read(bestKey)) || 0)

  useEffect(() => {
    setBest(Number(read(bestKey)) || 0)
  }, [bestKey])

  useEffect(() => {
    if (game.over && game.score > best) {
      save(bestKey, String(game.score))
      setBest(game.score)
    }
  }, [game.over, game.score, best, bestKey])

  // Main simulation loop
  useEffect(() => {
    if (!playing || game.over) return
    let rafId = 0
    let lastTs = performance.now()
    const baseSpawn = DIFFS[diff].spawnMs

    const loop = ts => {
      const dt = Math.min(60, ts - lastTs)
      lastTs = ts

      if (!document.querySelector('dialog[open]')) {
        spawnAccRef.current += dt
        setGame(cur => {
          if (cur.over) return cur
          let next = stepGame(cur, dt)
          const interval = Math.max(750, baseSpawn - (next.wave - 1) * 140)
          if (spawnAccRef.current >= interval || next.meteors.length === 0) {
            spawnAccRef.current = 0
            next = spawnMeteor(next)
          }
          return next
        })
      }

      rafId = requestAnimationFrame(loop)
    }

    rafId = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(rafId)
  }, [playing, game.over, diff])

  // Focus input on start
  useEffect(() => {
    if (playing && !game.over) {
      inputRef.current?.focus()
    }
  }, [playing, game.over])

  function startNew(l = lang, d = diff) {
    spawnAccRef.current = 0
    setGame(spawnMeteor(createGame(l, d)))
    setLaser(null)
    setInputVal('')
    setPlaying(true)
  }

  async function leave() {
    if (!game.over && game.score > 0) {
      if (!(await askUser('Bỏ ván phòng thủ hiện tại để đổi chế độ?'))) return
    }
    setPlaying(false)
  }

  function processChars(text) {
    if (!text || game.over) return
    for (const ch of text) {
      if (ch === ' ') continue
      setGame(cur => {
        const res = typeChar(cur, ch)
        if (res.event === 'hit') {
          sound.play('flip')
          if (res.target) setLaser({ x: res.target.x, y: res.target.y, ts: Date.now() })
        } else if (res.event === 'destroy') {
          sound.play(res.target?.boss ? 'win' : 'match')
          if (res.target) setLaser({ x: res.target.x, y: res.target.y, ts: Date.now() })
        } else if (res.event === 'miss') {
          sound.play('miss')
        }
        return res.state
      })
    }
  }

  // Clear laser beam briefly after shot
  useEffect(() => {
    if (!laser) return
    const t = setTimeout(() => setLaser(null), 130)
    return () => clearTimeout(t)
  }, [laser])

  useEffect(() => {
    if (!empWave) return
    const t = setTimeout(() => setEmpWave(0), 650)
    return () => clearTimeout(t)
  }, [empWave])

  function fireEmp() {
    setGame(cur => {
      const res = triggerEmp(cur)
      if (res.fired) {
        sound.play('win')
        setEmpWave(Date.now())
      }
      return res.state
    })
    inputRef.current?.focus()
  }

  useEffect(() => {
    if (!playing || game.over) return
    const onKeyDown = e => {
      if (e.key === 'Tab') {
        e.preventDefault()
        fireEmp()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [playing, game.over])

  if (!playing) {
    return (
      <StartScreen path="go-phim" start={() => startNew(lang, diff)}>
        <Choices title="Ngôn ngữ" options={LANG_OPTIONS} value={lang} onChange={setLang} />
        <Choices title="Độ khó" options={DIFF_OPTIONS} value={diff} onChange={setDiff} />
      </StartScreen>
    )
  }

  const wpm = calcWpm(game.correctChars, game.elapsedMs)
  const acc = calcAccuracy(game.correctChars, game.totalChars)

  return (
    <div className="tp-wrap">
      <ModeButton onClick={leave}>
        ⚙ Đổi chế độ · {LANGS[lang].name} · {DIFFS[diff].name}
      </ModeButton>

      <div className="tp-hud">
        <div className="tp-stats">
          <div className="tp-stat">
            <small>Thành phố</small>
            <strong>{'❤️'.repeat(game.hp) || '💥'}</strong>
          </div>
          <div className="tp-stat">
            <small>Điểm</small>
            <strong>{game.score}</strong>
          </div>
          <div className="tp-stat">
            <small>Sóng</small>
            <strong>{game.wave}</strong>
          </div>
          <div className="tp-stat">
            <small>WPM</small>
            <strong>{wpm}</strong>
          </div>
          <div className="tp-stat">
            <small>Chính xác</small>
            <strong>{acc}%</strong>
          </div>
          <div className="tp-stat">
            <small>Combo</small>
            <strong>{game.combo}</strong>
          </div>
        </div>
        <SoundButton sound={sound} />
      </div>

      <div className="tp-arena" onClick={() => inputRef.current?.focus()}>
        {laser && (
          <svg className="tp-laser-svg" viewBox="0 0 100 100" preserveAspectRatio="none">
            <line x1="50" y1="94" x2={laser.x} y2={laser.y} stroke="#38bdf8" strokeWidth="1.4" />
            <line x1="50" y1="94" x2={laser.x} y2={laser.y} stroke="#ffffff" strokeWidth="0.5" />
          </svg>
        )}

        {game.meteors.map(m => (
          <div
            key={m.id}
            className={'tp-meteor' + (m.id === game.lockedId ? ' locked' : '') + (m.boss ? ' boss' : '')}
            style={{ left: `${m.x}%`, top: `${m.y}%` }}
          >
            <div className="tp-rock">{m.boss ? '☄️' : '🔥'}</div>
            <div className="tp-word">
              <span className="tp-typed">{m.word.slice(0, m.typed)}</span>
              <span>{m.word.slice(m.typed)}</span>
            </div>
          </div>
        ))}

        {empWave > 0 && <div key={empWave} className="tp-emp-wave" aria-hidden="true" />}

        <div className="tp-city">
          <div className="tp-turret" />
        </div>

        {game.over && (
          <div className="tp-over">
            <div className="tp-over-card">
              <h2>Thành phố thất thủ!</h2>
              <p>
                Điểm: <strong>{game.score}</strong> · Kỷ lục: <strong>{Math.max(best, game.score)}</strong>
              </p>
              <p>
                Tốc độ: <strong>{wpm} WPM</strong> · Chính xác: <strong>{acc}%</strong> · Combo cao nhất:{' '}
                <strong>{game.bestCombo}</strong>
              </p>
              <button type="button" className="primary" onClick={() => startNew(lang, diff)}>
                Chơi lại
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="tp-input-row">
        <input
          ref={inputRef}
          type="text"
          className="tp-input"
          value={inputVal}
          disabled={game.over}
          autoComplete="off"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          placeholder="Gõ chữ để bắn tia laser phá thiên thạch..."
          aria-label="Ô nhập chữ để bắn thiên thạch"
          onChange={e => {
            const val = e.target.value
            if (lang === 'vi_tone') {
              // Allow IME composition, process when character is complete
              setInputVal(val)
              if (val && !e.nativeEvent?.isComposing) {
                processChars(val)
                setInputVal('')
              }
            } else {
              processChars(val)
              setInputVal('')
            }
          }}
          onCompositionEnd={e => {
            if (e.data) {
              processChars(e.data)
              setInputVal('')
            }
          }}
        />
        <button
          type="button"
          className={'tp-emp-btn' + ((game.empCharge || 0) >= EMP_MAX ? ' ready' : '')}
          disabled={game.over || (game.empCharge || 0) < EMP_MAX}
          onClick={fireEmp}
          title="Phóng sóng EMP (phím Tab)"
        >
          <span>⚡ EMP</span>
          <small>{Math.round(((game.empCharge || 0) / EMP_MAX) * 100)}%</small>
          <span
            className="tp-emp-fill"
            style={{ width: `${Math.min(100, ((game.empCharge || 0) / EMP_MAX) * 100)}%` }}
            aria-hidden="true"
          />
        </button>
      </div>
    </div>
  )
}
