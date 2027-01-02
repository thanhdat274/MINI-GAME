import React from 'react'

export default function Cover() {
  return (
    <svg viewBox="0 0 260 156" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs>
        <linearGradient id="stk-bg" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#1e1b4b" />
          <stop offset="100%" stopColor="#312e81" />
        </linearGradient>
      </defs>
      <rect width="260" height="156" fill="url(#stk-bg)" />

      {/* Tầng 1 */}
      <polygon points="130,96 184,120 130,144 76,120" fill="#38bdf8" />
      <polygon points="76,120 130,144 130,156 76,134" fill="#0284c7" />
      <polygon points="184,120 130,144 130,156 184,134" fill="#0369a1" />

      {/* Tầng 2 */}
      <polygon points="130,74 180,96 130,118 80,96" fill="#818cf8" />
      <polygon points="80,96 130,118 130,132 80,110" fill="#4f46e5" />
      <polygon points="180,96 130,118 130,132 180,110" fill="#3730a3" />

      {/* Tầng 3 */}
      <polygon points="130,52 174,72 130,92 86,72" fill="#f472b6" />
      <polygon points="86,72 130,92 130,106 86,86" fill="#db2777" />
      <polygon points="174,72 130,92 130,106 174,86" fill="#9d174d" />

      {/* Khối đang trượt vào */}
      <polygon points="154,28 196,47 154,66 112,47" fill="#facc15" />
      <polygon points="112,47 154,66 154,78 112,59" fill="#eab308" />
      <polygon points="196,47 154,66 154,78 196,59" fill="#ca8a04" />
    </svg>
  )
}
