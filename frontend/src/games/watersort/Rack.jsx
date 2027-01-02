import React from 'react'
import { COLORS, canPour, isTubeComplete } from './rules.mjs'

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

// Giá ống nghiệm dùng chung cho màn thường và bàn mỗi ngày.
export default function Rack({ state, selected, hint, shakeIdx, pouredIdx, symbols, tap }) {
  const rows = splitRows(state.tubes)
  const maxCols = Math.max(...rows.map(r => r.length))
  return (
    <>
      {rows.map((row, rIdx) => (
        <div className="ws-row" key={rIdx} style={{ '--ws-cols': maxCols }}>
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
                onClick={() => tap(index)}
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
                        {symbols && <span className="ws-sym">{info.symbol}</span>}
                      </div>
                    )
                  })}
                </div>
              </button>
            )
          })}
        </div>
      ))}
    </>
  )
}
