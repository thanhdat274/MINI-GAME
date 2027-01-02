import React, { useEffect, useRef, useState } from 'react'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import StartScreen, { Choices } from '../../StartScreen'
import { askUser } from '../../ask'
import { finishGame } from '../../results'
import { read, save } from '../../storage'
import useSounds from '../memory/useSounds'
import {
  COLORS,
  DIFFICULTIES,
  LEVELS_PER_DIFFICULTY,
  addExtraTube,
  canPour,
  solutionSteps,
  freshLevel,
  getDifficulty,
  hasValidMove,
  isTubeComplete,
  pourTube,
  restartLevel,
  undoMove,
} from './rules.mjs'
import './watersort.css'

// Mỗi mức giữ danh sách màn đã qua: { số màn: ít bước nhất }, 0 là đã qua nhưng chưa có kỷ lục.
function readProgress(raw) {
  const base = { de: {}, vua: {}, kho: {} }
  try {
    const parsed = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return base
    for (const d of DIFFICULTIES) {
      const saved = parsed[d.id]
      // Bản cũ chỉ lưu màn cao nhất.
      if (Number.isInteger(saved)) for (let n = 1; n <= saved; n++) base[d.id][n] = 0
      else if (saved && typeof saved === 'object') base[d.id] = saved
    }
  } catch {
    // ignore corrupted storage
  }
  return base
}

const countCleared = levels => Object.keys(levels).length
const firstOpen = levels => {
  for (let n = 1; n <= LEVELS_PER_DIFFICULTY; n++) if (!(n in levels)) return n
  return 1
}

function splitRows(tubes) {
  if (tubes.length <= 5) return [tubes.map((t, i) => ({ tube: t, index: i }))]
  const firstCount = Math.ceil(tubes.length / 2)
  return [
    tubes.slice(0, firstCount).map((t, i) => ({ tube: t, index: i })),
    tubes.slice(firstCount).map((t, i) => ({ tube: t, index: firstCount + i })),
  ]
}

function describeTube(tube, index, selected, complete) {
  if (tube.length === 0) return `Ống ${index + 1}, đang trống`
  const names = tube.map(c => COLORS[c]?.name || `Màu ${c + 1}`).join(', ')
  const status = complete ? ', đã hoàn thành' : selected ? ', đang chọn' : ''
  return `Ống ${index + 1}, từ dưới lên: ${names}${status}`
}

export default function WaterSort({ player }) {
  const progressKey = JSON.stringify(['watersort', 'cleared', player?.type || 'guest', player?.name || ''])
  const [cleared, setCleared] = useState(() => readProgress(read(progressKey)))
  const [difficulty, setDifficulty] = useState(() => (DIFFICULTIES.some(d => d.id === read('watersort:level')) ? read('watersort:level') : 'de'))
  const [levelNum, setLevelNum] = useState(() => firstOpen(cleared[difficulty]))
  const planRef = useRef(new Map())
  const [hint, setHint] = useState(null) // { from, to } hoặc { none: true }
  const [hints, setHints] = useState(0)
  const [playing, setPlaying] = useState(false)
  const [state, setState] = useState(() => freshLevel(1, 'de'))
  const [selected, setSelected] = useState(null)
  const [shakeIdx, setShakeIdx] = useState(null)
  const [pouredIdx, setPouredIdx] = useState(null)
  const [showSymbols, setShowSymbols] = useState(false)
  const sound = useSounds('watersort')
  const animTimer = useRef(null)

  useEffect(() => () => clearTimeout(animTimer.current), [])

  const diffInfo = getDifficulty(playing ? state.difficulty : difficulty)
  const bestMoves = cleared[diffInfo.id][state.levelNum]
  const inProgress = !state.won && (state.moves > 0 || state.extraTubeUsed)

  function triggerPulse(setter, idx, ms = 320) {
    clearTimeout(animTimer.current)
    setter(idx)
    animTimer.current = setTimeout(() => setter(null), ms)
  }

  function startLevel(num, diff = difficulty) {
    const next = freshLevel(num, diff)
    setDifficulty(next.difficulty)
    save('watersort:level', next.difficulty)
    setLevelNum(next.levelNum)
    setHint(null)
    setHints(0)
    setState(next)
    setSelected(null)
    setShakeIdx(null)
    setPouredIdx(null)
    setPlaying(true)
  }

  function handleDifficultyChange(nextDiff) {
    setDifficulty(nextDiff)
    setLevelNum(firstOpen(cleared[nextDiff]))
  }

  function handleTubeClick(idx) {
    if (state.won) return
    setHint(null)
    const tube = state.tubes[idx]

    if (selected === null) {
      if (tube.length === 0) return
      setSelected(idx)
      sound.play('flip')
      return
    }

    if (selected === idx) {
      setSelected(null)
      return
    }

    if (canPour(state.tubes, selected, idx)) {
      const next = pourTube(state, selected, idx)
      setState(next)
      setSelected(null)
      triggerPulse(setPouredIdx, idx, 300)

      if (next.won) {
        sound.play('win')
        finishGame('watersort', 1)
        // Có dùng gợi ý hoặc ống phụ thì vẫn tính qua màn nhưng không ghi kỷ lục số bước.
        const clean = !hints && !next.extraTubeUsed
        const old = cleared[next.difficulty][next.levelNum] || 0
        const best = clean && (!old || next.moves < old) ? next.moves : old
        const updated = { ...cleared, [next.difficulty]: { ...cleared[next.difficulty], [next.levelNum]: best } }
        save(progressKey, JSON.stringify(updated))
        setCleared(updated)
      } else if (isTubeComplete(next.tubes[idx])) {
        sound.play('match')
      } else {
        sound.play('flip')
      }
      return
    }

    // Invalid target: shake feedback and deselect
    sound.play('miss')
    triggerPulse(setShakeIdx, idx, 320)
    setSelected(null)
  }

  function handleUndo() {
    if (!state.history.length || state.won) return
    setState(s => undoMove(s))
    setSelected(null)
    setHint(null)
    sound.play('flip')
  }

  function handleExtraTube() {
    if (state.extraTubeUsed || state.won) return
    setState(s => addExtraTube(s))
    setSelected(null)
    setHint(null)
    sound.play('match')
  }

  function handleHint() {
    if (state.won) return
    // Nhớ cả lời giải, nếu không mỗi lần bấm lại ra một hướng khác và có thể đi vòng.
    const key = JSON.stringify(state.tubes)
    if (!planRef.current.has(key)) planRef.current = solutionSteps(state.tubes)
    const step = planRef.current.get(key)
    setHints(n => n + 1)
    if (!step) {
      setHint({ none: true })
      setSelected(null)
      sound.play('miss')
      return
    }
    setHint({ from: step[0], to: step[1] })
    setSelected(step[0])
    sound.play('match')
  }

  async function changeLevel(num) {
    if (inProgress && !await askUser('Bỏ màn đang chơi để chuyển màn khác?')) return
    startLevel(num, state.difficulty)
  }

  async function handleRestart() {
    if (inProgress) {
      const ok = await askUser('Làm lại màn này từ đầu?')
      if (!ok) return
    }
    setState(s => restartLevel(s))
    setSelected(null)
    setHint(null)
    setHints(0)
    setShakeIdx(null)
    setPouredIdx(null)
  }

  async function handleLeave() {
    if (inProgress) {
      const ok = await askUser('Rời màn đang chơi để chọn lại độ khó hoặc màn khác?')
      if (!ok) return
    }
    setPlaying(false)
    setSelected(null)
    window.scrollTo(0, 0)
  }

  function handleNextLevel() {
    if (state.levelNum < LEVELS_PER_DIFFICULTY) {
      startLevel(state.levelNum + 1, state.difficulty)
      return
    }
    const diffIdx = DIFFICULTIES.findIndex(d => d.id === state.difficulty)
    if (diffIdx >= 0 && diffIdx < DIFFICULTIES.length - 1) {
      startLevel(1, DIFFICULTIES[diffIdx + 1].id)
    } else {
      startLevel(state.levelNum + 1, state.difficulty)
    }
  }

  function handlePrevLevel() {
    if (state.levelNum > 1) changeLevel(state.levelNum - 1)
  }

  // Keyboard shortcuts
  useEffect(() => {
    if (!playing) return
    const onKeyDown = e => {
      if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return
      if (e.code === 'Escape') {
        setSelected(null)
      } else if ((e.code === 'KeyZ' || e.code === 'Backspace') && !state.won) {
        e.preventDefault()
        handleUndo()
      } else if (e.code === 'KeyR' && !e.repeat) {
        e.preventDefault()
        handleRestart()
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [playing, state, hints, cleared])

  if (!playing) {
    const levelOptions = Array.from({ length: LEVELS_PER_DIFFICULTY }, (_, i) => {
      const num = i + 1
      return [num, num in cleared[difficulty] ? `${num} ✓` : String(num)]
    })

    return (
      <StartScreen path="rot-nuoc-phan-mau" start={() => startLevel(levelNum, difficulty)}>
        <Choices
          title="Độ khó"
          value={difficulty}
          onChange={handleDifficultyChange}
          options={DIFFICULTIES.map(d => [d.id, d.name, d.note])}
        />
        <Choices
          title={`Chọn màn · đã qua ${countCleared(cleared[difficulty])}/${LEVELS_PER_DIFFICULTY}`}
          value={levelNum}
          columns={5}
          onChange={setLevelNum}
          options={levelOptions}
        />
        <p className="entry-note">
          Rót nước giữa các ống sao cho mỗi ống chỉ còn 1 màu đồng nhất. Mỗi màn có 1 ống phụ dự phòng.
        </p>
      </StartScreen>
    )
  }

  const rows = splitRows(state.tubes)
  const maxCols = Math.max(...rows.map(r => r.length))
  const completedCount = state.tubes.filter(isTubeComplete).length
  const stuck = !state.won && !hasValidMove(state.tubes)
  const hasNextInDiff = state.levelNum < LEVELS_PER_DIFFICULTY
  const nextDiffIdx = DIFFICULTIES.findIndex(d => d.id === state.difficulty) + 1
  const nextDiff = DIFFICULTIES[nextDiffIdx]

  const statusText = state.won
    ? 'Tuyệt vời! Bạn đã phân tách hết các màu!'
    : stuck
      ? 'Hết nước đi hợp lệ! Bấm Đi lại hoặc +1 Ống phụ để gỡ.'
      : hint?.none
        ? 'Thế này khó gỡ rồi. Hãy Đi lại vài bước hoặc thêm Ống phụ.'
      : hint
        ? `Gợi ý: rót Ống ${hint.from + 1} sang Ống ${hint.to + 1}.`
      : selected !== null
        ? `Đang chọn Ống ${selected + 1}. Chạm ống cùng màu hoặc ống trống để rót.`
        : 'Chạm một ống để nhấc lên, sau đó chạm ống muốn rót vào.'

  return (
    <main className="ws-game">
      <section className="ws-side">
        <h1>Rót nước phân màu</h1>
        <div className="ws-nav">
          <button
            type="button"
            disabled={state.levelNum <= 1}
            aria-label="Màn trước"
            onClick={handlePrevLevel}
          >
            ◀
          </button>
          <ModeButton onClick={handleLeave}>
            {`⚙ Đổi chế độ · ${diffInfo.name} · Màn ${state.levelNum}`}
          </ModeButton>
          <button
            type="button"
            disabled={!hasNextInDiff}
            aria-label="Màn sau"
            onClick={() => changeLevel(state.levelNum + 1)}
          >
            ▶
          </button>
        </div>

        <div className="ws-stats">
          <div>
            Màn<b>{state.levelNum}</b>
          </div>
          <div>
            Bước<b>{state.moves}</b>
          </div>
          <div>
            Xong<b>{completedCount}/{state.colors}</b>
          </div>
          <div>
            Kỷ lục<b>{bestMoves || '–'}</b>
          </div>
        </div>

        <p className={'ws-note' + (stuck ? ' ws-warn' : '')} role="status">
          {statusText}
        </p>

        <div className="ws-tools">
          <button
            type="button"
            disabled={!state.history.length || state.won}
            onClick={handleUndo}
            title="Đi lại (Z)"
          >
            ↶ Đi lại
          </button>
          <button
            type="button"
            disabled={state.extraTubeUsed || state.won}
            onClick={handleExtraTube}
            title="Thêm 1 ống trống dự phòng (tối đa 1 lần/màn)"
          >
            +1 Ống phụ
          </button>
          <button type="button" disabled={state.won} onClick={handleHint} title="Chỉ một nước rót tiếp theo">
            💡 Gợi ý
          </button>
          <button
            type="button"
            onClick={handleRestart}
            title="Chơi lại màn này (R)"
          >
            ⟳ Chơi lại
          </button>
          <button
            type="button"
            aria-pressed={showSymbols}
            onClick={() => setShowSymbols(v => !v)}
            title="Bật/tắt ký hiệu hỗ trợ phân biệt màu"
          >
            ◐ Ký hiệu
          </button>
          <SoundButton sound={sound} />
        </div>

        <p className="ws-keys">
          Chạm ống nguồn rồi chạm ống đích để rót · Z đi lại · R chơi lại · Esc bỏ chọn.
        </p>
      </section>

      <section
        className="ws-stage"
        aria-label={`Bàn chơi Rót nước phân màu, ${diffInfo.name}, màn ${state.levelNum}`}
        style={{ '--ws-cols': maxCols }}
      >
        {rows.map((row, rIdx) => (
          <div className="ws-row" key={rIdx}>
            {row.map(({ tube, index }) => {
              const isSelected = selected === index
              const isTarget = selected !== null && selected !== index && canPour(state.tubes, selected, index)
              const complete = isTubeComplete(tube)
              const cls = [
                'ws-tube',
                isSelected && 'is-selected',
                isTarget && (hint?.to == null || hint.to === index) && 'is-target',
                complete && 'is-complete',
                shakeIdx === index && 'is-shake',
                pouredIdx === index && 'is-poured',
              ].filter(Boolean).join(' ')

              return (
                <button
                  key={index}
                  type="button"
                  className={cls}
                  aria-pressed={isSelected}
                  aria-label={describeTube(tube, index, isSelected, complete)}
                  disabled={state.won}
                  onClick={() => handleTubeClick(index)}
                >
                  {complete && <span className="ws-badge" aria-hidden="true">✓</span>}
                  <div className="ws-liquid" aria-hidden="true">
                    {tube.map((colorIdx, layerIdx) => {
                      const info = COLORS[colorIdx] || COLORS[0]
                      const isTop = layerIdx === tube.length - 1
                      return (
                        <div
                          key={layerIdx}
                          className={'ws-layer' + (isTop ? ' is-top' : '')}
                          style={{
                            '--ws-color': info.hex,
                            '--ws-light': info.light,
                            '--ws-dark': info.dark,
                          }}
                        >
                          {showSymbols && <span className="ws-sym">{info.symbol}</span>}
                        </div>
                      )
                    })}
                  </div>
                </button>
              )
            })}
          </div>
        ))}

        {state.won && (
          <div className="ws-win" role="alert">
            <h2>Hoàn thành Màn {state.levelNum}!</h2>
            <p>
              {diffInfo.name} · {state.moves} bước{state.extraTubeUsed ? ' · Đã dùng ống phụ' : ''}{hints ? ` · ${hints} gợi ý` : ''}
            </p>
            <div className="ws-win-actions">
              <button type="button" className="primary" autoFocus onClick={handleNextLevel}>
                {hasNextInDiff
                  ? 'Màn tiếp →'
                  : nextDiff
                    ? `Sang mức ${nextDiff.name} →`
                    : `Màn ${state.levelNum + 1} →`}
              </button>
              <button type="button" onClick={handleRestart}>
                Chơi lại
              </button>
            </div>
          </div>
        )}
      </section>
    </main>
  )
}
