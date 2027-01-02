import React from 'react'

export default function Cover() {
  return <svg viewBox="0 0 260 156" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs>
      <linearGradient id="csBg" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#fdf2f8"/>
        <stop offset="100%" stopColor="#fce7f3"/>
      </linearGradient>
    </defs>
    <rect width="260" height="156" fill="url(#csBg)"/>
    {/* Bàn gỗ tiệm bánh */}
    <rect y="122" width="260" height="34" fill="#fed7aa"/>
    {/* Đế bánh */}
    <ellipse cx="130" cy="126" rx="68" ry="12" fill="#e2e8f0" stroke="#94a3b8" strokeWidth="2"/>
    <rect x="118" y="126" width="24" height="14" rx="4" fill="#cbd5e1"/>
    {/* Cốt bánh */}
    <rect x="76" y="76" width="108" height="48" rx="12" fill="#fde68a" stroke="#d97706" strokeWidth="2"/>
    {/* Lớp kem hồng chảy */}
    <path d="M74 82 Q74 68 90 68 L170 68 Q186 68 186 82 L186 92 Q178 100 170 92 Q162 104 152 92 Q142 102 130 92 Q118 104 108 92 Q98 100 90 92 Q82 100 74 92 Z" fill="#f472b6" stroke="#db2777" strokeWidth="1.5"/>
    {/* Dâu tây viền */}
    <circle cx="96" cy="70" r="7" fill="#ef4444"/>
    <circle cx="130" cy="68" r="7" fill="#ef4444"/>
    <circle cx="164" cy="70" r="7" fill="#ef4444"/>
    {/* Nến sinh nhật */}
    <rect x="126" y="38" width="8" height="28" rx="3" fill="#38bdf8" stroke="#0284c7" strokeWidth="1.5"/>
    <path d="M130 22 Q137 32 130 38 Q123 32 130 22 Z" fill="#facc15" stroke="#f97316" strokeWidth="1.2"/>
    {/* Sao lấp lánh */}
    <circle cx="52" cy="46" r="4" fill="#f472b6" opacity="0.6"/>
    <circle cx="208" cy="42" r="5" fill="#facc15" opacity="0.7"/>
  </svg>
}
