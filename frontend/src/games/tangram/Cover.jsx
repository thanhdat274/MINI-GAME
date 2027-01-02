import React from 'react'

const ink = '#201d35'

export default function TangramCover() {
  return (
    <svg viewBox="0 0 260 156" role="img" aria-label="7 mảnh ghép hình học Tangram nhiều màu sắc">
      <rect width="260" height="156" fill="#f3e8ff" />
      <path d="M0 118 76 156H0zM196 0h64v58z" fill="#e2ccff" />
      <g transform="translate(74 22)">
        <rect y="5" width="112" height="112" rx="14" fill={ink} />
        <rect width="112" height="112" rx="14" fill="#ffffff" stroke={ink} strokeWidth="3" />
        <g transform="translate(12 12)" stroke={ink} strokeWidth="2.2" strokeLinejoin="round">
          {/* Classic 88x88 Tangram square */}
          <polygon points="0,0 88,0 44,44" fill="#ef4444" />
          <polygon points="0,0 0,88 44,44" fill="#f97316" />
          <polygon points="88,0 88,44 66,22" fill="#06b6d4" />
          <polygon points="66,22 88,44 66,66 44,44" fill="#3b82f6" />
          <polygon points="44,44 66,66 22,66" fill="#22c55e" />
          <polygon points="88,44 88,88 44,88" fill="#eab308" />
          <polygon points="0,88 44,88 66,66 22,66" fill="#a855f7" />
        </g>
      </g>
    </svg>
  )
}
