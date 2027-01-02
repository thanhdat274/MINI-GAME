import React from 'react'

export default function Cover() {
  return <svg viewBox="0 0 260 156" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
    <defs>
      <linearGradient id="cc2Court" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#fed7aa"/>
        <stop offset="100%" stopColor="#f59e0b"/>
      </linearGradient>
    </defs>
    {/* Mái đình làng */}
    <rect width="260" height="44" fill="#fef3c7"/>
    <path d="M18 44 Q130 6 242 44 Z" fill="#b91c1c"/>
    <path d="M36 44 Q130 16 224 44 Z" fill="#dc2626"/>
    {/* Sân gạch đỏ */}
    <rect y="44" width="260" height="112" fill="url(#cc2Court)"/>
    {/* Vạch nhà 2 bên và vòng tròn giữa sân */}
    <line x1="36" y1="44" x2="36" y2="156" stroke="#ffffff" strokeWidth="3" strokeDasharray="6 4"/>
    <line x1="224" y1="44" x2="224" y2="156" stroke="#ffffff" strokeWidth="3" strokeDasharray="6 4"/>
    <circle cx="130" cy="100" r="24" fill="none" stroke="#ffffff" strokeWidth="2.5" opacity="0.85"/>
    {/* Cây cờ giữa sân */}
    <line x1="130" y1="68" x2="130" y2="104" stroke="#78350f" strokeWidth="3" strokeLinecap="round"/>
    <polygon points="130,68 156,77 130,86" fill="#ef4444" stroke="#facc15" strokeWidth="1.5"/>
    {/* Người chơi đội bạn (xanh) */}
    <circle cx="72" cy="102" r="12" fill="#2563eb" stroke="#ffffff" strokeWidth="2.5"/>
    <path d="M52 102 L60 102" stroke="#ffffff" strokeWidth="2" strokeLinecap="round"/>
    {/* Người chơi đội máy (đỏ) */}
    <circle cx="188" cy="96" r="12" fill="#dc2626" stroke="#ffffff" strokeWidth="2.5"/>
    <path d="M200 96 L208 96" stroke="#ffffff" strokeWidth="2" strokeLinecap="round"/>
  </svg>
}
