import React from 'react'
import { CAST, line } from '../bots.mjs'

// Bong bóng lời thoại của máy. `beat` đổi thì đổi câu.
export default function BotSay({ bot, mood, beat = 0 }) {
  if (!CAST[bot] || !mood) return null
  return <div className="bot-say">
    <i aria-hidden="true">{CAST[bot].icon}</i>
    <p key={mood + beat}><b>{CAST[bot].name}</b> {line(bot, mood, beat)}</p>
  </div>
}
