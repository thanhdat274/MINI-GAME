import React, { useEffect, useRef, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import { finishGame } from '../../results'
import useSounds from '../memory/useSounds'
import {
  COURT_W,
  COURT_H,
  GROUND_Y,
  NET_X,
  NET_TOP_Y,
  NET_H,
  WIN_SCORES,
  DIFFICULTIES,
  comboMultiplier,
  freshMatch,
  stepMatch,
  triggerKick,
} from './rules.mjs'
import './dacau.css'

const PATH = 'da-cau'
const GOOD_JUGGLE_SCORE = 30

function recordKey(player, suffix) {
  return JSON.stringify(['dacau-v1', player?.type || 'guest', player?.name || 'guest', suffix])
}

function readNum(key) {
  const v = Number(read(key))
  return Number.isFinite(v) && v > 0 ? v : 0
}

function drawShuttlecock(ctx, s) {
  // Motion trail
  if (s.trail.length > 1) {
    for (let i = 1; i < s.trail.length; i++) {
      const p0 = s.trail[i - 1]
      const p1 = s.trail[i]
      const alpha = (i / s.trail.length) * 0.45
      ctx.strokeStyle = `rgba(255, 224, 96, ${alpha.toFixed(3)})`
      ctx.lineWidth = 2 + (i / s.trail.length) * 5
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(p0.x, p0.y)
      ctx.lineTo(p1.x, p1.y)
      ctx.stroke()
    }
  }

  ctx.save()
  ctx.translate(s.x, s.y)
  // Angle points along velocity (nose forward); orient local +X as nose
  ctx.rotate(s.angle)

  // 4 colorful Vietnamese feathers trailing behind the nose (-X direction)
  const feathers = [
    { color: '#ef4444', dy: -11, len: -25, rot: -0.34 },
    { color: '#ffda50', dy: -4, len: -27, rot: -0.11 },
    { color: '#10b981', dy: 4, len: -27, rot: 0.11 },
    { color: '#3b82f6', dy: 11, len: -25, rot: 0.34 },
  ]
  for (const f of feathers) {
    ctx.save()
    ctx.rotate(f.rot)
    ctx.fillStyle = f.color
    ctx.strokeStyle = '#201d35'
    ctx.lineWidth = 1.4
    ctx.beginPath()
    ctx.moveTo(-3, 0)
    ctx.quadraticCurveTo(f.len * 0.6, f.dy * 0.55 - 4, f.len, f.dy * 0.28)
    ctx.quadraticCurveTo(f.len * 0.6, f.dy * 0.55 + 4, -3, 0)
    ctx.closePath()
    ctx.fill()
    ctx.stroke()
    ctx.restore()
  }

  // Stem collar
  ctx.fillStyle = '#f8fafc'
  ctx.strokeStyle = '#201d35'
  ctx.lineWidth = 1.4
  ctx.fillRect(-5, -4, 6, 8)
  ctx.strokeRect(-5, -4, 6, 8)

  // Stacked rubber & brass washer base (đế cầu) at nose (+X)
  ctx.fillStyle = '#f59e0b'
  ctx.beginPath()
  ctx.ellipse(2, 0, 3.5, 9, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()

  ctx.fillStyle = '#1e293b'
  ctx.beginPath()
  ctx.ellipse(5.5, 0, 3.8, 9.5, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()

  ctx.restore()
}

function drawPlayer(ctx, p, palette) {
  const dir = p.facing
  const kicking = p.kickTimer > 0
  const kickProg = kicking ? 1 - p.kickTimer / (p.kickType === 'overhead' ? 0.32 : 0.22) : 0
  const swing = Math.sin(kickProg * Math.PI)

  ctx.save()
  ctx.translate(p.x, p.y)

  // Ground shadow
  ctx.fillStyle = 'rgba(32, 29, 53, 0.25)'
  ctx.beginPath()
  ctx.ellipse(0, 0, 26, 7, 0, 0, Math.PI * 2)
  ctx.fill()

  // Nhún người gật đầu đón cầu
  if (kicking && p.kickType === 'head') {
    ctx.translate(0, -swing * 14)
    ctx.rotate(dir * swing * 0.16)
  }

  // Acrobatic overhead flip!
  if (kicking && p.kickType === 'overhead') {
    ctx.translate(0, -42 - swing * 24)
    ctx.rotate(-dir * swing * Math.PI * 1.15)
    ctx.translate(0, 42)
  }

  const walk = Math.abs(p.vx) > 20 ? Math.sin(p.stepPhase) * 9 : 0

  // Back leg
  ctx.strokeStyle = '#1e293b'
  ctx.lineWidth = 8
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(-4 * dir, -28)
  ctx.lineTo(-8 * dir - walk, -5)
  ctx.stroke()

  // Front / kicking leg
  ctx.strokeStyle = '#1e293b'
  ctx.lineWidth = 8
  ctx.beginPath()
  ctx.moveTo(4 * dir, -28)
  if (kicking && p.kickType === 'knee') {
    // Raised knee pose
    ctx.lineTo(18 * dir, -44 - swing * 12)
    ctx.lineTo(12 * dir, -22 - swing * 10)
  } else if (kicking && p.kickType === 'foot') {
    // Instep kick (đá mu)
    ctx.lineTo(16 * dir + swing * 20 * dir, -22 - swing * 18)
  } else if (kicking && p.kickType === 'overhead') {
    // High bicycle kick extension
    ctx.lineTo(24 * dir, -14 - swing * 26)
  } else {
    ctx.lineTo(8 * dir + walk, -5)
  }
  ctx.stroke()

  // Sneaker on kicking leg
  ctx.fillStyle = palette.shoe
  ctx.strokeStyle = '#201d35'
  ctx.lineWidth = 2
  let sx = 8 * dir + walk
  let sy = -4
  if (kicking && p.kickType === 'knee') {
    sx = 12 * dir
    sy = -20 - swing * 10
  } else if (kicking && p.kickType === 'foot') {
    sx = 18 * dir + swing * 22 * dir
    sy = -22 - swing * 18
  } else if (kicking && p.kickType === 'overhead') {
    sx = 26 * dir
    sy = -14 - swing * 26
  }
  ctx.beginPath()
  ctx.ellipse(sx + 3 * dir, sy, 9, 5, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()

  // Torso / jersey
  ctx.fillStyle = palette.shirt
  ctx.strokeStyle = '#201d35'
  ctx.lineWidth = 2.4
  ctx.beginPath()
  ctx.roundRect(-14, -58, 28, 32, 9)
  ctx.fill()
  ctx.stroke()

  // Jersey accent stripe
  ctx.fillStyle = palette.stripe
  ctx.fillRect(-13, -46, 26, 7)

  // Head
  ctx.fillStyle = '#ffd5b4'
  ctx.beginPath()
  ctx.arc(0, -72, 13.5, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()

  // Hair & headband
  ctx.fillStyle = '#201d35'
  ctx.beginPath()
  ctx.arc(0, -75, 13.5, Math.PI * 0.95, Math.PI * 2.05)
  ctx.fill()

  ctx.fillStyle = palette.stripe
  ctx.fillRect(-13, -78, 26, 4.5)

  // Eyes looking toward facing direction
  ctx.fillStyle = '#201d35'
  ctx.beginPath()
  ctx.arc(5 * dir, -71, 2.2, 0, Math.PI * 2)
  ctx.fill()

  ctx.restore()
}

function drawScene(ctx, state, fx, reducedMotion) {
  // Sky gradient
  const sky = ctx.createLinearGradient(0, 0, 0, GROUND_Y)
  sky.addColorStop(0, '#1e6bb8')
  sky.addColorStop(0.65, '#6ec5ee')
  sky.addColorStop(1, '#fae5ad')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, COURT_W, GROUND_Y)

  // Warm sun
  ctx.fillStyle = 'rgba(255, 232, 130, 0.25)'
  ctx.beginPath()
  ctx.arc(680, 82, 54, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#ffe680'
  ctx.beginPath()
  ctx.arc(680, 82, 34, 0, Math.PI * 2)
  ctx.fill()

  // Soft clouds
  const drift = reducedMotion ? 0 : (state.time * 12) % (COURT_W + 160)
  ctx.fillStyle = 'rgba(255, 255, 255, 0.72)'
  for (const [bx, by, sc] of [[120, 74, 1], [410, 56, 0.85], [640, 118, 0.7]]) {
    const cx = ((bx + drift) % (COURT_W + 160)) - 80
    ctx.beginPath()
    ctx.arc(cx, by, 18 * sc, 0, Math.PI * 2)
    ctx.arc(cx + 18 * sc, by - 5 * sc, 22 * sc, 0, Math.PI * 2)
    ctx.arc(cx + 38 * sc, by, 16 * sc, 0, Math.PI * 2)
    ctx.fill()
  }

  // Courtyard background silhouette (Vietnamese schoolyard / village hall roofs & trees)
  ctx.fillStyle = 'rgba(155, 62, 42, 0.38)'
  ctx.beginPath()
  ctx.moveTo(0, GROUND_Y)
  ctx.lineTo(0, 340)
  ctx.lineTo(80, 308)
  ctx.lineTo(175, 340)
  ctx.lineTo(175, GROUND_Y)
  ctx.closePath()
  ctx.fill()

  ctx.fillStyle = 'rgba(34, 110, 68, 0.35)'
  for (const [tx, ty, tr] of [[240, 365, 42], [295, 378, 34], [585, 365, 46], [645, 374, 38], [740, 362, 48]]) {
    ctx.beginPath()
    ctx.arc(tx, ty, tr, 0, Math.PI * 2)
    ctx.fill()
  }

  // Wind indicator ribbons in juggle mode
  if (state.mode === 'juggle' && Math.abs(state.wind) > 12) {
    const dir = Math.sign(state.wind)
    const strength = Math.min(1, Math.abs(state.wind) / 115)
    ctx.strokeStyle = `rgba(255, 255, 255, ${(0.22 + strength * 0.4).toFixed(2)})`
    ctx.lineWidth = 2.5
    ctx.lineCap = 'round'
    for (let i = 0; i < 4; i++) {
      const y = 105 + i * 62
      const offset = reducedMotion ? 0 : ((state.time * state.wind * 1.4 + i * 190) % COURT_W + COURT_W) % COURT_W
      ctx.beginPath()
      ctx.moveTo(offset, y)
      ctx.lineTo(offset + dir * (38 + strength * 34), y)
      ctx.stroke()
    }
  }

  // Courtyard floor (terracotta tiles)
  const floor = ctx.createLinearGradient(0, GROUND_Y, 0, COURT_H)
  floor.addColorStop(0, '#dc7b3d')
  floor.addColorStop(1, '#a94b21')
  ctx.fillStyle = floor
  ctx.fillRect(0, GROUND_Y, COURT_W, COURT_H - GROUND_Y)

  // Court top line & baseline markings
  ctx.strokeStyle = '#fff8e1'
  ctx.lineWidth = 3.5
  ctx.beginPath()
  ctx.moveTo(0, GROUND_Y)
  ctx.lineTo(COURT_W, GROUND_Y)
  ctx.stroke()

  ctx.strokeStyle = 'rgba(255, 248, 225, 0.45)'
  ctx.lineWidth = 2
  ctx.strokeRect(36, GROUND_Y + 8, COURT_W - 72, 40)

  // Golden bonus ring in juggle mode
  if (state.mode === 'juggle' && state.ring) {
    const r = state.ring
    const pulse = reducedMotion ? 0 : Math.sin(r.pulse) * 3.5
    ctx.save()
    ctx.translate(r.x, r.y)
    ctx.strokeStyle = 'rgba(255, 218, 80, 0.32)'
    ctx.lineWidth = 10
    ctx.beginPath()
    ctx.arc(0, 0, r.r + pulse, 0, Math.PI * 2)
    ctx.stroke()

    ctx.strokeStyle = '#ffda50'
    ctx.lineWidth = 4.5
    ctx.beginPath()
    ctx.arc(0, 0, r.r, 0, Math.PI * 2)
    ctx.stroke()

    ctx.strokeStyle = '#fffbeb'
    ctx.lineWidth = 1.8
    ctx.setLineDash([6, 5])
    ctx.beginPath()
    ctx.arc(0, 0, r.r - 6, 0, Math.PI * 2)
    ctx.stroke()
    ctx.setLineDash([])
    ctx.restore()
  }

  // Center net in duel mode
  if (state.mode === 'duel') {
    // Net mesh
    ctx.fillStyle = 'rgba(255, 255, 255, 0.28)'
    ctx.fillRect(NET_X - 5, NET_TOP_Y + 6, 10, NET_H - 6)
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 1.5
    for (let y = NET_TOP_Y + 12; y < GROUND_Y; y += 14) {
      ctx.beginPath()
      ctx.moveTo(NET_X - 5, y)
      ctx.lineTo(NET_X + 5, y)
      ctx.stroke()
    }
    // Pole & white top tape
    ctx.fillStyle = '#1f2937'
    ctx.fillRect(NET_X - 3, NET_TOP_Y, 6, NET_H)
    ctx.fillStyle = '#fffdf6'
    ctx.strokeStyle = '#1f2937'
    ctx.lineWidth = 2
    ctx.fillRect(NET_X - 7, NET_TOP_Y - 2, 14, 10)
    ctx.strokeRect(NET_X - 7, NET_TOP_Y - 2, 14, 10)
  }

  // Landing marker shadow directly under shuttlecock
  const hNorm = Math.max(0.25, Math.min(1, (state.shuttle.y + 40) / GROUND_Y))
  ctx.fillStyle = `rgba(32, 29, 53, ${(0.12 + hNorm * 0.24).toFixed(2)})`
  ctx.beginPath()
  ctx.ellipse(state.shuttle.x, GROUND_Y + 2, 14 * hNorm, 4.5 * hNorm, 0, 0, Math.PI * 2)
  ctx.fill()

  // Players
  const palettes = [
    { shirt: '#d9264c', stripe: '#ffda50', shoe: '#ffffff' },
    { shirt: '#1d5ec4', stripe: '#93c5fd', shoe: '#ffda50' },
  ]
  for (let i = 0; i < state.players.length; i++) {
    drawPlayer(ctx, state.players[i], palettes[i])
  }

  // Shuttlecock
  drawShuttlecock(ctx, state.shuttle)

  // Wind badge on canvas (juggle mode)
  if (state.mode === 'juggle') {
    const wVal = Math.round(state.wind)
    const arrow = wVal > 10 ? '→' : wVal < -10 ? '←' : '•'
    ctx.fillStyle = 'rgba(32, 29, 53, 0.72)'
    ctx.beginPath()
    ctx.roundRect(14, 14, 134, 30, 10)
    ctx.fill()
    ctx.fillStyle = '#ffda50'
    ctx.font = 'bold 14px system-ui, sans-serif'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'middle'
    ctx.fillText(`Gió: ${arrow} ${Math.abs(wVal)}`, 24, 29)
  }

  // Serve banner in duel mode
  if (state.mode === 'duel' && state.phase === 'serve') {
    ctx.fillStyle = 'rgba(32, 29, 53, 0.78)'
    ctx.beginPath()
    ctx.roundRect(COURT_W / 2 - 125, 96, 250, 44, 14)
    ctx.fill()
    ctx.fillStyle = '#ffda50'
    ctx.font = 'bold 18px system-ui, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    const serverName = state.server === 0 ? 'Bên Đỏ phát cầu…' : state.opponent === 'bot' ? 'Máy phát cầu…' : 'Bên Xanh phát cầu…'
    ctx.fillText(serverName, COURT_W / 2, 118)
  }

  // Particles & floating score/combo popups
  for (const pt of fx.particles) {
    ctx.fillStyle = pt.color
    ctx.globalAlpha = Math.max(0, pt.life / pt.maxLife)
    ctx.beginPath()
    ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.globalAlpha = 1

  for (const pop of fx.popups) {
    const alpha = Math.max(0, Math.min(1, pop.life / pop.maxLife))
    ctx.save()
    ctx.globalAlpha = alpha
    ctx.font = `900 ${pop.size}px system-ui, sans-serif`
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.lineWidth = 4
    ctx.strokeStyle = '#201d35'
    ctx.strokeText(pop.text, pop.x, pop.y)
    ctx.fillStyle = pop.color
    ctx.fillText(pop.text, pop.x, pop.y)
    ctx.restore()
  }
}

export default function DaCau({ player }) {
  const [mode, setMode] = useState(() => (read('dacau:mode') === 'duel' ? 'duel' : 'juggle'))
  const [opponent, setOpponent] = useState(() => (read('dacau:opponent') === 'local' ? 'local' : 'bot'))
  const [winScore, setWinScore] = useState(() => (Number(read('dacau:points')) === 21 ? 21 : 11))
  const [difficulty, setDifficulty] = useState(() => (DIFFICULTIES[read('dacau:level')] ? read('dacau:level') : 'vua'))
  const [playing, setPlaying] = useState(false)
  const [paused, setPaused] = useState(false)
  const [matchKey, setMatchKey] = useState(0)

  const bestScoreKey = recordKey(player, 'juggle-best-score')
  const bestComboKey = recordKey(player, 'juggle-best-combo')
  const duelWinsKey = recordKey(player, 'duel-wins-' + difficulty)

  const [bestScore, setBestScore] = useState(() => readNum(bestScoreKey))
  const [bestCombo, setBestCombo] = useState(() => readNum(bestComboKey))
  const [duelWins, setDuelWins] = useState(() => readNum(duelWinsKey))

  useEffect(() => {
    setBestScore(readNum(recordKey(player, 'juggle-best-score')))
    setBestCombo(readNum(recordKey(player, 'juggle-best-combo')))
    setDuelWins(readNum(recordKey(player, 'duel-wins-' + difficulty)))
  }, [player?.type, player?.name, difficulty])

  const sound = useSounds('dacau')
  const soundRef = useRef(sound)
  soundRef.current = sound

  const canvasRef = useRef(null)
  const stateRef = useRef(null)
  const pausedRef = useRef(false)
  const finishedRef = useRef(false)
  const fxRef = useRef({ particles: [], popups: [] })
  const keysRef = useRef(new Set())
  const touchMoveRef = useRef([0, 0])
  const queuedKicksRef = useRef([null, null])

  const [hud, setHud] = useState({
    score: 0,
    combo: 0,
    maxCombo: 0,
    rings: 0,
    scores: [0, 0],
    rally: 0,
    bestRally: 0,
    done: false,
    winner: null,
    isNewRecord: false,
  })
  const [activeBtn, setActiveBtn] = useState('')

  pausedRef.current = paused

  function spawnFx(x, y, text, color, size = 22, count = 8) {
    const fx = fxRef.current
    if (text) {
      fx.popups.push({ x, y: y - 16, text, color, size, life: 0.85, maxLife: 0.85 })
    }
    const colors = [color, '#fffbeb', '#ffda50']
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + Math.random() * 0.4
      const sp = 70 + Math.random() * 140
      fx.particles.push({
        x,
        y,
        vx: Math.cos(a) * sp,
        vy: Math.sin(a) * sp - 40,
        r: 2.5 + Math.random() * 3,
        color: colors[i % colors.length],
        life: 0.4 + Math.random() * 0.25,
        maxLife: 0.65,
      })
    }
  }

  function startNewMatch() {
    sound.prepare()
    save('dacau:mode', mode)
    save('dacau:opponent', opponent)
    save('dacau:level', difficulty)
    save('dacau:points', String(winScore))
    fxRef.current = { particles: [], popups: [] }
    keysRef.current.clear()
    touchMoveRef.current = [0, 0]
    queuedKicksRef.current = [null, null]
    finishedRef.current = false
    setPaused(false)
    setMatchKey(k => k + 1)
    setPlaying(true)
    window.scrollTo(0, 0)
  }

  async function leaveToMenu() {
    const st = stateRef.current
    const inProgress = st && !st.done && (st.kicks > 0 || st.scores[0] > 0 || st.scores[1] > 0)
    if (inProgress && !(await askUser('Rời ván đá cầu đang chơi để đổi chế độ?'))) return
    sound.stop()
    setPlaying(false)
    setPaused(false)
    window.scrollTo(0, 0)
  }

  async function restartMatch() {
    const st = stateRef.current
    const inProgress = st && !st.done && (st.kicks > 0 || st.scores[0] > 0 || st.scores[1] > 0)
    if (inProgress && !(await askUser('Chơi lại từ đầu?'))) return
    startNewMatch()
  }

  function queueKick(playerIdx, type) {
    if (pausedRef.current) return
    const st = stateRef.current
    if (!st || st.done) return
    // Apply immediately via pure triggerKick for crisp responsiveness
    const next = triggerKick(st, playerIdx, type)
    stateRef.current = next
    handleEvents(next, next.events)
  }

  function handleEvents(next, events) {
    if (!events || events.length === 0) return
    for (const ev of events) {
      if (ev.type === 'kick') {
        if (ev.kickType === 'overhead') {
          soundRef.current.play('match')
          spawnFx(
            ev.x,
            ev.y,
            next.mode === 'juggle' ? `MÓC CẦU +${ev.points}!` : 'MÓC CẦU!',
            '#ffda50',
            24,
            14
          )
        } else if (ev.kickType === 'head') {
          soundRef.current.play('match')
          spawnFx(ev.x, ev.y, next.mode === 'juggle' ? `ĐÁNH ĐẦU +${ev.points}!` : 'ĐÁNH ĐẦU!', '#86efac', 22, 10)
        } else {
          soundRef.current.play('flip')
          if (next.mode === 'juggle') {
            const label = ev.multiplier > 1 ? `+${ev.points} (x${ev.multiplier})` : `+${ev.points}`
            spawnFx(ev.x, ev.y, label, ev.kickType === 'knee' ? '#93c5fd' : '#ffffff', 19, 7)
          } else {
            spawnFx(ev.x, ev.y, '', '#ffffff', 18, 6)
          }
        }
      } else if (ev.type === 'ring') {
        soundRef.current.play('match')
        spawnFx(ev.x, ev.y, `VÒNG VÀNG +${ev.points}!`, '#fde047', 25, 16)
      } else if (ev.type === 'net') {
        soundRef.current.play('flip')
        spawnFx(ev.x, ev.y, 'LƯỚI!', '#fca5a5', 18, 6)
      } else if (ev.type === 'point') {
        const playerScored = ev.scorer === 0
        soundRef.current.play(playerScored ? 'match' : 'miss')
        spawnFx(ev.x, ev.y - 30, playerScored ? '+1 ĐỎ' : '+1 XANH', playerScored ? '#fda4af' : '#93c5fd', 24, 12)
      } else if (ev.type === 'drop') {
        soundRef.current.play('miss')
        spawnFx(ev.x, ev.y - 16, 'RƠI CẦU!', '#ff8aa8', 24, 10)
      }
    }
  }

  useEffect(() => {
    if (!playing) return

    const initial = freshMatch({
      mode,
      opponent,
      difficulty,
      winScore,
      seed: Math.floor(Math.random() * 1e9),
    })
    stateRef.current = initial
    setHud({
      score: 0,
      combo: 0,
      maxCombo: 0,
      rings: 0,
      scores: [0, 0],
      rally: 0,
      bestRally: 0,
      done: false,
      winner: null,
      isNewRecord: false,
    })

    const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches || false

    const isDialogOpen = () => Boolean(document.querySelector('dialog[open]'))

    const onVisibility = () => {
      if (document.hidden && !stateRef.current?.done) {
        setPaused(true)
      }
    }
    const onBlur = () => {
      keysRef.current.clear()
      touchMoveRef.current = [0, 0]
    }
    const onKeyDown = e => {
      if (e.altKey || e.ctrlKey || e.metaKey || isDialogOpen()) return
      if (e.target.closest?.('input,select,textarea')) return

      if (e.code === 'KeyP' || e.code === 'Escape') {
        if (!e.repeat && !stateRef.current?.done) {
          e.preventDefault()
          setPaused(p => !p)
        }
        return
      }

      const moveCodes = ['KeyA', 'KeyD', 'ArrowLeft', 'ArrowRight']
      if (moveCodes.includes(e.code)) {
        e.preventDefault()
        keysRef.current.add(e.code)
        return
      }

      if (e.repeat || pausedRef.current || stateRef.current?.done) return

      const local2P = mode === 'duel' && opponent === 'local'

      // Player 1 kick shortcuts
      if (e.code === 'Space' || e.code === 'KeyF' || e.code === 'KeyZ' || (!local2P && e.code === 'KeyJ')) {
        e.preventDefault()
        queueKick(0, 'foot')
      } else if (e.code === 'KeyW' || e.code === 'KeyG' || e.code === 'KeyX' || (!local2P && (e.code === 'KeyK' || e.code === 'ArrowUp'))) {
        e.preventDefault()
        queueKick(0, 'knee')
      } else if (e.code === 'KeyE' || e.code === 'KeyH' || e.code === 'KeyC' || (!local2P && e.code === 'KeyL')) {
        e.preventDefault()
        queueKick(0, 'overhead')
      } else if (e.code === 'KeyS' || e.code === 'KeyR' || (!local2P && (e.code === 'KeyI' || e.code === 'ArrowDown'))) {
        e.preventDefault()
        queueKick(0, 'head')
      } else if (local2P) {
        // Player 2 kick shortcuts in 2P local duel
        if (e.code === 'KeyJ' || e.code === 'Enter' || e.code === 'Numpad1') {
          e.preventDefault()
          queueKick(1, 'foot')
        } else if (e.code === 'KeyK' || e.code === 'ArrowUp' || e.code === 'Numpad2') {
          e.preventDefault()
          queueKick(1, 'knee')
        } else if (e.code === 'KeyL' || e.code === 'ShiftRight' || e.code === 'Numpad3') {
          e.preventDefault()
          queueKick(1, 'overhead')
        } else if (e.code === 'Semicolon' || e.code === 'ArrowDown' || e.code === 'Numpad4') {
          e.preventDefault()
          queueKick(1, 'head')
        }
      }
    }

    const onKeyUp = e => {
      keysRef.current.delete(e.code)
    }

    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('blur', onBlur)
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)

    let rafId = 0
    let prev = performance.now()
    let lastHudJson = ''

    function loop(now) {
      const dt = Math.min(0.05, Math.max(0, (now - prev) / 1000))
      prev = now

      const modalOpen = isDialogOpen()
      const shouldPause = pausedRef.current || modalOpen || document.hidden

      let st = stateRef.current
      if (st && !shouldPause && !st.done) {
        const keys = keysRef.current
        const local2P = mode === 'duel' && opponent === 'local'

        let m0 = touchMoveRef.current[0]
        if (keys.has('KeyA') || (!local2P && keys.has('ArrowLeft'))) m0 -= 1
        if (keys.has('KeyD') || (!local2P && keys.has('ArrowRight'))) m0 += 1

        let m1 = touchMoveRef.current[1]
        if (local2P) {
          if (keys.has('ArrowLeft')) m1 -= 1
          if (keys.has('ArrowRight')) m1 += 1
        }

        const k0 = queuedKicksRef.current[0]
        const k1 = queuedKicksRef.current[1]
        queuedKicksRef.current[0] = null
        queuedKicksRef.current[1] = null

        st = stepMatch(st, dt, {
          p0: { move: m0, kick: k0 },
          p1: { move: m1, kick: k1 },
        })
        stateRef.current = st
        handleEvents(st, st.events)

        // Update particles & popups
        const fx = fxRef.current
        for (let i = fx.particles.length - 1; i >= 0; i--) {
          const pt = fx.particles[i]
          pt.x += pt.vx * dt
          pt.y += pt.vy * dt
          pt.vy += 320 * dt
          pt.life -= dt
          if (pt.life <= 0) fx.particles.splice(i, 1)
        }
        for (let i = fx.popups.length - 1; i >= 0; i--) {
          const pop = fx.popups[i]
          pop.y -= 36 * dt
          pop.life -= dt
          if (pop.life <= 0) fx.popups.splice(i, 1)
        }

        // Handle game completion once
        if (st.done && !finishedRef.current) {
          finishedRef.current = true
          let isNewRecord = false
          if (st.mode === 'juggle') {
            const prevBestScore = readNum(recordKey(player, 'juggle-best-score'))
            const prevBestCombo = readNum(recordKey(player, 'juggle-best-combo'))
            if (st.score > prevBestScore) {
              isNewRecord = true
              save(recordKey(player, 'juggle-best-score'), String(st.score))
              setBestScore(st.score)
            }
            if (st.maxCombo > prevBestCombo) {
              save(recordKey(player, 'juggle-best-combo'), String(st.maxCombo))
              setBestCombo(st.maxCombo)
            }
            const won = st.score >= GOOD_JUGGLE_SCORE
            // Chưa tâng được quả nào thì không tính là một ván.
            if (st.kicks > 0) finishGame('dacau', won ? 1 : 0)
            if (isNewRecord || won) soundRef.current.play('win')
          } else {
            const won = st.opponent === 'local' ? true : st.winner === 0
            // Hai người chung máy thì không biết ai thắng nên không ghi vào hồ sơ.
            if (st.opponent !== 'local') finishGame('dacau', won ? 1 : -1)
            soundRef.current.play(won ? 'win' : 'miss')
            if (st.opponent === 'bot' && st.winner === 0) {
              const key = recordKey(player, 'duel-wins-' + st.difficulty)
              const nextWins = readNum(key) + 1
              save(key, String(nextWins))
              setDuelWins(nextWins)
            }
          }
          setHud({
            score: st.score,
            combo: st.combo,
            maxCombo: st.maxCombo,
            rings: st.ringsCollected,
            scores: [...st.scores],
            rally: st.rally,
            bestRally: st.bestRally,
            done: true,
            winner: st.winner,
            isNewRecord,
          })
          lastHudJson = 'DONE'
        }
      }

      // Draw frame
      const canvas = canvasRef.current
      if (canvas && st) {
        const ctx = canvas.getContext('2d')
        if (ctx) drawScene(ctx, st, fxRef.current, reducedMotion)
      }

      // Sync lightweight HUD state only when values change
      if (st && lastHudJson !== 'DONE') {
        const snap = {
          score: st.score,
          combo: st.combo,
          maxCombo: st.maxCombo,
          rings: st.ringsCollected,
          scores: [st.scores[0], st.scores[1]],
          rally: st.rally,
          bestRally: st.bestRally,
          done: st.done,
          winner: st.winner,
          isNewRecord: false,
        }
        const json = JSON.stringify(snap)
        if (json !== lastHudJson) {
          lastHudJson = json
          setHud(snap)
        }
      }

      rafId = requestAnimationFrame(loop)
    }

    rafId = requestAnimationFrame(loop)
    return () => {
      cancelAnimationFrame(rafId)
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('blur', onBlur)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [playing, matchKey, mode, opponent, difficulty])

  if (!playing) {
    return (
      <StartScreen path={PATH} start={startNewMatch}>
        <Choices
          title="Chế độ chơi"
          value={mode}
          onChange={setMode}
          columns={2}
          options={[
            ['juggle', '🪶 Tâng cầu nghệ thuật', 'Giữ cầu, săn vòng vàng & combo'],
            ['duel', '⚡ Đá cầu đối kháng', '1v1 qua lưới, trận 11 hoặc 21 điểm'],
          ]}
        />
        {mode === 'duel' && (
          <Choices
            title="Đối thủ"
            value={opponent}
            onChange={setOpponent}
            columns={2}
            options={[
              ['bot', '🤖 Đấu máy', 'Thử sức cùng AI'],
              ['local', '👥 2 người chung máy', 'Hai bên cùng thi đấu'],
            ]}
          />
        )}
        {mode === 'duel' && (
          <Choices
            title="Điểm thắng"
            value={winScore}
            onChange={setWinScore}
            columns={2}
            options={WIN_SCORES.map(n => [n, `${n} điểm`, n === 21 ? 'Như thi đấu, hơn 2 điểm' : 'Đánh nhanh, hơn 2 điểm'])}
          />
        )}
        {mode === 'duel' && opponent === 'bot' && (
          <Choices
            title="Độ khó của máy"
            value={difficulty}
            onChange={setDifficulty}
            options={[
              ['de', 'Dễ'],
              ['vua', 'Vừa'],
              ['kho', 'Khó'],
              ['master', 'Cao thủ', 'Phản xạ nhanh']
            ]}
          />
        )}
        {mode === 'juggle' ? (
          <p className="dac-records">
            🏆 Kỷ lục tâng cầu: <strong>{bestScore}</strong> điểm · Chuỗi dài nhất: <strong>{bestCombo}</strong> nhịp
          </p>
        ) : (
          opponent === 'bot' && (
            <p className="dac-records">
              🏆 Số trận thắng máy ({DIFFICULTIES[difficulty].name}): <strong>{duelWins}</strong>
            </p>
          )
        )}
      </StartScreen>
    )
  }

  const local2P = mode === 'duel' && opponent === 'local'
  const mult = comboMultiplier(hud.combo)

  const bindMove = (playerIdx, dir, btnId) => ({
    onPointerDown: e => {
      e.preventDefault()
      touchMoveRef.current[playerIdx] = dir
      setActiveBtn(btnId)
    },
    onPointerUp: () => {
      if (touchMoveRef.current[playerIdx] === dir) touchMoveRef.current[playerIdx] = 0
      setActiveBtn('')
    },
    onPointerLeave: () => {
      if (touchMoveRef.current[playerIdx] === dir) touchMoveRef.current[playerIdx] = 0
      setActiveBtn('')
    },
    onPointerCancel: () => {
      if (touchMoveRef.current[playerIdx] === dir) touchMoveRef.current[playerIdx] = 0
      setActiveBtn('')
    },
  })

  const bindKick = (playerIdx, type, btnId) => ({
    onPointerDown: e => {
      e.preventDefault()
      setActiveBtn(btnId)
      queueKick(playerIdx, type)
    },
    onPointerUp: () => setActiveBtn(''),
    onPointerLeave: () => setActiveBtn(''),
    onPointerCancel: () => setActiveBtn(''),
  })

  const modeCaption =
    mode === 'juggle'
      ? '⚙ Đổi chế độ · Tâng cầu'
      : `⚙ Đổi chế độ · ${opponent === 'bot' ? 'Đấu máy · ' + DIFFICULTIES[difficulty].name : '2 người'}`

  return (
    <main className="dac-game">
      <div className="dac-topbar">
        <ModeButton onClick={leaveToMenu}>{modeCaption}</ModeButton>
        {!hud.done && (
          <button type="button" onClick={() => setPaused(p => !p)}>
            {paused ? '▶ Tiếp tục' : '⏸ Tạm dừng'}
          </button>
        )}
        <button type="button" onClick={restartMatch}>
          ↻ Chơi lại
        </button>
        <span className="dac-spacer" />
        <SoundButton sound={sound} />
      </div>

      {mode === 'juggle' ? (
        <div className="dac-hud" aria-live="polite">
          <div className="dac-stat dac-stat-p0">
            <small>Điểm</small>
            <strong>{hud.score}</strong>
          </div>
          <div className="dac-stat dac-stat-mid">
            <small>Chuỗi · Hệ số</small>
            <strong>
              {hud.combo} <small>×{mult}</small>
            </strong>
          </div>
          <div className="dac-stat">
            <small>Kỷ lục</small>
            <strong>{Math.max(bestScore, hud.score)}</strong>
          </div>
        </div>
      ) : (
        <div className="dac-hud" aria-live="polite">
          <div className="dac-stat dac-stat-p0">
            <small>{local2P ? 'Người 1 (Đỏ)' : player?.nick || 'Bạn (Đỏ)'}</small>
            <strong>{hud.scores[0]}</strong>
          </div>
          <div className="dac-stat dac-stat-mid">
            <small>Trận {winScore} · Lượt qua lại</small>
            <strong>{hud.rally}</strong>
          </div>
          <div className="dac-stat dac-stat-p1">
            <small>{local2P ? 'Người 2 (Xanh)' : `Máy (${DIFFICULTIES[difficulty].name})`}</small>
            <strong>{hud.scores[1]}</strong>
          </div>
        </div>
      )}

      <div className="dac-stage">
        <canvas
          ref={canvasRef}
          className="dac-canvas"
          width={COURT_W}
          height={COURT_H}
          aria-label="Sân đá cầu"
        />

        {paused && !hud.done && (
          <div className="dac-overlay" role="alert">
            <h2>Đang tạm dừng</h2>
            <p>Nhấn P hoặc bấm nút bên dưới để tiếp tục trận đấu.</p>
            <div className="dac-overlay-actions">
              <button type="button" className="primary" onClick={() => setPaused(false)}>
                ▶ Tiếp tục
              </button>
              <button type="button" onClick={restartMatch}>
                ↻ Chơi lại
              </button>
            </div>
          </div>
        )}

        {hud.done && (
          <div className="dac-overlay" role="alert">
            {mode === 'juggle' ? (
              <>
                <h2>{hud.isNewRecord ? '🎉 Kỷ lục mới!' : 'Cầu chạm đất!'}</h2>
                <p>
                  Điểm: <strong>{hud.score}</strong> · Chuỗi cao nhất: <strong>{hud.maxCombo}</strong> · Vòng vàng:{' '}
                  <strong>{hud.rings}</strong>
                </p>
              </>
            ) : (
              <>
                <h2>
                  {hud.winner === 0
                    ? local2P
                      ? '🏆 Người 1 (Đỏ) thắng!'
                      : '🏆 Bạn chiến thắng!'
                    : local2P
                    ? '🏆 Người 2 (Xanh) thắng!'
                    : '🤖 Máy chiến thắng!'}
                </h2>
                <p>
                  Tỉ số: <strong>{hud.scores[0]} – {hud.scores[1]}</strong> · Pha cầu dài nhất:{' '}
                  <strong>{hud.bestRally}</strong> chạm
                </p>
              </>
            )}
            <div className="dac-overlay-actions">
              <button type="button" className="primary" onClick={startNewMatch}>
                ▶ Chơi lại
              </button>
              <button type="button" onClick={leaveToMenu}>
                ⚙ Đổi chế độ
              </button>
            </div>
          </div>
        )}
      </div>

      {!local2P ? (
        <div className="dac-controls" onContextMenu={e => e.preventDefault()}>
          <div className="dac-pad-group">
            <div className="dac-pad-title">Di chuyển</div>
            <div className="dac-btn-row">
              <button
                type="button"
                className="dac-btn"
                data-active={activeBtn === 'p0-l'}
                aria-label="Sang trái"
                {...bindMove(0, -1, 'p0-l')}
              >
                ◀ Trái
                <small>A / ←</small>
              </button>
              <button
                type="button"
                className="dac-btn"
                data-active={activeBtn === 'p0-r'}
                aria-label="Sang phải"
                {...bindMove(0, 1, 'p0-r')}
              >
                Phải ▶
                <small>D / →</small>
              </button>
            </div>
          </div>

          <div className="dac-pad-group">
            <div className="dac-pad-title">Kỹ thuật đá cầu</div>
            <div className="dac-btn-row">
              <button
                type="button"
                className="dac-btn dac-btn-foot"
                data-active={activeBtn === 'p0-foot'}
                {...bindKick(0, 'foot', 'p0-foot')}
              >
                Đá mu
                <small>Space / J</small>
              </button>
              <button
                type="button"
                className="dac-btn dac-btn-knee"
                data-active={activeBtn === 'p0-knee'}
                {...bindKick(0, 'knee', 'p0-knee')}
              >
                Đỡ gối
                <small>W / K</small>
              </button>
              <button
                type="button"
                className="dac-btn dac-btn-head"
                data-active={activeBtn === 'p0-head'}
                {...bindKick(0, 'head', 'p0-head')}
              >
                Đánh đầu ×2
                <small>S / I</small>
              </button>
              <button
                type="button"
                className="dac-btn dac-btn-over"
                data-active={activeBtn === 'p0-over'}
                {...bindKick(0, 'overhead', 'p0-over')}
              >
                Móc cầu ×2
                <small>E / L</small>
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="dac-controls dac-controls-dual" onContextMenu={e => e.preventDefault()}>
          <div className="dac-pad-group">
            <div className="dac-pad-title">Người 1 (Đỏ · A/D + F/G/R/H)</div>
            <div className="dac-btn-row">
              <button type="button" className="dac-btn" aria-label="Người 1 sang trái" data-active={activeBtn === 'p0-l'} {...bindMove(0, -1, 'p0-l')}>
                ◀<small>A</small>
              </button>
              <button type="button" className="dac-btn" aria-label="Người 1 sang phải" data-active={activeBtn === 'p0-r'} {...bindMove(0, 1, 'p0-r')}>
                ▶<small>D</small>
              </button>
              <button type="button" className="dac-btn dac-btn-foot" data-active={activeBtn === 'p0-f'} {...bindKick(0, 'foot', 'p0-f')}>
                Mu<small>F</small>
              </button>
              <button type="button" className="dac-btn dac-btn-knee" data-active={activeBtn === 'p0-k'} {...bindKick(0, 'knee', 'p0-k')}>
                Gối<small>G</small>
              </button>
              <button type="button" className="dac-btn dac-btn-head" data-active={activeBtn === 'p0-h'} {...bindKick(0, 'head', 'p0-h')}>
                Đầu<small>R</small>
              </button>
              <button type="button" className="dac-btn dac-btn-over" data-active={activeBtn === 'p0-o'} {...bindKick(0, 'overhead', 'p0-o')}>
                Móc<small>H</small>
              </button>
            </div>
          </div>

          <div className="dac-pad-group">
            <div className="dac-pad-title">Người 2 (Xanh · ←/→ + J/K/;/L)</div>
            <div className="dac-btn-row">
              <button type="button" className="dac-btn" aria-label="Người 2 sang trái" data-active={activeBtn === 'p1-l'} {...bindMove(1, -1, 'p1-l')}>
                ◀<small>←</small>
              </button>
              <button type="button" className="dac-btn" aria-label="Người 2 sang phải" data-active={activeBtn === 'p1-r'} {...bindMove(1, 1, 'p1-r')}>
                ▶<small>→</small>
              </button>
              <button type="button" className="dac-btn dac-btn-foot" data-active={activeBtn === 'p1-f'} {...bindKick(1, 'foot', 'p1-f')}>
                Mu<small>J</small>
              </button>
              <button type="button" className="dac-btn dac-btn-knee" data-active={activeBtn === 'p1-k'} {...bindKick(1, 'knee', 'p1-k')}>
                Gối<small>K</small>
              </button>
              <button type="button" className="dac-btn dac-btn-head" data-active={activeBtn === 'p1-h'} {...bindKick(1, 'head', 'p1-h')}>
                Đầu<small>;</small>
              </button>
              <button type="button" className="dac-btn dac-btn-over" data-active={activeBtn === 'p1-o'} {...bindKick(1, 'overhead', 'p1-o')}>
                Móc<small>L</small>
              </button>
            </div>
          </div>
        </div>
      )}

      <p className="dac-help">
        {mode === 'juggle'
          ? 'Mẹo: Đỡ gối giữ nhịp ổn định. Đánh đầu phải đứng ngay dưới cầu, Móc cầu khi cầu cao: cả hai được gấp đôi điểm.'
          : 'Mẹo: Đỡ gối để cầu bổng qua lưới, Đá mu tấn công nhanh, Đánh đầu lướt mép lưới, Móc cầu đập chéo góc!'}
      </p>
    </main>
  )
}
