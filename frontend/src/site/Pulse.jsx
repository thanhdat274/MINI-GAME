import { goTo } from '../navigation.js'
import React, { useEffect, useState } from 'react'
import { GAMES } from '../progress.mjs'
import { enterRoom, readLink } from '../rooms'
import { partyCode } from './partyCode'
import { errorText, post } from '../site'

const ownPages = ['thu-thach', 'ban-be', 'dem-hoi']
const placeOf = section => Object.keys(GAMES).find(game => GAMES[game].path.replace(/-2d$/, '') === section?.replace(/-[23]d$|-viet$/, '')) || (ownPages.includes(section) ? section : 'home')

// Báo "đang online" và hiện lời mời ở mọi trang.
export default function Pulse({ section }) {
  const [news, setNews] = useState({ invites: [], asks: [] })
  const [error, setError] = useState('')
  const place = placeOf(section)
  useEffect(() => {
    let active = true, timer
    const beat = () => {
      if (document.hidden) { timer = setTimeout(beat, 5000); return }
      post('hub/pulse', { place }).then(data => { if (active) setNews(data) }, () => {})
        .finally(() => { if (active) timer = setTimeout(beat, 15000) })
    }
    beat()
    return () => { active = false; clearTimeout(timer) }
  }, [place])
  const drop = id => {
    setNews(old => ({ ...old, invites: old.invites.filter(i => i.id !== id) }))
    post('hub/dismiss', { id }).catch(() => {})
  }
  async function accept({ id, path }) {
    setError('')
    const [game, code] = readLink(path)
    try {
      if (game) await enterRoom(game, code)
      else goTo(path)
      drop(id)
    } catch (err) { setError(errorText(err)) }
  }
  const party = partyCode()
  return <div className="site-news" aria-live="polite">
    {news.invites.map(invite => <div key={invite.id}>
      <p><b>{invite.name}</b> rủ bạn chơi {invite.title}</p>
      <button className="primary" onClick={() => accept(invite)}>Vào chơi</button><button onClick={() => drop(invite.id)}>Bỏ qua</button>
    </div>)}
    {news.asks.length > 0 && section !== 'ban-be' && <div><p><b>{news.asks[0].name}</b> muốn kết bạn</p><a className="site-button" href="/ban-be">Xem</a></div>}
    {error && <div><p role="alert">{error}</p></div>}
    {party && section !== 'dem-hoi' && <a className="site-button" href="/dem-hoi">🎪 Về Đêm hội</a>}
  </div>
}
