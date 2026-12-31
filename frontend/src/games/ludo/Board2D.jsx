import React from 'react'
import {
  COLORS, TRACK_COORDS, HOME_COORDS, YARD_COORDS, BOLT_CELLS, SHIELD_CELLS, getPawnGridPos, nearestMove
} from './board.mjs'

const CELL = 40
const BOARD_SIZE = 15 * CELL // 600

// Horse head, drawn facing right around the cell centre
const HORSE = 'M-10 10 C-14 0 -12 -12 -3 -16 L0 -21 L4 -16 C9 -13 12 -9 14 -5 C15 -1 11 2 8 0 L3 -1 C4 4 8 5 8 10 Z'
const MANE = 'M-10 9 C-14 0 -12 -12 -3 -16 C-8 -9 -8 0 -5 9 Z'

export default function Board2D({ state, legalMoves, stepMs, onSelectPawn }) {
  const selectableSet = new Set(
    state.phase === 'move' ? legalMoves.map(m => `${state.turn}-${m.pawnIdx}`) : []
  )

  // Ô trên điện thoại chỉ rộng cỡ 20px, nên chạm lệch một chút vẫn tính cho ngựa hoặc đích gần nhất.
  const tap = e => {
    const box = e.currentTarget.getBoundingClientRect()
    const x = (e.clientX - box.left) / box.width * 15 - 0.5
    const y = (e.clientY - box.top) / box.height * 15 - 0.5
    const pawn = nearestMove(state, legalMoves, x, y, Math.max(0.75, 26 / (box.width / 15)))
    if (pawn !== null) onSelectPawn(pawn)
  }

  return (
    <div className="ludo-board-2d">
      <svg onClick={tap} viewBox={`0 0 ${BOARD_SIZE} ${BOARD_SIZE}`} role="img" aria-label="Bàn cờ cá ngựa 2D">
        {/* Outer frame */}
        <rect x="2" y="2" width={BOARD_SIZE - 4} height={BOARD_SIZE - 4} rx="22" fill="#fffdf6" stroke="#201d35" strokeWidth="4" />

        {/* 4 Corner Yards */}
        {[
          { color: COLORS[0], x: 0, y: 0 },
          { color: COLORS[1], x: 9, y: 0 },
          { color: COLORS[2], x: 9, y: 9 },
          { color: COLORS[3], x: 0, y: 9 }
        ].map(({ color, x, y }, idx) => (
          <g key={color.id}>
            <rect
              x={x * CELL + 6}
              y={y * CELL + 6}
              width={6 * CELL - 12}
              height={6 * CELL - 12}
              rx="18"
              fill={color.light}
              stroke="#201d35"
              strokeWidth="3"
            />
            <rect
              x={x * CELL + 24}
              y={y * CELL + 24}
              width={6 * CELL - 48}
              height={6 * CELL - 48}
              rx="14"
              fill="#fffdf6"
              stroke={color.hex}
              strokeWidth="3"
            />
            {YARD_COORDS[idx].map(([cx, cy], qi) => (
              <circle
                key={qi}
                cx={(cx + 0.5) * CELL}
                cy={(cy + 0.5) * CELL}
                r={15}
                fill={color.light}
                stroke={color.hex}
                strokeWidth="2.5"
              />
            ))}
          </g>
        ))}

        {/* 52 Outer Track Cells */}
        {TRACK_COORDS.map(([col, row], idx) => {
          const startOwner = COLORS.find(c => c.start === idx)
          const special = !state.options.special ? '' :
            BOLT_CELLS.includes(idx) ? '⚡' : SHIELD_CELLS.includes(idx) ? '🛡️' : ''
          const fill = startOwner ? startOwner.hex : special === '⚡' ? '#fff0a8' : special ? '#dbe8ff' : '#ffffff'
          return (
            <g key={idx}>
              <rect
                x={col * CELL + 2}
                y={row * CELL + 2}
                width={CELL - 4}
                height={CELL - 4}
                rx="7"
                fill={fill}
                stroke="#201d35"
                strokeWidth="2"
              />
              {special && (
                <text x={(col + 0.5) * CELL} y={(row + 0.66) * CELL} textAnchor="middle" fontSize="18">
                  {special}
                </text>
              )}
              {startOwner && (
                <text
                  x={(col + 0.5) * CELL}
                  y={(row + 0.64) * CELL}
                  textAnchor="middle"
                  fontSize="16"
                  fontWeight="900"
                  fill="#ffffff"
                >
                  ★
                </text>
              )}
            </g>
          )
        })}

        {/* 4 Home Columns (6 steps each) */}
        {HOME_COORDS.map((colCells, cIdx) =>
          colCells.map(([col, row], stepIdx) => (
            <g key={`h-${cIdx}-${stepIdx}`}>
              <rect
                x={col * CELL + 2}
                y={row * CELL + 2}
                width={CELL - 4}
                height={CELL - 4}
                rx="7"
                fill={COLORS[cIdx].light}
                stroke={COLORS[cIdx].hex}
                strokeWidth="2.2"
              />
              <text
                x={(col + 0.5) * CELL}
                y={(row + 0.64) * CELL}
                textAnchor="middle"
                fontSize="13"
                fontWeight="800"
                fill={COLORS[cIdx].dark}
              >
                {stepIdx + 1}
              </text>
            </g>
          ))
        )}

        {/* Center Trophy Cell */}
        <rect
          x={7 * CELL - 4}
          y={7 * CELL - 4}
          width={CELL + 8}
          height={CELL + 8}
          rx="12"
          fill="#ffda50"
          stroke="#201d35"
          strokeWidth="3"
        />
        <text x={7.5 * CELL} y={7.7 * CELL} textAnchor="middle" fontSize="24">
          🏆
        </text>

        {/* Where each legal move ends */}
        {legalMoves.map(move => {
          const { colorIdx } = state.players[state.turn]
          const [col, row] = getPawnGridPos(colorIdx, move.pawnIdx, {
            zone: move.targetZone, pos: move.targetPos, step: move.targetStep
          })
          return (
            <rect
              key={move.pawnIdx}
              className="ludo-target"
              x={col * CELL + 3}
              y={row * CELL + 3}
              width={CELL - 6}
              height={CELL - 6}
              rx="8"
              stroke={move.kick ? '#e63e64' : COLORS[colorIdx].dark}
            />
          )
        })}

        {/* Pawns */}
        {state.players.map((player, pIdx) =>
          player.pawns.map((pawn, qIdx) => {
            const [col, row] = getPawnGridPos(player.colorIdx, qIdx, pawn)
            const cx = (col + 0.5) * CELL
            const cy = (row + 0.5) * CELL
            const key = `${pIdx}-${qIdx}`
            const selectable = selectableSet.has(key)
            return (
              <g
                key={key}
                className={`ludo-pawn-2d ${selectable ? 'selectable' : ''}`}
                style={{
                  transform: `translate(${cx}px, ${cy}px)`,
                  // A kicked pawn flies home slowly enough to follow
                  transitionDuration: `${pawn.zone === 'yard' ? 520 : stepMs}ms`
                }}
                role={selectable ? 'button' : undefined}
                tabIndex={selectable ? 0 : undefined}
                aria-label={selectable ? `Đi quân số ${qIdx + 1}` : undefined}
                onKeyDown={e => {
                  if (selectable && e.key === 'Enter') onSelectPawn(qIdx)
                }}
              >
                {selectable && (
                  <circle className="ludo-pulse-ring" r="20" fill="none" stroke="#ffda50" strokeWidth="4" />
                )}
                <ellipse cy="12" rx="13" ry="5" fill="rgba(32,29,53,0.25)" />
                {/* A new key per cell restarts the hop */}
                <g key={`${col},${row}`} className="ludo-hop" style={{ animationDuration: `${stepMs}ms` }}>
                  <path d={HORSE} fill={player.color.hex} stroke="#201d35" strokeWidth="2.5" strokeLinejoin="round" />
                  <path d={MANE} fill={player.color.dark} />
                  <circle cx="4" cy="-9" r="1.9" fill="#201d35" />
                  <rect x="-13" y="9" width="24" height="7" rx="3.5" fill={player.color.dark} stroke="#201d35" strokeWidth="2.5" />
                  {player.hat && <text x="-1" y="-15" textAnchor="middle" fontSize="15">{player.hat}</text>}
                  {selectable && (
                    <g>
                      <circle cx="12" cy="-16" r="8" fill="#fff" stroke="#201d35" strokeWidth="2" />
                      <text x="12" y="-12.3" textAnchor="middle" fontSize="11" fontWeight="900" fill="#201d35">
                        {qIdx + 1}
                      </text>
                    </g>
                  )}
                </g>
              </g>
            )
          })
        )}
      </svg>
    </div>
  )
}
