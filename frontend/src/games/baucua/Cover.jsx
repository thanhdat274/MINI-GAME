import React from 'react'

export default function Cover() {
  return <svg viewBox="0 0 260 156" aria-hidden="true">
    {/* Nền chiếu đỏ Tết */}
    <rect width="260" height="156" fill="#c92a2a"/>
    <rect x="8" y="8" width="244" height="140" rx="14" fill="#d9383a" stroke="#ffda50" strokeWidth="3.5"/>
    <rect x="15" y="15" width="230" height="126" rx="10" fill="none" stroke="#ffda50" strokeWidth="1.5" strokeDasharray="6 4" opacity=".7"/>

    {/* Hoa mai trang trí góc */}
    <g fill="#ffda50" opacity=".9">
      <circle cx="28" cy="28" r="4"/><circle cx="35" cy="25" r="3"/><circle cx="25" cy="35" r="3"/>
      <circle cx="232" cy="128" r="4"/><circle cx="225" cy="131" r="3"/><circle cx="235" cy="121" r="3"/>
    </g>

    {/* Đĩa sứ trắng */}
    <g stroke="#201d35" strokeWidth="3.5" strokeLinejoin="round">
      <ellipse cx="148" cy="112" rx="80" ry="30" fill="#d8cfc0"/>
      <ellipse cx="148" cy="107" rx="76" ry="26" fill="#fffdf6"/>
      <ellipse cx="148" cy="107" rx="60" ry="18" fill="none" stroke="#2e86de" strokeWidth="2" opacity=".6"/>
    </g>

    {/* Bát úp nghiêng góc trên trái */}
    <g transform="rotate(-18 76 58)" stroke="#201d35" strokeWidth="3.5" strokeLinejoin="round">
      <path d="M26 70 C26 24, 124 24, 124 70 Z" fill="#fffdf6"/>
      <path d="M35 58 Q75 48 115 58" fill="none" stroke="#2e86de" strokeWidth="4"/>
      <ellipse cx="75" cy="70" rx="50" ry="12" fill="#ffda50"/>
      <ellipse cx="75" cy="70" rx="38" ry="7" fill="#c89d28"/>
      <ellipse cx="75" cy="34" rx="16" ry="5" fill="#fffdf6"/>
    </g>

    {/* 3 viên xúc xắc 3D: Bầu, Cua, Tôm */}
    {/* Viên 1: Bầu */}
    <g transform="translate(92 78) rotate(-8)" stroke="#201d35" strokeWidth="3" strokeLinejoin="round">
      <rect x="0" y="5" width="38" height="38" rx="9" fill="#d9cbb3"/>
      <rect x="0" y="0" width="38" height="38" rx="9" fill="#fffdf6"/>
      <path d="M19 8 C15 8 14 13 16 16 C12 19 11 27 19 30 C27 27 26 19 22 16 C24 13 23 8 19 8 Z" fill="#22a06b" strokeWidth="2"/>
      <path d="M19 8 L21 5" stroke="#6b3f1d" strokeWidth="2.5" strokeLinecap="round"/>
    </g>

    {/* Viên 2: Cua */}
    <g transform="translate(136 86) rotate(5)" stroke="#201d35" strokeWidth="3" strokeLinejoin="round">
      <rect x="0" y="5" width="38" height="38" rx="9" fill="#d9cbb3"/>
      <rect x="0" y="0" width="38" height="38" rx="9" fill="#fffdf6"/>
      <ellipse cx="19" cy="22" rx="9" ry="7" fill="#e5484d" strokeWidth="2"/>
      <path d="M11 16 Q7 10 12 9 M27 16 Q31 10 26 9 M10 23 L6 26 M28 23 L32 26 M12 27 L9 31 M26 27 L29 31" fill="none" stroke="#e5484d" strokeWidth="2.5" strokeLinecap="round"/>
      <circle cx="16" cy="20" r="1.4" fill="#201d35" stroke="none"/>
      <circle cx="22" cy="20" r="1.4" fill="#201d35" stroke="none"/>
    </g>

    {/* Viên 3: Tôm */}
    <g transform="translate(174 68) rotate(12)" stroke="#201d35" strokeWidth="3" strokeLinejoin="round">
      <rect x="0" y="5" width="38" height="38" rx="9" fill="#d9cbb3"/>
      <rect x="0" y="0" width="38" height="38" rx="9" fill="#fffdf6"/>
      <path d="M25 12 C16 10 10 16 12 24 C13 28 19 30 24 27 C20 26 18 23 19 20 C20 17 24 16 27 17 Z" fill="#f76b15" strokeWidth="2"/>
      <path d="M26 12 L31 9 M27 15 L32 15" stroke="#f76b15" strokeWidth="2" strokeLinecap="round"/>
      <circle cx="23" cy="14" r="1.4" fill="#201d35" stroke="none"/>
    </g>

    {/* Đồng xu vàng trang trí */}
    <g stroke="#201d35" strokeWidth="3">
      <circle cx="44" cy="120" r="13" fill="#ffda50"/>
      <rect x="40" y="116" width="8" height="8" rx="1" fill="#c92a2a" strokeWidth="2"/>
    </g>
  </svg>
}
