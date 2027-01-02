import React from 'react'

export default function Cover() {
  return (
    <svg viewBox="0 0 260 156" width="260" height="156" role="img" aria-label="Bịt mắt đập niêu">
      <defs>
        <linearGradient id="dn-sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#ffedd5" />
          <stop offset="100%" stopColor="#fed7aa" />
        </linearGradient>
        <linearGradient id="dn-pot" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#d97706" />
          <stop offset="100%" stopColor="#9a3412" />
        </linearGradient>
        <linearGradient id="dn-gold" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fde047" />
          <stop offset="100%" stopColor="#ca8a04" />
        </linearGradient>
      </defs>
      <rect width="260" height="156" fill="url(#dn-sky)" />
      {/* Sân đình */}
      <rect y="114" width="260" height="42" fill="#d6b28c" />
      <line x1="0" y1="114" x2="260" y2="114" stroke="#9a6b3e" strokeWidth="2" />
      {/* Mái đình phía xa */}
      <path d="M22 114 L46 84 L214 84 L238 114 Z" fill="#b91c1c" opacity="0.22" />
      <path d="M35 84 Q130 66 225 84" fill="none" stroke="#991b1b" strokeWidth="3" opacity="0.35" />
      {/* Cột tre & dây treo */}
      <rect x="20" y="18" width="7" height="106" rx="3" fill="#65a30d" />
      <rect x="233" y="18" width="7" height="106" rx="3" fill="#65a30d" />
      <path d="M24 32 Q130 46 236 32" fill="none" stroke="#78350f" strokeWidth="2.5" />
      {/* Cờ hội */}
      <polygon points="48,35 64,37 56,50" fill="#dc2626" />
      <polygon points="74,38 90,39 82,52" fill="#eab308" />
      <polygon points="170,39 186,38 178,52" fill="#2563eb" />
      <polygon points="196,37 212,35 204,50" fill="#dc2626" />
      {/* Niêu đất thường */}
      <line x1="106" y1="40" x2="106" y2="58" stroke="#78350f" strokeWidth="2" />
      <ellipse cx="106" cy="70" rx="16" ry="14" fill="url(#dn-pot)" stroke="#7c2d12" strokeWidth="2" />
      <ellipse cx="106" cy="57" rx="9" ry="3" fill="#7c2d12" />
      {/* Niêu vàng */}
      <line x1="158" y1="40" x2="158" y2="56" stroke="#78350f" strokeWidth="2" />
      <ellipse cx="158" cy="69" rx="17" ry="15" fill="url(#dn-gold)" stroke="#854d0e" strokeWidth="2" />
      <ellipse cx="158" cy="55" rx="9" ry="3" fill="#a16207" />
      <text x="158" y="74" textAnchor="middle" fontSize="11" fontWeight="800" fill="#713f12">x2</text>
      {/* Người chơi bịt mắt cầm gậy */}
      <circle cx="118" cy="108" r="11" fill="#fde68a" stroke="#201d35" strokeWidth="2" />
      <rect x="107" y="103" width="22" height="6" rx="2" fill="#dc2626" />
      <path d="M108 122 Q118 117 128 122 L131 144 L105 144 Z" fill="#7444eb" stroke="#201d35" strokeWidth="2" />
      <line x1="128" y1="126" x2="152" y2="88" stroke="#854d0e" strokeWidth="4.5" strokeLinecap="round" />
    </svg>
  )
}
