import React from 'react'
import { catalog, categories } from '../Home'
import { Extras, guides } from './guides'

export function Cover({ id }) {
  const { Cover: Art } = catalog.find(game => game.id === id)
  return <div className="hall-cover"><Art/></div>
}

export default function Guide({ page }) {
  const guide = guides.find(g => g.id === page)
  return guide ? <Detail guide={guide}/> : <List/>
}

function List() {
  return <main className="hall">
    <h1>Hướng dẫn chơi</h1>
    <p>Chưa chơi bao giờ? Chọn một trò, đọc một phút là vào chơi được.</p>
    {categories.map(group => <section key={group.id}>
      <h2>{group.name}</h2>
      <div className="guide-grid">{guides.filter(g => catalog.find(game => game.id === g.cover).group === group.id).map(g =>
        <a key={g.id} className="guide-card" href={'#/huong-dan/' + g.id}>
          <Cover id={g.cover}/>
          <strong>{g.name}</strong>
          <small>{g.people}</small>
        </a>)}</div>
    </section>)}
  </main>
}

function Detail({ guide: { id, name, cover, people, goal, steps, figure, caption, extras, tips, score, play } }) {
  const at = guides.findIndex(g => g.id === id), next = guides[(at + 1) % guides.length]
  return <main className="hall guide">
    <a className="library-link" href="#/huong-dan">← Tất cả hướng dẫn</a>
    <div className="guide-head">
      <Cover id={cover}/>
      <div>
        <h1>{name}</h1>
        <p>{people}</p>
        <div className="guide-play">{play.map(([path, label], i) =>
          <a key={path} className={'hall-button' + (i ? '' : ' main')} href={'#/' + path}>{label}</a>)}</div>
      </div>
    </div>
    <p className="guide-goal"><strong>Mục tiêu:</strong> {goal}</p>
    <div className="guide-body">
      <section>
        <h2>Cách chơi</h2>
        <ol className="guide-steps">{steps.map(step => <li key={step}>{step}</li>)}</ol>
      </section>
      <figure>{figure}<figcaption>{caption}</figcaption></figure>
    </div>
    {extras && <div className="guide-extras"><Extras list={extras}/></div>}
    <div className="guide-notes">
      <section><h2>Mẹo</h2><ul>{tips.map(tip => <li key={tip}>{tip}</li>)}</ul></section>
      <section><h2>Tính điểm</h2><p>{score}</p><a href="#/bang-xep-hang">Xem bảng xếp hạng</a></section>
    </div>
    <p>Đọc tiếp: <a href={'#/huong-dan/' + next.id}>{next.name}</a></p>
  </main>
}
