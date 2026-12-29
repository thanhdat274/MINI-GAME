import React, { useEffect, useRef } from 'react'
import { catalog, categories, padImage } from './Home'
import ThemeToggle from './ThemeToggle'

const icons = {
  'quan-tri': <path d="M3 3v18h18M7 16v-4m5 4V5m5 11V9"/>,
  'dau-truong': <path d="M4 4l4 1 12 14-2 2L5 8zM20 4l-4 1-4 5M9 13l-6 6 2 2 6-6M14 20l6-6M4 14l6 6"/>,
  'cua-hang': <path d="M4 8h16l1 13H3zM8 10V6a4 4 0 0 1 8 0v4"/>,
  'su-kien': <path d="M4 10h16v11H4zM2 6h20v4H2zM12 6v15M12 6C4 6 6-2 12 6C18-2 20 6 12 6"/>,
  'ho-so': <path d="M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-5 3-7 8-7s8 2 8 7"/>,
  '': <path d="M7 7h10a5 5 0 0 1 5 5v2a4 4 0 0 1-7 2.500H9A4 4 0 0 1 2 14v-2a5 5 0 0 1 5-5zM8 10v4M6 12h4M16 11h.01M18 13h.01"/>,
  'huong-dan': <path d="M12 6c-3-2-6-2-9-1v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zM12 6v14"/>,
  'bang-xep-hang': <path d="M8 4h8v6a4 4 0 0 1-8 0zM8 6H4c0 4 2 5 4 5M16 6h4c0 4-2 5-4 5M12 14v5M8 20h8"/>,
  'thu-thach': <path d="M4 6h16v14H4zM4 11h16M8 3v5M16 3v5M9 15l2 2 4-3"/>,
  'ban-be': <path d="M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c0-5 3-7 7-7s7 2 7 7M16 4a4 4 0 0 1 0 7M18 14c3 1 4 3 4 7"/>,
  'dem-hoi': <path d="M3 21 8 8l8 8zM14 7c0-2 1-3 3-3M17 11c2-1 3 0 4 1M12 3v1M20 7h.01"/>
}

function Body({ links, section = '', page, name, member, onAccount, close }) {
  return <div className="side-body">
    <div className="side-head">
      <a href="/" className="side-logo"><img width="40" height="36" alt="" src={padImage}/> Chơi<span>Vui</span></a>
      {close && <button type="button" aria-label="Đóng menu" onClick={close}>×</button>}
    </div>
    <div className="side-scroll">
      <nav aria-label="Trang">{[['', 'Chơi'], ...links].map(([path, label]) =>
        <a key={path} href={'/' + path} aria-current={section === path ? 'page' : undefined}>
          <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">{icons[path]}</svg>
          {label}
        </a>)}</nav>
      <h2>Danh mục game</h2>
      <nav aria-label="Danh mục game">{categories.map(({ id, name, icon }) =>
        <a key={id} href={'/the-loai/' + id} aria-current={section === 'the-loai' && page === id ? 'page' : undefined}>
          <i aria-hidden="true">{icon}</i>{name}
          <small>{catalog.filter(game => game.group === id).length}</small>
        </a>)}</nav>
    </div>
    <div className="side-foot">
      <button type="button" className="side-account" aria-haspopup="dialog" onClick={onAccount}>
        <b>{name}</b><small>{member ? 'Tài khoản' : 'Đăng nhập'}</small>
      </button>
      <ThemeToggle/>
    </div>
  </div>
}

// Màn hình rộng: thanh bên cố định. CSS ẩn nó khi từ 1150px trở xuống.
export function DesktopSidebar(props) {
  return <aside className="side-fixed" aria-label="Menu"><Body {...props}/></aside>
}

// Ngăn kéo điều hướng trên màn hình hẹp. showModal lo sẵn phím Esc và giữ tiêu điểm bên trong.
export default function Sidebar(props) {
  const { close } = props
  const dialog = useRef(null)
  useEffect(() => { dialog.current.showModal() }, [])
  return <dialog className="side" ref={dialog} aria-label="Menu" onCancel={close}
    onKeyDown={e => e.stopPropagation() /* Phím tắt của ván không chạy khi đang mở menu. */}
    onClick={e => { if (e.target === dialog.current || e.target.closest('a')) close() }}>
    <Body {...props}/>
  </dialog>
}
