import { goTo } from '../navigation.js'
import React, { useEffect, useState } from 'react'
import { GAMES } from '../progress.mjs'
import { enterRoom, readLink } from '../rooms'
import { partyCode } from './partyCode'
import { errorText, post, getPlayer } from '../site'

const ownPages = ['thu-thach', 'ban-be', 'dem-hoi']
const placeOf = section => Object.keys(GAMES).find(game => GAMES[game].path.replace(/-2d$/, '') === section?.replace(/-[23]d$|-viet$/, '')) || (ownPages.includes(section) ? section : 'home')

// Báo "đang online" và hiện lời mời ở mọi trang.
export default function Pulse({ section }) {
  const [news, setNews] = useState({ invites: [], asks: [] })
  const [error, setError] = useState('')
  const [arrivals,setArrivals]=useState([])
  useEffect(()=>{
    const hide=()=>setArrivals([])
    window.addEventListener('friend-alerts',hide)
    const timer=arrivals.length ? setTimeout(hide,9000) : null
    return ()=>{clearTimeout(timer);window.removeEventListener('friend-alerts',hide)}
  },[arrivals])
  const place = placeOf(section)
  useEffect(() => {
    let active = true, timer
    const beat = () => {
      if (document.hidden) { timer = setTimeout(beat, 5000); return }
      post('hub/pulse', { place }).then(data => { if (!active) return
        setNews(data)
        try {
          const {type,name}=getPlayer()
          const key='friends-online:'+type+':'+name
          const old=JSON.parse(sessionStorage.getItem(key))
          const online=data.online||[]
          sessionStorage.setItem(key,JSON.stringify(online.map(f=>f.code)))
          if(old && localStorage.getItem('friend-alerts')!=='off'){
            const joined=online.filter(f=>!old.includes(f.code))
            if(joined.length) setArrivals(joined)
          }
        } catch { /* Trình duyệt chặn lưu phiên. */ } }, () => {})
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
    {arrivals.length>0 && <div><p><b>{arrivals[0].name}</b>{arrivals.length>1?' và '+(arrivals.length-1)+' bạn khác':''} vừa online</p>
      <a className="site-button" href="/ban-be">Mời chơi</a><button onClick={()=>setArrivals([])}>Đóng</button></div>}
    {news.invites.map(invite => <div key={invite.id}>
      <p><b>{invite.name}</b> rủ bạn chơi {invite.title}</p>
      <button className="primary" onClick={() => accept(invite)}>Vào chơi</button><button onClick={() => drop(invite.id)}>Bỏ qua</button>
    </div>)}
    {news.asks.length > 0 && section !== 'ban-be' && <div><p><b>{news.asks[0].name}</b> muốn kết bạn</p><a className="site-button" href="/ban-be">Xem</a></div>}
    {error && <div><p role="alert">{error}</p></div>}
    {party && section !== 'dem-hoi' && <a className="site-button" href="/dem-hoi">🎪 Về Đêm hội</a>}
  </div>
}
