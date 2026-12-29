import React from 'react'
import { SKINS } from './skins.mjs'

// Hình xem trước mẫu cung hoặc mũi tên trong Cửa hàng.
export default function SkinArt({ id }) {
  const s = SKINS.find(skin => skin.id === id)
  return <svg viewBox="0 0 120 72" width="120" height="72" aria-hidden="true" fill="none" strokeLinecap="round" strokeLinejoin="round">
    <rect width="120" height="72" rx="12" fill="#5d5488"/>
    {s.slot === 'bow' ? <>
      <path d="M14 47 60 57 106 47" stroke={s.cord} strokeWidth="1.500"/>
      <path d="M14 47Q18 30 44 25M106 47Q102 30 76 25" stroke={s.limb} strokeWidth="6"/>
      <path d="M42 25Q60 13 78 25" stroke={s.riser} strokeWidth="10"/>
    </> : <>
      <path d="M8 36H44" stroke={s.trail} strokeWidth="9" opacity=".6"/>
      <path d="M30 36H98" stroke={s.shaft} strokeWidth="5"/>
      <path d="M96 27 112 36 96 45Z" fill="#fffdf6"/>
      <path d="M28 36 18 25H34L44 36 34 47H18Z" fill="#ff4d6d"/>
    </>}
  </svg>
}
