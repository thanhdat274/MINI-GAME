import React from 'react'

export default function Cover() {
  return (
    <svg viewBox="0 0 260 156" width="260" height="156" aria-hidden="true">
      <defs>
        <linearGradient id="kkBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1e1b4b"/>
          <stop offset="100%" stopColor="#312e81"/>
        </linearGradient>
      </defs>
      <rect width="260" height="156" rx="14" fill="url(#kkBg)"/>
      <g transform="translate(70, 18)">
        <rect x="0" y="0" width="120" height="120" rx="8" fill="#f8fafc" stroke="#0f172a" strokeWidth="3"/>
        {/* Lưới mờ */}
        <line x1="40" y1="0" x2="40" y2="120" stroke="#cbd5e1" strokeWidth="1.5"/>
        <line x1="80" y1="0" x2="80" y2="120" stroke="#cbd5e1" strokeWidth="1.5"/>
        <line x1="0" y1="40" x2="120" y2="40" stroke="#cbd5e1" strokeWidth="1.5"/>
        <line x1="0" y1="80" x2="120" y2="80" stroke="#cbd5e1" strokeWidth="1.5"/>
        {/* Đường cụm đậm */}
        <path d="M80 0 V40 H40 V80 H0 M80 40 H120 M40 80 V120" fill="none" stroke="#0f172a" strokeWidth="3"/>
        {/* Nhãn phép tính */}
        <text x="5" y="13" fontSize="10" fontWeight="700" fill="#4f46e5">5+</text>
        <text x="85" y="13" fontSize="10" fontWeight="700" fill="#db2777">3</text>
        <text x="45" y="53" fontSize="10" fontWeight="700" fill="#059669">6×</text>
        <text x="5" y="93" fontSize="10" fontWeight="700" fill="#d97706">1−</text>
        {/* Số mẫu */}
        <text x="20" y="31" textAnchor="middle" fontSize="18" fontWeight="700" fill="#0f172a">2</text>
        <text x="60" y="31" textAnchor="middle" fontSize="18" fontWeight="700" fill="#0f172a">3</text>
        <text x="100" y="31" textAnchor="middle" fontSize="18" fontWeight="700" fill="#4f46e5">1</text>
        <text x="60" y="71" textAnchor="middle" fontSize="18" fontWeight="700" fill="#0f172a">2</text>
        <text x="100" y="71" textAnchor="middle" fontSize="18" fontWeight="700" fill="#0f172a">3</text>
      </g>
    </svg>
  )
}
