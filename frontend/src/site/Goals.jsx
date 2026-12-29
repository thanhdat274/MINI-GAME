import React from 'react'
import { GAMES, GAME_TITLES, WIN_EFFECTS } from '../progress.mjs'
import { FRAMES } from './avatars.mjs'

const rewards = [
  ...FRAMES.map(r=>({...r,kind:'Khung ảnh'})),
  ...WIN_EFFECTS.map(r=>({...r,kind:'Hiệu ứng'}))
].filter(r=>r.stars).sort((a,b)=>a.stars-b.stars)

function Period({period,week}) {
  const {tasks,complete,bonus,end} = period
  const count = tasks.filter(t=>t.done).length
  const date = new Date(end).toLocaleDateString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',day:'2-digit',month:'2-digit'})
  return <section className="site-card quest-list">
    <h2>{week?'Tuần này':'Hôm nay'} <small>{count}/{tasks.length}</small></h2>
    <small>Đổi nhiệm vụ lúc 0 giờ ngày {date} · giờ Việt Nam</small>
    <ul>{tasks.map(t=>{
      const game = GAMES[t.game]
      return <li key={t.key}>
        <div><b>{t.label}</b><strong>+{t.stars} ⭐</strong></div>
        <div><progress value={t.value} max={t.goal} aria-label={t.label}/>
          <small>{t.value}/{t.goal}</small>
          {t.done ? <span>✓ Đã nhận</span> : t.playedToday ? <small>Mai chơi tiếp</small> : <a href={t.key==='online'?'/UNO?online':'/'+game.path}>{game.name} →</a>}
        </div>
      </li>
    })}</ul>
    <p className={complete?'complete':''}>{complete?'✓ Đã nhận thưởng trọn bộ':'🎁 Hoàn thành cả bộ'} <b>+{bonus} ⭐</b></p>
  </section>
}

export default function Goals({data}) {
  const next = rewards.find(r=>r.stars>data.stars)
  const wins = new Map(data.games.map(g=>[g.game,g.wins]))
  const near = GAME_TITLES.map(t=>({...t,left:t.wins-(wins.get(t.game)||0)}))
    .filter(t=>t.left>0).sort((a,b)=>a.left-b.left)[0]
  return <>
    <section className="reward-wallet">
      <div><small>SAO TÍCH LŨY</small><strong>⭐ {data.stars}</strong></div>
      <div>
        <b>{next ? next.icon+' '+next.kind+' '+next.name : 'Đã mở mọi khung ảnh và hiệu ứng'}</b>
        {next && <><progress value={data.stars} max={next.stars} aria-label="Mốc thưởng tiếp theo"/>
          <span>Còn {next.stars-data.stars} sao để mở khóa</span></>}
        <small>Các mốc mở khóa dựa trên tổng sao, kể cả sao đã tiêu.</small>
        <a href="/cua-hang" style={{color:"inherit"}}>Mua vật phẩm bằng sao →</a>
      </div>
    </section>
    <div className="quest-pair">
      <Period period={data.goals.daily}/>
      <Period period={data.goals.weekly} week/>
    </div>
    {near && <a className="reward-next" href={'/'+GAMES[near.game].path}>
      {near.icon} Thắng thêm {near.left} ván {GAMES[near.game].name} để mở danh hiệu <b>{near.name} →</b>
    </a>}
  </>
}
