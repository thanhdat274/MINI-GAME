import React from 'react'
import { catalog } from './Home'
import { guides } from './hall/guides'

// Màn hình bắt đầu chung. `children` là các lựa chọn trước ván: chế độ, độ khó, luật.
export default function StartScreen({ path, guide = path, start, label = '▶ Bắt đầu chơi', disabled, children }) {
  const { Cover, name, detail } = catalog.find(item => item.path === path)
  return <main className={'game-entry' + (children ? ' with-choices' : '')}>
    <div className="entry-cover"><Cover/></div>
    <div className="entry-info">
      <div className="entry-settings">
        <small>{detail}</small>
        <h1>{name}</h1>
        <p>{guides.find(item => item.id === guide).goal}</p>
        {children}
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
