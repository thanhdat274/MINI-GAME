import React from 'react'

export default function Cover() {
  return <svg viewBox="0 0 260 156" aria-hidden="true">
    {/* Nền sân gạch ấm áp */}
    <rect width="260" height="156" fill="#d97742"/>
    <path d="M0 52 H260 M0 104 H260 M65 0 V52 M195 0 V52 M130 52 V104 M65 104 V156 M195 104 V156"
      stroke="#b85c2d" strokeWidth="2.5" opacity=".45"/>

    {/* Chiếu cói trải sân */}
    <g stroke="#201d35" strokeWidth="3.5" strokeLinejoin="round">
      <rect x="16" y="42" width="228" height="102" rx="14" fill="#f6e3b4"/>
      <rect x="24" y="50" width="212" height="86" rx="9" fill="#fbf0cf" stroke="#c79e54" strokeWidth="2"/>
      {/* Viền đỏ chiếu truyền thống */}
      <path d="M24 60 H236 M24 126 H236" stroke="#c92a2a" strokeWidth="3" strokeDasharray="10 5" opacity=".75"/>
    </g>

    {/* Bóng đổ của trái banh trên chiếu */}
    <ellipse cx="182" cy="112" rx="18" ry="6" fill="#201d35" opacity=".18"/>

    {/* 10 que chuyền tre sơn màu rải trên chiếu */}
    <g stroke="#201d35" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <g transform="translate(52 84) rotate(-24)">
        <rect x="-26" y="-4" width="52" height="8" rx="4" fill="#e9c46a"/>
        <rect x="-6" y="-4" width="12" height="8" fill="#d9383a" stroke="none"/>
        <rect x="-26" y="-4" width="52" height="8" rx="4" fill="none"/>
      </g>
      <g transform="translate(76 106) rotate(14)">
        <rect x="-26" y="-4" width="52" height="8" rx="4" fill="#f1d382"/>
        <rect x="-6" y="-4" width="12" height="8" fill="#2e86de" stroke="none"/>
        <rect x="-26" y="-4" width="52" height="8" rx="4" fill="none"/>
      </g>
      <g transform="translate(106 82) rotate(-8)">
        <rect x="-26" y="-4" width="52" height="8" rx="4" fill="#e9c46a"/>
        <rect x="-6" y="-4" width="12" height="8" fill="#22a06b" stroke="none"/>
        <rect x="-26" y="-4" width="52" height="8" rx="4" fill="none"/>
      </g>
      <g transform="translate(122 112) rotate(28)">
        <rect x="-26" y="-4" width="52" height="8" rx="4" fill="#f1d382"/>
        <rect x="-6" y="-4" width="12" height="8" fill="#e67e22" stroke="none"/>
        <rect x="-26" y="-4" width="52" height="8" rx="4" fill="none"/>
      </g>
      <g transform="translate(152 94) rotate(-32)">
        <rect x="-26" y="-4" width="52" height="8" rx="4" fill="#e9c46a"/>
        <rect x="-6" y="-4" width="12" height="8" fill="#8e44ad" stroke="none"/>
        <rect x="-26" y="-4" width="52" height="8" rx="4" fill="none"/>
      </g>
      <g transform="translate(92 120) rotate(-15)">
        <rect x="-26" y="-4" width="52" height="8" rx="4" fill="#f1d382"/>
        <rect x="-6" y="-4" width="12" height="8" fill="#d9383a" stroke="none"/>
        <rect x="-26" y="-4" width="52" height="8" rx="4" fill="none"/>
      </g>
      <g transform="translate(198 96) rotate(18)">
        <rect x="-24" y="-4" width="48" height="8" rx="4" fill="#e9c46a"/>
        <rect x="-5" y="-4" width="10" height="8" fill="#22a06b" stroke="none"/>
        <rect x="-24" y="-4" width="48" height="8" rx="4" fill="none"/>
      </g>
    </g>

    {/* Đường cong nảy của trái banh */}
    <path d="M84 96 Q130 6 184 40" fill="none" stroke="#fffcf3" strokeWidth="3" strokeDasharray="6 6" strokeLinecap="round"/>
    <path d="M184 40 Q210 60 218 96" fill="none" stroke="#ffda50" strokeWidth="2.5" strokeDasharray="4 5" strokeLinecap="round" opacity=".9"/>

    {/* Tia sáng quanh trái banh */}
    <g stroke="#ffda50" strokeWidth="2.8" strokeLinecap="round">
      <line x1="164" y1="22" x2="157" y2="15"/>
      <line x1="184" y1="14" x2="184" y2="6"/>
      <line x1="204" y1="22" x2="211" y2="15"/>
    </g>

    {/* Trái banh đỏ vàng đang bay */}
    <g transform="translate(184 40)">
      <circle r="19" fill="#e5484d" stroke="#201d35" strokeWidth="3.5"/>
      <path d="M-16 -7 Q0 4 16 -7" fill="none" stroke="#ffda50" strokeWidth="5.5" strokeLinecap="round"/>
      <path d="M-15 8 Q0 -2 15 8" fill="none" stroke="#ffda50" strokeWidth="4" strokeLinecap="round"/>
      <circle r="19" fill="none" stroke="#201d35" strokeWidth="3.5"/>
      <ellipse cx="-6" cy="-7" rx="5" ry="3" transform="rotate(-25 -6 -7)" fill="#ffffff" opacity=".7"/>
    </g>
  </svg>
}
