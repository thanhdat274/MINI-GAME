import React from 'react'

export default function FlowerShopCover() {
  return <svg viewBox="0 0 260 156" aria-hidden="true">
    {/* Nền tiệm hoa sáng ấm */}
    <rect width="260" height="156" fill="#fff1f2"/>
    {/* Mái hiên sọc hồng trắng */}
    <path d="M0 0h260v22H0z" fill="#fb7185"/>
    <path d="M26 0h26v22H26zm52 0h26v22H78zm52 0h26v22h-26zm52 0h26v22h-26zm52 0h26v22h-26z" fill="#fff"/>
    <line x1="0" y1="22" x2="260" y2="22" stroke="#201d35" strokeWidth="2.5"/>

    {/* Quầy gỗ */}
    <rect y="118" width="260" height="38" fill="#d4a373"/>
    <line x1="0" y1="118" x2="260" y2="118" stroke="#201d35" strokeWidth="2.5"/>

    {/* Bó hoa chính ở giữa */}
    <g transform="translate(130 82)">
      {/* Giấy gói kraft */}
      <polygon points="-38,-14 38,-14 14,54 -14,54" fill="#d4a373" stroke="#201d35" strokeWidth="2.8" strokeLinejoin="round"/>
      {/* Lá bạch đàn */}
      <ellipse cx="-26" cy="-18" rx="10" ry="6" transform="rotate(-35 -26 -18)" fill="#2f855a" stroke="#201d35" strokeWidth="2"/>
      <ellipse cx="26" cy="-18" rx="10" ry="6" transform="rotate(35 26 -18)" fill="#2f855a" stroke="#201d35" strokeWidth="2"/>
      {/* Hoa hồng đỏ */}
      <circle cx="-14" cy="-18" r="13" fill="#e11d48" stroke="#201d35" strokeWidth="2.4"/>
      <circle cx="14" cy="-18" r="13" fill="#f59e0b" stroke="#201d35" strokeWidth="2.4"/>
      <circle cx="0" cy="-30" r="14" fill="#ec4899" stroke="#201d35" strokeWidth="2.4"/>
      <circle cx="0" cy="-30" r="5" fill="#fbcfe8"/>
      <circle cx="14" cy="-18" r="5" fill="#78350f"/>
      {/* Nơ ruy băng đỏ */}
      <path d="M-14 20 L14 20" stroke="#dc2626" strokeWidth="6" strokeLinecap="round"/>
      <circle cx="0" cy="20" r="5" fill="#dc2626" stroke="#201d35" strokeWidth="2"/>
    </g>

    {/* Lọ hoa nhỏ bên trái */}
    <g transform="translate(48 92)">
      <rect x="-12" y="0" width="24" height="26" rx="6" fill="#bae6fd" stroke="#201d35" strokeWidth="2.2"/>
      <circle cx="-5" cy="-8" r="7" fill="#facc15" stroke="#201d35" strokeWidth="2"/>
      <circle cx="6" cy="-12" r="7" fill="#fff" stroke="#201d35" strokeWidth="2"/>
    </g>

    {/* Lọ hoa nhỏ bên phải */}
    <g transform="translate(212 92)">
      <rect x="-12" y="0" width="24" height="26" rx="6" fill="#ddd6fe" stroke="#201d35" strokeWidth="2.2"/>
      <circle cx="0" cy="-10" r="8" fill="#e11d48" stroke="#201d35" strokeWidth="2"/>
    </g>
  </svg>
}
