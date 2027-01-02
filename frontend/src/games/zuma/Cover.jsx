import React from 'react'

export default function Cover() {
  return (
    <svg viewBox="0 0 260 156" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <rect width="260" height="156" fill="#1b2430" />
      {/* Đường rãnh xoắn ốc */}
      <path
        d="M 22 30 C 90 4, 232 10, 236 78 C 238 134, 152 148, 86 136 C 40 128, 34 86, 62 62 C 88 40, 166 42, 178 78 C 186 102, 150 114, 128 106"
        fill="none"
        stroke="#334155"
        strokeWidth="16"
        strokeLinecap="round"
      />
      {/* Hố đích */}
      <circle cx="128" cy="106" r="11" fill="#0f172a" stroke="#f59e0b" strokeWidth="2.5" />
      <circle cx="128" cy="106" r="4" fill="#ef4444" />

      {/* Chuỗi bi màu */}
      {[
        [44, 23, '#ef4444'],
        [68, 17, '#ef4444'],
        [93, 14, '#3b82f6'],
        [118, 14, '#22c55e'],
        [143, 17, '#eab308'],
        [168, 23, '#eab308'],
        [192, 33, '#a855f7'],
        [213, 47, '#ef4444'],
        [228, 66, '#3b82f6'],
        [231, 91, '#22c55e'],
        [217, 113, '#22c55e'],
        [195, 128, '#eab308'],
      ].map(([cx, cy, fill], i) => (
        <g key={i}>
          <circle cx={cx} cy={cy} r="9.5" fill={fill} stroke="#0f172a" strokeWidth="1.5" />
          <circle cx={cx - 3} cy={cy - 3} r="2.8" fill="#fff" opacity="0.55" />
        </g>
      ))}

      {/* Pháo ở giữa */}
      <g transform="translate(124 74) rotate(-32)">
        <circle r="19" fill="#475569" stroke="#f8fafc" strokeWidth="2" />
        <rect x="8" y="-6" width="18" height="12" rx="4" fill="#94a3b8" />
        <circle cx="16" cy="0" r="6.5" fill="#ef4444" stroke="#fff" strokeWidth="1.2" />
        <circle cx="-6" cy="0" r="4.5" fill="#3b82f6" />
      </g>
    </svg>
  )
}
