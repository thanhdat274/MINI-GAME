import React from 'react'

export default function Cover() {
  return <svg viewBox="0 0 260 156" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Nhảy lò cò">
    <rect width="260" height="156" fill="#4f6d52"/>
    <rect width="260" height="156" fill="url(#hs-chalk)" opacity="0.12"/>
    <defs>
      <pattern id="hs-chalk" width="12" height="12" patternUnits="userSpaceOnUse">
        <circle cx="3" cy="3" r="1" fill="#fff"/>
        <circle cx="9" cy="8" r="0.8" fill="#fff"/>
      </pattern>
    </defs>
    {/* Sân vẽ phấn nằm ngang nhìn góc nghiêng */}
    <g stroke="#fff8e7" strokeWidth="2.5" fill="none" strokeDasharray="1 0">
      <rect x="26" y="58" width="28" height="40" rx="4"/>
      <rect x="54" y="58" width="28" height="40" rx="4"/>
      <rect x="82" y="38" width="30" height="40" rx="4"/>
      <rect x="82" y="78" width="30" height="40" rx="4"/>
      <rect x="112" y="58" width="28" height="40" rx="4"/>
      <rect x="140" y="38" width="30" height="40" rx="4"/>
      <rect x="140" y="78" width="30" height="40" rx="4"/>
      <rect x="170" y="58" width="28" height="40" rx="4"/>
      <path d="M198 54 A24 24 0 0 1 198 102 Z" fill="#fff8e722"/>
    </g>
    <g fill="#fff8e7" fontFamily="sans-serif" fontWeight="700" fontSize="13" textAnchor="middle">
      <text x="40" y="83">1</text>
      <text x="68" y="83">2</text>
      <text x="97" y="63">4</text>
      <text x="97" y="103">5</text>
      <text x="126" y="83">6</text>
      <text x="155" y="63">7</text>
      <text x="155" y="103">8</text>
      <text x="184" y="83">9</text>
      <text x="208" y="83">10</text>
    </g>
    {/* Miếng sành ở ô 4 */}
    <ellipse cx="97" cy="52" rx="7" ry="4.5" fill="#d97706" stroke="#fff8e7" strokeWidth="1.5"/>
    {/* Dấu chân nhảy lò cò */}
    <g fill="#ffda50">
      <ellipse cx="126" cy="72" rx="6" ry="9" transform="rotate(-12 126 72)"/>
      <circle cx="121" cy="61" r="2.2"/>
      <circle cx="126" cy="59" r="2.2"/>
      <circle cx="131" cy="61" r="2"/>
    </g>
  </svg>
}
