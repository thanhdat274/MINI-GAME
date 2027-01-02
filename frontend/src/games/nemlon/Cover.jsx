import React from 'react'

export default function NemLonCover() {
  return <svg viewBox="0 0 260 156" aria-hidden="true">
    <defs>
      <linearGradient id="nl-sky" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stopColor="#6bc8ff"/>
        <stop offset="72%" stopColor="#ffe7a8"/>
        <stop offset="100%" stopColor="#ffbe76"/>
      </linearGradient>
    </defs>
    {/* Bầu trời chiều sân nhà */}
    <rect width="260" height="156" fill="url(#nl-sky)"/>
    <circle cx="218" cy="30" r="18" fill="#fff3b0"/>
    {/* Mái ngói xa */}
    <path d="M0 98h78l16-16h52l14 16h100v58H0z" fill="#e59866" opacity=".45"/>
    {/* Sân gạch đỏ */}
    <path d="M0 124h260v32H0z" fill="#c96b43"/>
    <path d="M0 124h260" stroke="#201d35" strokeWidth="3.5"/>

    {/* Bệ gỗ xếp lon */}
    <rect x="148" y="106" width="96" height="12" rx="4" fill="#a66332" stroke="#201d35" strokeWidth="3"/>
    <rect x="158" y="118" width="10" height="16" fill="#7c4720" stroke="#201d35" strokeWidth="2.5"/>
    <rect x="224" y="118" width="10" height="16" fill="#7c4720" stroke="#201d35" strokeWidth="2.5"/>

    {/* Kim tự tháp lon đầy màu sắc */}
    <g stroke="#201d35" strokeWidth="2.8" strokeLinejoin="round">
      {/* Hàng dưới: Xanh, Đỏ pháo nổ, Xanh lá */}
      <rect x="158" y="79" width="22" height="27" rx="3" fill="#2e86de"/>
      <rect x="184" y="79" width="22" height="27" rx="3" fill="#e84142"/>
      <rect x="210" y="79" width="22" height="27" rx="3" fill="#10ac84"/>
      {/* Hàng giữa: Vàng x2, Cam */}
      <rect x="171" y="52" width="22" height="27" rx="3" fill="#ffda50"/>
      <rect x="197" y="52" width="22" height="27" rx="3" fill="#ff9f43"/>
      {/* Đỉnh tháp: Tím */}
      <rect x="184" y="25" width="22" height="27" rx="3" fill="#7444eb"/>
    </g>
    {/* Chi tiết nắp lon và nhãn */}
    <g fill="#fffdf6" opacity=".88">
      <rect x="162" y="87" width="14" height="5" rx="2"/>
      <circle cx="195" cy="92" r="5" fill="#ffda50"/>
      <rect x="214" y="87" width="14" height="5" rx="2"/>
      <text x="182" y="70" textAnchor="middle" fontSize="10" fontWeight="900" fill="#201d35">×2</text>
      <rect x="201" y="60" width="14" height="5" rx="2"/>
      <rect x="188" y="33" width="14" height="5" rx="2"/>
    </g>

    {/* Đường bay chấm bi */}
    <path d="M18 118Q72 52 136 58" fill="none" stroke="#fffdf6" strokeWidth="3.5" strokeDasharray="6 7" strokeLinecap="round"/>

    {/* Tia va chạm nhỏ */}
    <path d="M144 48l7-7m-1 14l9-2m-11-11l-2-8" stroke="#ffda50" strokeWidth="3" strokeLinecap="round"/>

    {/* Dép tổ ong vàng trắng đang bay xoay */}
    <g transform="translate(86 72) rotate(-22)">
      {/* Đế dép */}
      <rect x="-36" y="-14" width="72" height="30" rx="14" fill="#fff7d1" stroke="#201d35" strokeWidth="3.5"/>
      <rect x="-32" y="-10" width="64" height="22" rx="10" fill="#ffe680"/>
      {/* Quai dép tổ ong */}
      <path d="M-14-14h32c6 0 10 4 10 10v10c0 6-4 10-10 10h-32c-4 0-6-4-6-10v-10c0-6 2-10 6-10z" fill="#fffdf2" stroke="#201d35" strokeWidth="3"/>
      {/* Các lỗ tổ ong đặc trưng */}
      <g fill="#201d35">
        <circle cx="-8" cy="-5" r="2.5"/><circle cx="1" cy="-5" r="2.5"/><circle cx="10" cy="-5" r="2.5"/>
        <circle cx="-4" cy="2" r="2.5"/><circle cx="5" cy="2" r="2.5"/><circle cx="14" cy="2" r="2.5"/>
        <circle cx="-8" cy="8" r="2.5"/><circle cx="1" cy="8" r="2.5"/><circle cx="10" cy="8" r="2.5"/>
      </g>
    </g>
  </svg>
}
