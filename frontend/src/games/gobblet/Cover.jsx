import React from 'react'

export default function GobbletCover() {
  return (
    <svg viewBox="0 0 260 156" role="img" aria-label="Cờ Chụp Nón 3x3 với các quân nón 3 cỡ lớn vừa nhỏ">
      <rect width="260" height="156" fill="#fef3c7" />
      <circle cx="226" cy="28" r="46" fill="#fde68a" opacity="0.65" />
      <circle cx="34" cy="134" r="40" fill="#fed7aa" opacity="0.65" />

      {/* Bàn 3x3 */}
      <g transform="translate(68 16)">
        <rect x="0" y="5" width="124" height="124" rx="18" fill="#78350f" opacity="0.25" />
        <rect x="0" y="0" width="124" height="124" rx="18" fill="#fef9c3" stroke="#92400e" strokeWidth="3.5" />

        {/* Đường kẻ lưới */}
        <line x1="42" y1="10" x2="42" y2="114" stroke="#b45309" strokeWidth="3" strokeLinecap="round" />
        <line x1="82" y1="10" x2="82" y2="114" stroke="#b45309" strokeWidth="3" strokeLinecap="round" />
        <line x1="10" y1="42" x2="114" y2="42" stroke="#b45309" strokeWidth="3" strokeLinecap="round" />
        <line x1="10" y1="82" x2="114" y2="82" stroke="#b45309" strokeWidth="3" strokeLinecap="round" />

        {/* Nón lớn Cam ở ô (0,0) */}
        <circle cx="22" cy="22" r="14" fill="#ea580c" stroke="#7c2d12" strokeWidth="2.5" />
        <circle cx="22" cy="22" r="6" fill="#fdba74" />

        {/* Nón vừa Xanh ở ô (1,1) */}
        <circle cx="62" cy="62" r="11" fill="#2563eb" stroke="#1e3a8a" strokeWidth="2.5" />
        <circle cx="62" cy="62" r="4.5" fill="#93c5fd" />

        {/* Nón nhỏ Cam ở ô (2,2) */}
        <circle cx="102" cy="102" r="8" fill="#ea580c" stroke="#7c2d12" strokeWidth="2" />

        {/* Nón lớn Xanh chuẩn bị chụp đè */}
        <circle cx="102" cy="22" r="14" fill="#2563eb" stroke="#1e3a8a" strokeWidth="2.5" />
        <circle cx="102" cy="22" r="6" fill="#93c5fd" />

        {/* Nón vừa Cam ở ô (2,0) */}
        <circle cx="22" cy="102" r="11" fill="#ea580c" stroke="#7c2d12" strokeWidth="2.5" />
        <circle cx="22" cy="102" r="4.5" fill="#fdba74" />
      </g>
    </svg>
  )
}
