import React, { useEffect, useMemo, useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import ModeButton from '../../ModeButton'
import SoundButton from '../../SoundButton'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import useSounds from '../memory/useSounds'
import {
  SUIT_SYMBOL,
  autoMoveToFoundation,
  canAutoComplete,
  dealGame,
  drawFromStock,
  findHint,
  isRed,
  moveFoundationToTableau,
  moveTableauToFoundation,
  moveTableauToTableau,
  moveWasteToFoundation,
  moveWasteToTableau,
  rankText,
  stepAutoComplete,
} from './rules.mjs'
import './solitaire.css'

const DRAW_OPTIONS = [
  [1, 'Rút 1 lá', 'Dễ hơn'],
  [3, 'Rút 3 lá', 'Chuẩn Klondike'],
]

function formatTime(sec) {
  const m = Math.floor(sec / 60)
  const s = sec % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export default function Solitaire({ player }) {
  const [started, setStarted] = useState(false)
  const [drawCount, setDrawCount] = useState(1)
  const [history, setHistory] = useState(() => [dealGame(1)])
  const [selected, setSelected] = useState(null)
  const [hint, setHint] = useState(null)
  const [seconds, setSeconds] = useState(0)
  const [autoRunning, setAutoRunning] = useState(false)
  const sound = useSounds('solitaire')

  const state = history[history.length - 1]
  const bestKey = `solitaire:best:${player?.type || 'guest'}:${player?.name || 'guest'}:${drawCount}`
  const [bestScore, setBestScore] = useState(() => Number(read(bestKey) || 0))

  useEffect(() => {
    setBestScore(Number(read(bestKey) || 0))
  }, [bestKey])

  useEffect(() => {
    if (!started || state.won) return
    const id = setInterval(() => setSeconds(s => s + 1), 1000)
    return () => clearInterval(id)
  }, [started, state.won])

  useEffect(() => {
    if (!state.won) return
    sound.play('win')
    if (state.score > bestScore) {
      setBestScore(state.score)
      save(bestKey, String(state.score))
    }
  }, [state.won])

  useEffect(() => {
    if (!autoRunning) return
    if (state.won) {
      setAutoRunning(false)
      return
    }
    const id = setTimeout(() => {
      const next = stepAutoComplete(state)
      if (next) {
        sound.play('match')
        setHistory(h => [...h, next])
      } else {
        setAutoRunning(false)
      }
    }, 120)
    return () => clearTimeout(id)
  }, [autoRunning, state])

  const readyAuto = useMemo(() => canAutoComplete(state), [state])

  function startNewGame(count = drawCount) {
    setHistory([dealGame(count)])
    setSelected(null)
    setHint(null)
    setSeconds(0)
    setAutoRunning(false)
    setStarted(true)
  }

  async function handleNewGame() {
    if (state.moves > 0 && !state.won) {
      if (!(await askUser('Bỏ ván đang chơi để chia ván mới?'))) return
    }
    startNewGame(drawCount)
  }

  async function handleChangeMode() {
    if (state.moves > 0 && !state.won) {
      if (!(await askUser('Bỏ ván đang chơi để đổi chế độ?'))) return
    }
    setAutoRunning(false)
    setStarted(false)
  }

  function applyNext(next, soundName = 'flip') {
    if (!next) {
      sound.play('miss')
      return false
    }
    sound.play(soundName)
    setHistory(h => [...h, next])
    setSelected(null)
    setHint(null)
    return true
  }

  function handleStockClick() {
    if (autoRunning) return
    setSelected(null)
    const next = drawFromStock(state)
    applyNext(next, 'flip')
  }

  function handleWasteClick() {
    if (autoRunning || state.waste.length === 0) return
    if (selected?.type === 'waste') {
      setSelected(null)
      return
    }
    setSelected({ type: 'waste' })
    setHint(null)
  }

  function handleWasteDoubleClick() {
    if (autoRunning || state.waste.length === 0) return
    const next = autoMoveToFoundation(state, { type: 'waste' })
    if (next) applyNext(next, 'match')
  }

  function handleFoundationClick(fIndex) {
    if (autoRunning) return
    if (selected) {
      let next = null
      if (selected.type === 'waste') next = moveWasteToFoundation(state, fIndex)
      else if (selected.type === 'tableau') next = moveTableauToFoundation(state, selected.col, fIndex)
      if (next) {
        applyNext(next, 'match')
        return
      }
    }
    if (state.foundations[fIndex].length > 0) {
      setSelected(selected?.type === 'foundation' && selected.index === fIndex ? null : { type: 'foundation', index: fIndex })
    } else {
      setSelected(null)
    }
  }

  function handleTableauClick(colIndex, cardIndex) {
    if (autoRunning) return
    const col = state.tableau[colIndex]
    if (selected) {
      let next = null
      if (selected.type === 'waste') next = moveWasteToTableau(state, colIndex)
      else if (selected.type === 'foundation') next = moveFoundationToTableau(state, selected.index, colIndex)
      else if (selected.type === 'tableau' && selected.col !== colIndex) {
        next = moveTableauToTableau(state, selected.col, selected.index, colIndex)
      }
      if (next) {
        applyNext(next, 'flip')
        return
      }
    }
    if (col.length === 0 || cardIndex == null) {
      setSelected(null)
      return
    }
    const card = col[cardIndex]
    if (!card.faceUp) return
    if (selected?.type === 'tableau' && selected.col === colIndex && selected.index === cardIndex) {
      setSelected(null)
      return
    }
    setSelected({ type: 'tableau', col: colIndex, index: cardIndex })
    setHint(null)
  }

  function handleTableauDoubleClick(colIndex, cardIndex) {
    if (autoRunning) return
    const next = autoMoveToFoundation(state, { type: 'tableau', col: colIndex, index: cardIndex })
    if (next) applyNext(next, 'match')
  }

  function handleUndo() {
    if (history.length <= 1 || autoRunning) return
    setHistory(h => h.slice(0, -1))
    setSelected(null)
    setHint(null)
    sound.play('flip')
  }

  function handleHint() {
    if (autoRunning) return
    const h = findHint(state)
    setHint(h || { label: 'Không còn nước đi gợi ý.' })
  }

  if (!started) {
    return (
      <StartScreen path="xep-bai-solitaire" start={() => startNewGame(drawCount)}>
        <Choices title="Kiểu rút bài" options={DRAW_OPTIONS} value={drawCount} onChange={setDrawCount} />
      </StartScreen>
    )
  }

  const topWaste = state.waste[state.waste.length - 1]

  return (
    <div className="sol-wrap">
      <ModeButton onClick={handleChangeMode}>⚙ Đổi chế độ · Rút {drawCount} lá</ModeButton>

      <div className="sol-hud">
        <div className="sol-stats">
          <span>Điểm: <b>{state.score}</b></span>
          <span>Nước: <b>{state.moves}</b></span>
          <span>Giờ: <b>{formatTime(seconds)}</b></span>
          {bestScore > 0 && <span>Kỷ lục: <b>{bestScore}</b></span>}
        </div>
        <div className="sol-actions">
          <button type="button" onClick={handleUndo} disabled={history.length <= 1 || autoRunning}>↩ Hoàn tác</button>
          <button type="button" onClick={handleHint} disabled={state.won || autoRunning}>💡 Gợi ý</button>
          {readyAuto && !autoRunning && (
            <button type="button" className="primary" onClick={() => setAutoRunning(true)}>✨ Tự hoàn thành</button>
          )}
          <button type="button" onClick={handleNewGame}>Ván mới</button>
          <SoundButton sound={sound} />
        </div>
      </div>

      {hint && <div className="sol-hint-bar" role="status">{hint.label}</div>}

      {state.won && (
        <div className="sol-banner" role="status">
          <h2>🎉 Chúc mừng! Bạn đã xếp xong 52 lá bài!</h2>
          <p>Điểm: <b>{state.score}</b> · {state.moves} nước · {formatTime(seconds)}</p>
          <button type="button" className="primary" onClick={() => startNewGame(drawCount)}>Chơi ván mới</button>
        </div>
      )}

      <div className="sol-table">
        <div className="sol-top-row">
          <button
            type="button"
            className={'sol-slot' + (hint?.from?.type === 'stock' ? ' is-hint' : '')}
            onClick={handleStockClick}
            aria-label={state.stock.length > 0 ? `Rút bài, còn ${state.stock.length} lá` : 'Xoay lại chồng bài rút'}
          >
            {state.stock.length > 0 ? (
              <div className="sol-card is-back" style={{ position: 'absolute', inset: 0 }} />
            ) : (
              '↻'
            )}
          </button>

          <div className="sol-waste-pile">
            {topWaste ? (
              <button
                type="button"
                className={
                  'sol-card' +
                  (isRed(topWaste.suit) ? ' is-red' : '') +
                  (selected?.type === 'waste' ? ' is-selected' : '') +
                  (hint?.from?.type === 'waste' ? ' is-hint' : '')
                }
                onClick={handleWasteClick}
                onDoubleClick={handleWasteDoubleClick}
                aria-label={`Lá bài rút ${rankText(topWaste.rank)} ${SUIT_SYMBOL[topWaste.suit]}`}
              >
                <div className="sol-card-head">
                  <span>{rankText(topWaste.rank)}</span>
                  <span>{SUIT_SYMBOL[topWaste.suit]}</span>
                </div>
                <div className="sol-card-mid">{SUIT_SYMBOL[topWaste.suit]}</div>
              </button>
            ) : (
              <div className="sol-slot" aria-hidden="true" />
            )}
          </div>

          <div aria-hidden="true" />

          {state.foundations.map((pile, fIdx) => {
            const top = pile[pile.length - 1]
            const isHintTarget = hint?.to?.type === 'foundation' && hint.to.index === fIdx
            const isSel = selected?.type === 'foundation' && selected.index === fIdx
            return top ? (
              <button
                key={fIdx}
                type="button"
                className={
                  'sol-card' +
                  (isRed(top.suit) ? ' is-red' : '') +
                  (isSel ? ' is-selected' : '') +
                  (isHintTarget ? ' is-hint' : '')
                }
                onClick={() => handleFoundationClick(fIdx)}
                aria-label={`Ô nền ${fIdx + 1}: ${rankText(top.rank)} ${SUIT_SYMBOL[top.suit]}`}
              >
                <div className="sol-card-head">
                  <span>{rankText(top.rank)}</span>
                  <span>{SUIT_SYMBOL[top.suit]}</span>
                </div>
                <div className="sol-card-mid">{SUIT_SYMBOL[top.suit]}</div>
              </button>
            ) : (
              <button
                key={fIdx}
                type="button"
                className={'sol-slot' + (isHintTarget ? ' is-hint' : '')}
                onClick={() => handleFoundationClick(fIdx)}
                aria-label={`Ô nền ${fIdx + 1} trống`}
              >
                A
              </button>
            )
          })}
        </div>

        <div className="sol-tableau">
          {state.tableau.map((col, colIdx) => {
            const isHintCol = hint?.to?.type === 'tableau' && hint.to.col === colIdx
            const minH = Math.max(120, col.length * 22 + 95)
            return (
              <div key={colIdx} className="sol-col" style={{ minHeight: `${minH}px` }}>
                {col.length === 0 ? (
                  <button
                    type="button"
                    className={'sol-slot' + (isHintCol ? ' is-hint' : '')}
                    onClick={() => handleTableauClick(colIdx, null)}
                    aria-label={`Cột ${colIdx + 1} trống`}
                  >
                    K
                  </button>
                ) : (
                  col.map((card, cardIdx) => {
                    const topOffset = col
                      .slice(0, cardIdx)
                      .reduce((acc, c) => acc + (c.faceUp ? 24 : 10), 0)
                    const isSel =
                      selected?.type === 'tableau' &&
                      selected.col === colIdx &&
                      cardIdx >= selected.index
                    const isHintFrom =
                      hint?.from?.type === 'tableau' &&
                      hint.from.col === colIdx &&
                      hint.from.index === cardIdx
                    const isHintTo = isHintCol && cardIdx === col.length - 1
                    return (
                      <button
                        key={card.id}
                        type="button"
                        style={{ top: `${topOffset}px`, zIndex: cardIdx + 1 }}
                        className={
                          'sol-card sol-col-card' +
                          (!card.faceUp ? ' is-back' : isRed(card.suit) ? ' is-red' : '') +
                          (isSel ? ' is-selected' : '') +
                          (isHintFrom || isHintTo ? ' is-hint' : '')
                        }
                        onClick={() => handleTableauClick(colIdx, cardIdx)}
                        onDoubleClick={() => handleTableauDoubleClick(colIdx, cardIdx)}
                        aria-label={
                          card.faceUp
                            ? `Cột ${colIdx + 1}: ${rankText(card.rank)} ${SUIT_SYMBOL[card.suit]}`
                            : `Lá bài úp ở cột ${colIdx + 1}`
                        }
                      >
                        {card.faceUp && (
                          <>
                            <div className="sol-card-head">
                              <span>{rankText(card.rank)}</span>
                              <span>{SUIT_SYMBOL[card.suit]}</span>
                            </div>
                            <div className="sol-card-mid">{SUIT_SYMBOL[card.suit]}</div>
                          </>
                        )}
                      </button>
                    )
                  })
                )}
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
