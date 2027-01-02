import React from 'react'

export default function Cover() {
  return (
    <svg viewBox="0 0 260 156" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <rect width="260" height="156" fill="#1e1b2e" />
      {/* Quả táo gắn trên khúc gỗ */}
      <circle cx="168" cy="40" r="8" fill="#ef4444" />
      <path d="M168 32c2-4 5-5 7-4" stroke="#4ade80" strokeWidth="2" fill="none" />

      {/* Dao đã cắm */}
      <g transform="translate(130 62) rotate(-55)">
        <rect x="-3" y="34" width="6" height="24" rx="2" fill="#e2e8f0" />
        <rect x="-5" y="54" width="10" height="12" rx="2" fill="#f59e0b" />
      </g>
      <g transform="translate(130 62) rotate(50)">
        <rect x="-3" y="34" width="6" height="24" rx="2" fill="#e2e8f0" />
        <rect x="-5" y="54" width="10" height="12" rx="2" fill="#f59e0b" />
      </g>

      {/* Khúc gỗ xoay */}
      <circle cx="130" cy="62" r="38" fill="#92400e" stroke="#451a03" strokeWidth="4" />
      <circle cx="130" cy="62" r="28" fill="#d97706" />
      <circle cx="130" cy="62" r="18" fill="none" stroke="#b45309" strokeWidth="2" strokeDasharray="8 6" />
      <circle cx="130" cy="62" r="7" fill="#92400e" />

      {/* Dao đang phóng lên */}
      <g transform="translate(130 124)">
        <polygon points="0,-16 5,-2 -5,-2" fill="#f8fafc" />
        <rect x="-4" y="-2" width="8" height="18" rx="2" fill="#f59e0b" />
      </g>
    </svg>
  )
}
