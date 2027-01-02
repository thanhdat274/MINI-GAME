import React from 'react'

export default function BasketballCover() {
  return <svg viewBox="0 0 260 156" aria-hidden="true" style={{ backgroundColor: '#1f1938' }}>
    <defs>
      <linearGradient id="bk-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#261d4a"/>
        <stop offset="68%" stopColor="#3e2759"/>
        <stop offset="100%" stopColor="#c47a3f"/>
      </linearGradient>
      <linearGradient id="bk-fire" x1="0" y1="1" x2="1" y2="0">
        <stop offset="0%" stopColor="#ff4d2e" stopOpacity="0"/>
        <stop offset="45%" stopColor="#ff6b2b" stopOpacity=".85"/>
        <stop offset="100%" stopColor="#ffe054"/>
      </linearGradient>
      <radialGradient id="bk-ball" cx="35%" cy="30%" r="70%">
        <stop offset="0%" stopColor="#ffae42"/>
        <stop offset="55%" stopColor="#f26722"/>
        <stop offset="100%" stopColor="#b83710"/>
      </radialGradient>
    </defs>

    {/* Arena backdrop & court floor */}
    <rect width="260" height="156" fill="url(#bk-sky)"/>
    <ellipse cx="182" cy="48" rx="68" ry="42" fill="#ffda50" opacity=".1"/>
    <path d="M0 124h260v32H0z" fill="#d9914b"/>
    <path d="M0 124h260" stroke="#201d35" strokeWidth="3"/>
    <path d="M36 156q94-44 188 0" fill="none" stroke="#fff6e0" strokeWidth="2.5" opacity=".6"/>

    {/* Glass backboard */}
    <rect x="132" y="16" width="102" height="64" rx="8" fill="#d9f2ff" fillOpacity=".24" stroke="#ffffff" strokeWidth="3.5"/>
    <rect x="163" y="42" width="40" height="30" rx="3" fill="none" stroke="#ff5a36" strokeWidth="3"/>
    <path d="M140 24l18-6m-18 16l34-12" stroke="#ffffff" strokeWidth="2.5" strokeLinecap="round" opacity=".45"/>

    {/* Hoop net (white diamond mesh) */}
    <g stroke="#fffdf6" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" fill="none">
      <path d="M156 76l7 38m11-38l4 39m10-39l-4 39m11-39l-7 38m12-38l-11 38"/>
      <path d="M158 88l48 0m-45 12l42 0m-38 11l34 0" opacity=".85"/>
      <path d="M156 76l16 38m0-38l16 38m0-38l16 38M210 76l-16 38m0-38l-16 38m0-38l-16 38" opacity=".9"/>
    </g>

    {/* Rim */}
    <rect x="150" y="72" width="66" height="8" rx="4" fill="#ff542e" stroke="#201d35" strokeWidth="2.5"/>

    {/* Fiery arc trail */}
    <path d="M22 136Q66 18 130 48" fill="none" stroke="url(#bk-fire)" strokeWidth="22" strokeLinecap="round"/>
    <path d="M36 128Q74 30 128 50" fill="none" stroke="#fff08a" strokeWidth="8" strokeLinecap="round" opacity=".9"/>
    <g fill="#ffda50">
      <circle cx="54" cy="96" r="3.5"/>
      <circle cx="78" cy="54" r="4"/>
      <circle cx="96" cy="70" r="2.8"/>
      <circle cx="110" cy="34" r="3.2"/>
    </g>

    {/* Basketball */}
    <g transform="translate(132 52)">
      <circle r="24" fill="url(#bk-ball)" stroke="#201d35" strokeWidth="3.5"/>
      <path d="M-23 0h46M0-23v46" stroke="#201d35" strokeWidth="2.5"/>
      <path d="M-16-17q11 17 0 34M16-17q-11 17 0 34" fill="none" stroke="#201d35" strokeWidth="2.5"/>
      <path d="M-13-11q6-8 15-7" fill="none" stroke="#ffe4b5" strokeWidth="3.5" strokeLinecap="round" opacity=".75"/>
    </g>
  </svg>
}
