import React, { useEffect, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import useSounds from '../memory/useSounds'
import {
  MODES,
  PIGMENTS,
  PASS_THRESHOLD,
  createSession,
  mixDrops,
  colorSimilarity,
  advanceRound,
  rgbToHex,
} from './rules.mjs'
import './colorlab.css'

const PATH = 'phong-pha-mau'

function bestKey(player, mode) {
  return `colorlab:best:${player?.type || 'guest'}:${player?.name || 'anon'}:${mode}`
}

function Beaker({ color, fillRatio, label }) {
  const level = Math.max(0.12, Math.min(0.82, fillRatio))
  const topY = 98 - level * 74
  return (
    <svg viewBox="0 0 120 120" aria-label={label}>
      <path d="M24 18 L30 100 Q60 110 90 100 L96 18 Z" fill="var(--surface)" stroke="var(--border)" strokeWidth="3.5" />
      <path d={`M30 ${topY} L31 99 Q60 108 89 99 L90 ${topY} Z`} fill={color} />
      <ellipse cx="60" cy={topY} rx="30" ry="6" fill={color} stroke="rgba(255,255,255,0.45)" strokeWidth="1.5" />
      <ellipse cx="60" cy="18" rx="36" ry="7" fill="none" stroke="var(--border)" strokeWidth="3.5" />
      <path d="M36 42 H44 M37 60 H45 M38 78 H46" stroke="var(--border)" strokeWidth="2" opacity="0.45" />
    </svg>
  )
}

export default function ColorLab({ player }) {
  const [mode, setMode] = useState('classic')
  const [started, setStarted] = useState(false)
  const [session, setSession] = useState(() => createSession('classic', 1))
  const [drops, setDrops] = useState([])
  const [note, setNote] = useState('')
  const [best, setBest] = useState(() => read(bestKey(player, 'classic'), 0))
  const sound = useSounds('colorlab')

  useEffect(() => {
    setBest(read(bestKey(player, mode), 0))
  }, [player, mode])

  function startNew(selectedMode = mode) {
    sound.prepare()
    const fresh = createSession(selectedMode, Math.floor(Math.random() * 10000) + 1)
    setSession(fresh)
    setDrops([])
    setNote('')
    setStarted(true)
  }

  async function backToMenu() {
    if (session.status === 'playing' && (session.solved > 0 || drops.length > 0)) {
      if (!(await askUser('Bỏ buổi pha màu đang chơi và quay lại chọn chế độ?'))) return
    }
    setStarted(false)
  }

  if (!started) {
    return (
      <StartScreen path={PATH} start={() => startNew(mode)}>
        <Choices
          title="Chế độ chơi"
          value={mode}
          onChange={setMode}
          options={Object.values(MODES).map((m) => [m.id, m.name, m.note])}
        />
      </StartScreen>
    )
  }

  const currentRgb = mixDrops(drops)
  const currentHex = rgbToHex(currentRgb)
  const targetHex = rgbToHex(session.targetRgb)
  const matchPct = drops.length ? colorSimilarity(session.targetRgb, currentRgb) : 0
  const canPass = matchPct >= PASS_THRESHOLD
  const modeLabel = MODES[session.mode]?.name || 'Cổ điển'

  function addDrop(id) {
    if (session.status !== 'playing' || drops.length >= 16) return
    sound.play('flip')
    setDrops((prev) => [...prev, id])
    setNote('')
  }

  function handlePourOut() {
    sound.play('miss')
    setDrops([])
    setNote('Đã đổ cốc cũ, hãy pha lại từ đầu!')
  }

  function handleSubmit() {
    if (!canPass) return
    const res = advanceRound(session, matchPct, drops.length)
    setSession(res.state)
    setDrops([])
    setNote(`Đạt ${matchPct}% · +${res.gain} điểm!`)
    sound.play(res.state.status === 'won' ? 'win' : 'match')
    if (res.state.score > read(bestKey(player, res.state.mode), 0)) {
      save(bestKey(player, res.state.mode), res.state.score)
      setBest(res.state.score)
    }
  }

  return (
    <main className="clb-wrap">
      <ModeButton onClick={backToMenu}>⚙ Đổi chế độ · {modeLabel}</ModeButton>

      <div className="clb-hud">
        <div className="clb-stat">
          <small>Câu</small>
          <b>
            {session.round}
            {session.mode === 'classic' ? `/${session.totalRounds}` : ''}
          </b>
        </div>
        <div className="clb-stat">
          <small>Điểm · Kỷ lục</small>
          <b>
            {session.score} · {best}
          </b>
        </div>
        <div className="clb-stat">
          <small>Số giọt</small>
          <b>{drops.length}/16</b>
        </div>
        <SoundButton sound={sound} />
      </div>

      {session.status === 'won' ? (
        <section className="clb-done" role="status">
          <h2>Hoàn thành 10 câu pha màu!</h2>
          <p>
            Tổng điểm của bạn: <b>{session.score}</b> (Kỷ lục: <b>{best}</b>)
          </p>
          <button type="button" className="primary" onClick={() => startNew(session.mode)}>
            Chơi lại
          </button>
        </section>
      ) : (
        <>
          <section className="clb-lab">
            <div className="clb-beakers">
              <div className="clb-beaker-card">
                <h2>Màu mục tiêu</h2>
                <Beaker color={targetHex} fillRatio={0.68} label="Cốc màu mục tiêu" />
                <small>{targetHex.toUpperCase()}</small>
              </div>
              <div className="clb-beaker-card">
                <h2>Cốc của bạn</h2>
                <Beaker color={currentHex} fillRatio={drops.length ? 0.22 + drops.length * 0.05 : 0.12} label="Cốc màu đang pha" />
                <small>{drops.length ? currentHex.toUpperCase() : 'Chưa nhỏ màu'}</small>
              </div>
            </div>

            <div className="clb-match">
              <div className="clb-match-head">
                <span>Độ khớp màu (cần ≥ {PASS_THRESHOLD}%)</span>
                <span>{matchPct}%</span>
              </div>
              <div className="clb-bar" aria-label="Thanh độ khớp màu">
                <div
                  className="clb-bar-fill"
                  style={{
                    width: `${matchPct}%`,
                    background: canPass ? 'var(--success)' : matchPct >= 70 ? 'var(--warning)' : 'var(--brand)',
                  }}
                />
              </div>
            </div>

            <div className="clb-drops-row" aria-live="polite">
              <span>Đã nhỏ:</span>
              {drops.length === 0 ? (
                <span>{note || 'Chọn màu bên dưới để nhỏ từng giọt.'}</span>
              ) : (
                drops.map((d, i) => {
                  const p = PIGMENTS.find((x) => x.id === d)
                  return <span key={i} className="clb-dot" style={{ background: p?.hex }} title={p?.name} />
                })
              )}
            </div>
          </section>

          <div className="clb-pigments">
            {PIGMENTS.map((p) => (
              <button
                key={p.id}
                type="button"
                className="clb-pigment"
                disabled={drops.length >= 16}
                onClick={() => addDrop(p.id)}
              >
                <span className="clb-swatch" style={{ background: p.hex }} aria-hidden="true" />
                <span>{p.name}</span>
              </button>
            ))}
          </div>

          <div className="clb-actions">
            <button type="button" className="clb-reset" disabled={drops.length === 0} onClick={handlePourOut}>
              Đổ đi pha lại
            </button>
            <button type="button" className="primary" disabled={!canPass} onClick={handleSubmit}>
              {canPass ? `Qua câu (${matchPct}%) ✓` : `Cần ≥ ${PASS_THRESHOLD}%`}
            </button>
          </div>
        </>
      )}
    </main>
  )
}
