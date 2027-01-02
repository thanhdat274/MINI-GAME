import React from 'react'

const CELL = 22
const OX = 46
const OY = 12

const CARS = [
  { r: 0, c: 0, len: 2, dir: 'h', fill: '#f59e0b' },
  { r: 0, c: 3, len: 3, dir: 'v', fill: '#3b82f6' },
  { r: 0, c: 5, len: 2, dir: 'v', fill: '#10b981' },
  { r: 2, c: 1, len: 2, dir: 'h', fill: '#e63946', target: true },
  { r: 1, c: 0, len: 3, dir: 'v', fill: '#8b5cf6' },
  { r: 3, c: 2, len: 2, dir: 'h', fill: '#06b6d4' },
  { r: 3, c: 5, len: 3, dir: 'v', fill: '#f97316' },
  { r: 4, c: 0, len: 2, dir: 'v', fill: '#ec4899' },
  { r: 5, c: 2, len: 3, dir: 'h', fill: '#84cc16' },
]

export default function RushHourCover() {
  const boardSize = CELL * 6
  const exitY = OY + CELL * 2

  return (
    <svg viewBox="0 0 260 156" aria-hidden="true">
      {/* Backdrop */}
      <rect width="260" height="156" fill="#1e2235" />
      <rect x="0" y="0" width="260" height="156" fill="url(#rh-bg-grad)" />
      <defs>
        <linearGradient id="rh-bg-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#2c3150" />
          <stop offset="100%" stopColor="#161826" />
        </linearGradient>
      </defs>

      {/* Exit lane road extending right */}
      <rect x={OX + boardSize} y={exitY + 1} width="82" height={CELL - 2} fill="#32374d" />
      <line
        x1={OX + boardSize + 6}
        y1={exitY + CELL / 2}
        x2="252"
        y2={exitY + CELL / 2}
        stroke="#ffda50"
        strokeWidth="2"
        strokeDasharray="6 5"
        opacity="0.7"
      />

      {/* Parking lot outer curb */}
      <rect
        x={OX - 5}
        y={OY - 5}
        width={boardSize + 10}
        height={boardSize + 10}
        rx="8"
        fill="#3a3f58"
        stroke="#ffda50"
        strokeWidth="2.5"
      />

      {/* Asphalt grid */}
      <rect x={OX} y={OY} width={boardSize} height={boardSize} rx="4" fill="#262a3b" />

      {/* Exit gate opening cutting through right border */}
      <rect x={OX + boardSize - 1} y={exitY + 1} width="9" height={CELL - 2} fill="#32374d" />
      <rect x={OX + boardSize + 1} y={exitY - 3} width="5" height="4" rx="1" fill="#4ade80" />
      <rect x={OX + boardSize + 1} y={exitY + CELL - 1} width="5" height="4" rx="1" fill="#4ade80" />

      {/* Grid lines */}
      {[1, 2, 3, 4, 5].map(i => (
        <g key={i} stroke="#ffffff" strokeOpacity="0.09" strokeWidth="1">
          <line x1={OX + i * CELL} y1={OY} x2={OX + i * CELL} y2={OY + boardSize} />
          <line x1={OX} y1={OY + i * CELL} x2={OX + boardSize} y2={OY + i * CELL} />
        </g>
      ))}

      {/* Cars & Trucks */}
      {CARS.map((car, idx) => {
        const w = (car.dir === 'h' ? car.len : 1) * CELL - 4
        const h = (car.dir === 'v' ? car.len : 1) * CELL - 4
        const x = OX + car.c * CELL + 2
        const y = OY + car.r * CELL + 2
        return (
          <g key={idx}>
            <rect
              x={x}
              y={y}
              width={w}
              height={h}
              rx="5"
              fill={car.fill}
              stroke="#151722"
              strokeWidth="1.6"
            />
            {car.dir === 'h' ? (
              <>
                <rect
                  x={x + w * 0.22}
                  y={y + 3}
                  width={w * 0.48}
                  height={h - 6}
                  rx="2.5"
                  fill="#ffffff"
                  fillOpacity="0.22"
                />
                <rect
                  x={x + w * 0.66}
                  y={y + 3.5}
                  width={w * 0.17}
                  height={h - 7}
                  rx="1.5"
                  fill="#151722"
                  fillOpacity="0.55"
                />
                {car.target && (
                  <>
                    <line
                      x1={x + 4}
                      y1={y + h / 2}
                      x2={x + w - 4}
                      y2={y + h / 2}
                      stroke="#ffffff"
                      strokeOpacity="0.7"
                      strokeWidth="2"
                    />
                    <circle cx={x + w - 2.5} cy={y + 4.5} r="1.8" fill="#fef08a" />
                    <circle cx={x + w - 2.5} cy={y + h - 4.5} r="1.8" fill="#fef08a" />
                  </>
                )}
              </>
            ) : (
              <>
                <rect
                  x={x + 3}
                  y={y + h * 0.22}
                  width={w - 6}
                  height={h * 0.48}
                  rx="2.5"
                  fill="#ffffff"
                  fillOpacity="0.22"
                />
                <rect
                  x={x + 3.5}
                  y={y + h * 0.15}
                  width={w - 7}
                  height={h * 0.16}
                  rx="1.5"
                  fill="#151722"
                  fillOpacity="0.5"
                />
              </>
            )}
          </g>
        )
      })}

      {/* EXIT badge & bold arrow */}
      <g transform={`translate(${OX + boardSize + 14}, ${exitY - 1})`}>
        <rect x="0" y="-17" width="44" height="15" rx="4" fill="#15803d" stroke="#4ade80" strokeWidth="1.2" />
        <text
          x="22"
          y="-6.5"
          textAnchor="middle"
          fill="#ffffff"
          fontSize="9"
          fontWeight="800"
          fontFamily="system-ui, sans-serif"
          letterSpacing="0.8"
        >
          EXIT
        </text>
        <path
          d="M4 12 H32 M25 6 L33 12 L25 18"
          fill="none"
          stroke="#4ade80"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  )
}
