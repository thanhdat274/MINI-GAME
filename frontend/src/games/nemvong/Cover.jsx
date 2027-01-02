import React from 'react'

export default function NemVongCover() {
  return <svg viewBox="0 0 260 156" aria-hidden="true">
    {/* Nền gian hàng hội chợ */}
    <rect width="260" height="156" fill="#fef3c7"/>
    {/* Mái bạt sọc đỏ trắng */}
    <path d="M0 0h260v26H0z" fill="#ef4444"/>
    <path d="M26 0h26v26H26zm52 0h26v26H78zm52 0h26v26h-26zm52 0h26v26h-26zm52 0h26v26h-26z" fill="#fff"/>
    <line x1="0" y1="26" x2="260" y2="26" stroke="#201d35" strokeWidth="2.5"/>

    {/* Mặt bàn gian hàng */}
    <polygon points="24,138 56,64 204,64 236,138" fill="#d97706" stroke="#201d35" strokeWidth="2.8"/>
    <polygon points="34,132 62,70 198,70 226,132" fill="#f59e0b" opacity=".55"/>

    {/* Hàng chai xa (chai Vàng ở giữa) */}
    <g stroke="#201d35" strokeWidth="2.2">
      <rect x="86" y="48" width="12" height="28" rx="4" fill="#a855f7"/>
      <rect x="124" y="42" width="14" height="34" rx="4" fill="#facc15"/>
      <rect x="162" y="48" width="12" height="28" rx="4" fill="#a855f7"/>
    </g>

    {/* Hàng chai gần */}
    <g stroke="#201d35" strokeWidth="2.4">
      <rect x="66" y="88" width="14" height="32" rx="4" fill="#22c55e"/>
      <rect x="108" y="88" width="14" height="32" rx="4" fill="#3b82f6"/>
      <rect x="150" y="88" width="14" height="32" rx="4" fill="#22c55e"/>
      <rect x="184" y="88" width="14" height="32" rx="4" fill="#3b82f6"/>
    </g>

    {/* Vòng nhựa đã tròng vào chai xanh */}
    <ellipse cx="115" cy="108" rx="18" ry="6" fill="none" stroke="#ef4444" strokeWidth="4.5"/>

    {/* Vòng nhựa đang bay theo quỹ đạo parabol */}
    <path d="M52 146 Q102 68 131 54" fill="none" stroke="#fff" strokeWidth="2.5" strokeDasharray="5 5"/>
    <g transform="translate(106 72) rotate(-14)">
      <ellipse cx="0" cy="0" rx="20" ry="7" fill="none" stroke="#201d35" strokeWidth="7"/>
      <ellipse cx="0" cy="0" rx="20" ry="7" fill="none" stroke="#ec4899" strokeWidth="4"/>
    </g>
  </svg>
}
