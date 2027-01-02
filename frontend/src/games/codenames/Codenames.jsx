import {startCode} from '../../rooms'
const Competition = React.lazy(()=>import('../../Competition'))
import React, { useEffect, useMemo, useRef, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import BackToLibrary from '../../BackToLibrary'
import useSounds from '../memory/useSounds'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import { finishGame } from '../../results'
import {
  RED,
  BLUE,
  NEUTRAL,
  BLACK,
  TEAM_LABEL,
  freshBoard,
  giveClue,
  pickCard,
  endTurn,
  botGiveClue,
  botPickCard,
  remainingCounts,
  suggestTagsForBoard,
} from './rules.mjs'
import './codenames.css'

const MODE_OPTIONS = [
  ['guesser', 'Làm Điệp viên', 'Bot ra gợi ý, bạn tìm thẻ Đỏ'],
  ['spymaster', 'Làm Đội trưởng', 'Bạn ra gợi ý, Bot đồng đội đoán'],
  ['pass', 'Chuyền máy 2 đội', 'Đội Đỏ vs Đội Xanh cùng một máy'],
]

const MODE_SHORT = {
  guesser: 'Điệp viên',
  spymaster: 'Đội trưởng',
  pass: 'Chuyền máy',
}

const ROLE_ICON = {
  [RED]: '●',
  [BLUE]: '◆',
  [NEUTRAL]: '○',
  [BLACK]: '☠',
}

function statsKey(player) {
  return JSON.stringify(['codenames:stats', player?.type || 'guest', player?.name || 'anon'])
}

function loadStats(player) {
  try {
    const raw = read(statsKey(player))
    if (!raw) return { wins: 0, played: 0 }
    const parsed = JSON.parse(raw)
    return {
      wins: Number(parsed?.wins) || 0,
      played: Number(parsed?.played) || 0,
    }
  } catch {
    return { wins: 0, played: 0 }
  }
}

export default function Codenames({ player }) {
  const [online,setOnline]=useState(()=>Boolean(startCode('codenames')))
  const [mode, setMode] = useState(() => {
    const saved = read('codenames:mode')
    return saved && MODE_SHORT[saved] ? saved : 'guesser'
  })
  const [state, setState] = useState(null)
  const [clueInput, setClueInput] = useState('')
  const [clueCount, setClueCount] = useState(2)
  const [clueTag, setClueTag] = useState(null)
  const [revealKey, setRevealKey] = useState(false) // Chế độ chuyền máy: nút che/hiện bảng màu
  const [stats, setStats] = useState(() => loadStats(player))

  const sound = useSounds('codenames')
  const reportedRef = useRef(false)
  const inputRef = useRef(null)

  useEffect(() => {
    setStats(loadStats(player))
  }, [player?.type, player?.name])

  function changeMode(nextMode) {
    setMode(nextMode)
    save('codenames:mode', nextMode)
  }

  function startGame(selectedMode = mode) {
    sound.stop()
    if (sound.enabled) sound.prepare()
    reportedRef.current = false
    setClueInput('')
    setClueCount(2)
    setClueTag(null)
    setRevealKey(false)
    setState(freshBoard(Math.random, selectedMode))
    sound.play('flip')
  }

  async function backToStart() {
    if (state && state.phase !== 'over' && state.log.length > 0) {
      const ok = await askUser('Ván Mật danh đang diễn ra. Bạn muốn đổi chế độ chơi?', 'Đổi chế độ', 'Ở lại')
      if (!ok) return
    }
    sound.stop()
    setState(null)
    setRevealKey(false)
  }

  async function confirmRestart() {
    if (state && state.phase !== 'over' && state.log.length > 0) {
      const ok = await askUser('Bắt đầu ván mới với bộ từ khác?', 'Ván mới', 'Hủy')
      if (!ok) return
    }
    startGame(state?.mode || mode)
  }

  // Ghi nhận thống kê thắng và gửi finishGame đúng 1 lần khi kết thúc ván
  useEffect(() => {
    if (!state || state.phase !== 'over' || reportedRef.current) return
    reportedRef.current = true

    const humanWon = state.mode === 'pass' ? true : state.winner === RED
    if (humanWon) sound.play('win', 0.1)
    else sound.play('miss')

    if (state.mode !== 'pass') {
      setStats(prev => {
        const next = {
          wins: prev.wins + (humanWon ? 1 : 0),
          played: prev.played + 1,
        }
        save(statsKey(player), JSON.stringify(next))
        return next
      })
      finishGame('codenames', humanWon ? 'win' : 'loss')
    } else {
      finishGame('codenames', 'win')
    }
  }, [state?.phase, state?.winner, state?.mode, player])

  // Tự động điều khiển Bot (Đội trưởng hoặc Điệp viên tùy chế độ)
  useEffect(() => {
    if (!state || state.phase === 'over') return

    const isBotClue =
      state.phase === 'clue' &&
      ((state.mode === 'guesser' && (state.turn === RED || state.turn === BLUE)) ||
        (state.mode === 'spymaster' && state.turn === BLUE))

    const isBotGuess =
      state.phase === 'guess' &&
      ((state.mode === 'guesser' && state.turn === BLUE) ||
        (state.mode === 'spymaster' && (state.turn === RED || state.turn === BLUE)))

    if (!isBotClue && !isBotGuess) return

    const delay = isBotClue ? 750 : 900
    const timer = setTimeout(() => {
      if (isBotClue) {
        const botClue = botGiveClue(state)
        sound.play('flip')
        setState(prev => (prev ? giveClue(prev, botClue.word, botClue.count, botClue.tag) : prev))
      } else {
        const move = botPickCard(state)
        if (move.action === 'end') {
          sound.play('flip')
          setState(prev => (prev ? endTurn(prev) : prev))
        } else {
          const picked = state.cards[move.index]
          if (picked) {
            if (picked.role === state.turn) sound.play('match')
            else sound.play('miss')
          }
          setState(prev => (prev ? pickCard(prev, move.index) : prev))
        }
      }
    }, delay)

    return () => clearTimeout(timer)
  }, [state])

  // Gợi ý nhanh các chủ đề hợp lệ cho Đội trưởng người chơi
  const quickSuggestions = useMemo(() => {
    if (!state || state.phase !== 'clue') return []
    const isHumanSpymaster =
      (state.mode === 'spymaster' && state.turn === RED) ||
      (state.mode === 'pass' && revealKey)
    if (!isHumanSpymaster) return []
    return suggestTagsForBoard(state, state.turn)
      .filter(item => item.black === 0 && !item.used)
      .slice(0, 5)
  }, [state, revealKey])

  if(online)return <Competition game='codenames' back={()=>setOnline(false)}/>
  if (!state) {
    return (
      <StartScreen path="mat-danh" start={() => startGame(mode)}>
        <button className='primary' onClick={()=>setOnline(true)}>🌐 Chơi online</button>
        <Choices
          title="Chế độ chơi"
          value={mode}
          onChange={changeMode}
          options={MODE_OPTIONS}
          columns={1}
        />
        {stats.played > 0 && (
          <p className="cn-stats-note">
            Thành tích của bạn: Thắng {stats.wins}/{stats.played} ván
          </p>
        )}
      </StartScreen>
    )
  }

  const counts = remainingCounts(state)
  const isOver = state.phase === 'over'
  const isHumanClueTurn =
    !isOver &&
    state.phase === 'clue' &&
    ((state.mode === 'spymaster' && state.turn === RED) || state.mode === 'pass')

  const isHumanGuessTurn =
    !isOver &&
    state.phase === 'guess' &&
    ((state.mode === 'guesser' && state.turn === RED) || state.mode === 'pass')

  // Hiển thị bảng màu bí mật khi: hết ván, chế độ Đội trưởng, hoặc chế độ Chuyền máy đang mở khóa riêng tư
  const showColorKey =
    isOver ||
    state.mode === 'spymaster' ||
    (state.mode === 'pass' && revealKey)

  function handleSubmitClue(e) {
    e.preventDefault()
    if (!isHumanClueTurn) return
    const next = giveClue(state, clueInput, clueCount, clueTag)
    setState(next)
    if (!next.error) {
      sound.play('flip')
      setClueInput('')
      setClueCount(2)
      setClueTag(null)
      if (state.mode === 'pass') {
        setRevealKey(false) // Tự động ẩn bảng màu khi chuyển sang lượt đoán!
      }
    } else {
      sound.play('miss')
      inputRef.current?.focus()
    }
  }

  function handlePick(index) {
    if (!isHumanGuessTurn) return
    if (state.mode === 'pass' && revealKey) return // Tránh bấm nhầm khi đang hiện bảng màu
    const card = state.cards[index]
    if (!card || card.revealed) return

    if (card.role === state.turn) sound.play('match')
    else sound.play('miss')

    setState(prev => (prev ? pickCard(prev, index) : prev))
  }

  function handleEndTurn() {
    if (!isHumanGuessTurn) return
    sound.play('flip')
    setState(prev => (prev ? endTurn(prev) : prev))
  }

  function applySuggestion(item) {
    setClueInput(item.word)
    setClueCount(Math.max(1, Math.min(item.own, 6)))
    setClueTag(item.tag)
  }

  const winnerTitle = (() => {
    if (!isOver) return ''
    if (state.mode === 'pass') {
      return `${TEAM_LABEL[state.winner]} chiến thắng!`
    }
    return state.winner === RED ? 'Bạn đã chiến thắng!' : 'Đội Xanh chiến thắng!'
  })()

  const winnerReason = (() => {
    if (!isOver) return ''
    if (state.winReason === 'assassin') {
      const loser = state.winner === RED ? TEAM_LABEL[BLUE] : TEAM_LABEL[RED]
      return `${loser} đã lật trúng thẻ Đen (Sát thủ) nên thua ngay lập tức.`
    }
    return `${TEAM_LABEL[state.winner]} đã giải mã toàn bộ mật danh của đội mình.`
  })()

  return (
    <main className="cn-page">
      <ModeButton onClick={backToStart}>Đổi chế độ · {MODE_SHORT[state.mode]}</ModeButton>

      {/* Thanh HUD điểm số & điều khiển */}
      <section className="cn-hud" aria-label="Bảng điểm Mật danh">
        <div className="cn-scores">
          <div className={`cn-pill cn-pill-red${!isOver && state.turn === RED ? ' is-active' : ''}`}>
            <span className="cn-pill-dot" aria-hidden="true" />
            <span>Đỏ</span>
            <span className="cn-pill-count">{counts[RED]}</span>
          </div>
          <div className={`cn-pill cn-pill-blue${!isOver && state.turn === BLUE ? ' is-active' : ''}`}>
            <span className="cn-pill-dot" aria-hidden="true" />
            <span>Xanh</span>
            <span className="cn-pill-count">{counts[BLUE]}</span>
          </div>
          {state.mode !== 'pass' && stats.played > 0 && (
            <span className="cn-clue-meta">🏆 {stats.wins}</span>
          )}
        </div>

        <div className="cn-actions">
          <button type="button" className="cn-btn" onClick={confirmRestart}>
            ↻ Ván mới
          </button>
          <SoundButton sound={sound} />
        </div>
      </section>

      {/* Khung kết quả khi kết thúc ván */}
      {isOver && (
        <section className="cn-result" role="status" aria-live="polite">
          <h2>{state.winner === RED || state.mode === 'pass' ? '🏆 ' : '🕵️ '}{winnerTitle}</h2>
          <p>{winnerReason}</p>
          <div className="cn-result-actions">
            <button type="button" className="cn-btn cn-btn-primary" onClick={() => startGame(state.mode)}>
              ↻ Chơi ván mới
            </button>
            <button type="button" className="cn-btn" onClick={backToStart}>
              ⚙ Đổi chế độ
            </button>
            <BackToLibrary />
          </div>
        </section>
      )}

      {/* Bảng gợi ý & thao tác lượt hiện tại */}
      {!isOver && (
        <section className={`cn-banner ${state.turn === RED ? 'is-red' : 'is-blue'}`} aria-live="polite">
          <div className="cn-banner-top">
            <div className="cn-turn-label">
              <span>{state.turn === RED ? '🔴' : '🔵'}</span>
              <span>
                Lượt {TEAM_LABEL[state.turn]}
                {state.log.length === 0
                  ? ' — Đi trước, cần mở 9 thẻ'
                  : state.phase === 'clue' ? ' — Ra gợi ý' : ' — Đoán thẻ'}
              </span>
            </div>

            {isHumanGuessTurn && (
              <button type="button" className="cn-btn cn-btn-accent" onClick={handleEndTurn}>
                Kết thúc lượt
              </button>
            )}
          </div>

          {/* Thanh riêng tư trong chế độ Chuyền máy 2 đội */}
          {state.mode === 'pass' && (
            <div className="cn-privacy-bar">
              <span>
                {revealKey
                  ? '🔓 Đang hiện bảng màu bí mật (chỉ dành cho Đội trưởng)'
                  : '🔒 Bảng màu đang ẩn (màn hình dành cho Điệp viên đoán)'}
              </span>
              <button
                type="button"
                className="cn-btn"
                onClick={() => setRevealKey(v => !v)}
              >
                {revealKey ? '🙈 Che bảng màu' : '👁 Hiện bảng màu'}
              </button>
            </div>
          )}

          {/* Hiển thị gợi ý hiện tại khi đang ở pha đoán */}
          {state.phase === 'guess' && state.clue && (
            <div className="cn-clue-display">
              <span className="cn-clue-meta">Gợi ý:</span>
              <span className="cn-clue-word">{state.clue.word}</span>
              <span className="cn-clue-num">{state.clue.count}</span>
              <span className="cn-clue-meta">
                (Còn tối đa {state.clue.guessesLeft} lần chọn)
              </span>
            </div>
          )}

          {/* Form nhập gợi ý khi người chơi làm Đội trưởng */}
          {isHumanClueTurn && (
            <>
              <form className="cn-clue-form" onSubmit={handleSubmitClue}>
                <input
                  ref={inputRef}
                  type="text"
                  className="cn-clue-input"
                  maxLength={32}
                  placeholder="Nhập từ gợi ý (vd: Đại dương, Nhà bếp…)"
                  aria-label="Từ gợi ý"
                  value={clueInput}
                  onChange={e => {
                    setClueInput(e.target.value)
                    setClueTag(null)
                  }}
                />
                <select
                  className="cn-count-select"
                  aria-label="Số thẻ liên quan"
                  value={clueCount}
                  onChange={e => setClueCount(Number(e.target.value))}
                >
                  {[1, 2, 3, 4, 5, 6].map(n => (
                    <option key={n} value={n}>
                      {n} thẻ
                    </option>
                  ))}
                </select>
                <button type="submit" className="cn-btn cn-btn-primary">
                  Gửi gợi ý
                </button>
              </form>

              {quickSuggestions.length > 0 && (
                <div className="cn-suggest-row">
                  <span className="cn-suggest-label">Chọn nhanh:</span>
                  {quickSuggestions.map(item => (
                    <button
                      type="button"
                      key={item.tag}
                      className="cn-chip"
                      onClick={() => applySuggestion(item)}
                    >
                      {item.word} ({item.own})
                    </button>
                  ))}
                </div>
              )}

              {state.error && <p className="cn-error">{state.error}</p>}
            </>
          )}

          {/* Thông báo Bot đang suy nghĩ */}
          {!isHumanClueTurn && !isHumanGuessTurn && (
            <div className="cn-thinking">
              {state.phase === 'clue'
                ? `🤖 Đội trưởng ${TEAM_LABEL[state.turn]} đang nghĩ gợi ý…`
                : `🤖 Điệp viên ${TEAM_LABEL[state.turn]} đang phân tích bàn thẻ…`}
            </div>
          )}
        </section>
      )}

      {/* Bàn thẻ 5×5 */}
      <section className="cn-grid" aria-label="Bàn thẻ Mật danh 5×5">
        {state.cards.map(card => {
          const revealed = card.revealed
          const classes = ['cn-card']
          if (revealed) {
            classes.push('is-revealed', `is-role-${card.role}`)
          } else if (showColorKey) {
            classes.push(`is-key-${card.role}`)
          }
          if (state.lastPick && state.lastPick.index === card.id) {
            classes.push('is-last-pick')
          }

          const clickable =
            isHumanGuessTurn &&
            !revealed &&
            !(state.mode === 'pass' && revealKey)

          return (
            <button
              key={card.id}
              type="button"
              className={classes.join(' ')}
              disabled={!clickable}
              onClick={() => handlePick(card.id)}
              aria-label={
                revealed
                  ? `${card.word} — đã lật (${TEAM_LABEL[card.role]})`
                  : showColorKey
                  ? `${card.word} — ${TEAM_LABEL[card.role]}`
                  : card.word
              }
            >
              {(revealed || showColorKey) && (
                <span className="cn-card-badge" aria-hidden="true">
                  {ROLE_ICON[card.role]}
                </span>
              )}
              <span className="cn-card-word">{card.word}</span>
            </button>
          )
        })}
      </section>

      {/* Nhật ký gợi ý & nước đi */}
      {state.log.length > 0 && (
        <section className="cn-log" aria-label="Nhật ký ván đấu">
          <div className="cn-log-head">
            <span>Nhật ký mật mã</span>
            <span>{state.log.filter(e => e.type === 'clue').length} gợi ý</span>
          </div>
          <ul className="cn-log-list">
            {[...state.log].reverse().slice(0, 12).map((entry, idx) => (
              <li key={idx} className="cn-log-item">
                <span className={`cn-log-team ${entry.team}`}>
                  {entry.team === RED ? 'Đỏ' : 'Xanh'}
                </span>
                {entry.type === 'clue' && (
                  <span>
                    Gợi ý: <b>{entry.word}</b> ({entry.count})
                  </span>
                )}
                {entry.type === 'pick' && (
                  <span>
                    Lật <b>{entry.word}</b> → {TEAM_LABEL[entry.role]}
                  </span>
                )}
                {entry.type === 'pass' && <span>Kết thúc lượt</span>}
              </li>
            ))}
          </ul>
        </section>
      )}
    </main>
  )
}
