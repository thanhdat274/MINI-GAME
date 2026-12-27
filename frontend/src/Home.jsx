import React, { useState } from 'react'
import { read, save } from './storage'
import logo from './logo'
import './home.css'

export const padImage = 'data:image/svg+xml,' + encodeURIComponent(
  logo.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ')
)

function Cards() {
  return <svg viewBox="0 0 260 156" aria-hidden="true" stroke="#201d35" strokeWidth="4" strokeLinejoin="round">
    <g transform="rotate(-16 102 80)">
      <rect x="55" y="25" width="88" height="116" rx="12" fill="#5025af"/>
      <rect x="55" y="19" width="88" height="116" rx="12" fill="#8750ec"/>
      <path fill="#ffda50" d="M99 45l10 21 23 3-17 16 4 23-20-11-21 11 5-23-17-16 23-3z"/>
    </g>
    <g transform="rotate(14 165 81)">
      <rect x="120" y="25" width="88" height="116" rx="12" fill="#c9baff"/>
      <rect x="120" y="19" width="88" height="116" rx="12" fill="#fffdf6"/>
      <circle cx="164" cy="78" r="30" fill="#ffda50"/>
      <path strokeLinecap="round" d="M154 69v6m20-6v6m-21 10q11 15 22 0" fill="none"/>
    </g>
  </svg>
}

function CaroCover() {
  return <svg viewBox="0 0 260 156" aria-hidden="true" style={{backgroundColor:'#79ddc5'}}>
    <g transform="rotate(-9 130 78)" stroke="#201d35" strokeWidth="4" strokeLinecap="round">
      <rect x="69" y="20" width="122" height="122" rx="15" fill="#318c89"/>
      <rect x="69" y="14" width="122" height="122" rx="15" fill="#fffcf3"/>
      <path d="M110 20v110m40-110v110M75 55h110M75 95h110" strokeWidth="2"/>
      <path d="M82 27l16 16m0-16L82 43m40 24l16 16m0-16l-16 16m40 24l16 16m0-16l-16 16" stroke="#e63e64" strokeWidth="7"/>
      <g fill="none" stroke="#7046d5" strokeWidth="6"><circle cx="170" cy="35" r="11"/><circle cx="90" cy="115" r="11"/><circle cx="130" cy="35" r="11"/></g>
    </g>
  </svg>
}

function WordsCover() {
  return <svg viewBox="0 0 260 156" aria-hidden="true" style={{backgroundColor:'#ffab87'}}>
    <g stroke="#201d35" strokeWidth="4" strokeLinejoin="round">
      <g transform="rotate(-10 100 65)">
        <path d="M53 24h116q12 0 12 12v45q0 12-12 12H99L74 112V93H53q-12 0-12-12V36q0-12 12-12Z" fill="#fffdf6"/>
        <text x="110" y="72" fill="#7444de" fontWeight="900" fontSize="40" stroke="none" textAnchor="middle">NỐI</text>
      </g>
      <g transform="rotate(9 170 99)">
        <path d="M124 70h88q12 0 12 12v33q0 12-12 12h-8v17l-26-17h-54q-12 0-12-12V82q0-12 12-12Z" fill="#ffda50"/>
        <text x="168" y="111" fill="#201d35" fontWeight="900" fontSize="34" stroke="none" textAnchor="middle">TỪ</text>
      </g>
      <path d="M62 119l5 10 11 4-11 4-5 10-4-10-11-4 11-4z" fill="#98edc9"/>
    </g>
  </svg>
}

function ShipCover() {
  return <svg viewBox="0 0 260 156" aria-hidden="true" shapeRendering="crispEdges" style={{backgroundColor:'#6fc3f2'}}>
    <path fill="#fffdf6" d="M20 32h12v-8h28v8h16v8H20zM186 24h16v-8h24v8h14v8h-54z"/>
    <path fill="#201d35" d="M118 24h8v20h24v16h20v20h58v8h-8v16h-8v16h-8v12H56v-12h-8v-16h-8V80h50V60h12V44h16z"/>
    <path fill="#e63e64" d="M126 24h28v14h-28z"/>
    <path fill="#dfe6ee" d="M108 50h36v16h20v18h-68V66h12z"/>
    <path fill="#57748c" d="M114 56h8v8h-8zm14 0h8v8h-8zm-24 16h8v6h-8zm16 0h8v6h-8zm16 0h8v6h-8z"/>
    <path fill="#8fa3b5" d="M48 88h172v8h-8v8H56v-8h-8z"/>
    <path fill="#e63e64" d="M56 104h148v12h-8v8H64v-8h-8z"/>
    <path fill="#201d35" d="M56 68h28v12H56zM40 70h20v5H40zM176 68h28v12h-28zM200 70h22v5h-22z"/>
    <path fill="#2472a8" d="M0 122h20v-6h30v6h30v-6h36v6h30v-6h36v6h30v-6h30v6h18v34H0z"/>
    <path fill="#8fdcff" d="M14 134h30v4H14zm70 8h40v4H84zm80-10h28v4h-28zm42 12h34v4h-34z"/>
  </svg>
}

const catalog = [
  {id:'memory',path:'lat-anh',name:'Lật ảnh',detail:'1 người · Trí nhớ',Cover:Cards},
  {id:'caro',path:'co-caro',name:'Cờ caro',detail:'1–2 người · Chiến thuật',Cover:CaroCover},
  {id:'words',path:'noi-tu',name:'Nối từ',detail:'1–12 người · Anh / Việt',Cover:WordsCover},
  {id:'ship',path:'ban-tau',name:'Bắn tàu',detail:'1–2 người · Chiến thuật',Cover:ShipCover}
]

export default function Home({ player }) {
  const key = id => JSON.stringify(['favorite',id,player.type,player.name])
  const [liked,setLiked] = useState(() => Object.fromEntries(catalog.map(g=>[g.id,read(key(g.id))==='1'])))
  const [favorites,setFavorites] = useState(false)
  const [query,setQuery] = useState('')
  const search = query.trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f\s]/g,'')
  const visible = catalog.filter(g=>(!favorites || liked[g.id]) && g.path.replace('-','').includes(search))
  return <main className="home">
    <div className="hero">
      <small>✦ KHO MINI GAME</small>
      <h1>Chơi là vui!</h1>
      <p>Khám phá và lưu trò chơi bạn thích.</p>
      <button onClick={() => document.getElementById('library').scrollIntoView({behavior:'smooth'})}>Khám phá kho game ↓</button>
      <div className="illustration" aria-hidden="true">
        <i>✦</i><i>★</i><i>✦</i><i>●</i><img src={padImage} alt=""/>
      </div>
    </div>
    <div id="library">
      <h2>Kho trò chơi</h2>
      <input type="search" value={query} aria-label="Tìm trò chơi" placeholder="Tìm trò chơi..." onChange={e=>setQuery(e.target.value)}/>
      <button className={favorites ? 'active' : ''} aria-pressed={favorites} onClick={()=>setFavorites(!favorites)}>
        {favorites ? '♥' : '♡'} Yêu thích
      </button>
    </div>
    <div className="catalog">{visible.map(({id,path,name,detail,Cover}) => <article key={id} className="gameCard">
      <a href={'#/'+path}>
        <Cover/>
        <strong>{name}</strong>
        <footer>{detail}</footer>
      </a>
      <button aria-label={'Yêu thích '+name} aria-pressed={liked[id]} onClick={()=>{
        save(key(id),liked[id] ? '0' : '1')
        setLiked({...liked,[id]:!liked[id]})
      }}>{liked[id] ? '♥' : '♡'}</button>
    </article>)}</div>
    {!visible.length && <p>{favorites && !Object.values(liked).some(Boolean) ? 'Chưa có trò yêu thích. Bấm ♡ trên thẻ trò chơi để lưu.' : 'Không tìm thấy trò chơi phù hợp.'}</p>}
  </main>
}
