import { remember } from './returnPlay'
import { currentRoute, listenRoutes } from './navigation.js'
import React, { useState, useEffect } from 'react'
import { createRoot } from 'react-dom/client'
import { accountInfo } from './api'
import { guestName, read, save } from './storage'
import { LoadGuard, Update } from './Install'
import { setOffline } from './pwa'
import './pwa.css'
import Account from './Account'
import ThemeToggle from './ThemeToggle'
import BackToLibrary from './BackToLibrary'
const Memory = React.lazy(()=>import('./games/memory/Memory'))
const Caro = React.lazy(()=>import('./games/caro/Caro'))
import Home, { categories, padImage } from './Home'
import Sidebar, { DesktopSidebar } from './Sidebar'
import Guide from './hall/Guide'
import HowToPlay from './hall/HowToPlay'
const Leaderboard = React.lazy(()=>import('./hall/Leaderboard'))
import './styles.css'
import './hall/hall.css'
const Friends = React.lazy(()=>import('./site/Friends'))
const Events = React.lazy(()=>import('./site/Events'))
const Profile = React.lazy(()=>import('./site/Profile'))
const Party = React.lazy(()=>import('./site/Party'))
import Pulse from './site/Pulse'
import Moment from './site/Moment'
import { syncResults } from './results'
import { setPlayer } from './site'
import './site/site.css'
import './site/events.css'
import './sidebar.css'
import {useGameViewport} from './useGameViewport'

const Admin=React.lazy(()=>import('./site/Admin'))
const Arena = React.lazy(()=>import('./site/Arena'))
const Shop = React.lazy(()=>import('./site/Shop'))
const Daily = React.lazy(()=>import('./site/Daily'))
const Guess = React.lazy(()=>import('./games/guess/Guess'))
const Mandarin = React.lazy(()=>import('./games/mandarin/Mandarin'))
const Marbles = React.lazy(()=>import('./games/marbles/Marbles'))
const Chain = React.lazy(()=>import('./games/chain/Chain'))
const Ship = React.lazy(()=>import('./games/ship/Ship'))
const Ludo = React.lazy(()=>import('./games/ludo/Ludo'))
const Chess = React.lazy(()=>import('./games/chess/Chess'))
const Sudoku = React.lazy(()=>import('./games/sudoku/Sudoku'))
const Stars = React.lazy(()=>import('./games/stars/Stars'))
const Snake = React.lazy(()=>import('./games/snake/Snake'))
const games = new Map([
  ['/UNO',[React.lazy(()=>import('./games/Prism')),'UNO']],
  ['/keo-co',[React.lazy(()=>import('./games/tug/Tug')),'Kéo co']],
  ['/duoi-hinh-bat-chu',[React.lazy(()=>import('./games/rebus/Rebus')),'Đuổi hình bắt chữ']],
  ['/ban-bi',[Marbles,'Bắn bi']],
  ['/dat-bom',[React.lazy(()=>import('./games/bomb/Bomb')),'Đặt bom mê cung']],
  ['/ban-ga',[React.lazy(()=>import('./games/chicken/Chicken')),'Bắn gà vũ trụ']],
  ['/ban-cung',[React.lazy(()=>import('./games/archery/Archery')),'Bắn cung']],
  ['/ran-san-moi',[Snake,'Rắn săn mồi online']],
  ['/co-ty-phu',[React.lazy(()=>import('./games/typhu/TyPhu')),'Cờ tỷ phú']],
  ['/noi-hinh',[React.lazy(()=>import('./games/link/Link')),'Nối hình']],
  ['/do-min',[React.lazy(()=>import('./games/mines/Mines')),'Dò mìn']],
  ['/2048',[Stars,'2048']],
  ['/lat-anh', [Memory,'Lật ảnh']],
  ['/doan-tu', [Guess,'Đoán từ']],
  ['/co-caro', [Caro,'Cờ caro']],
  ['/o-an-quan', [Mandarin,'Ô ăn quan']],
  ['/noi-tu',[Chain,'Nối từ']],
  ['/noi-tu-viet',[Chain,'Nối từ tiếng Việt']],
  ['/ban-tau',[Ship,'Bắn tàu']],
  // Đường dẫn có đuôi -2d, -3d là link cũ, vẫn mở đúng bàn đó.
  ...['','-2d','-3d'].flatMap(end => [['/ca-ngua'+end,[Ludo,'Cờ cá ngựa']],['/co-vua'+end,[Chess,'Cờ vua']]]),
  ['/co-tuong',[React.lazy(()=>import('./games/xiangqi/Xiangqi')),'Cờ tướng']],
  ['/sudoku',[Sudoku,'Sudoku']]
])

// Bắn tàu có thanh đầu trang riêng nên tự đặt nút Cách chơi.
const guideOf = route => {
  const [path, query = ''] = route.split('?')
  const clean = path.slice(1).replace(/-(2d|3d)$/, '')
  if (clean === 'noi-tu') return new URLSearchParams(query).get('lang') === 'vi' ? 'noi-tu-viet' : 'noi-tu-anh'
  return clean
}

const pages = new Map([
  ['ho-so',[Profile,'Trang cá nhân']],
  ['huong-dan',[Guide,'Hướng dẫn chơi']],
  ['bang-xep-hang',[Leaderboard,'Bảng xếp hạng']],
  ['thu-thach',[Daily,'Thử thách']],
  ['quan-tri',[Admin,'Quản trị']],
  ['dau-truong',[Arena,'Đấu trường']],
  ['cua-hang',[Shop,'Cửa hàng']],
  ['su-kien',[Events,'Sự kiện']],
  ['ban-be',[Friends,'Bạn bè']],
  ['dem-hoi',[Party,'Đêm hội']]
])

function App() {
  const [me, setMe] = useState()
  const member = me && me.name
  const [open, setOpen] = useState(false)
  const [menu, setMenu] = useState(false)
  const [route, setRoute] = useState(currentRoute)
  const [, section, page] = route.split('?')[0].split('/')
  const [Page, pageTitle] = pages.get(section) || []
  const [Game, title] = games.get(route.split('?')[0]) || [null,pageTitle || (section === 'the-loai' && categories.find(c => c.id === page)?.name) || 'Kho game']
  useGameViewport(Game)
  useEffect(() => {
    function navigate() {
      setRoute(currentRoute())
      setMenu(false)
      window.scrollTo(0, 0)
    }
    return listenRoutes(navigate)
  }, [])
  useEffect(() => {
    document.title = title + ' • Chơi Vui'
  }, [title])
  useEffect(() => {
    // Mất mạng thì dùng tài khoản lần trước, để kỷ lục và ván đang lưu không chuyển sang tên khách.
    accountInfo().then(setMe).catch(() => {
      let last
      try { last = JSON.parse(read('cvMe')) } catch { /* Dữ liệu hỏng thì coi như khách. */ }
      setOffline(true)
      setMe({ ...last, offline: true })
    })
  }, [])
  useEffect(() => {
    if (!me) return
    if (!me.offline) return save('cvMe', JSON.stringify({ name: me.name, nick: me.nick, avatar: me.avatar }))
    // Có mạng lại thì hỏi máy chủ. Đang trong ván mà tên khác thì chờ ra ngoài mới đổi.
    let active = true
    const again = () => { if (!document.hidden) accountInfo().then(next => {
      if (!active) return
      setOffline(false)
      if (!Game || next.name === me.name) setMe(next)
    }, () => {}) }
    const firstRetry = setTimeout(again, 3000)
    const timer = setInterval(again, 15000)
    window.addEventListener('online', again)
    return () => { active = false; clearTimeout(firstRetry); clearInterval(timer); window.removeEventListener('online', again) }
  }, [me, Game])
  // Đăng nhập xong thì đọc thêm tên hiển thị.
  const change = name => name ? accountInfo().then(setMe, () => setMe({ name })) : setMe({})
  useEffect(() => {
    if (!me) return
    syncResults()
    window.addEventListener('online',syncResults)
    return ()=>window.removeEventListener('online',syncResults)
  }, [me])
  useEffect(() => {
    if (me && Game) remember({type:member?'user':'guest',name:member || guestName}, section==='noi-tu-viet'?'noi-tu':section)
  }, [me,Game,member,section])
  if (!me) return <p>Đang tải…</p>
  const player = { name: member || guestName, type: member ? 'user' : 'guest', nick: me.nick || member || guestName }
  setPlayer(player) // Trước khi các trang con gọi máy chủ.
  const side = { links: [...pages].filter(([path])=>path!=='quan-tri'||me.admin).map(([path,[,label]]) => [path,label]), section, page, name: player.nick, member,
    onAccount: () => { setMenu(false); setOpen(true) } }
  return <>
    <DesktopSidebar {...side}/>
    <header><nav>
      <button type="button" className="menu-open" aria-label="Mở menu" aria-haspopup="dialog" onClick={() => setMenu(true)}>
        <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg>
      </button>
      <a href="/" id="logo"><img width="51" height="46" alt="" src={padImage}/> Chơi<span>Vui</span></a>
      <div className="nav-actions">
        <ThemeToggle/>
        <button id="profile" aria-haspopup="dialog" onClick={() => setOpen(true)}>
          {member ? player.nick : guestName + ' · Đăng nhập'}
        </button>
      </div>
    </nav></header>
    {!Game && <Update/>}
    <LoadGuard at={route}>{Game ? <>
      {Game!==Ship && <div className="back" role="navigation" aria-label={title}><BackToLibrary/><strong className="game-caption">{title}</strong>{guideOf(route) && <HowToPlay id={guideOf(route)}/>}</div>}
      <React.Suspense fallback={<main>Đang tải trò chơi…</main>}>
        <Game key={(Game===Chain ? 'chain' : route)+player.type + player.name} player={player}/>
      </React.Suspense>
    </> : Page ? <React.Suspense fallback={<main>Đang tải…</main>}><Page key={section+player.type+player.name+(section === 'ho-so' ? route : '')} page={page} player={player} onAccount={side.onAccount} onProfile={({ name, avatar }) => setMe(old => ({ ...old, nick: name, avatar }))}/></React.Suspense> : <Home key={player.type + player.name} player={player} section={section} page={page}/>}</LoadGuard>
    <Pulse key={player.type + player.name + 'pulse'} section={section}/>
    <Moment/>
    {menu && <Sidebar {...side} close={() => setMenu(false)}/>}
    {open && <Account member={member} nick={player.nick} onChange={change} close={() => setOpen(false)}/>}
  </>
}

createRoot(document.getElementById('root')).render(<App/>)
