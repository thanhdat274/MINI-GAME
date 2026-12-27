import React from 'react'

export default function SoundButton({ sound }) {
  const label = sound.enabled ? 'Tắt âm thanh' : 'Bật âm thanh'
  return <button className="sound-toggle" title={label} aria-label={label}
    aria-pressed={sound.enabled} onClick={sound.toggle}>
    <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor"/>
      <path d={sound.enabled ? 'M16 8q4 4 0 8M19 5q7 7 0 14' : 'M16 9l6 6m0-6-6 6'}/>
    </svg>
  </button>
}


