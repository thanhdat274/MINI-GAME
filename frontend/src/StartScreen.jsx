import React, { useLayoutEffect, useRef, useState } from 'react'
import { catalog } from './Home'
import { guides } from './hall/guides'
import './startScreen.css'

// Nhận cả 'co-caro' lẫn '/co-caro'.
const clean = path => path.replace(/^\//, '')

// Màn hình bắt đầu chung. `children` là các lựa chọn trước ván: chế độ, độ khó, luật.
export default function StartScreen({ path, guide = path, start, label = '▶ Bắt đầu chơi', disabled, children }) {
  const { Cover, name, detail, group } = catalog.find(item => item.path === clean(path))
  return <main className={'game-entry' + (children ? ' with-choices' : '')} data-group={group}>
    <div className="entry-cover"><Cover/></div>
    <div className="entry-info">
      <div className="entry-settings">
        <div className="entry-head">
          <small>{detail}</small>
          <h1>{name}</h1>
          <p>{guides.find(item => item.id === clean(guide))?.goal}</p>
        </div>
        {children && <Options>{children}</Options>}
      </div>
      <button className="primary" disabled={disabled} onClick={() => { window.scrollTo(0, 0); start() }}>{label}</button>
    </div>
  </main>
}

// Khung lựa chọn không cuộn: dài hơn một màn hình thì chia thành nhiều trang lật ngang.
function Options({ children }) {
  const box = useRef(), list = useRef(), turn = useRef(() => {})
  const [view, setView] = useState({ pages: 1, at: 0 })
  useLayoutEffect(() => {
    const frame = box.current, cols = list.current
    let page = 0, pages = 1, timer, quiet, startX = null, wheeled = 0
    const step = () => cols.clientWidth + (parseFloat(getComputedStyle(cols).columnGap) || 0)
    const show = () => setView(old => old.pages === pages && old.at === page ? old : { pages, at: page })
    function go(next, smooth) {
      page = Math.max(0, Math.min(pages - 1, next))
      cols.scrollTo({ left: page * step(), behavior: smooth && !matchMedia('(prefers-reduced-motion:reduce)').matches ? 'smooth' : 'instant' })
      show()
    }
    function measure() {
      frame.removeAttribute('data-turns')
      frame.style.removeProperty('--page-h')
      cols.scrollLeft = 0
      pages = 1
      if (frame.scrollHeight - frame.clientHeight > 2) {
        frame.style.setProperty('--page-h', frame.offsetHeight + 'px')
        frame.dataset.turns = ''
        pages = Math.max(1, Math.round((cols.scrollWidth + step() - cols.clientWidth) / step()))
      }
      go(page)
    }
    const later = () => { clearTimeout(timer); timer = setTimeout(measure, 60) }
    // Phím Tab đưa con trỏ sang ô ở trang khác thì lật theo.
    function settle() {
      const at = cols.scrollLeft / step(), off = at - page
      if (pages > 1 && Math.abs(off) > .02) go(off > 0 ? Math.ceil(at - .02) : Math.floor(at + .02))
    }
    const scrolled = () => { clearTimeout(quiet); quiet = setTimeout(settle, 90) }
    const press = e => { startX = e.target.closest('input[type=range],[data-scroll]') ? null : e.touches[0].clientX }
    const lift = e => {
      const move = startX === null ? 0 : startX - e.changedTouches[0].clientX
      if (pages > 1 && Math.abs(move) > 45) go(page + Math.sign(move), true)
    }
    const wheel = e => {
      if (pages < 2 || Math.abs(e.deltaY) < 5 || Date.now() - wheeled < 350) return
      wheeled = Date.now(); go(page + Math.sign(e.deltaY), true)
    }
    turn.current = way => go(page + way, true)
    const watch = new MutationObserver(later)
    watch.observe(cols, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['open'] })
    addEventListener('resize', later)
    cols.addEventListener('scroll', scrolled, { passive: true })
    frame.addEventListener('touchstart', press, { passive: true })
    frame.addEventListener('touchend', lift, { passive: true })
    frame.addEventListener('wheel', wheel, { passive: true })
    measure()
    document.fonts?.ready.then(later)
    return () => {
      clearTimeout(timer); clearTimeout(quiet); watch.disconnect(); removeEventListener('resize', later)
      cols.removeEventListener('scroll', scrolled)
      frame.removeEventListener('touchstart', press); frame.removeEventListener('touchend', lift); frame.removeEventListener('wheel', wheel)
    }
  }, [])
  const { pages, at } = view
  return <div className="entry-options" ref={box}>
    <div className="entry-columns" ref={list}>{children}</div>
    <div className="entry-pager" role="group" aria-label="Trang lựa chọn">
      <button type="button" aria-label="Lựa chọn trước" disabled={at === 0} onClick={() => turn.current(-1)}>◀</button>
      <span aria-live="polite">Lựa chọn {at + 1}/{pages}<i aria-hidden="true">{Array.from({ length: pages }, (_, i) => <b key={i} data-on={i === at || undefined}/>)}</i></span>
      <button type="button" aria-label="Lựa chọn tiếp" disabled={at === pages - 1} onClick={() => turn.current(1)}>▶</button>
    </div>
  </div>
}

// Bề ngang nhỏ nhất của nút để không từ nào bị cắt giữa chừng.
const size = (text, scale) => typeof text === 'string' ? text.split(/\s+/).map(word => [...word].length * scale) : [0]
const longest = options => Math.max(...options.flatMap(([, name, note]) => [...size(name, 1), ...size(note, .8)]))

// Một nhóm nút chọn một. Mỗi lựa chọn: [giá trị, tên, ghi chú].
export function Choices({ title, options, value, onChange, columns = options.length }) {
  return <div className="entry-choices">
    <h2>{title}</h2>
    <div role="group" aria-label={title} style={{ '--columns': columns, '--word': longest(options), '--with-note': options.some(option => option[2]) ? '90px' : '44px' }}>{options.map(([id, name, note]) =>
      <button type="button" key={id} aria-pressed={id === value} onClick={() => onChange(id)}>
        {name}{note && <small>{note}</small>}</button>)}</div>
  </div>
}
