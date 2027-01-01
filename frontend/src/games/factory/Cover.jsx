import React from 'react'

export default function FactoryCover() {
  return <svg viewBox="0 0 320 190" role="img" aria-label="Quản lý nhà máy chế biến">
    <defs>
      <linearGradient id="fcSky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#fde68a"/>
        <stop offset="100%" stopColor="#fef3c7"/>
      </linearGradient>
    </defs>
    <rect width="320" height="190" fill="url(#fcSky)"/>
    <rect y="142" width="320" height="48" fill="#64748b"/>
    <rect x="44" y="54" width="24" height="62" rx="4" fill="#475569" stroke="#1e293b" strokeWidth="3"/>
    <rect x="78" y="42" width="24" height="74" rx="4" fill="#334155" stroke="#1e293b" strokeWidth="3"/>
    <circle cx="62" cy="36" r="10" fill="#ffffffcc"/>
    <circle cx="96" cy="24" r="13" fill="#ffffffcc"/>
    <circle cx="114" cy="18" r="9" fill="#ffffffb0"/>
    <path d="M36 146V84l58 26V84l58 26V84l58 26v36z" fill="#e2e8f0" stroke="#1e293b" strokeWidth="3.5" strokeLinejoin="round"/>
    <rect x="52" y="114" width="26" height="22" rx="4" fill="#38bdf8" stroke="#1e293b" strokeWidth="2.5"/>
    <rect x="92" y="114" width="26" height="22" rx="4" fill="#38bdf8" stroke="#1e293b" strokeWidth="2.5"/>
    <rect x="132" y="114" width="26" height="22" rx="4" fill="#fbbf24" stroke="#1e293b" strokeWidth="2.5"/>
    <rect x="172" y="114" width="26" height="22" rx="4" fill="#34d399" stroke="#1e293b" strokeWidth="2.5"/>
    <rect x="220" y="114" width="76" height="32" rx="6" fill="#0f766e" stroke="#1e293b" strokeWidth="3"/>
    <rect x="268" y="121" width="20" height="14" rx="3" fill="#bae6fd" stroke="#1e293b" strokeWidth="2"/>
    <circle cx="240" cy="148" r="10" fill="#1e293b"/>
    <circle cx="240" cy="148" r="4" fill="#cbd5e1"/>
    <circle cx="278" cy="148" r="10" fill="#1e293b"/>
    <circle cx="278" cy="148" r="4" fill="#cbd5e1"/>
    <text x="160" y="174" textAnchor="middle" fontSize="16" fontWeight="800" fill="#f8fafc">🌾 → 🥣 → 🍞 → 🚚</text>
  </svg>
}
