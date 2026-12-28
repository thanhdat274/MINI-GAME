import React, { useState, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { accountRequest } from './api'
import { guestName } from './storage'
import Account from './Account'
import ThemeToggle from './ThemeToggle'
import BackToLibrary from './BackToLibrary'
import Memory from './games/memory/Memory'
import Caro from './games/caro/Caro'
import Home, { padImage } from './Home'
import Guide from './hall/Guide'
import HowToPlay from './hall/HowToPlay'
import Leaderboard from './hall/Leaderboard'
import './styles.css'
import './hall/hall.css'
import Friends from './site/Friends'
import Party from './site/Party'
import Pulse from './site/Pulse'
import Moment from './site/Moment'
import { setPlayer } from './site'
import './site/site.css'

const Daily = React.lazy(()=>import('./site/Daily'))
const Guess = React.lazy(()=>import('./games/guess/Guess'))
const Mandarin = React.lazy(()=>import('./games/mandarin/Mandarin'))
const Chain = React.lazy(()=>import('./games/chain/Chain'))
const Ship = React.lazy(()=>import('./games/ship/Ship'))
const Ludo = React.lazy(()=>import('./games/ludo/Ludo'))
const Ludo2D = props => <Ludo {...props} initialMode="2d"/>
const Ludo3D = props => <Ludo {...props} initialMode="3d"/>
const Chess = React.lazy(()=>import('./games/chess/Chess'))
const Chess2D = props => <Chess {...props} initialMode="2d"/>
const Chess3D = props => <Chess {...props} initialMode="3d"/>
const games = new Map([
  ['#/lat-anh', [Memory,'Lật ảnh']],
  ['#/doan-tu', [Guess,'Đoán từ']],
  ['#/co-caro', [Caro,'Cờ caro']],
  ['#/o-an-quan', [Mandarin,'Ô ăn quan']],
  ['#/noi-tu',[Chain,'Nối từ']],
  ['#/noi-tu-viet',[Chain,'Nối từ tiếng Việt']],
  ['#/ban-tau',[Ship,'Bắn tàu']],
  ['#/ca-ngua-2d',[Ludo2D,'Cờ cá ngựa 2D']],
  ['#/ca-ngua-3d',[Ludo3D,'Cờ cá ngựa 3D']],
  ['#/co-vua-2d',[Chess2D,'Cờ vua 2D']],
  ['#/co-vua-3d',[Chess3D,'Cờ vua 3D']]
])

// Nối từ và Bắn tàu có thanh đầu trang riêng nên tự đặt nút Cách chơi.
const guideOf = path => ({'#/lat-anh':'lat-anh','#/co-caro':'co-caro','#/doan-tu':'doan-tu','#/o-an-quan':'o-an-quan'})[path] || (path.startsWith('#/co-vua') ? 'co-vua' : 'ca-ngua')

const pages = new Map([
  ['huong-dan',[Guide,'Hướng dẫn chơi']],
  ['bang-xep-hang',[Leaderboard,'Bảng xếp hạng']],
  ['thu-thach',[Daily,'Thử thách']],
  ['ban-be',[Friends,'Bạn bè']],
  ['dem-hoi',[Party,'Đêm hội']]
])

function App() {
  const [member, setMember] = useState()
  const [open, setOpen] = useState(false)
  const [route, setRoute] = useState(location.hash)
  const [, section, page] = route.split('?')[0].split('/')
  const [Page, pageTitle] = pages.get(section) || []
  const [Game, title] = games.get(route.split('?')[0]) || [null,pageTitle || 'Kho game']
  useEffect(() => {
    function navigate() {
      setRoute(location.hash)
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [])
  useEffect(() => {
    document.title = title + ' • Chơi Vui'
  }, [title])
  useEffect(() => {
    accountRequest('me').then(setMember).catch(() => setMember(null))
  }, [])
  if (member === undefined) return <p>Đang tải…</p>
  const player = { name: member || guestName, type: member ? 'user' : 'guest' }
  setPlayer(player) // Trước khi các trang con gọi máy chủ.
  return <>
    <header><nav>
      <a href="#/" id="logo"><img width="51" height="46" alt="" src={padImage}/> Chơi<span>Vui</span></a>
      <div className="nav-links">{[...pages].map(([path,[,label]])=>
        <a key={path} href={'#/'+path} aria-current={section===path ? 'page' : undefined}>{label}</a>)}</div>
      <div className="nav-actions">
        <ThemeToggle/>
        <button id="profile" aria-haspopup="dialog" onClick={() => setOpen(true)}>
          {member || guestName + ' · Đăng nhập'}
        </button>
      </div>
    </nav></header>
    {Game ? <>
      {Game!==Chain && Game!==Ship && <div className="back"><BackToLibrary/><HowToPlay id={guideOf(route.split('?')[0])}/></div>}
      <React.Suspense fallback={<main>Đang tải trò chơi…</main>}>
        <Game key={route+player.type + player.name} player={player}/>
      </React.Suspense>
    </> : Page ? <React.Suspense fallback={<main>Đang tải…</main>}><Page key={section+player.type+player.name} page={page}/></React.Suspense> : <Home key={player.type + player.name} player={player}/>}
    <Pulse key={player.type + player.name + 'pulse'} section={section}/>
    <Moment/>
    {open && <Account member={member} onChange={setMember} close={() => setOpen(false)}/>}
  </>
}

createRoot(document.getElementById('root')).render(<App/>)
