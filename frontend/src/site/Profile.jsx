import {Report} from './Moderation'
import './track.css'
import React, { useEffect, useRef, useState } from 'react'
import { GAMES, WIN_EFFECTS, eloTierOf, gameTitlesOf, titleOf } from '../progress.mjs'
import { CAST, botUnlocked, companionOf, line, setCompanion } from '../bots.mjs'
import { previewWinEffect, setWinEffect, winEffectOf } from '../feel'
import { errorText, post } from '../site'
import { COLORS, FACES, FRAMES, parseAvatar } from './avatars.mjs'
import './profile.css'
import Goals from './Goals'

const PLAYED = Object.keys(GAMES).filter(game => game !== 'daily')
const TABS = [['home', 'Tổng quan'], ['badges', 'Thành tích'], ['bots', 'Nhân vật'], ['games', 'Games'], ['people', 'Bạn bè']]
const RESULT = { 1: ['Thắng', 'win'], 0: ['Hòa', 'draw'], [-1]: ['Thua', 'loss'] }
const TIE = { friend: 'Bạn bè', sent: 'Đã gửi lời mời' }

const midnight = time => new Date(time).setHours(0, 0, 0, 0)
function dayText(time) {
  const days = Math.round((midnight(Date.now()) - midnight(time)) / 86400000)
  return days <= 0 ? 'Hôm nay' : days === 1 ? 'Hôm qua' : new Date(time).toLocaleDateString('vi-VN')
}

function Avatar({ value, code, small }) {
  const [face, color, frame] = parseAvatar(value, code)
  return <span className={'pf-face' + (small ? ' small' : '') + (frame ? ' pf-frame-' + frame : '')} style={{ background: COLORS[color] }} aria-hidden="true">{FACES[face]}</span>
}

function Edit({ data, onSaved, close }) {
  const dialog = useRef(null)
  const [[face, color, frame], setAvatar] = useState(() => parseAvatar(data.avatar, data.code))
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => { dialog.current.showModal() }, [])
  async function submit(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setBusy(true)
    setError('')
    try {
      onSaved(await post('profile/save', { newName: form.get('newName'), bio: form.get('bio'), avatar: `${face}-${color}-${frame}` }))
      close()
    } catch (err) {
      setError(errorText(err))
      setBusy(false)
    }
  }
  return <dialog ref={dialog} className="pf-edit" aria-labelledby="pf-edit-title" onCancel={e => busy ? e.preventDefault() : close()}>
    <h2 id="pf-edit-title">Chỉnh sửa hồ sơ</h2>
    <form onSubmit={submit}>
      <div className="pf-preview"><Avatar value={`${face}-${color}-${frame}`}/></div>
      <fieldset><legend>Ảnh đại diện</legend><div className="pf-pick">{FACES.map((icon, i) =>
        <button type="button" key={icon} aria-label={'Hình ' + (i + 1)} aria-pressed={face === i} onClick={() => setAvatar([i, color, frame])}>{icon}</button>)}</div></fieldset>
      <fieldset><legend>Màu nền</legend><div className="pf-pick colors">{COLORS.map((hex, i) =>
        <button type="button" key={hex} aria-label={'Màu ' + (i + 1)} aria-pressed={color === i} style={{ background: hex }} onClick={() => setAvatar([face, i, frame])}/>)}</div></fieldset>
      <fieldset><legend>Khung ảnh đại diện <small>(Bạn có ⭐ {data.stars} sao)</small></legend><div className="pf-frames">{FRAMES.map(f => {
        const locked = data.stars < f.stars
        return <button type="button" key={f.id} disabled={locked} aria-pressed={frame === f.id} onClick={() => setAvatar([face, color, f.id])}>
          <span>{locked ? '🔒' : f.icon}</span><b>{f.name}</b><small>{f.stars ? (locked ? `Cần ${f.stars}⭐` : `${f.stars}⭐`) : 'Mặc định'}</small>
        </button>
      })}</div></fieldset>
      <label>Tên hiển thị<input name="newName" required minLength={3} maxLength={20} autoComplete="nickname" defaultValue={data.name}/></label>
      <p>Bạn vẫn đăng nhập bằng <b>{data.login}</b>. Điểm và thành tích giữ nguyên.</p>
      <label>Giới thiệu<input name="bio" maxLength={120} defaultValue={data.bio} placeholder="Tối đa 120 ký tự"/></label>
      {error && <p role="alert">{error}</p>}
      <div className="row"><button type="button" disabled={busy} onClick={close}>Hủy</button><button className="primary" disabled={busy}>Lưu</button></div>
    </form>
  </dialog>
}

function Overview({ data, openGame, openBadges }) {
  const title = titleOf(data.level), played = new Map(data.games.map(g => [g.game, g]))
  const badges = data.achievements || [], unlocked = badges.filter(b => b.done)
  return <div className="pf-cols">
    <div>
      <section className="site-card"><h2>Game đã chơi <small>{PLAYED.filter(game => played.has(game)).length}/{PLAYED.length}</small></h2>
        <ul className="pf-games">{PLAYED.map(game => <li key={game}>{played.has(game)
          ? <button title={GAMES[game].name} aria-label={`${GAMES[game].name}: ${played.get(game).games} ván`} onClick={() => openGame(game)}>{GAMES[game].icon}<b>{played.get(game).games}</b></button>
          : <span title={GAMES[game].name + ': chưa chơi'} role="img" aria-label={GAMES[game].name + ': chưa chơi'}>{GAMES[game].icon}</span>}</li>)}</ul></section>
      <div className="pf-pair">
        <section className="site-card"><h2>Xếp hạng &amp; Mùa giải</h2>
          {data.season?.current && <>
            <p><b>{data.season.current.tier.icon} {data.season.current.tier.name}</b> · {data.season.current.rp} RP <small>({data.season.current.label})</small></p>
            {data.season.current.tier.next !== null && <progress max={data.season.current.tier.need} value={data.season.current.tier.done} aria-label="Tiến độ lên bậc hạng"/>}
            {data.season.previous && <p><small>Mùa trước ({data.season.previous.label}): {data.season.previous.tier.icon} {data.season.previous.tier.name} (+{data.season.previous.tier.stars}⭐)</small></p>}
            {data.season.history?.length > 0 && <ul className="pf-rp-log" aria-label="Lịch sử điểm hạng">{data.season.history.slice(0, 5).map((h, i) => <li key={i}>
              <span>{GAMES[h.game]?.icon} {GAMES[h.game]?.name}</span>
              <b className={h.delta > 0 ? 'win' : 'loss'}>{h.delta > 0 ? '+' + h.delta : h.delta} RP</b>
            </li>)}</ul>}
          </>}
          {data.week && <p>Tuần này: <b>hạng {data.week.position}</b> · {data.week.xp} KN</p>}
          {data.elo && <p>Cờ vua: <b>{eloTierOf(data.elo).icon} {data.elo} Elo</b></p>}
          {data.xiangqiElo && <p>Cờ tướng: <b>{eloTierOf(data.xiangqiElo).icon} {data.xiangqiElo} Elo</b></p>}
          <p><a href="/bang-xep-hang/mua-giai">Xem bảng đấu hạng mùa</a></p>
        </section>
        <section className="site-card"><h2>Chuỗi ngày chơi</h2><p>{data.streak ? <>🔥 <b>{data.streak}</b> ngày liên tiếp</> : 'Chưa có chuỗi nào.'}</p></section>
      </div>
    </div>
    <div>
      <section className="site-card"><h2><i aria-hidden="true">{title.icon}</i>{title.name}</h2>
        <p><b>Cấp {data.level}</b> · ⭐ {data.stars} sao</p>
        <progress max={data.need} value={data.done} aria-label="Tiến độ lên cấp"/>
        <small>{data.done}/{data.need} kinh nghiệm</small></section>
      <section className="site-card"><h2>🏅 Thành tích <small>{unlocked.length}/{badges.length}</small></h2>
        {unlocked.length ? <ul className="pf-badge-mini">{unlocked.slice(0, 4).map(b => <li key={b.id} title={b.desc}><i aria-hidden="true">{b.icon}</i><b>{b.name}</b></li>)}</ul>
          : <p>Chơi ván đầu tiên để mở khóa huy hiệu và nhận thêm sao.</p>}
        <button className="site-button" onClick={openBadges}>Xem tất cả thành tích</button></section>
      <section className="site-card"><h2>Hoạt động gần nhất</h2>
        {data.games.length ? <ul className="pf-recent">{data.games.slice(0, 5).map(g => <li key={g.game}><i aria-hidden="true">{GAMES[g.game].icon}</i><b><a href={'/'+GAMES[g.game].path}>{GAMES[g.game].name} →</a></b><small>{dayText(g.last)}</small></li>)}</ul>
          : <p>Chưa chơi ván nào.</p>}</section>
    </div>
  </div>
}

function Badges({ data, pin, busy }) {
  const list = data.achievements || []
  const unlocked = list.filter(b => b.done)
  const starsEarned = unlocked.reduce((sum, b) => sum + b.stars, 0)
  const [filter,setFilter] = useState('all')
  const [scope,setScope] = useState('')
  const [limit,setLimit] = useState(6)
  const group = list.filter(b=>!scope || (scope==='common' ? !b.game : b.game===scope))
  const sorted = group.filter(b=>filter==='all' || b.done===(filter==='done'))
    .sort((a,b)=>Number(b.id===data.badge)-Number(a.id===data.badge) ||
      Number(b.done)-Number(a.done) || b.value/b.goal-a.value/a.goal)
  const game=GAMES[scope]
  const titles = gameTitlesOf(data.games)
  const [effect, setEffect] = useState(() => winEffectOf(data.stars).id)
  function pickEffect(id) {
    setWinEffect(id)
    setEffect(id)
    previewWinEffect(id)
  }
  return <>
    {data.goals && <><button className="jump-badges" onClick={()=>document.getElementById('badges-list').scrollIntoView()}>Xem huy hiệu ({unlocked.length}/{list.length}) ↓</button><Goals data={data}/></>}
    {titles.length > 0 && <section className="site-card">
      <h2>🏷️ Danh hiệu từng trò <small>{titles.length} danh hiệu</small></h2>
      <ul className="pf-titles">{titles.map(t => <li key={t.game + t.wins}><i>{t.icon}</i><b>{t.name}</b><small>{GAMES[t.game]?.name}</small></li>)}</ul>
    </section>}
    {data.mine && <section className="site-card">
      <h2>✨ Hiệu ứng chiến thắng <small>Bạn có ⭐ {data.stars} sao</small></h2>
      <p>Chọn hiệu ứng pháo hoa dùng chung khi thắng ván ở mọi trò chơi.</p>
      <div className="pf-frames">{WIN_EFFECTS.map(e => {
        const locked = data.stars < e.stars
        return <button key={e.id} disabled={locked} aria-pressed={effect === e.id} onClick={() => pickEffect(e.id)}>
          <span>{locked ? '🔒' : e.icon}</span><b>{e.name}</b><small>{e.stars ? (locked ? `Cần ${e.stars}⭐` : `${e.stars}⭐`) : 'Mặc định'}</small>
        </button>
      })}</div>
    </section>}
    <section className="site-card" id="badges-list">
      <h2>🏅 Thành tích xuyên game <small>{unlocked.length}/{list.length} đã mở · +{starsEarned}⭐</small></h2>
      <p>Hoàn thành thành tích để nhận thêm ⭐ sao, mở khóa khung ảnh đại diện, hiệu ứng và nhân vật.</p>
      <div className="badge-scope">
        <select aria-label="Huy hiệu theo trò" value={scope} onChange={e=>{setScope(e.target.value);setLimit(6);setFilter('all')}}>
          <option value="">Toàn kho</option>
          <option value="common">Thành tích chung</option>
          {PLAYED.map(id=>{
            const goals=list.filter(b=>b.game===id)
            return <option value={id} key={id}>{GAMES[id].icon} {GAMES[id].name} · {goals.filter(b=>b.done).length}/{goals.length}</option>
          })}
        </select>
        {game && <a href={'/'+game.path}>Chơi ngay →</a>}
      </div>
      <div className="reward-filter" role="group" aria-label="Lọc huy hiệu">
        {['all','done','pending'].map((id,i)=><button key={id} aria-pressed={filter===id} onClick={()=>{setFilter(id);setLimit(6)}}>{['Tất cả','Đã mở','Đang làm'][i]}</button>)}
      </div>
      {!sorted.length && <p>{filter==='done'?'Chưa mở huy hiệu nào trong nhóm này.':'Đã mở tất cả huy hiệu trong nhóm này!'}</p>}
      <ul className="pf-badges">{sorted.slice(0,limit).map(b => <li key={b.id} className={b.done ? 'done' : ''}>
        <i aria-hidden="true">{b.icon}</i>
        <div>
          <strong>{b.name} <small>+{b.stars}⭐</small></strong>
          <p>{b.desc}</p>
          <div className="pf-badge-prog"><progress max={b.goal} value={b.value} aria-label={b.name}/><span>{b.done ? '✅ Hoàn thành' : `${b.value}/${b.goal}`}</span></div>
          {b.done && data.mine && <button className="badge-pin" disabled={busy} aria-pressed={data.badge===b.id} onClick={()=>pin(data.badge===b.id?'':b.id)}>{data.badge===b.id?'Bỏ ghim':'Ghim lên hồ sơ'}</button>}
        </div>
      </li>)}</ul>
      {limit<sorted.length && <button className="jump-badges" onClick={()=>setLimit(limit+6)}>Xem thêm · còn {sorted.length-limit} huy hiệu</button>}
    </section>
  </>
}

function Companions({ data }) {
  const doneAchs = new Set((data.achievements || []).filter(a => a.done).map(a => a.id))
  const [picked, setPicked] = useState(() => companionOf(data.stars, doneAchs))
  const list = Object.entries(CAST)
  function choose(id) {
    setCompanion(id)
    setPicked(id)
  }
  return <section className="site-card">
    <h2>🐾 Nhân vật trợ lý <small>Bạn có ⭐ {data.stars} sao</small></h2>
    <p>Chọn một nhân vật đồng hành cùng bạn ở trang chủ và các chế độ chơi. Tích lũy ⭐ sao hoặc hoàn thành thành tích để mở khóa thêm nhân vật.</p>
    <ul className="pf-bots">{list.map(([id, bot]) => {
      const unlocked = botUnlocked(bot, data.stars, doneAchs), active = picked === id
      return <li key={id} className={active ? 'active' : !unlocked ? 'locked' : ''}>
        <i aria-hidden="true">{bot.icon}</i>
        <div>
          <strong>{bot.name} {bot.stars > 0 && <small>{!unlocked ? `🔒 ${bot.stars}⭐` : 'Đã mở'}</small>}</strong>
          <small>{bot.style}</small>
          <p>“{line(id, 'start', 0)}”</p>
          {data.mine && <button className={active ? '' : 'primary'} disabled={!unlocked || active} onClick={() => choose(id)}>
            {active ? '✅ Đang đồng hành' : !unlocked ? (bot.unlockHint || `Cần ${bot.stars}⭐`) : 'Chọn làm trợ lý'}
          </button>}
        </div>
      </li>
    })}</ul>
  </section>
}

function Games({ data, game, setGame }) {
  const [list, setList] = useState(null)
  const [error, setError] = useState('')
  const now = data.games.find(g => g.game === game) || data.games[0]
  useEffect(() => {
    if (!now) return
    let active = true
    setList(null)
    setError('')
    post('profile/history', { code: data.code, game: now.game }).then(next => active && setList(next.list), err => active && setError(errorText(err)))
    return () => { active = false }
  }, [data.code, now?.game])
  if (!now) return <section className="site-card"><p>Chưa có ván nào được lưu.</p></section>
  const share = n => n / now.games * 100
  const recent=list?.slice(0,5)
  const next=data.achievements?.filter(b=>b.game===now.game && !b.done)
    .sort((a,b)=>b.value/b.goal-a.value/a.goal)[0]
  return <>
    <section className="site-card">
      <div className="pf-tabs icons" role="group" aria-label="Chọn trò">{data.games.map(g =>
        <button key={g.game} aria-label={GAMES[g.game].name} title={GAMES[g.game].name} aria-pressed={g === now} onClick={() => setGame(g.game)}>{GAMES[g.game].icon}</button>)}</div>
      <h2><i aria-hidden="true">{GAMES[now.game].icon}</i>{GAMES[now.game].name} <small>Cấp {now.level}</small></h2>
      <div className="pf-replay">
        <div>
          {recent?.length>0 && <div className="pf-form">{recent.length} ván gần nhất, mới nhất trước
            <div>{recent.map((r,i)=><b className={RESULT[r.res][1]} key={i}>{RESULT[r.res][0]}</b>)}</div>
          </div>}
          {data.mine && next && <div>{next.desc} · <strong>{next.value}/{next.goal}</strong> · +{next.stars} ⭐</div>}
        </div>
        <a href={'/'+GAMES[now.game].path}>Chơi ngay →</a>
      </div>
      <div className="pf-stat">
        <div>
          <p><strong>{Math.round(share(now.wins))}%</strong> tỉ lệ thắng</p>
          <div className="pf-bar" aria-hidden="true"><i className="win" style={{ width: share(now.wins) + '%' }}/><i className="draw" style={{ width: share(now.draws) + '%' }}/><i className="loss" style={{ width: share(now.losses) + '%' }}/></div>
          <p className="pf-key"><span className="win"><b>{now.wins}</b> Thắng</span><span className="draw"><b>{now.draws}</b> Hòa</span><span className="loss"><b>{now.losses}</b> Thua</span></p>
        </div>
        <dl><div><dt>Số ván</dt><dd>{now.games}</dd></div><div><dt>Ván online</dt><dd>{now.online}</dd></div><div><dt>Chơi gần nhất</dt><dd>{dayText(now.last)}</dd></div></dl>
      </div>
    </section>
    <section className="site-card"><h2>Lịch sử đấu</h2>
      {error ? <p role="alert">{error}</p> : !list ? <p role="status">Đang tải…</p> : <ul className="pf-history">{list.map((row, i) => <li key={i}>
        <b className={RESULT[row.res][1]}>{RESULT[row.res][0]}</b><span>{row.rivals ? 'Gặp ' + row.rivals : row.online ? 'Phòng online' : now.game === 'snake' ? 'Rắn săn mồi' : 'Chơi trên thiết bị'}</span><small>{dayText(row.finished)}</small></li>)}</ul>}
    </section>
  </>
}

function People({ data }) {
  const [people, setPeople] = useState(null)
  const [error, setError] = useState('')
  const [fans, setFans] = useState(false)
  useEffect(() => {
    let active = true
    post('profile/people', { code: data.code }).then(next => active && setPeople(next), err => active && setError(errorText(err)))
    return () => { active = false }
  }, [data.code, data.likes, data.friends])
  const list = people && (fans ? people.fans : people.friends)
  return <section className="site-card">
    <div className="pf-tabs" role="group" aria-label="Danh sách">
      <button aria-pressed={!fans} onClick={() => setFans(false)}>Bạn bè {data.friends}</button><button aria-pressed={fans} onClick={() => setFans(true)}>Lượt thích {data.likes}</button></div>
    {error ? <p role="alert">{error}</p> : !list ? <p role="status">Đang tải…</p> : !list.length ? <p>{fans ? 'Chưa có lượt thích.' : 'Chưa có bạn bè.'}</p>
      : <ul className="pf-people">{list.map(p => <li key={p.code}><a href={'/ho-so/' + p.code}><Avatar value={p.avatar} code={p.code} small/><b>{p.name}</b><small>{p.online ? 'Đang online' : ''}</small></a></li>)}</ul>}
    {data.mine && <a className="site-button" href="/ban-be">Tìm và quản lý bạn bè</a>}
  </section>
}

export default function Profile({ page, player, onAccount, onProfile }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [tab, setTab] = useState(()=>new URLSearchParams(location.search).get('muc')==='badges'?'badges':'home')
  const [game, setGame] = useState('')
  const [edit, setEdit] = useState(false)
  const code = page || undefined, member = player.type === 'user'
  useEffect(() => {
    let active = true
    post('profile/view', { code }).then(next => active && setData(next), err => active && setError(errorText(err)))
    return () => { active = false }
  }, [code])
  async function act(task) {
    setBusy(true)
    setError('')
    setNotice('')
    try { await task() } catch (err) { setError(errorText(err)) } finally { setBusy(false) }
  }
  const pinned = data?.achievements?.find(b=>b.id===data.badge && b.done)
  const pin = badge => act(async()=> {
    setData(await post('profile/pin',{badge}))
    setNotice(badge?'Đã ghim huy hiệu lên hồ sơ.':'Đã bỏ ghim huy hiệu.')
  })
  const like = () => member ? act(async () => setData(await post('profile/like', { code, on: !data.liked }))) : onAccount()
  const befriend = () => act(async () => {
    const { notice } = await post('hub/add', { friend: data.code })
    setNotice(notice || '')
    setData(await post('profile/view', { code }))
  })
  if (!data) return <main className="site pf">{error ? <p role="alert">{error}</p> : <p role="status">Đang tải…</p>}</main>
  return <main className="site pf">
    <section className="pf-head">
      <div className="pf-top">
        <Avatar value={data.avatar} code={data.code}/>
        <div className="pf-name">
          <h1>{data.name}</h1>
          {data.wearing && <span className="profile-charm" data-item={data.wearing.id}>{data.wearing.icon} {data.wearing.name}</span>}
          {pinned && <span className="featured-badge">{pinned.icon} {pinned.name}</span>}
          <p>{data.guest ? 'Khách' : 'Tham gia ' + new Date(data.joined).toLocaleDateString('vi-VN')}{!data.mine && data.online && ' · Đang online'}</p>
          {data.bio && <p className="pf-bio">{data.bio}</p>}
          <div className="pf-chips">
            <button onClick={() => setTab('people')}>👥 {data.friends} bạn bè</button>
            {data.mine ? <span>❤️ {data.likes} người thích</span>
              : <button disabled={busy} aria-pressed={data.liked} onClick={like}>{data.liked ? '❤️' : '🤍'} {data.likes} · {data.liked ? 'Đã thích' : 'Thích'}</button>}
            {!data.mine && (TIE[data.tie] ? <span>{TIE[data.tie]}</span>
              : <button className="primary" disabled={busy} onClick={befriend}>{data.tie === 'asked' ? 'Đồng ý kết bạn' : 'Kết bạn'}</button>)}
          </div>
        </div>
        {data.mine && (member ? <div className="pf-actions"><button onClick={() => setEdit(true)}>✏️ Chỉnh sửa hồ sơ</button><button onClick={onAccount}>Tài khoản</button></div>
          : <div className="pf-actions"><button className="primary" onClick={onAccount}>Đăng nhập để sửa hồ sơ</button></div>)}
      </div>
      {data.mine?(data.restrictedUntil&&<p role="status">Tạm hạn chế tương tác đến {new Date(data.restrictedUntil).toLocaleString('vi-VN')}.</p>):<Report key={data.code} code={data.code}/>}
      <div className="pf-tabs main" role="group" aria-label="Mục hồ sơ">{TABS.map(([id, label]) => <button key={id} aria-pressed={tab === id} onClick={() => setTab(id)}>{label}</button>)}</div>
    </section>
    {notice && <p role="status">{notice}</p>}
    {error && <p role="alert">{error}</p>}
    {tab === 'home' ? <Overview data={data} openGame={next => { setGame(next); setTab('games') }} openBadges={() => setTab('badges')}/>
      : tab === 'badges' ? <Badges data={data} pin={pin} busy={busy}/>
      : tab === 'bots' ? <Companions data={data}/>
      : tab === 'games' ? <Games data={data} game={game} setGame={setGame}/> : <People data={data}/>}
    {edit && <Edit data={data} close={() => setEdit(false)} onSaved={next => { setData(next); onProfile(next) }}/>}
  </main>
}
