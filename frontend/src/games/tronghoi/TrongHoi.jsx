import React, { useCallback, useEffect, useRef, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import useSounds from '../memory/useSounds'
import {
  LANES,
  SONGS,
  getSong,
  generateChart,
  findHitNote,
  sweepMissedNotes,
  calcAccuracy,
  calcRank,
  createInitialStats,
  applyJudgement,
} from './rules.mjs'
import './tronghoi.css'

// Tạo âm thanh trống dân gian bằng Web Audio API (trầm / viền / đôi)
function playDrumTone(ctxRef, lane) {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext
    if (!AudioCtx) return
    if (!ctxRef.current) ctxRef.current = new AudioCtx()
    const ctx = ctxRef.current
    if (ctx.state === 'suspended') ctx.resume()
    const now = ctx.currentTime

    if (lane === 0) {
      // Mặt trống: tiếng "Tùng" trầm ấm
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(165, now)
      osc.frequency.exponentialRampToValueAtTime(58, now + 0.18)
      gain.gain.setValueAtTime(0.65, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24)
      osc.connect(gain).connect(ctx.destination)
      osc.start(now)
      osc.stop(now + 0.25)
    } else if (lane === 1) {
      // Viền trống: tiếng "Cắc" gỗ đanh gọn
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(720, now)
      osc.frequency.exponentialRampToValueAtTime(290, now + 0.07)
      gain.gain.setValueAtTime(0.42, now)
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09)
      osc.connect(gain).connect(ctx.destination)
      osc.start(now)
      osc.stop(now + 0.1)
    } else {
      // Dùi đôi: tiếng "Rùng" vang mạnh
      ;[140, 280].forEach((freq, idx) => {
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = idx === 0 ? 'sine' : 'triangle'
        osc.frequency.setValueAtTime(freq * 1.4, now)
        osc.frequency.exponentialRampToValueAtTime(freq * 0.55, now + 0.2)
        gain.gain.setValueAtTime(idx === 0 ? 0.55 : 0.3, now)
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.24)
        osc.connect(gain).connect(ctx.destination)
        osc.start(now)
        osc.stop(now + 0.26)
      })
    }
  } catch {
    // Bỏ qua nếu trình duyệt chặn audio
  }
}

const KEY_TO_LANE = {
  KeyF: 0,
  ArrowLeft: 0,
  KeyJ: 1,
  ArrowRight: 1,
  Space: 2,
  ArrowDown: 2,
}

const JUDGE_TEXT = {
  perfect: { text: 'CHUẨN!', color: '#f59e0b' },
  good: { text: 'TỐT', color: '#22c55e' },
  miss: { text: 'HỤT', color: '#ef4444' },
}

export default function TrongHoi({ player }) {
  const [songId, setSongId] = useState(SONGS[0].id)
  const [phase, setPhase] = useState('start') // 'start' | 'playing' | 'done'
  const [stats, setStats] = useState(createInitialStats)
  const [progress, setProgress] = useState(0)
  const [activePads, setActivePads] = useState([false, false, false])
  const sound = useSounds('tronghoi')

  const canvasRef = useRef(null)
  const audioCtxRef = useRef(null)
  const stateRef = useRef({
    notes: [],
    startTime: 0,
    stats: createInitialStats(),
    feedback: null, // { text, color, until, lane }
    flashes: [0, 0, 0],
    raf: 0,
    song: getSong(SONGS[0].id),
  })

  const song = getSong(songId)
  const bestKey = `tronghoi:best:${player.type}:${player.name}:${songId}`
  const bestScore = Number(read(bestKey) || 0)

  const finishGame = useCallback(finalStats => {
    setStats(finalStats)
    setPhase('done')
    const prev = Number(read(bestKey) || 0)
    if (finalStats.score > prev) save(bestKey, String(finalStats.score))
    sound.play('win')
  }, [bestKey, sound])

  const startGame = useCallback(() => {
    const s = getSong(songId)
    const notes = generateChart(songId)
    const init = createInitialStats()
    stateRef.current = {
      notes,
      startTime: performance.now(),
      stats: init,
      feedback: null,
      flashes: [0, 0, 0],
      raf: 0,
      song: s,
    }
    setStats(init)
    setProgress(0)
    setPhase('playing')
  }, [songId])

  const triggerLane = useCallback(lane => {
    if (phase !== 'playing') return
    if (sound.enabled) playDrumTone(audioCtxRef, lane)

    const st = stateRef.current
    const nowMs = performance.now() - st.startTime
    st.flashes[lane] = performance.now() + 140

    setActivePads(prev => {
      const next = [...prev]
      next[lane] = true
      return next
    })
    setTimeout(() => {
      setActivePads(prev => {
        const next = [...prev]
        next[lane] = false
        return next
      })
    }, 110)

    const hit = findHitNote(st.notes, lane, nowMs)
    if (!hit) return

    hit.note.judged = hit.judgement
    st.stats = applyJudgement(st.stats, hit.judgement)
    st.feedback = {
      ...JUDGE_TEXT[hit.judgement],
      until: performance.now() + 450,
      lane,
    }
    setStats(st.stats)
  }, [phase, sound.enabled])

  // Bàn phím
  useEffect(() => {
    if (phase !== 'playing') return
    const onKeyDown = e => {
      if (e.repeat) return
      const lane = KEY_TO_LANE[e.code]
      if (lane === undefined) return
      e.preventDefault()
      triggerLane(lane)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [phase, triggerLane])

  // Vòng lặp Canvas 2D
  useEffect(() => {
    if (phase !== 'playing') return
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    let lastProgressUpdate = 0

    const draw = now => {
      const st = stateRef.current
      const elapsed = now - st.startTime
      const totalMs = st.song.duration * 1000

      // Đánh dấu nốt bị trôi qua
      const missed = sweepMissedNotes(st.notes, elapsed)
      if (missed > 0) {
        for (let i = 0; i < missed; i++) {
          st.stats = applyJudgement(st.stats, 'miss')
        }
        st.feedback = { ...JUDGE_TEXT.miss, until: now + 400, lane: 1 }
        setStats(st.stats)
      }

      if (now - lastProgressUpdate > 120) {
        lastProgressUpdate = now
        setProgress(Math.min(100, (elapsed / totalMs) * 100))
      }

      // Chuẩn hóa độ phân giải canvas theo DPR
      const dpr = window.devicePixelRatio || 1
      const w = canvas.clientWidth
      const h = canvas.clientHeight
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr)
        canvas.height = Math.round(h * dpr)
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      // Nền sân đình tối ấm
      const grad = ctx.createLinearGradient(0, 0, w, 0)
      grad.addColorStop(0, '#450a0a')
      grad.addColorStop(0.22, '#291515')
      grad.addColorStop(1, '#1c1917')
      ctx.fillStyle = grad
      ctx.fillRect(0, 0, w, h)

      const hitX = Math.max(56, w * 0.16)
      const laneH = h / 3

      // Vẽ 3 làn
      LANES.forEach((lane, i) => {
        const cy = laneH * i + laneH / 2
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(255,255,255,0.06)'
        ctx.fillRect(0, laneH * i, w, laneH)

        ctx.strokeStyle = 'rgba(255,255,255,0.14)'
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.moveTo(hitX, cy)
        ctx.lineTo(w, cy)
        ctx.stroke()

        // Vòng tròn mục tiêu (Hit Zone)
        const flashing = st.flashes[i] > now
        ctx.beginPath()
        ctx.arc(hitX, cy, flashing ? 23 : 20, 0, Math.PI * 2)
        ctx.fillStyle = flashing ? lane.color : 'rgba(255,255,255,0.08)'
        ctx.fill()
        ctx.lineWidth = 3
        ctx.strokeStyle = lane.accent
        ctx.stroke()
      })

      // Vẽ các nốt chạy từ phải sang trái
      const pxPerMs = st.song.speed / 1000
      for (const n of st.notes) {
        if (n.judged) continue
        const x = hitX + (n.time - elapsed) * pxPerMs
        if (x < -30 || x > w + 30) continue
        const lane = LANES[n.lane]
        const cy = laneH * n.lane + laneH / 2

        ctx.beginPath()
        ctx.arc(x, cy, 17, 0, Math.PI * 2)
        ctx.fillStyle = lane.color
        ctx.fill()
        ctx.lineWidth = 3
        ctx.strokeStyle = '#ffffff'
        ctx.stroke()

        // Ký hiệu trong nốt
        ctx.fillStyle = '#ffffff'
        ctx.font = 'bold 12px system-ui, sans-serif'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(n.lane === 0 ? '●' : n.lane === 1 ? '○' : '✦', x, cy + 0.5)
      }

      // Chữ phản hồi Chuẩn / Tốt / Hụt
      if (st.feedback && st.feedback.until > now) {
        ctx.fillStyle = st.feedback.color
        ctx.font = '800 20px system-ui, sans-serif'
        ctx.textAlign = 'center'
        ctx.fillText(st.feedback.text, hitX, 24)
      }

      // Kết thúc bài
      if (elapsed >= totalMs) {
        finishGame(st.stats)
        return
      }
      st.raf = requestAnimationFrame(draw)
    }

    stateRef.current.raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(stateRef.current.raf)
  }, [phase, finishGame])

  const changeMode = async () => {
    if (phase === 'playing') {
      const ok = await askUser('Đang đánh dở bài trống, quay ra chọn bài khác?')
      if (!ok) return
    }
    setPhase('start')
  }

  if (phase === 'start') {
    return (
      <StartScreen path="trong-hoi-lang" start={startGame}>
        <Choices
          title="Chọn bài trống"
          options={SONGS.map(s => [s.id, `${s.name} (${s.level})`, s.note])}
          value={songId}
          onChange={setSongId}
          columns={3}
        />
      </StartScreen>
    )
  }

  const accuracy = calcAccuracy(stats.perfect, stats.good, stats.miss)
  const rank = calcRank(accuracy)

  return (
    <div className="th-wrap">
      <ModeButton onClick={changeMode}>
        ⚙ Đổi bài · {song.name} · {song.level}
      </ModeButton>

      <div className="th-bar">
        <div className="th-stats">
          <div className="th-stat">
            <small>Điểm</small>
            <strong>{stats.score}</strong>
          </div>
          <div className="th-stat">
            <small>Combo</small>
            <strong>{stats.combo}x</strong>
          </div>
          <div className="th-stat">
            <small>Chính xác</small>
            <strong>{accuracy}%</strong>
          </div>
          <div className="th-stat">
            <small>Kỷ lục</small>
            <strong>{Math.max(bestScore, stats.score)}</strong>
          </div>
        </div>
        <div className="th-actions">
          <SoundButton sound={sound} />
        </div>
      </div>

      {phase === 'playing' ? (
        <>
          <div className="th-stage">
            <canvas ref={canvasRef} className="th-canvas" aria-label="Đường chạy nhịp trống" />
            <div className="th-progress">
              <div className="th-progress-fill" style={{ width: `${progress}%` }} />
            </div>
          </div>

          <div className="th-pads" role="group" aria-label="Nút gõ trống">
            {LANES.map(lane => (
              <button
                key={lane.id}
                type="button"
                className={`th-pad th-pad-${lane.id}${activePads[lane.id] ? ' is-hit' : ''}`}
                onPointerDown={e => {
                  e.preventDefault()
                  triggerLane(lane.id)
                }}
              >
                <span>{lane.name}</span>
                <small>{lane.hint}</small>
              </button>
            ))}
          </div>
        </>
      ) : (
        <div className="th-result">
          <div className="th-rank">{rank.grade}</div>
          <h2>{rank.title}</h2>
          <div className="th-result-grid">
            <div className="th-result-cell">
              <small>Tổng điểm</small>
              <strong>{stats.score}</strong>
            </div>
            <div className="th-result-cell">
              <small>Chính xác</small>
              <strong>{accuracy}%</strong>
            </div>
            <div className="th-result-cell">
              <small>Combo cao</small>
              <strong>{stats.maxCombo}x</strong>
            </div>
            <div className="th-result-cell">
              <small>Chuẩn / Tốt / Hụt</small>
              <strong>{stats.perfect}/{stats.good}/{stats.miss}</strong>
            </div>
          </div>
          <div className="th-result-actions">
            <button type="button" className="primary" onClick={startGame}>
              Đánh lại bài này
            </button>
            <button type="button" className="th-btn" onClick={() => setPhase('start')}>
              Chọn bài khác
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
