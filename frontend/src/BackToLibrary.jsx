import React from 'react'

export default function BackToLibrary() {
  return <a className="library-link" href="/" aria-label="Về kho trò chơi">
    <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M20 12H4m7-7-7 7 7 7"/>
    </svg>
    <span>Về kho<span className="library-rest"> trò chơi</span></span>
  </a>
}
