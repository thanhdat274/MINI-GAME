import React from 'react'

export default function Cover() {
  return <svg viewBox="0 0 260 156" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Nhảy dây tập thể">
    <rect width="260" height="156" fill="#87ceeb"/>
    <rect y="106" width="260" height="50" fill="#e5b887"/>
    <line x1="0" y1="106" x2="260" y2="106" stroke="#c8945c" strokeWidth="2"/>
    {/* Dây nhảy vòng cung */}
    <path d="M40 82 Q130 148 220 82" fill="none" stroke="#ffda50" strokeWidth="4" strokeLinecap="round"/>
    {/* 2 người quay dây */}
    <g>
      <circle cx="34" cy="68" r="10" fill="#ffcdb2" stroke="#201d35" strokeWidth="2"/>
      <rect x="26" y="78" width="16" height="24" rx="6" fill="#7444eb" stroke="#201d35" strokeWidth="2"/>
      <circle cx="226" cy="68" r="10" fill="#ffcdb2" stroke="#201d35" strokeWidth="2"/>
      <rect x="218" y="78" width="16" height="24" rx="6" fill="#ef4444" stroke="#201d35" strokeWidth="2"/>
    </g>
    {/* 3 bạn đang nhảy ở giữa */}
    <g>
      <circle cx="98" cy="54" r="9" fill="#ffcdb2" stroke="#201d35" strokeWidth="2"/>
      <rect x="91" y="63" width="14" height="21" rx="5" fill="#10b981" stroke="#201d35" strokeWidth="2"/>
      <circle cx="130" cy="48" r="10" fill="#ffcdb2" stroke="#201d35" strokeWidth="2"/>
      <rect x="122" y="58" width="16" height="23" rx="5" fill="#f59e0b" stroke="#201d35" strokeWidth="2"/>
      <circle cx="162" cy="54" r="9" fill="#ffcdb2" stroke="#201d35" strokeWidth="2"/>
      <rect x="155" y="63" width="14" height="21" rx="5" fill="#3b82f6" stroke="#201d35" strokeWidth="2"/>
    </g>
    {/* Bóng dưới sân */}
    <ellipse cx="98" cy="112" rx="10" ry="3" fill="#00000025"/>
    <ellipse cx="130" cy="112" rx="12" ry="3.5" fill="#00000025"/>
    <ellipse cx="162" cy="112" rx="10" ry="3" fill="#00000025"/>
  </svg>
}
