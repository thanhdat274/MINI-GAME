import React from 'react'
import { CAST, companionOf, line } from '../bots.mjs'

// Bong bóng lời thoại của máy hoặc trợ lý đồng hành. `beat` đổi thì đổi câu.
export default function BotSay({ bot, companion, mood, beat = 0, text }) {
  const id = companion ? companionOf() : bot
  if (!CAST[id] || (!mood && !text)) return null
  return <div className="bot-say">
    <i aria-hidden="true">{CAST[id].icon}</i>
    <p key={(mood || '') + beat}><b>{CAST[id].name}</b> {text || line(id, mood, beat)}</p>
  </div>
}
