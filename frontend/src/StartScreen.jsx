import React from 'react'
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
        {children && <div className="entry-options"><div className="entry-columns">{children}</div></div>}
      </div>
      <button className="primary" disabled={disabled} onClick={() => { window.scrollTo(0, 0); start() }}>{label}</button>
    </div>
  </main>
}

// Một nhóm nút chọn một. Mỗi lựa chọn: [giá trị, tên, ghi chú].
export function Choices({ title, options, value, onChange, columns = options.length }) {
  return <div className="entry-choices">
    <h2>{title}</h2>
    <div role="group" aria-label={title} style={{ '--columns': columns }}>{options.map(([id, name, note]) =>
      <button type="button" key={id} aria-pressed={id === value} onClick={() => onChange(id)}>
        {name}{note && <small>{note}</small>}</button>)}</div>
  </div>
}
