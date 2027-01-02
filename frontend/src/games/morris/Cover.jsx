import React from 'react'

const ink = '#201d35'

export default function MorrisCover() {
  return (
    <svg viewBox="0 0 260 156" aria-hidden="true">
      <rect width="260" height="156" fill="#c9e4ff" />
      <path d="M0 116 68 156H0zM192 0h68v52z" fill="#a2cef8" />

      {/* Khung bàn gỗ */}
      <rect x="52" y="12" width="156" height="134" rx="15" fill={ink} />
      <rect x="52" y="8" width="156" height="134" rx="15" fill="#d99a4e" stroke={ink} strokeWidth="3" />
      <rect x="61" y="16" width="138" height="118" rx="9" fill="#f5dbb3" stroke="#7c4a1d" strokeWidth="2" />

      {/* 3 vòng vuông lồng nhau */}
      <g fill="none" stroke="#5b3412" strokeWidth="2.2">
        <rect x="74" y="25" width="112" height="100" />
        <rect x="93" y="42" width="74" height="66" />
        <rect x="112" y="59" width="36" height="32" />
        <line x1="130" y1="25" x2="130" y2="59" />
        <line x1="130" y1="91" x2="130" y2="125" />
        <line x1="74" y1="75" x2="112" y2="75" />
        <line x1="148" y1="75" x2="186" y2="75" />
      </g>

      {/* Quân Đỏ tạo hàng 3 */}
      <circle cx="74" cy="25" r="7.5" fill="#e5484d" stroke={ink} strokeWidth="1.8" />
      <circle cx="130" cy="25" r="7.5" fill="#e5484d" stroke={ink} strokeWidth="1.8" />
      <circle cx="186" cy="25" r="7.5" fill="#e5484d" stroke={ink} strokeWidth="1.8" />

      {/* Quân Xanh */}
      <circle cx="93" cy="108" r="7.5" fill="#2f7df6" stroke={ink} strokeWidth="1.8" />
      <circle cx="130" cy="108" r="7.5" fill="#2f7df6" stroke={ink} strokeWidth="1.8" />
      <circle cx="148" cy="75" r="7.5" fill="#2f7df6" stroke={ink} strokeWidth="1.8" />
    </svg>
  )
}
