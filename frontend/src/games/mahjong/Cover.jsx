import React from 'react'

export default function MahjongCover() {
  return (
    <svg viewBox="0 0 260 156" aria-hidden="true">
      {/* Jade table background */}
      <rect width="260" height="156" fill="#0f4c3a" />
      <rect x="10" y="10" width="240" height="136" rx="14" fill="#15634b" stroke="#d9b35f" strokeWidth="2.5" strokeOpacity="0.65" />
      <circle cx="130" cy="78" r="64" fill="#1b7a5c" opacity="0.45" />

      {/* Bottom layer (z=0) stacked tiles */}
      <g stroke="#1b1936" strokeWidth="3" strokeLinejoin="round">
        {/* Back-left tile */}
        <rect x="34" y="64" width="54" height="68" rx="9" fill="#1e7b5a" />
        <rect x="30" y="57" width="54" height="68" rx="9" fill="#e8dcc4" />
        <rect x="28" y="53" width="54" height="68" rx="9" fill="#f7eedc" />

        {/* Back-right tile */}
        <rect x="176" y="64" width="54" height="68" rx="9" fill="#1e7b5a" />
        <rect x="172" y="57" width="54" height="68" rx="9" fill="#e8dcc4" />
        <rect x="170" y="53" width="54" height="68" rx="9" fill="#f7eedc" />

        {/* Middle-left tile (Bamboo / Sách) */}
        <rect x="58" y="48" width="58" height="74" rx="10" fill="#238c67" />
        <rect x="54" y="42" width="58" height="74" rx="10" fill="#eadec7" />
        <rect x="52" y="38" width="58" height="74" rx="10" fill="#fffaf0" />
        {/* Bamboo stalks */}
        <g stroke="#15803d" strokeWidth="4.5" strokeLinecap="round">
          <line x1="70" y1="53" x2="70" y2="96" />
          <line x1="81" y1="53" x2="81" y2="96" />
          <line x1="92" y1="53" x2="92" y2="96" />
        </g>
        <g stroke="#4ade80" strokeWidth="2" strokeLinecap="round">
          <line x1="67" y1="74" x2="73" y2="74" />
          <line x1="78" y1="74" x2="84" y2="74" />
          <line x1="89" y1="74" x2="95" y2="74" />
        </g>

        {/* Middle-right tile (Flower / Hoa) */}
        <rect x="150" y="48" width="58" height="74" rx="10" fill="#238c67" />
        <rect x="146" y="42" width="58" height="74" rx="10" fill="#eadec7" />
        <rect x="144" y="38" width="58" height="74" rx="10" fill="#fffaf0" />
        {/* Plum blossom */}
        <g transform="translate(173 75)" stroke="none">
          <circle cx="0" cy="-11" r="8" fill="#ec4899" />
          <circle cx="10.5" cy="-3.5" r="8" fill="#f472b6" />
          <circle cx="6.5" cy="9" r="8" fill="#ec4899" />
          <circle cx="-6.5" cy="9" r="8" fill="#f472b6" />
          <circle cx="-10.5" cy="-3.5" r="8" fill="#ec4899" />
          <circle cx="0" cy="0" r="5.5" fill="#fde047" />
        </g>

        {/* Top apex tile (Red Dragon / Hồng Trung) */}
        <rect x="104" y="30" width="60" height="78" rx="11" fill="#1e7b5a" />
        <rect x="100" y="24" width="60" height="78" rx="11" fill="#e8dcc4" />
        <rect x="97" y="19" width="60" height="78" rx="11" fill="#fffdf7" />
        {/* Gold inner frame */}
        <rect x="103" y="25" width="48" height="66" rx="6" fill="none" stroke="#e5c158" strokeWidth="1.5" />
        {/* Red Dragon character 中 */}
        <g stroke="#dc2626" strokeWidth="5" strokeLinecap="round" fill="none">
          <rect x="114" y="42" width="26" height="19" rx="2" />
          <line x1="127" y1="33" x2="127" y2="82" />
        </g>
      </g>
    </svg>
  )
}
