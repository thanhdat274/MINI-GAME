import React, { useCallback, useEffect, useRef, useState } from 'react'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import StartScreen, { Choices } from '../../StartScreen'
import SoundButton from '../../SoundButton'
import Canvas from './Canvas'
import {
  createSnakeEngine,
  MIN_BOOST_LENGTH,
  POWERUP_TYPES,
  ARENA_RADIUS,
  CROWN_GOAL,
  RESPAWN_MODES,
  TEAMS,
} from './engine.mjs'
import { MAPS, cleanMap } from './maps.mjs'
import { DEFAULT_SKIN_ID, SKINS, getSkin, getSegmentColor } from './skins.mjs'
import { sound } from './sound.mjs'
import {
  createRoom,
  joinRoom,
  quickMatch,
  syncRoom,
  startRoom,
  respawnInRoom,
  leaveRoom,
  switchTeam,
  changeMap,
  finishMatch,
  fetchRanking,
} from './api'
import { later, retryDelay } from '../../later'
import './snake.css'

const RULES = [
  { id: 'endless', icon: '♾️', name: 'Vô tận', desc: 'Ăn mồi, săn rắn và phá kỷ lục' },
  { id: 'royale', icon: '🔥', name: 'Sinh tồn', desc: 'Vòng bo thu hẹp, sống sót cuối cùng' },
  { id: 'timed', icon: '⏱️', name: 'Đua 3 phút', desc: 'Ghi điểm cao nhất trong 180 giây' },
  { id: 'team', icon: '🤝', name: 'Đấu đội', desc: 'Xanh gặp Đỏ, cộng điểm cả đội trong 3 phút' },
  { id: 'crown', icon: '👑', name: 'Giữ vương miện', desc: `Giữ đủ ${CROWN_GOAL} giây để thắng`, solo: true },
]

const soloBots = (mode) => (mode === 'royale' ? 14 : mode === 'team' ? 11 : 12)

const DIFFICULTIES = [
  { id: 'easy', label: 'Dễ' },
  { id: 'medium', label: 'Vừa' },
  { id: 'hard', label: 'Khó' },
]

const RANK_MODES = [
  { id: 'solo', label: 'Đấu máy' },
  { id: 'online', label: 'Online' },
  { id: 'endless', label: 'Vô tận' },
  { id: 'royale', label: 'Sinh tồn' },
  { id: 'timed', label: 'Đua 3 phút' },
  { id: 'all', label: 'Tất cả' },
]

const POWERUP_META = {
  magnet: { label: 'Nam châm', icon: '🧲', color: '#c084fc', max: POWERUP_TYPES.magnet?.duration || 8 },
  shield: { label: 'Khiên', icon: '🛡️', color: '#38bdf8', max: POWERUP_TYPES.shield?.duration || 6 },
  double: { label: 'x2 Điểm', icon: '2×', color: '#facc15', max: POWERUP_TYPES.double?.duration || 10 },
  turbo: { label: 'Turbo', icon: '⚡', color: '#fb7185', max: POWERUP_TYPES.turbo?.duration || 6 },
}

const QUICK_EMOTES = ['🔥', '😎', '😂', '😱', '👋']

function getInviteCode() {
  return (location.pathname+location.search).match(/^\/ran-san-moi\?phong=(\d{6})$/)?.[1] || ''
}

// Ghế đang giữ trong thẻ trình duyệt này, để tải lại trang vẫn về đúng phòng.
function storedSeat() {
  try { return JSON.parse(sessionStorage.getItem('snake:seat')) } catch { return null }
}
// Sinh tồn: đã chết thì phải đợi hết trận, không được vào lại bằng con rắn mới.
const isOut = (room, seat) => room?.status === 'playing' && room.mode === 'royale' && room.players?.find((p) => p.seat === seat)?.alive === false
function storeSeat(seat) {
  try {
    if (seat) sessionStorage.setItem('snake:seat', JSON.stringify(seat))
    else sessionStorage.removeItem('snake:seat')
  } catch { /* trình duyệt chặn lưu */ }
}

function formatTime(sec) {
  const s = Math.max(0, Math.floor(sec || 0))
  const m = Math.floor(s / 60)
  const r = s % 60
  return `${m}:${String(r).padStart(2, '0')}`
}

async function copyText(text) {
  if (navigator.clipboard?.writeText) {
    return navigator.clipboard.writeText(text)
  }
  const ta = document.createElement('textarea')
  ta.value = text
  ta.style.position = 'fixed'
  ta.style.opacity = '0'
  document.body.appendChild(ta)
  ta.select()
  const ok = document.execCommand('copy')
  ta.remove()
  if (!ok) throw new Error('copy failed')
}

function formatCause(cause, killerName) {
  if (!cause) return 'Trận đấu đã kết thúc.'
  if (cause === 'wall') return 'Bạn đã va vào tường đấu trường.'
  if (cause === 'rock') return 'Bạn đã đâm vào đá.'
  if (cause === 'zone') return 'Bạn bị loại ngoài vòng bo Sinh tồn.'
  if (cause === 'crown') return 'Vương miện đã có chủ!'
  if (cause === 'time_up') return 'Hết thời gian 3 phút!'
  if (cause === 'royale_survivor') return 'Vòng bo đã tìm ra nhà vô địch!'
  if (killerName) return `Bị hạ gục bởi ${killerName}.`
  if (cause === 'head' || cause === 'body' || cause === 'snake') return 'Va chạm với rắn khác.'
  return String(cause)
}

function makeGameId() {
  return 'snk_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8)
}

const ONLINE_FOOD_PALETTE = [
  '#38bdf8',
  '#4ade80',
  '#facc15',
  '#fb7185',
  '#c084fc',
  '#fb923c',
  '#2dd4bf',
  '#f472b6',
]

function normalizeSnapshot(snap) {
  if (!snap) return snap
  const status = snap.status === 'ended' ? 'gameover' : snap.status
  const food = Array.isArray(snap.food)
    ? snap.food.map((f) => {
        const rawColor = f.color ?? f.c
        const color = typeof rawColor === 'string'
          ? rawColor
          : typeof rawColor === 'number' && Number.isFinite(rawColor)
            ? ONLINE_FOOD_PALETTE[Math.abs(Math.floor(rawColor)) % ONLINE_FOOD_PALETTE.length]
            : '#38bdf8'
        return {
          ...f,
          color,
          value: f.value ?? f.v ?? 1,
          isLoot: Boolean(f.isLoot || f.loot),
        }
      })
    : undefined
  const killFeed = Array.isArray(snap.killFeed)
    ? snap.killFeed.map((k) => ({
        id: k.id,
        killerName: k.killerName || k.killer || '',
        victimName: k.victimName || k.victim || '',
        reason: k.reason,
      }))
    : undefined
  // Máy chủ gửi mili giây, bộ máy trò chơi và đồng hồ dùng giây.
  const timeLeft = typeof snap.timeLeft === 'number' ? snap.timeLeft / 1000 : snap.timeLeft
  return { ...snap, status, food, killFeed, timeLeft }
}

/** Interactive animated mini-preview of the selected snake skin */
function SkinPreview({ skinId }) {
  const canvasRef = useRef(null)
  const skin = getSkin(skinId)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    let raf = 0

    function draw(now) {
      raf = requestAnimationFrame(draw)
      const t = now / 1000
      const w = canvas.width
      const h = canvas.height
      ctx.clearRect(0, 0, w, h)

      // Subtle grid lines
      ctx.strokeStyle = 'rgba(130, 155, 255, 0.08)'
      ctx.lineWidth = 1
      for (let x = 24; x < w; x += 28) {
        ctx.beginPath()
        ctx.moveTo(x, 0)
        ctx.lineTo(x, h)
        ctx.stroke()
      }

      const count = 20
      const startX = w * 0.78
      const baseY = h * 0.5
      const pts = []
      for (let i = 0; i < count; i++) {
        const px = startX - i * 11
        const py = baseY + Math.sin(t * 4.2 - i * 0.42) * 14
        pts.push({ x: px, y: py })
      }

      // Soft glow
      ctx.save()
      ctx.beginPath()
      pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)))
      ctx.strokeStyle = skin.glowColor || 'rgba(56, 189, 248, 0.5)'
      ctx.lineWidth = 28
      ctx.lineCap = 'round'
      ctx.globalAlpha = 0.32
      ctx.stroke()
      ctx.restore()

      // Segments tail -> head
      for (let i = count - 1; i >= 0; i--) {
        const p = pts[i]
        const taper = i > count * 0.65 ? 1 - ((i - count * 0.65) / (count * 0.35)) * 0.42 : 1
        const r = (i === 0 ? 14.5 : 13) * taper
        ctx.beginPath()
        ctx.arc(p.x, p.y, r, 0, Math.PI * 2)
        ctx.fillStyle = i === 0 ? skin.headColor : getSegmentColor(skin, i, t)
        ctx.fill()
        if (i > 0 && skin.pattern === 'dots' && i % 3 === 0) {
          ctx.beginPath()
          ctx.arc(p.x, p.y, r * 0.35, 0, Math.PI * 2)
          ctx.fillStyle = skin.accentColor || '#fff'
          ctx.fill()
        }
      }

      // Head eyes looking right
      const head = pts[0]
      const angle = Math.atan2(pts[0].y - pts[1].y, pts[0].x - pts[1].x)
      const cos = Math.cos(angle)
      const sin = Math.sin(angle)
      for (const side of [-1, 1]) {
        const ex = head.x + cos * 5 - sin * 6.5 * side
        const ey = head.y + sin * 5 + cos * 6.5 * side
        ctx.beginPath()
        ctx.arc(ex, ey, 4.1, 0, Math.PI * 2)
        ctx.fillStyle = skin.eyeColor || '#fff'
        ctx.fill()
        ctx.beginPath()
        ctx.arc(ex + cos * 1.4, ey + sin * 1.4, 2.1, 0, Math.PI * 2)
        ctx.fillStyle = skin.pupilColor || '#0f172a'
        ctx.fill()
      }
    }

    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [skin])

  return (
    <div className="snake-skin-preview-box">
      <canvas ref={canvasRef} width={360} height={92} aria-hidden="true" />
      <span className="snake-skin-preview-label">{skin.name}</span>
    </div>
  )
}

function LeaderboardView() {
  const [rankMode, setRankMode] = useState('solo')
  const [period, setPeriod] = useState('weekly')
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    setLoading(true)
    setError('')
    fetchRanking(rankMode, controller.signal)
      .then((res) => {
        if (!controller.signal.aborted) {
          setData(res)
          setLoading(false)
        }
      })
      .catch((err) => {
        if (!controller.signal.aborted) {
          setError(err.message || 'Không tải được bảng xếp hạng.')
          setLoading(false)
        }
      })
    return () => controller.abort()
  }, [rankMode])

  const rows = period === 'weekly' ? (data?.weekly || []) : (data?.allTime || [])
  const mine = period === 'weekly' ? data?.myWeekly : data?.myAllTime

  return (
    <section className="snake-card">
      <div className="snake-rank-controls">
        <div className="snake-pill-row" role="group" aria-label="Chế độ bảng xếp hạng">
          {RANK_MODES.map((m) => (
            <button key={m.id} aria-pressed={rankMode === m.id} onClick={() => setRankMode(m.id)}>
              {m.label}
            </button>
          ))}
        </div>
        <div className="snake-tabs" role="group" aria-label="Thời gian">
          <button aria-pressed={period === 'weekly'} onClick={() => setPeriod('weekly')}>Tuần này</button>
          <button aria-pressed={period === 'allTime'} onClick={() => setPeriod('allTime')}>Tất cả</button>
        </div>
      </div>

      {loading ? (
        <p>Đang tải bảng xếp hạng…</p>
      ) : error ? (
        <p className="snake-error" role="alert">{error}</p>
      ) : (
        <>
          {mine ? (
            <div className="snake-rank-mine">
              <strong>Hạng của bạn: #{mine.position}</strong>
              <span>Điểm cao: <b>{mine.score}</b> · Dài nhất: <b>{mine.bestLength}</b> · Hạ gục: <b>{mine.kills}</b></span>
            </div>
          ) : (
            <p>Bạn chưa có thành tích ở mục này. Chơi một trận để ghi danh!</p>
          )}

          {rows.length === 0 ? (
            <p>Chưa có người chơi nào trên bảng xếp hạng mục này.</p>
          ) : (
            <div className="snake-rank-table-wrap">
              <table className="snake-rank-table">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Người chơi</th>
                    <th>Điểm cao</th>
                    <th>Dài nhất</th>
                    <th>Hạ gục</th>
                    <th>Thắng</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((r, i) => (
                    <tr key={i} className={r.mine ? 'is-mine' : ''}>
                      <td>{r.position === 1 ? '🥇' : r.position === 2 ? '🥈' : r.position === 3 ? '🥉' : r.position}</td>
                      <td>
                        {r.name}
                        {r.mine ? <span className="snake-rank-tag">Bạn</span> : null}
                      </td>
                      <td><b>{r.score}</b></td>
                      <td>{r.bestLength}</td>
                      <td>{r.kills}</td>
                      <td>{r.wins}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </section>
  )
}

export default function Snake({ player }) {
  const playerName = player?.name || 'Người chơi'
  const playerType = player?.type || 'guest'

  // Lựa chọn ở màn hình bắt đầu
  const [tab, setTab] = useState('solo') // 'solo' | 'online'
  const [rule, setRule] = useState(() => read('snake:rule') || 'endless')
  const [map, setMap] = useState(() => cleanMap(read('snake:map')))
  const [difficulty, setDifficulty] = useState(() => read('snake:diff') || 'medium')
  const [skinId, setSkinId] = useState(() => read('snake:skin') || DEFAULT_SKIN_ID)
  const [isPublic, setIsPublic] = useState(true)
  const [onlineBots, setOnlineBots] = useState(true)
  const [joinCode, setJoinCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [copied, setCopied] = useState('')
  const [muted, setMuted] = useState(() => {
    const saved = read('snake:muted') === '1'
    sound.setMuted(saved)
    return saved
  })

  // 'start' | 'ranking' | 'lobby' (sảnh online) | 'waiting' | 'playing'
  const [screen, setScreen] = useState(() => (getInviteCode() || storedSeat() ? 'lobby' : 'start'))
  const [roomInfo, setRoomInfo] = useState(null) // { code, seat, room }
  const [isFullscreen, setIsFullscreen] = useState(false)
  const [spectating, setSpectating] = useState(false)
  const [matchResult, setMatchResult] = useState(null)

  // Live HUD snapshot (updated ~12Hz from Canvas loop)
  const [hud, setHud] = useState({
    length: 15,
    score: 0,
    kills: 0,
    combo: 0,
    boosting: false,
    canBoost: true,
    powerups: {},
    leaderboard: [],
    myRank: 1,
    totalSnakes: 1,
    aliveCount: 1,
    timeLeft: null,
    zoneRadius: ARENA_RADIUS,
    arenaRadius: ARENA_RADIUS,
    killFeed: [],
    spectateName: '',
    teams: null,
    crown: null,
    respawnIn: 0,
  })

  // Mobile touch joystick visual state
  const joystickKnob = useRef(null)
  const [joystick, setJoystick] = useState(null)
  const [touchBoostActive, setTouchBoostActive] = useState(false)
  const [milestoneBanner, setMilestoneBanner] = useState(null) // { id, title, subtitle }
  const [hintFaded, setHintFaded] = useState(false)

  // Refs for 60fps Canvas loop & online sync
  const arenaRef = useRef(null)
  const engineRef = useRef(null)
  const inputRef = useRef({
    targetAngle: 0,
    mouseBoost: false,
    keyBoost: false,
    touchBoost: false,
    usingKeys: false,
  })
  const spectateIdRef = useRef(null)
  const effectsRef = useRef({ popups: [], particles: [], emotes: [], shake: null })
  const minimapRef = useRef(null)
  const sessionRef = useRef(null) // { online, code, seat, mode, difficulty, gameId, submitted }
  const touchOriginRef = useRef(null)
  const bannerTimerRef = useRef(null)
  const hintTimerRef = useRef(null)
  const [paused, setPaused] = useState(false)
  const pausedRef = useRef(false)
  pausedRef.current = paused

  const toggleMute = useCallback(() => {
    const next = sound.toggleMuted()
    setMuted(next)
    save('snake:muted', next ? '1' : '0')
  }, [])
  const soundControl = { enabled: !muted, toggle: toggleMute }

  const pushPopup = useCallback((x, y, text, color = '#fde047', size = 16) => {
    effectsRef.current.popups.push({ x, y, text, color, size, life: 0.95, maxLife: 0.95 })
  }, [])

  const pushBurst = useCallback((x, y, color = '#fb7185', count = 22) => {
    for (let i = 0; i < count; i++) {
      const a = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.4
      const spd = 70 + Math.random() * 190
      effectsRef.current.particles.push({
        x,
        y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd,
        r: 3.5 + Math.random() * 4.5,
        color,
        life: 0.45 + Math.random() * 0.4,
        maxLife: 0.85,
      })
    }
  }, [])

  const triggerShake = useCallback((intensity = 8, duration = 0.25) => {
    const cur = effectsRef.current.shake
    if (cur && cur.life > 0 && cur.intensity > intensity) return
    effectsRef.current.shake = { intensity, life: duration, maxLife: duration }
  }, [])

  const showMilestone = useCallback((title, subtitle = '') => {
    if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current)
    setMilestoneBanner({ id: Date.now(), title, subtitle })
    bannerTimerRef.current = setTimeout(() => setMilestoneBanner(null), 2600)
  }, [])

  const triggerEmote = useCallback((emoji) => {
    const p = engineRef.current?.getPlayer()
    if (!p || !p.alive) return
    const list = effectsRef.current.emotes
    const existingIdx = list.findIndex((e) => e.snakeId === p.id)
    const entry = { snakeId: p.id, emoji, life: 2.5, maxLife: 2.5 }
    if (existingIdx >= 0) list[existingIdx] = entry
    else list.push(entry)
  }, [])

  const handleFirstMove = useCallback(() => {
    if (hintTimerRef.current) return
    hintTimerRef.current = setTimeout(() => setHintFaded(true), 3200)
  }, [])

  const submitScoreOnce = useCallback((engine, wonFlag) => {
    const sess = sessionRef.current
    if (!sess || sess.submitted) return
    sess.submitted = true
    const p = engine?.getPlayer()
    const score = Math.round(p?.score || 0)
    const length = Math.round(p?.length || 0)
    const kills = p?.kills || 0
    const prevBest = Number(read('snake:best') || 0)
    if (score > prevBest) save('snake:best', String(score))
    finishMatch({
      gameId: sess.gameId,
      mode: sess.mode,
      difficulty: sess.online ? 'online' : sess.difficulty,
      score,
      length,
      kills,
      won: Boolean(wonFlag),
      name: playerName,
      type: playerType,
    }).catch(() => {})
  }, [playerName, playerType])

  const startEngineMatch = useCallback(({ mode, map: field, online, difficulty: diff, botCount, code, seat, initialSnapshot }) => {
    sound.unlock()
    effectsRef.current = { popups: [], particles: [], emotes: [], shake: null }
    spectateIdRef.current = null
    setSpectating(false)
    setMatchResult(null)
    setMilestoneBanner(null)
    setHintFaded(false)
    if (hintTimerRef.current) {
      clearTimeout(hintTimerRef.current)
      hintTimerRef.current = null
    }
    inputRef.current = {
      targetAngle: 0,
      mouseBoost: false,
      keyBoost: false,
      touchBoost: false,
      usingKeys: false,
    }

    const playerId = online ? String(seat) : 'player'
    const savedBest = Number(read('snake:best') || 0)
    sessionRef.current = {
      online: Boolean(online),
      code: code || null,
      seat: seat || null,
      mode,
      map: cleanMap(field ?? initialSnapshot?.map),
      match: initialSnapshot?.startedAt,
      difficulty: diff || 'medium',
      gameId: makeGameId(),
      submitted: false,
    }

    const engine = createSnakeEngine({
      mode,
      map: field ?? initialSnapshot?.map,
      arenaRadius: initialSnapshot?.arenaRadius,
      online: Boolean(online),
      botCount: typeof botCount === 'number' ? botCount : (online ? 0 : 12),
      difficulty: diff || 'medium',
      playerName,
      playerSkin: skinId,
      playerId,
      bestScore: savedBest > 0 ? savedBest : undefined,
      onEvent: (ev) => {
        if (!ev) return
        const isMe = ev.snakeId === playerId || ev.isPlayer || ev.killerId === playerId
        if (ev.type === 'eat' && ev.snakeId === playerId) {
          if (ev.big || (ev.points || 0) >= 5) {
            sound.playEatBig()
            pushPopup(ev.x, ev.y - 12, `+${Math.round(ev.points || 5)}`, '#fde047', 16)
          } else {
            sound.playEat()
            if (Math.random() < 0.25) {
              pushPopup(ev.x, ev.y - 8, `+${Math.round(ev.points || 1)}`, '#93c5fd', 13)
            }
          }
        } else if (ev.type === 'powerup' && ev.snakeId === playerId) {
          sound.playPowerup(ev.powerupType)
          const meta = POWERUP_META[ev.powerupType]
          pushPopup(ev.x, ev.y - 18, `${meta?.icon || '✨'} ${meta?.label || 'Vật phẩm'}!`, meta?.color || '#c084fc', 18)
        } else if (ev.type === 'portal') {
          pushBurst(ev.fromX, ev.fromY, '#c084fc', 12)
          pushBurst(ev.x, ev.y, '#c084fc', 12)
          if (ev.isPlayer) {
            sound.playBoostStart()
            pushPopup(ev.x, ev.y - 40, '🌀 Dịch chuyển!', '#d8b4fe', 18)
          }
        } else if (ev.type === 'boost_start' && isMe) {
          sound.playBoostStart()
          sound.setBoostHum(true)
        } else if (ev.type === 'boost_stop' && isMe) {
          sound.setBoostHum(false)
        } else if (ev.type === 'shield_break' && ev.snakeId === playerId) {
          sound.playShieldBreak()
          triggerShake(9, 0.25)
          pushPopup(ev.x, ev.y - 18, '🛡️ VỠ KHIÊN!', '#38bdf8', 18)
          pushBurst(ev.x, ev.y, '#38bdf8', 18)
        } else if (ev.type === 'kill' && ev.killerId === playerId) {
          sound.playKill()
          triggerShake(ev.isKingKill ? 12 : 7, 0.28)
          const p = engineRef.current?.getPlayer()
          const pts = Math.round(ev.bounty || 50)
          if (p) {
            pushPopup(
              p.x,
              p.y - 26,
              ev.isKingKill ? `👑 SĂN VUA! +${pts}` : `🔥 HẠ GỤC! +${pts}`,
              ev.isKingKill ? '#facc15' : '#ff6b81',
              ev.isKingKill ? 22 : 20
            )
          }
        } else if (ev.type === 'milestone' && ev.isPlayer) {
          sound.playMilestone?.(ev.kind)
          showMilestone(ev.title, ev.subtitle)
          if (['king_slayer', 'double_kill', 'triple_kill', 'rampage'].includes(ev.kind)) {
            triggerShake(9, 0.26)
          }
        } else if (ev.type === 'death') {
          const deadSkin = getSkin(ev.skin || DEFAULT_SKIN_ID)
          pushBurst(ev.x || 0, ev.y || 0, deadSkin.headColor || '#fb7185', 26)
          if (ev.snakeId === playerId) {
            sound.playDeath()
            triggerShake(14, 0.35)
            const st = engineRef.current?.state
            const p = engineRef.current?.getPlayer()
            const rank = engineRef.current?.getPlayerRank() || 1
            // Đấu đội và Giữ vương miện: vài giây sau tự hồi sinh, trận vẫn tiếp tục.
            if (RESPAWN_MODES.includes(mode)) return
            // Đua online chết còn hồi sinh được, nên chỉ ghi kết quả khi hết giờ hoặc khi bỏ đi.
            if (!(online && mode === 'timed')) submitScoreOnce(engineRef.current, false)
            setMatchResult({
              won: false,
              title: 'Bạn đã bị hạ gục!',
              cause: formatCause(ev.reason || st?.playerStats?.causeOfDeath, ev.killerName || st?.playerStats?.killerName),
              length: Math.round(p?.length || 0),
              score: Math.round(p?.score || 0),
              kills: p?.kills || 0,
              peakRank: Math.min(rank, st?.playerStats?.peakRank || rank),
              survivalTime: st?.playerStats?.survivalTime || st?.elapsed || 0,
              matchEnded: false,
            })
          }
        } else if (ev.type === 'crown_take') {
          if (ev.isPlayer) {
            sound.playMilestone?.('king')
            showMilestone('👑 BẠN GIỮ VƯƠNG MIỆN!', 'Chạy đi, cả sân đang đuổi theo')
          } else showMilestone('👑 ' + ev.name, 'đang giữ vương miện')
        } else if (ev.type === 'crown_drop') {
          showMilestone('👑 VƯƠNG MIỆN RƠI!', 'Nhanh tay nhặt lấy')
        } else if (ev.type === 'gameover') {
          sound.setBoostHum(false)
          const st = engineRef.current?.state
          const p = engineRef.current?.getPlayer()
          const rank = engineRef.current?.getPlayerRank() || 1
          const winnerId = ev.winner?.id ?? ev.winner?.seat
          const won = mode === 'team' ? ev.winner?.team === p?.team : winnerId != null
            ? String(winnerId) === String(playerId)
            : (!online && rank === 1 && (p?.alive || mode === 'timed'))
          const draw = online && !ev.winner && (st?.snakes.length || 0) > 1
          if (won) sound.playVictory()
          submitScoreOnce(engineRef.current, won)
          setMatchResult({
            won,
            title: won ? '🏆 Chiến thắng!' : mode === 'team' ? (ev.winner?.team ? 'Đội bạn thua rồi' : 'Hai đội hòa nhau') : draw ? 'Hòa nhau!' : 'Kết thúc trận đấu',
            cause: mode === 'team'
              ? `Đội Xanh ${Math.round(st.teams.blue)} – ${Math.round(st.teams.red)} Đội Đỏ`
              : mode === 'crown' && ev.winner?.name
              ? `${ev.winner.name} giữ vương miện lâu nhất. Bạn giữ ${Math.floor(p?.crownTime || 0)} giây.`
              : ev.winner?.name
              ? `Nhà vô địch: ${ev.winner.name} (${Math.round(ev.winner.score || 0)} điểm)`
              : draw ? 'Hai người dẫn đầu bằng nhau.' : formatCause(ev.reason, null),
            length: Math.round(p?.length || 0),
            score: Math.round(p?.score || 0),
            kills: p?.kills || 0,
            peakRank: Math.min(rank, st?.playerStats?.peakRank || rank),
            survivalTime: st?.playerStats?.survivalTime || st?.elapsed || 0,
            matchEnded: true,
          })
        }
      },
    })

    if (online && initialSnapshot) {
      engine.applyRemoteSnapshot(normalizeSnapshot(initialSnapshot), seat)
    }

    engineRef.current = engine
    setScreen('playing')
  }, [playerName, skinId, pushPopup, pushBurst, triggerShake, showMilestone, submitScoreOnce])

  // Auto-join invite link /ran-san-moi?phong=XXXXXX
  useEffect(() => {
    const invited = getInviteCode()
    const seat = !invited && storedSeat()
    if (!invited && !seat) return
    setTab('online')
    setBusy(true)
    setError('')
    if (invited) {
      window.history.replaceState(null, '', '/ran-san-moi')
      setJoinCode(invited)
    }
    ;(invited
      ? joinRoom({ code: invited, skin: skinId, name: playerName, type: playerType })
      : syncRoom(seat).then((room) => ({ ...seat, room })))
      .then((res) => {
        setRoomInfo(res)
        if (res.room?.status === 'playing' && !isOut(res.room, res.seat)) {
          startEngineMatch({
            mode: res.room.mode || 'endless',
            online: true,
            botCount: res.room.bots ? 5 : 0,
            code: res.code,
            seat: res.seat,
            initialSnapshot: res.room,
          })
        } else {
          setScreen('waiting')
        }
      })
      .catch((err) => {
        if (seat) {
          if ([403,404,410].includes(err.status)) storeSeat(null)
          else setError('Chưa kết nối được. Tải lại trang để về phòng.')
          setScreen('start')
        } else setError(err.message || 'Không thể vào phòng từ link mời.')
      })
      .finally(() => setBusy(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    if (roomInfo?.code && roomInfo.seat) storeSeat({ code: roomInfo.code, seat: roomInfo.seat })
  }, [roomInfo?.code, roomInfo?.seat])

  // Waiting room polling
  useEffect(() => {
    if (screen !== 'waiting' || !roomInfo) return
    let failures = 0
    let active = true
    let timer = null

    async function poll() {
      try {
        const snap = await syncRoom({
          code: roomInfo.code,
          seat: roomInfo.seat,
          snake: { skin: skinId },
        })
        failures = 0
        if (!active) return
        setRoomInfo((prev) => (prev ? { ...prev, room: snap } : prev))
        if (snap.status === 'playing' && !isOut(snap, roomInfo.seat)) {
          startEngineMatch({
            mode: snap.mode || 'endless',
            online: true,
            botCount: snap.bots ? 5 : 0,
            code: roomInfo.code,
            seat: roomInfo.seat,
            initialSnapshot: snap,
          })
          return
        }
      } catch (err) {
        if (!active) return
        if (err.status === 404 || err.status === 403) {
          setError('Phòng đã đóng hoặc không còn tồn tại.')
          setRoomInfo(null)
          storeSeat(null)
          setScreen('lobby')
          return
        }
        failures++
      }
      if (active) timer = later(poll, retryDelay(900, failures))
    }

    timer = later(poll, 700)
    return () => {
      active = false
      timer?.()
    }
  }, [screen, roomInfo?.code, roomInfo?.seat, skinId, startEngineMatch])

  // Online active match sync (~180ms)
  useEffect(() => {
    if (screen !== 'playing' || !sessionRef.current?.online) return
    let active = true
    let timer = null
    let inFlight = false

    async function tickSync() {
      if (!active) return
      const engine = engineRef.current
      const sess = sessionRef.current
      if (!engine || !sess?.online) return

      if (!inFlight) {
        inFlight = true
        const payload = engine.serializeLocalSnake()
        try {
          const snap = await syncRoom({
            code: sess.code,
            seat: sess.seat,
            match: sess.match,
            ...payload,
          })
          failures = 0
          if (!active) return
          setRoomInfo((prev) => (prev ? { ...prev, room: snap } : prev))
          // Vừa hồi sinh hoặc mở ván mới trong lúc chờ trả lời thì gói này đã cũ.
          if (engineRef.current === engine && snap.startedAt !== sess.match) {
            if (snap.status === 'playing') startEngineMatch({
              mode: snap.mode || sess.mode, online: true, botCount: snap.bots ? 5 : 0,
              code: sess.code, seat: sess.seat, initialSnapshot: snap,
            })
          } else if (engineRef.current === engine) engine.applyRemoteSnapshot(normalizeSnapshot(snap), sess.seat)
        } catch (err) {
          if (active && (err.status === 404 || err.status === 403)) {
            // Mất ghế thì không còn trận để chơi tiếp: đưa về sảnh thay vì để rắn chạy một mình.
            engineRef.current = null
            sessionRef.current = null
            storeSeat(null)
            setRoomInfo(null)
            setMatchResult(null)
            setSpectating(false)
            sound.setBoostHum(false)
            setError(err.status === 403 ? 'Bạn mất kết nối quá lâu nên đã rời phòng.' : 'Phòng đã đóng.')
            setTab('online')
            setScreen('lobby')
          } else {
            failures++
            engine.restoreSync(payload)
          }
        } finally {
          inFlight = false
        }
      }
      if (active) timer = later(tickSync, Math.min(1500,retryDelay(180, failures)))
    }

    let failures = 0
    timer = later(tickSync, 160)
    return () => {
      active = false
      timer?.()
    }
  }, [screen])

  // Clean up sound, timers & leave room on unmount
  useEffect(() => {
    return () => {
      if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current)
      if (hintTimerRef.current) clearTimeout(hintTimerRef.current)
      sound.setBoostHum(false)
      const sess = sessionRef.current
      if (sess?.online && sess.code && sess.seat) {
        if (engineRef.current?.getPlayer()?.alive === false) submitScoreOnce(engineRef.current, false)
        storeSeat(null)
        leaveRoom({ code: sess.code, seat: sess.seat }).catch(() => {})
      }
    }
  }, [])

  // Keyboard shortcuts: 1-5 quick emotes in match; P/Esc pause & R restart in solo; Enter/Space instant replay on result overlay
  useEffect(() => {
    if (screen !== 'playing') return
    const hide = () => {
      if (document.hidden && !sessionRef.current?.online && !matchResult) setPaused(true)
    }
    const onModal = (e) => {
      if (e.detail?.open && !sessionRef.current?.online && !matchResult) setPaused(true)
    }
    document.addEventListener('visibilitychange', hide)
    window.addEventListener('choivui:modal', onModal)
    function onKey(e) {
      if (e.target && e.target.closest('input,textarea,select,[contenteditable]')) return
      if (document.querySelector('dialog[open]')) return
      if (matchResult && !spectating) {
        if (e.key === 'Enter' || e.key === ' ' || e.code === 'KeyR') {
          e.preventDefault()
          setPaused(false)
          handlePlayAgain()
        }
        return
      }
      if (!e.repeat && !sessionRef.current?.online) {
        if (e.code === 'KeyP' || e.code === 'Escape') {
          e.preventDefault()
          setPaused((v) => !v)
          return
        }
        if (e.code === 'KeyR') {
          e.preventDefault()
          setPaused(false)
          handlePlayAgain()
          return
        }
      }
      if (pausedRef.current) return
      const idx = Number(e.key) - 1
      if (idx >= 0 && idx < QUICK_EMOTES.length) {
        triggerEmote(QUICK_EMOTES[idx])
      }
    }
    window.addEventListener('keydown', onKey)
    return () => {
      window.removeEventListener('keydown', onKey)
      document.removeEventListener('visibilitychange', hide)
      window.removeEventListener('choivui:modal', onModal)
    }
  })

  // Sync HUD from engine at ~12Hz
  const hudShown = useRef('')
  const handleTickHud = useCallback((engine) => {
    const st = engine.state
    const p = engine.getPlayer()
    const aliveSnakes = st.snakes.filter((s) => s.alive)
    const specTarget = (spectateIdRef.current != null && aliveSnakes.find(s => s.id === spectateIdRef.current)) || engine.getSpectateTarget()

    const next = {
      length: Math.round(p?.length || 0),
      score: Math.round(p?.score || 0),
      kills: p?.kills || 0,
      combo: st.playerStats?.combo || 0,
      boosting: Boolean(p?.boosting),
      canBoost: Boolean(p && p.alive && (p.length > MIN_BOOST_LENGTH || (p.powerups?.turbo || 0) > 0)),
      powerups: p?.powerups ? { ...p.powerups } : {},
      leaderboard: st.leaderboard ? st.leaderboard.slice(0, 5) : [],
      myRank: engine.getPlayerRank(),
      totalSnakes: st.leaderboard ? st.leaderboard.length : 1,
      aliveCount: aliveSnakes.length,
      timeLeft: st.timeLeft,
      zoneRadius: st.zoneRadius,
      arenaRadius: st.arenaRadius,
      killFeed: st.killFeed ? st.killFeed.slice(0, 3) : [],
      spectateName: specTarget?.name || '',
      teams: st.mode === 'team' ? { ...st.teams } : null,
      crown: st.crown && { name: st.snakes.find((s) => s.id === st.crown.holder)?.name || '', mine: st.crown.holder === st.playerId, time: Math.floor(p?.crownTime || 0) },
      respawnIn: Math.ceil(st.respawnIn || 0),
    }
    // Số trên màn hình chưa đổi thì khỏi vẽ lại bảng thông tin. Vật phẩm hiện đến 0,1 giây.
    const shown = JSON.stringify(next, (k, v) => typeof v === 'number' ? Math.ceil(v * (k in POWERUP_META ? 10 : 2)) : v)
    if (shown === hudShown.current) return
    hudShown.current = shown
    setHud(next)
  }, [])

  // Lobby actions
  function handleStartSolo() {
    setError('')
    save('snake:rule', rule)
    save('snake:diff', difficulty)
    save('snake:skin', skinId)
    startEngineMatch({
      mode: rule,
      map,
      online: false,
      difficulty,
      botCount: soloBots(rule),
    })
  }

  async function handleQuickMatch() {
    if (busy) return
    setBusy(true)
    setError('')
    save('snake:rule', rule)
    save('snake:skin', skinId)
    try {
      const res = await quickMatch({ mode: rule, map, skin: skinId, name: playerName, type: playerType })
      setRoomInfo(res)
      if (res.room?.status === 'playing') {
        startEngineMatch({
          mode: res.room.mode || rule,
          online: true,
          botCount: res.room.bots ? 5 : 0,
          code: res.code,
          seat: res.seat,
          initialSnapshot: res.room,
        })
      } else {
        setScreen('waiting')
      }
    } catch (err) {
      setError(err.message || 'Không tìm được trận nhanh.')
    } finally {
      setBusy(false)
    }
  }

  async function handleCreateRoom() {
    if (busy) return
    setBusy(true)
    setError('')
    save('snake:rule', rule)
    save('snake:skin', skinId)
    try {
      const res = await createRoom({
        mode: rule,
        map,
        public: isPublic,
        bots: onlineBots,
        skin: skinId,
        name: playerName,
        type: playerType,
        autoStart: false,
      })
      setRoomInfo(res)
      setScreen('waiting')
    } catch (err) {
      setError(err.message || 'Không tạo được phòng.')
    } finally {
      setBusy(false)
    }
  }

  async function handleJoinRoom(e) {
    e.preventDefault()
    if (busy || joinCode.length !== 6) return
    setBusy(true)
    setError('')
    save('snake:skin', skinId)
    try {
      const res = await joinRoom({ code: joinCode, skin: skinId, name: playerName, type: playerType })
      setRoomInfo(res)
      if (res.room?.status === 'playing') {
        startEngineMatch({
          mode: res.room.mode || 'endless',
          online: true,
          botCount: res.room.bots ? 5 : 0,
          code: res.code,
          seat: res.seat,
          initialSnapshot: res.room,
        })
      } else {
        setScreen('waiting')
      }
    } catch (err) {
      setError(err.message || 'Không vào được phòng.')
    } finally {
      setBusy(false)
    }
  }

  async function handleHostStart() {
    if (!roomInfo || busy) return
    setBusy(true)
    setError('')
    try {
      const res = await startRoom({ code: roomInfo.code, seat: roomInfo.seat })
      setRoomInfo(res)
      startEngineMatch({
        mode: res.room?.mode || rule,
        online: true,
        botCount: res.room?.bots ? 5 : 0,
        code: res.code,
        seat: res.seat,
        initialSnapshot: res.room,
      })
    } catch (err) {
      setError(err.message || 'Không bắt đầu được trận.')
    } finally {
      setBusy(false)
    }
  }

  async function handleSwitchTeam() {
    if (!roomInfo || busy) return
    setBusy(true)
    setError('')
    try {
      const room = await switchTeam({ code: roomInfo.code, seat: roomInfo.seat })
      setRoomInfo((prev) => (prev ? { ...prev, room } : prev))
    } catch (err) {
      setError(err.message || 'Không đổi được đội.')
    } finally {
      setBusy(false)
    }
  }

  async function handleChangeMap(next) {
    if (!roomInfo || busy || roomInfo.room?.map === next) return
    setBusy(true)
    setError('')
    try {
      const room = await changeMap({ code: roomInfo.code, seat: roomInfo.seat, map: next })
      setRoomInfo((prev) => (prev ? { ...prev, room } : prev))
    } catch (err) {
      setError(err.message || 'Không đổi được sân.')
    } finally {
      setBusy(false)
    }
  }

  // Đang chơi dở thì hỏi trước khi bỏ ván.
  async function handleChangeMode() {
    if (!matchResult && !await askUser(sessionRef.current?.online ? 'Rời phòng và chọn lại chế độ?' : 'Bỏ ván đang chơi để chọn lại chế độ?')) return
    handleLeaveToLobby()
  }

  async function handleLeaveToLobby() {
    sound.setBoostHum(false)
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {})
    }
    setIsFullscreen(false)
    const code = roomInfo?.code || sessionRef.current?.code
    const seat = roomInfo?.seat || sessionRef.current?.seat
    if (code && seat) {
      leaveRoom({ code, seat }).catch(() => {})
    }
    // Bỏ đi lúc đang chết trong Đua online: ghi lại điểm vì không chờ tới hết giờ nữa.
    if (sessionRef.current?.online && engineRef.current?.getPlayer()?.alive === false) submitScoreOnce(engineRef.current, false)
    engineRef.current = null
    sessionRef.current = null
    setRoomInfo(null)
    storeSeat(null)
    setMatchResult(null)
    setSpectating(false)
    setScreen('start')
  }

  async function handlePlayAgain() {
    const sess = sessionRef.current
    if (!sess) return
    setMatchResult(null)
    setSpectating(false)

    if (!sess.online) {
      startEngineMatch({
        mode: sess.mode,
        map: sess.map,
        online: false,
        difficulty: sess.difficulty,
        botCount: soloBots(sess.mode),
      })
      return
    }

    // Online mode: if match ended and host, start rematch; otherwise respawn if allowed
    if (matchResult?.matchEnded || sess.mode === 'royale') {
      try {
        const res = await startRoom({ code: sess.code, seat: sess.seat })
        setRoomInfo(res)
        if (isOut(res.room, res.seat)) return setScreen('waiting')
        startEngineMatch({
          mode: res.room?.mode || sess.mode,
          online: true,
          botCount: res.room?.bots ? 5 : 0,
          code: res.code,
          seat: res.seat,
          initialSnapshot: res.room,
        })
      } catch (err) {
        if (err.status !== 403) setError(err.message || 'Chờ chủ phòng bắt đầu ván mới.')
        setScreen('waiting')
      }
      return
    }

    try {
      const res = await respawnInRoom({ code: sess.code, seat: sess.seat, skin: skinId })
      sess.gameId = makeGameId()
      sess.submitted = false
      engineRef.current?.respawnPlayer()
      if (res.room) {
        engineRef.current?.applyRemoteSnapshot(normalizeSnapshot(res.room), sess.seat)
      }
    } catch {
      engineRef.current?.respawnPlayer()
    }
  }

  function handleCycleSpectate(step) {
    const st = engineRef.current?.state
    if (!st) return
    const alive = st.snakes.filter((s) => s.alive)
    if (alive.length === 0) return
    const current = alive.find(s => s.id === spectateIdRef.current) || engineRef.current.getSpectateTarget()
    const idx = alive.findIndex(s => s.id === current?.id)
    const next = alive[(idx + step + alive.length) % alive.length]
    spectateIdRef.current = next.id
  }

  function toggleFullscreen() {
    const el = arenaRef.current
    if (!isFullscreen) {
      setIsFullscreen(true)
      el?.requestFullscreen?.().catch(() => {})
    } else {
      setIsFullscreen(false)
      if (document.fullscreenElement) {
        document.exitFullscreen?.().catch(() => {})
      }
    }
  }

  useEffect(() => {
    if (screen !== 'playing') return
    function release() {
      touchOriginRef.current = null
      inputRef.current.touchBoost = false
      setTouchBoostActive(false)
      setJoystick(null)
    }
    const hidden = () => { if (document.hidden) release() }
    window.addEventListener('blur', release)
    document.addEventListener('visibilitychange', hidden)
    return () => {
      window.removeEventListener('blur', release)
      document.removeEventListener('visibilitychange', hidden)
      release()
    }
  }, [screen])

  // Touch joystick handlers on arena container
  function handleArenaTouchStart(e) {
    if (touchOriginRef.current || spectating || matchResult) return
    if (e.target.closest('button, .snake-overlay, .snake-spectate-bar')) return
    const t = e.changedTouches[0]
    if (!t) return
    const rect = arenaRef.current?.getBoundingClientRect()
    if (!rect) return
    const ox = t.clientX - rect.left
    const oy = t.clientY - rect.top
    touchOriginRef.current = { id: t.identifier, ox, oy }
    setJoystick({ ox, oy })
    handleFirstMove()
    sound.unlock()
  }

  function handleArenaTouchMove(e) {
    const origin = touchOriginRef.current
    if (!origin) return
    const rect = arenaRef.current?.getBoundingClientRect()
    if (!rect) return
    for (let i = 0; i < e.changedTouches.length; i++) {
      const t = e.changedTouches[i]
      if (t.identifier !== origin.id) continue
      const rx = t.clientX - rect.left - origin.ox
      const ry = t.clientY - rect.top - origin.oy
      const dist = Math.hypot(rx, ry)
      const maxR = 44
      const clamped = dist > maxR ? maxR / dist : 1
      if (joystickKnob.current) joystickKnob.current.style.transform = 'translate3d(' + rx * clamped + 'px,' + ry * clamped + 'px,0)'
      if (dist > 8) {
        inputRef.current.targetAngle = Math.atan2(ry, rx)
      }
      break
    }
  }

  function handleArenaTouchEnd(e) {
    const origin = touchOriginRef.current
    if (!origin) return
    for (let i = 0; i < e.changedTouches.length; i++) {
      if (e.changedTouches[i].identifier === origin.id) {
        touchOriginRef.current = null
        setJoystick(null)
        break
      }
    }
  }

  // ── RENDER: ACTIVE GAMEPLAY ──
  if (screen === 'playing') {
    const activePowerups = Object.entries(hud.powerups).filter(([, t]) => t > 0.05)
    const sess = sessionRef.current
    const boostPct = Math.min(100, Math.max(0, ((hud.length - MIN_BOOST_LENGTH) / 40) * 100))
    const zonePct = Math.round((hud.zoneRadius / (hud.arenaRadius || ARENA_RADIUS)) * 100)

    return (
      <main className="snake-page">
        <div
          ref={arenaRef}
          className={`snake-arena-shell ${isFullscreen ? 'is-fullscreen' : ''}`}
          onTouchStart={handleArenaTouchStart}
          onTouchMove={handleArenaTouchMove}
          onTouchEnd={handleArenaTouchEnd}
          onTouchCancel={handleArenaTouchEnd}
        >
          <Canvas
            engineRef={engineRef}
            sessionRef={sessionRef}
            inputRef={inputRef}
            spectateIdRef={spectateIdRef}
            effectsRef={effectsRef}
            minimapRef={minimapRef}
            onTickHud={handleTickHud}
            onFirstMove={handleFirstMove}
            pausedRef={pausedRef}
          />

          {/* HUD Overlay */}
          <div className="snake-hud">
            {/* Top-Left: Stats, Combo & Powerups */}
            <div className="snake-hud-tl">
              <div className="snake-glass snake-stat-strip" aria-live="polite">
                <div className="snake-stat-item">
                  <span>Độ dài</span>
                  <b>{hud.length}</b>
                </div>
                <div className="snake-stat-item">
                  <span>Điểm</span>
                  <b>{hud.score}</b>
                </div>
                <div className="snake-stat-item">
                  <span>Hạ gục</span>
                  <b>{hud.kills}</b>
                </div>
              </div>

              {hud.combo >= 2 && (
                <div className="snake-combo-badge">🔥 COMBO ×{hud.combo}</div>
              )}

              {activePowerups.length > 0 && (
                <div className="snake-powerups">
                  {activePowerups.map(([key, rem]) => {
                    const meta = POWERUP_META[key]
                    if (!meta) return null
                    const pct = Math.min(100, (rem / meta.max) * 100)
                    return (
                      <div key={key} className="snake-glass snake-pu-pill">
                        <span>{meta.icon} {meta.label}</span>
                        <div className="snake-pu-bar-wrap">
                          <div className="snake-pu-bar" style={{ width: `${pct}%`, background: meta.color }} />
                        </div>
                        <span>{rem.toFixed(1)}s</span>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>

            {/* Top-Center: Mode Timer / Royale Zone + Milestone Banner + Kill Feed */}
            <div className="snake-hud-tc">
              {sess?.mode === 'timed' && hud.timeLeft != null && (
                <div className="snake-glass snake-mode-banner">
                  <span>⏱️ {formatTime(hud.timeLeft)}</span>
                  {sess.online && <span>· Phòng {sess.code}</span>}
                </div>
              )}
              {hud.teams && (
                <div className="snake-glass snake-mode-banner">
                  <span style={{ color: TEAMS.blue.color }}>Xanh {Math.round(hud.teams.blue)}</span>
                  <span>⏱️ {formatTime(hud.timeLeft)}</span>
                  <span style={{ color: TEAMS.red.color }}>Đỏ {Math.round(hud.teams.red)}</span>
                  {sess?.online && <span>· Phòng {sess.code}</span>}
                </div>
              )}
              {hud.crown && (
                <div className="snake-glass snake-mode-banner">
                  <span>👑 {hud.crown.mine ? 'Bạn đang giữ' : hud.crown.name || 'Chưa ai giữ'}</span>
                  <span>Bạn: {hud.crown.time}/{CROWN_GOAL}s</span>
                  <span>⏱️ {formatTime(hud.timeLeft)}</span>
                </div>
              )}
              {hud.respawnIn > 0 && !matchResult && (
                <div className="snake-glass snake-mode-banner snake-respawn" role="status">Hồi sinh sau {hud.respawnIn}…</div>
              )}
              {sess?.mode === 'royale' && (
                <div className="snake-glass snake-mode-banner">
                  <span>🐍 Còn sống: {hud.aliveCount}</span>
                  <span className={zonePct < 75 ? 'snake-zone-warn' : ''}>
                    🔥 Vòng bo: {zonePct}%
                  </span>
                </div>
              )}
              {sess?.mode === 'endless' && sess?.online && (
                <div className="snake-glass snake-mode-banner">
                  <span>🌐 Phòng {sess.code} · {hud.aliveCount} rắn</span>
                </div>
              )}

              {milestoneBanner && (
                <div key={milestoneBanner.id} className="snake-milestone-banner" role="status">
                  {milestoneBanner.title}
                  {milestoneBanner.subtitle ? ` · ${milestoneBanner.subtitle}` : ''}
                </div>
              )}

              {hud.killFeed.length > 0 && (
                <div className="snake-killfeed">
                  {hud.killFeed.map((kf, idx) => (
                    <div key={kf.id || idx} className="snake-kill-toast">
                      {kf.killerName ? (
                        <><b>{kf.killerName}</b> hạ gục <b>{kf.victimName}</b></>
                      ) : (
                        <><b>{kf.victimName}</b> bị loại</>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Top-Right: Controls & Live Leaderboard */}
            <div className="snake-hud-tr">
              <div className="snake-hud-actions">
                {!sess?.online && !matchResult && (
                  <button
                    className="snake-hud-btn"
                    title={paused ? 'Tiếp tục (P)' : 'Tạm dừng (P)'}
                    aria-label={paused ? 'Tiếp tục' : 'Tạm dừng'}
                    onClick={() => setPaused((v) => !v)}
                  >
                    {paused ? '▶' : '⏸'}
                  </button>
                )}
                <SoundButton sound={soundControl} className="snake-hud-btn" />
                <button
                  className="snake-hud-btn"
                  title={isFullscreen ? 'Thu nhỏ' : 'Toàn màn hình'}
                  aria-label={isFullscreen ? 'Thu nhỏ' : 'Toàn màn hình'}
                  onClick={toggleFullscreen}
                >
                  {isFullscreen ? '🗗' : '⛶'}
                </button>
                <button
                  className="snake-hud-btn"
                  title="Đổi chế độ"
                  aria-label="Đổi chế độ"
                  onClick={handleChangeMode}
                >
                  ⚙
                </button>
              </div>

              <div className="snake-glass snake-lb">
                <div className="snake-lb-title">
                  <span>🏆 Xếp hạng</span>
                  <span>#{hud.myRank}/{hud.totalSnakes}</span>
                </div>
                {hud.leaderboard.map((entry, idx) => {
                  const isMe = entry.id === (sess?.online ? String(sess.seat) : 'player')
                  return (
                    <div key={entry.id || idx} className={`snake-lb-row ${isMe ? 'is-me' : ''}`}>
                      <span className="snake-lb-rank">{idx === 0 ? '👑' : idx + 1}</span>
                      <span className="snake-lb-name" style={entry.team && !isMe ? { color: TEAMS[entry.team].color } : undefined}>{entry.name}</span>
                      <span className="snake-lb-score">{hud.crown ? `${Math.floor(entry.crownTime || 0)}s` : Math.round(entry.score || 0)}</span>
                    </div>
                  )
                })}
              </div>
            </div>

            {/* Bottom-Left: Circular Minimap */}
            <div className="snake-hud-bl">
              <canvas
                ref={minimapRef}
                width={132}
                height={132}
                className="snake-minimap"
                aria-label="Bản đồ nhỏ"
              />
            </div>

            {/* Bottom-Center: Quick Emotes, Boost Bar & Auto-fading Control Hints */}
            {!spectating && (
              <div className="snake-hud-bc">
                {!matchResult && (
                  <div className="snake-glass snake-emote-bar" role="group" aria-label="Biểu cảm nhanh">
                    {QUICK_EMOTES.map((em, i) => (
                      <button
                        key={em}
                        type="button"
                        className="snake-emote-btn"
                        title={`Biểu cảm ${em} (phím ${i + 1})`}
                        aria-label={`Gửi biểu cảm ${em}`}
                        onClick={() => triggerEmote(em)}
                      >
                        {em}
                      </button>
                    ))}
                  </div>
                )}
                <div className={`snake-glass snake-boost-meter ${hud.boosting ? 'is-boosting' : ''}`}>
                  <span>⚡</span>
                  <div className="snake-boost-track">
                    <div
                      className="snake-boost-fill"
                      style={{ width: `${(hud.powerups.turbo || 0) > 0 ? 100 : boostPct}%` }}
                    />
                  </div>
                  <span>{hud.canBoost ? (hud.boosting ? 'MAX' : 'Sẵn sàng') : 'Thiếu dài'}</span>
                </div>
                <div className={`snake-hint ${hintFaded ? 'is-faded' : ''}`}>
                  Chuột / WASD / Mũi tên để lái · Giữ Chuột trái / Space Tăng tốc · 1-5 Biểu cảm{!sess?.online ? ' · P/Esc Dừng · R Chơi lại' : ''}
                </div>
              </div>
            )}

            {paused && !sess?.online && !matchResult && (
              <div className="snake-overlay" role="dialog" aria-label="Tạm dừng">
                <div className="snake-result-card">
                  <h2>⏸ Tạm dừng</h2>
                  <p>Nhấn P hoặc Esc để tiếp tục.</p>
                  <div className="snake-result-actions">
                    <button type="button" className="primary" onClick={() => setPaused(false)}>▶ Tiếp tục</button>
                    <button type="button" onClick={() => { setPaused(false); handlePlayAgain() }}>↻ Chơi lại (R)</button>
                    <button type="button" onClick={handleChangeMode}>⚙ Đổi chế độ</button>
                  </div>
                </div>
              </div>
            )}

            {/* Mobile Virtual Joystick Visual */}
            {joystick && (
              <div
                className="snake-joystick-ring"
                style={{ left: joystick.ox, top: joystick.oy }}
                aria-hidden="true"
              >
                <div
                  className="snake-joystick-knob"
                  ref={joystickKnob}
                />
              </div>
            )}

            {/* Mobile Dedicated Boost Button */}
            {!spectating && !matchResult && (
              <button
                type="button"
                className={`snake-touch-boost ${touchBoostActive ? 'is-active' : ''}`}
                aria-label="Tăng tốc"
                onTouchStart={(e) => {
                  e.stopPropagation()
                  inputRef.current.touchBoost = true
                  setTouchBoostActive(true)
                }}
                onTouchEnd={(e) => {
                  e.stopPropagation()
                  inputRef.current.touchBoost = false
                  setTouchBoostActive(false)
                }}
                onTouchCancel={() => {
                  inputRef.current.touchBoost = false
                  setTouchBoostActive(false)
                }}
              >
                <span>⚡</span>
                <span>Tăng tốc</span>
              </button>
            )}

            {/* Spectator Bar */}
            {spectating && (
              <div className="snake-glass snake-spectate-bar">
                <span>👁️ Đang xem: <b>{hud.spectateName || 'Top 1'}</b></span>
                <button aria-label="Rắn trước" onClick={()=>handleCycleSpectate(-1)}>←</button>
                <button aria-label="Chuyển rắn" onClick={()=>handleCycleSpectate(1)}>→</button>
                <button className="primary" onClick={handlePlayAgain}>Chơi lại</button>
                <button onClick={handleLeaveToLobby}>⚙ Đổi chế độ</button>
              </div>
            )}
          </div>

          {/* Death / Match Over Overlay */}
          {matchResult && !spectating && (
            <div className="snake-overlay" role="dialog" aria-modal="true" aria-label="Kết quả trận đấu">
              <div className="snake-result-card">
                <span className={`snake-result-badge ${matchResult.won ? 'is-win' : 'is-lose'}`}>
                  {matchResult.won ? (sess?.mode === 'team' ? 'Đội thắng' : 'Nhà vô địch') : 'Kết thúc lượt'}
                </span>
                <h2>{matchResult.title}</h2>
                <p className="snake-result-cause">{matchResult.cause}</p>

                <div className="snake-result-stats">
                  <div className="snake-result-stat">
                    <span>Độ dài cuối</span>
                    <b>{matchResult.length}</b>
                  </div>
                  <div className="snake-result-stat">
                    <span>Điểm số</span>
                    <b>{matchResult.score}</b>
                  </div>
                  <div className="snake-result-stat">
                    <span>Hạ gục</span>
                    <b>{matchResult.kills}</b>
                  </div>
                  <div className="snake-result-stat">
                    <span>Hạng cao nhất</span>
                    <b>#{matchResult.peakRank}</b>
                  </div>
                  <div className="snake-result-stat">
                    <span>Sống sót</span>
                    <b>{formatTime(matchResult.survivalTime)}</b>
                  </div>
                  <div className="snake-result-stat">
                    <span>Chế độ</span>
                    <b>{RULES.find((r) => r.id === sess?.mode)?.name || 'Vô tận'}</b>
                  </div>
                  <div className="snake-result-stat">
                    <span>Sân đấu</span>
                    <b>{MAPS[cleanMap(engineRef.current?.state.map)].name}</b>
                  </div>
                </div>

                <div className="snake-result-actions">
                  <button className="snake-cta" onClick={handlePlayAgain}>
                    ↻ Chơi lại ngay
                  </button>
                  <div className="snake-btn-row">
                    <button onClick={() => setSpectating(true)}>👁️ Xem trận đấu</button>
                    <button onClick={handleLeaveToLobby}>⚙ Đổi chế độ</button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    )
  }

  // ── RENDER: ONLINE WAITING ROOM ──
  if (screen === 'waiting' && roomInfo) {
    const room = roomInfo.room || {}
    const players = room.players || []
    const isHost = room.hostSeat === roomInfo.seat
    const inviteLink = `${window.location.origin}/ran-san-moi?phong=${roomInfo.code}`
    const ruleLabel = RULES.find((r) => r.id === room.mode)?.name || 'Vô tận'
    const teamed = room.mode === 'team'
    const myTeam = players.find((p) => p.seat === roomInfo.seat)?.team
    const chip = (p) => {
      const s = getSkin(p.skin)
      const isMe = p.seat === roomInfo.seat
      return (
        <div key={p.seat} className={`snake-player-chip ${isMe ? 'is-me' : ''}`}>
          <span
            className="snake-skin-swatch"
            style={{ background: `linear-gradient(135deg, ${s.headColor}, ${s.accentColor})` }}
          />
          <div style={{ minWidth: 0 }}>
            <div className="p-name">
              {p.isHost ? '👑 ' : ''}{p.name}{isMe ? ' (Bạn)' : ''}
            </div>
            <div className="p-badge">{s.name}</div>
          </div>
        </div>
      )
    }

    return (
      <main className="snake-page">
        <div className="snake-header">
          <div className="snake-title-group">
            <small>✦ PHÒNG CHỜ ONLINE</small>
            <div className="snake-title-row">
              <h1>Rắn săn mồi <span>online</span></h1>
            </div>
          </div>
          <div className="snake-header-actions">
            <button className="snake-sound-btn" onClick={toggleMute} aria-label={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}>
              {muted ? '🔇' : '🔊'}
            </button>
            <button onClick={handleLeaveToLobby}>← Rời phòng</button>
          </div>
        </div>

        <div className="snake-waiting">
          <section className="snake-card">
            <div className="snake-room-code-box">
              <small>MÃ PHÒNG 6 SỐ</small>
              <div className="snake-room-code">{roomInfo.code}</div>
              <div className="snake-btn-row">
                <button
                  onClick={() => copyText(inviteLink).then(() => setCopied('link')).catch(() => setCopied('err'))}
                >
                  {copied === 'link' ? '✓ Đã chép link' : '🔗 Chép link mời'}
                </button>
                <button
                  onClick={() => copyText(roomInfo.code).then(() => setCopied('code')).catch(() => setCopied('err'))}
                >
                  {copied === 'code' ? '✓ Đã chép mã' : '📋 Chép mã'}
                </button>
              </div>
            </div>

            <div className="snake-room-meta">
              <span className="snake-meta-chip">🎮 {ruleLabel}</span>
              <span className="snake-meta-chip">{room.public ? '🌐 Công khai' : '🔒 Riêng tư'}</span>
              <span className="snake-meta-chip">{room.bots ? '🤖 Có rắn máy' : '👤 Chỉ người chơi'}</span>
              <span className="snake-meta-chip">👥 {players.length}/8 người</span>
              <span className="snake-meta-chip">{MAPS[cleanMap(room.map)].icon} {MAPS[cleanMap(room.map)].name}</span>
              <span className="snake-meta-chip">🗺️ Cỡ {({ 1200: 'nhỏ', 1450: 'vừa', 1650: 'rộng' })[room.arenaRadius] || 'rất rộng'} · theo số rắn</span>
            </div>

            {isHost && room.status !== 'playing' && (
              <div className="snake-map-pick" role="group" aria-label="Đổi sân đấu">
                {Object.entries(MAPS).map(([id, m]) => (
                  <button key={id} disabled={busy} aria-pressed={cleanMap(room.map) === id} onClick={() => handleChangeMap(id)}>
                    <span aria-hidden="true">{m.icon}</span> {m.name}
                  </button>
                ))}
              </div>
            )}

            {error && <p className="snake-error" role="alert">{error}</p>}

            {isOut(room, roomInfo.seat) ? (
              <p>Trận Sinh tồn vẫn đang diễn ra, còn {players.filter((p) => p.alive).length} rắn. Xong trận là có thể chơi ván mới.</p>
            ) : isHost ? (
              <button className="snake-cta" disabled={busy || (teamed && players.length < 2)} onClick={handleHostStart}>
                {busy ? 'Đang khởi động…' : teamed && players.length < 2 ? 'Cần ít nhất 2 người' : '▶ Bắt đầu trận'}
              </button>
            ) : (
              <p>Đang chờ chủ phòng nhấn <b>Bắt đầu trận</b>…</p>
            )}
          </section>

          <section className="snake-card">
            <h2>👥 Người chơi trong phòng ({players.length}/8)</h2>
            {teamed ? (
              <>
                <div className="snake-teams">
                  {Object.entries(TEAMS).map(([id, t]) => {
                    const list = players.filter((p) => p.team === id)
                    return (
                      <div key={id} className="snake-team" style={{ borderColor: t.color }}>
                        <b>{t.name} · {list.length}/4</b>
                        {list.length ? list.map(chip) : <span>Chưa có ai</span>}
                      </div>
                    )
                  })}
                </div>
                <button
                  disabled={busy || room.status === 'playing' || players.filter((p) => p.team !== myTeam).length >= 4}
                  onClick={handleSwitchTeam}
                >
                  ⇄ Sang {TEAMS[myTeam === 'blue' ? 'red' : 'blue'].name}
                </button>
              </>
            ) : <div className="snake-player-list">{players.map(chip)}</div>}
            <p>Gửi link mời hoặc đọc mã 6 số để bạn bè vào cùng đấu trường!</p>
          </section>
        </div>
      </main>
    )
  }

  if (screen === 'ranking') {
    return (
      <main className="snake-page">
        <div className="snake-header">
          <div className="snake-title-group">
            <div className="snake-title-row"><h1>Bảng xếp hạng</h1></div>
          </div>
          <button onClick={() => setScreen('start')}>← Quay lại</button>
        </div>
        <LeaderboardView />
      </main>
    )
  }

  // ── RENDER: ONLINE LOBBY ──
  if (screen === 'lobby') {
    const picked = RULES.find((r) => r.id === rule && !r.solo) || RULES[0]
    return (
      <main className="snake-page snake-lobby">
        <div className="snake-header">
          <div className="snake-title-group">
            <small>✦ Phòng online · {picked.icon} {picked.name}</small>
            <div className="snake-title-row"><h1>Rắn săn mồi</h1></div>
          </div>
          <button className="mode-switch" onClick={() => { setError(''); setScreen('start') }}>⚙ Đổi chế độ</button>
        </div>
        <section className="snake-card">
            <span className="snake-section-label">Tùy chọn khi tạo phòng</span>
            <div className="snake-toggle-row">
              <label className="snake-toggle">
                <input
                  type="checkbox"
                  checked={isPublic}
                  onChange={(e) => setIsPublic(e.target.checked)}
                />
                Phòng công khai
              </label>
              <label className="snake-toggle">
                <input
                  type="checkbox"
                  checked={onlineBots}
                  onChange={(e) => setOnlineBots(e.target.checked)}
                />
                Thêm rắn máy
              </label>
            </div>

            <div className="snake-online-actions">
              <div className="snake-btn-row">
                <button className="snake-cta" disabled={busy} onClick={handleQuickMatch}>
                  ⚡ Tìm trận nhanh
                </button>
                <button className="snake-cta snake-cta-brand" disabled={busy} onClick={handleCreateRoom}>
                  ＋ Tạo phòng
                </button>
              </div>

              <form className="snake-join-form" onSubmit={handleJoinRoom}>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  placeholder="Mã 6 số"
                  aria-label="Nhập mã phòng 6 số"
                  value={joinCode}
                  onChange={(e) => setJoinCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                />
                <button type="submit" disabled={busy || joinCode.length !== 6}>
                  Vào phòng
                </button>
              </form>
            </div>
            {error && <p className="snake-error" role="alert">{error}</p>}
        </section>
      </main>
    )
  }

  // ── RENDER: MÀN HÌNH BẮT ĐẦU ──
  const rules = RULES.filter((r) => tab === 'solo' || !r.solo)
  function handleStart() {
    if (tab === 'solo') return handleStartSolo()
    setError('')
    setScreen('lobby')
  }
  return (
    <StartScreen path="ran-san-moi" start={handleStart}>
      <Choices
        title="Chế độ chơi"
        value={tab}
        onChange={(id) => {
          setTab(id)
          if (id === 'online' && RULES.find((r) => r.id === rule)?.solo) setRule('endless')
        }}
        options={[['solo', '🤖 Đấu máy', 'Một mình với rắn máy'], ['online', '🌐 Online', 'Phòng tối đa 8 người']]}
      />
      <Choices
        title="Luật chơi"
        columns={rules.length === 3 ? 3 : 2}
        value={rule}
        onChange={(id) => { setRule(id); save('snake:rule', id) }}
        options={rules.map((r) => [r.id, `${r.icon} ${r.name}`, r.desc])}
      />
      <Choices
        title="Sân đấu"
        columns={2}
        value={map}
        onChange={(id) => { setMap(id); save('snake:map', id) }}
        options={Object.entries(MAPS).map(([id, m]) => [id, `${m.icon} ${m.name}`, m.note])}
      />
      {tab === 'solo' && (
        <Choices
          title="Độ khó"
          value={difficulty}
          onChange={(id) => { setDifficulty(id); save('snake:diff', id) }}
          options={DIFFICULTIES.map((d) => [d.id, d.label])}
        />
      )}
      <details className="snake-skins">
        <summary>🎨 Giao diện rắn: {getSkin(skinId).name}</summary>
      <SkinPreview skinId={skinId} />
      <div className="snake-skin-grid" role="group" aria-label="Chọn giao diện rắn">
        {SKINS.map((s) => (
          <button
            key={s.id}
            className="snake-skin-item"
            aria-pressed={skinId === s.id}
            onClick={() => { setSkinId(s.id); save('snake:skin', s.id) }}
          >
            <span
              className="snake-skin-swatch"
              style={{ background: `linear-gradient(135deg, ${s.colors[0]}, ${s.colors[s.colors.length - 1]})` }}
            />
            <span>{s.name}</span>
          </button>
        ))}
      </div>
      </details>
      <button type="button" className="snake-rank-open" onClick={() => setScreen('ranking')}>🏆 Bảng xếp hạng</button>
    </StartScreen>
  )
}
