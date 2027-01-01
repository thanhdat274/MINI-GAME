import React, { useEffect, useRef, useState } from 'react'
import { read, save } from '../../storage'
import { launch } from '../../returnPlay'
import { askUser } from '../../ask'
import { CAST, line } from '../../bots.mjs'
import StartScreen, { Choices } from '../../StartScreen'
import useSounds from '../memory/useSounds'
import { startCode } from '../../rooms'
import { finishGame } from '../../results'
import Online from './Online'
import Table, { Result, signed } from './Table'
import { LAWS, MODES, callSam, deal, nextRound, pass, play, viewOf } from './rules.mjs'
import { botCall, botMove } from './bot.mjs'
import * as phom from './phom.mjs'
import PhomTable, { PhomResult } from './PhomTable'
import './tienlen.css'

const levels = ['Dễ', 'Vừa', 'Khó']
const names = { ...LAWS, phom: 'Phỏm' }
const casts = [['tho', 'vit', 'nai'], ['meo', 'gau', 'cao'], ['cu', 'cao', 'rong']]
const parse = text => { try { return JSON.parse(text) } catch { return null } }
const defaults = { law: 'nam', count: 4, level: 1, mode: 'rank', length: 5, stack: true, instant: true }
export default function TienLen({ player }) {
  const keyOf = tag => JSON.stringify([tag, player.type, player.name])
  const [saved, setSaved] = useState(() => {
    const old = parse(read(keyOf('tienlen-state')))
    return old?.game?.v === 1 && Array.isArray(old.seen) && casts[old.setup?.level] ? old : null
  })
  const [setup, setSetup] = useState(() => ({ ...defaults, ...parse(read(keyOf('tienlen-setup'))) }))
  const [match, setMatch] = useState(() => launch('tiep') && !startCode('tienlen') ? saved : null)
  const [resume, setResume] = useState(Boolean(saved))
  const [kind, setKind] = useState('solo'), [online, setOnline] = useState(() => Boolean(startCode('tienlen')))
  const sound = useSounds('tienlen')
  const game = match?.game, level = match?.setup.level ?? setup.level
  const statKey = s => JSON.stringify(['tienlen-stats', player.type, player.name, (s.law || 'nam') === 'nam' ? s.mode : s.law, s.level])
  const stats = parse(read(statKey(setup))) || { games: 0, wins: 0 }

  // Lưu sau mỗi nước để tải lại trang vẫn chơi tiếp được.
  useEffect(() => {
    if (match) save(keyOf('tienlen-state'), done(match) ? '' : JSON.stringify(match))
  }, [match])

  // Phỏm: 'eat', 'draw' hoặc lá muốn đánh.
  const isPhom = game?.kind === 'phom'
  function phomStep(what) {
    setMatch(old => {
      const next = typeof what === 'number' ? phom.drop(old.game, what) : phom[what](old.game)
      return next === old.game ? old : { ...old, game: next }
    })
  }
  function step(cards) {
    setMatch(old => {
      const next = cards === 'sam' ? callSam(old.game) : cards ? play(old.game, cards) : pass(old.game)
      return next === old.game ? old : { ...old, game: next, seen: Array.isArray(cards) ? [...old.seen, ...cards] : old.seen }
    })
  }

  // Lượt của máy. Đang mở hộp thoại hoặc ẩn trang thì chờ.
  const turn = game?.turn, move = game?.move, round = game?.round, phase = game?.phase
  useEffect(() => {
    if (phase !== 'play' || turn === 0) return
    let timer
    const go = () => {
      if (document.hidden || document.querySelector('dialog[open]')) { timer = setTimeout(go, 300); return }
      if (isPhom) {
        const view = phom.viewOf(game, turn)
        return phomStep(game.stage === 'take' ? phom.botTake(view, level) : phom.botDrop(view, level))
      }
      const view = viewOf(game, turn, match.seen)
      step(view.asking ? botCall(view, level) ? 'sam' : null : botMove(view, level))
    }
    timer = setTimeout(go, isPhom ? 750 + Math.random() * 350 : game.out.includes(0) || (game.asking ?? null) !== null ? 450 : 850 + Math.random() * 450)
    return () => clearTimeout(timer)
  }, [phase, turn, move, round])

  // Mỗi ván ghi thống kê đúng một lần.
  const counted = useRef('')
  useEffect(() => {
    if (phase !== 'over' || match.counted === round || counted.current === match.id + ':' + round) return
    counted.current = match.id + ':' + round
    const old = parse(read(statKey(match.setup))) || { games: 0, wins: 0 }
    save(statKey(match.setup), JSON.stringify({ games: old.games + 1, wins: old.wins + (game.result.winner === 0 ? 1 : 0) }))
    finishGame('tienlen', game.result.winner === 0 ? 1 : -1)
    setMatch(m => ({ ...m, counted: round }))
  }, [phase, round])

  function fresh(s) {
    setMatch({ id: Date.now(), setup: s, seen: [], game: s.law === 'phom' ? phom.deal(s.count, { first: Math.floor(Math.random() * s.count) }) : deal(s.count, { law: s.law, mode: s.mode, stack: s.stack, instant: s.instant }) })
  }
  function begin() {
    if (kind === 'online') return setOnline(true)
    if (saved && resume) return setMatch(saved)
    save(keyOf('tienlen-setup'), JSON.stringify(setup))
    fresh(setup)
  }
  function again() {
    setMatch(old => ({ ...old, seen: [], game: (isPhom ? phom.nextRound : nextRound)(old.game) }))
  }
  async function leave() {
    if (!done(match) && !await askUser('Dừng trận? Bạn có thể chơi tiếp sau.')) return
    setSaved(done(match) ? null : match)
    setResume(!done(match))
    setMatch(null)
    window.scrollTo(0, 0)
  }

  if (online) return <Online sound={sound} back={() => setOnline(false)}/>
  if (!match) {
    const set = (key, value) => setSetup({ ...setup, [key]: value })
    const law = names[setup.law] ? setup.law : 'nam', nam = law === 'nam', solo = kind === 'solo', old = solo && saved && resume
    return <StartScreen path="tien-len" start={begin} label={old ? '▶ Chơi tiếp' : undefined}>
      <Choices title="Chơi với" value={kind} onChange={setKind} options={[['solo', 'Đấu máy', '1–3 máy'], ['online', '🌐 Online', '2–4 người']]}/>
      {!solo && <p className="entry-note">Vào sảnh để tìm trận, tạo phòng hoặc nhập mã. Chủ phòng chọn luật trong phòng chờ.</p>}
      {solo && saved && <Choices title="Trận đang dở" value={resume} onChange={setResume}
        options={[[true, 'Chơi tiếp', 'Ván ' + saved.game.round + ' · ' + signed(saved.game.scores[0]) + ' điểm'], [false, 'Trận mới', 'Bỏ trận cũ']]}/>}
      {solo && !old && <>
        <Choices title="Kiểu bài" value={law} onChange={v => set('law', v)} options={[['nam', 'Tiến lên miền Nam', 'Có đôi thông, chặt heo'], ['bac', 'Tiến lên miền Bắc', 'Cùng chất, cùng màu'], ['sam', 'Sâm lốc', '10 lá, có báo sâm'], ['phom', 'Phỏm (tá lả)', '9 lá, ăn và bốc bài']]}/>
        <Choices title="Số người" value={setup.count} onChange={v => set('count', v)} options={[2, 3, 4].map(n => [n, n + ' người', 'Bạn và ' + (n - 1) + ' máy'])}/>
        <Choices title="Độ khó" value={setup.level} onChange={v => set('level', v)} options={levels.map((name, i) => [i, name, law === 'phom' ? ['Hay bỏ lỡ', 'Biết chờ phỏm', 'Tránh cho bạn ăn'] : ['Hay xé bài', 'Biết giữ bài', 'Nhớ lá đã ra'][i]])}/>
        {nam && <Choices title="Cách tính điểm" value={setup.mode} onChange={v => set('mode', v)} options={[['rank', MODES.rank, 'Đánh tới khi còn một người'], ['count', MODES.count, 'Có người hết bài là dừng']]}/>}
        <Choices title="Số ván" value={setup.length} onChange={v => set('length', v)} options={[[1, '1 ván'], [5, '5 ván'], [10, '10 ván'], [0, 'Tự do']]}/>
        {nam && <Choices title="Chặt chồng" value={setup.stack} onChange={v => set('stack', v)} options={[[true, 'Có', 'Người bị chặt cuối trả hết'], [false, 'Không', 'Ai bị chặt nấy trả']]}/>}
        {(nam || law === 'sam') && <Choices title={nam ? 'Tới trắng' : 'Ăn trắng'} value={setup.instant} onChange={v => set('instant', v)} options={[[true, 'Có', 'Bài đặc biệt thắng ngay'], [false, 'Không', 'Luôn đánh hết ván']]}/>}
        <p className="entry-note">🏆 {nam ? MODES[setup.mode] : names[law]} · {levels[setup.level]}: {stats.games ? 'về nhất ' + stats.wins + '/' + stats.games + ' ván' : 'chưa chơi ván nào'}</p>
      </>}
    </StartScreen>
  }

  const cast = casts[level], people = [{ name: 'Bạn' }, ...cast.slice(0, game.count - 1).map(id => CAST[id])], { last } = game
  const talk = seat => last?.type === 'chop' && phase === 'play' && (seat === last.seat || seat === last.victim) ? line(cast[seat - 1], seat === last.seat ? 'good' : 'bad', move) : null
  const final = done(match), whole = final && match.setup.length > 1
  const best = Math.max(...game.scores), champions = game.scores.flatMap((n, i) => n === best ? [i] : [])
  const shared = { title: whole && (champions.length > 1 ? 'Đồng hạng nhất trận' : champions[0] === 0 ? 'Bạn thắng cả trận!' : people[champions[0]].name + ' thắng cả trận'), total: whole, children: <div className="tl-actions">
    <button onClick={leave}>⚙ Đổi chế độ</button>
    <button className="primary" onClick={() => final ? fresh(match.setup) : again()}>{final ? 'Chơi lại' : 'Ván tiếp'}</button>
  </div> }
  const exit = <button className="mode-switch" onClick={leave}>⚙ Đổi chế độ</button>, label = 'Ván ' + round + (match.setup.length ? '/' + match.setup.length : '')
  if (isPhom) return <PhomTable {...{ game, people, sound, exit }} act={phomStep} title={'Phỏm · ' + levels[level]} round={label}><PhomResult {...{ game, people }} {...shared}/></PhomTable>
  return <Table {...{ game, people, sound, talk }} seen={match.seen} title={((game.rules.law || 'nam') === 'nam' ? MODES[game.rules.mode] : LAWS[game.rules.law]) + ' · ' + levels[level]}
    round={label} act={step} exit={exit}>
    <Result {...{ game, people }} {...shared}/>
  </Table>
}

const done = match => match.game.phase === 'over' && match.setup.length > 0 && match.game.round >= match.setup.length
