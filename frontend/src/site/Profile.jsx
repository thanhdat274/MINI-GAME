import React, { useEffect, useRef, useState } from 'react'
import { GAMES, titleOf } from '../progress.mjs'
import { errorText, post } from '../site'
import { COLORS, FACES, avatarOf } from './avatars.mjs'
import './profile.css'

const PLAYED = Object.keys(GAMES).filter(game => !['bomb'].includes(game)) // Đặt bom chưa lưu kết quả.
const TABS = [['home', 'Tổng quan'], ['games', 'Games'], ['people', 'Bạn bè']]
const RESULT = { 1: ['Thắng', 'win'], 0: ['Hòa', 'draw'], [-1]: ['Thua', 'loss'] }
const TIE = { friend: 'Bạn bè', sent: 'Đã gửi lời mời' }

const midnight = time => new Date(time).setHours(0, 0, 0, 0)
function dayText(time) {
  const days = Math.round((midnight(Date.now()) - midnight(time)) / 86400000)
  return days <= 0 ? 'Hôm nay' : days === 1 ? 'Hôm qua' : new Date(time).toLocaleDateString('vi-VN')
}

function Avatar({ value, code, small }) {
  const [face, color] = avatarOf(value, code).split('-')
  return <span className={'pf-face' + (small ? ' small' : '')} style={{ background: COLORS[color] }} aria-hidden="true">{FACES[face]}</span>
}

function Edit({ data, onSaved, close }) {
  const dialog = useRef(null)
  const [[face, color], setAvatar] = useState(() => avatarOf(data.avatar, data.code).split('-').map(Number))
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  useEffect(() => { dialog.current.showModal() }, [])
  async function submit(event) {
    event.preventDefault()
    const form = new FormData(event.currentTarget)
    setBusy(true)
    setError('')
    try {
      onSaved(await post('profile/save', { newName: form.get('newName'), bio: form.get('bio'), avatar: face + '-' + color }))
      close()
    } catch (err) {
      setError(errorText(err))
      setBusy(false)
    }
  }
  return <dialog ref={dialog} className="pf-edit" aria-labelledby="pf-edit-title" onCancel={e => busy ? e.preventDefault() : close()}>
    <h2 id="pf-edit-title">Chỉnh sửa hồ sơ</h2>
    <form onSubmit={submit}>
      <div className="pf-preview"><Avatar value={face + '-' + color}/></div>
      <fieldset><legend>Ảnh đại diện</legend><div className="pf-pick">{FACES.map((icon, i) =>
        <button type="button" key={icon} aria-label={'Hình ' + (i + 1)} aria-pressed={face === i} onClick={() => setAvatar([i, color])}>{icon}</button>)}</div></fieldset>
      <fieldset><legend>Màu nền</legend><div className="pf-pick colors">{COLORS.map((hex, i) =>
        <button type="button" key={hex} aria-label={'Màu ' + (i + 1)} aria-pressed={color === i} style={{ background: hex }} onClick={() => setAvatar([face, i])}/>)}</div></fieldset>
      <label>Tên hiển thị<input name="newName" required minLength={3} maxLength={20} autoComplete="nickname" defaultValue={data.name}/></label>
      <p>Bạn vẫn đăng nhập bằng <b>{data.login}</b>. Điểm và thành tích giữ nguyên.</p>
      <label>Giới thiệu<input name="bio" maxLength={120} defaultValue={data.bio} placeholder="Tối đa 120 ký tự"/></label>
      {error && <p role="alert">{error}</p>}
      <div className="row"><button type="button" disabled={busy} onClick={close}>Hủy</button><button className="primary" disabled={busy}>Lưu</button></div>
    </form>
  </dialog>
}

function Overview({ data, openGame }) {
  const title = titleOf(data.level), played = new Map(data.games.map(g => [g.game, g]))
  return <div className="pf-cols">
    <div>
      <section className="site-card"><h2>Game đã chơi <small>{PLAYED.filter(game => played.has(game)).length}/{PLAYED.length}</small></h2>
        <ul className="pf-games">{PLAYED.map(game => <li key={game}>{played.has(game)
          ? <button title={GAMES[game].name} aria-label={`${GAMES[game].name}: ${played.get(game).games} ván`} onClick={() => openGame(game)}>{GAMES[game].icon}<b>{played.get(game).games}</b></button>
          : <span title={GAMES[game].name + ': chưa chơi'} role="img" aria-label={GAMES[game].name + ': chưa chơi'}>{GAMES[game].icon}</span>}</li>)}</ul></section>
      <div className="pf-pair">
        <section className="site-card"><h2>Xếp hạng</h2>
          {data.week || data.elo ? <>
            {data.week && <p>Tuần này: <b>hạng {data.week.position}</b> · {data.week.xp} KN</p>}
            {data.elo && <p>Cờ vua: <b>{data.elo} Elo</b></p>}
          </> : <p>Chưa xếp hạng.</p>}</section>
        <section className="site-card"><h2>Chuỗi ngày chơi</h2><p>{data.streak ? <>🔥 <b>{data.streak}</b> ngày liên tiếp</> : 'Chưa có chuỗi nào.'}</p></section>
      </div>
    </div>
    <div>
      <section className="site-card"><h2><i aria-hidden="true">{title.icon}</i>{title.name}</h2>
        <p><b>Cấp {data.level}</b> · ⭐ {data.stars} sao</p>
        <progress max={data.need} value={data.done} aria-label="Tiến độ lên cấp"/>
        <small>{data.done}/{data.need} kinh nghiệm</small></section>
      <section className="site-card"><h2>Hoạt động gần nhất</h2>
        {data.games.length ? <ul className="pf-recent">{data.games.slice(0, 5).map(g => <li key={g.game}><i aria-hidden="true">{GAMES[g.game].icon}</i><b>{GAMES[g.game].name}</b><small>{dayText(g.last)}</small></li>)}</ul>
          : <p>Chưa chơi ván nào.</p>}</section>
    </div>
  </div>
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
  return <>
    <section className="site-card">
      <div className="pf-tabs icons" role="group" aria-label="Chọn trò">{data.games.map(g =>
        <button key={g.game} aria-label={GAMES[g.game].name} title={GAMES[g.game].name} aria-pressed={g === now} onClick={() => setGame(g.game)}>{GAMES[g.game].icon}</button>)}</div>
      <h2><i aria-hidden="true">{GAMES[now.game].icon}</i>{GAMES[now.game].name} <small>Cấp {now.level}</small></h2>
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
        <b className={RESULT[row.res][1]}>{RESULT[row.res][0]}</b><span>{row.rivals ? 'Gặp ' + row.rivals : row.online ? 'Phòng online' : now.game === 'snake' ? 'Rắn săn mồi' : 'Chơi một mình hoặc với máy'}</span><small>{dayText(row.finished)}</small></li>)}</ul>}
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
      : <ul className="pf-people">{list.map(p => <li key={p.code}><a href={'#/ho-so/' + p.code}><Avatar value={p.avatar} code={p.code} small/><b>{p.name}</b><small>{p.online ? 'Đang online' : ''}</small></a></li>)}</ul>}
    {data.mine && <a className="site-button" href="#/ban-be">Tìm và quản lý bạn bè</a>}
  </section>
}

export default function Profile({ page, player, onAccount, onProfile }) {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [tab, setTab] = useState('home')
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
      <div className="pf-tabs main" role="group" aria-label="Mục hồ sơ">{TABS.map(([id, label]) => <button key={id} aria-pressed={tab === id} onClick={() => setTab(id)}>{label}</button>)}</div>
    </section>
    {notice && <p role="status">{notice}</p>}
    {error && <p role="alert">{error}</p>}
    {tab === 'home' ? <Overview data={data} openGame={next => { setGame(next); setTab('games') }}/> : tab === 'games' ? <Games data={data} game={game} setGame={setGame}/> : <People data={data}/>}
    {edit && <Edit data={data} close={() => setEdit(false)} onSaved={next => { setData(next); onProfile(next) }}/>}
  </main>
}
