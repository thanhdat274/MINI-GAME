import React, { useEffect, useRef, useState } from 'react'
import ModeButton from '../../ModeButton'
import { askUser } from '../../ask'
import { finishGame } from '../../results'
import { launch } from '../../returnPlay'
import { read, save } from '../../storage'
import SoundButton from '../../SoundButton'
import StartScreen, { Choices } from '../../StartScreen'
import useSounds from '../memory/useSounds'
import { Box, Goal, Wall, Worker } from './art'
import { create, facing, isOpen, isWon, levels, levelsOf, mapOf, ownerOf, placed, readProgress, replay, starLimits, starsOf, step, stuck, tiers, undo, walk } from './rules.mjs'
import { blank, decode, encode, readDraft, sample, sizes, toLevel } from './draft.mjs'
import { solutions } from './solutions.mjs'
import { copy } from '../ship/Invite'
import Maker from './Maker'
import './sokoban.css'

const arrows = { ArrowUp: 'u', ArrowDown: 'd', ArrowLeft: 'l', ArrowRight: 'r' }
const letters = { KeyW: 'u', KeyS: 'd', KeyA: 'l', KeyD: 'r' }
const pads = [['u', '▲', 'lên'], ['l', '◀', 'sang trái'], ['r', '▶', 'sang phải'], ['d', '▼', 'xuống']]
const stars = n => '★'.repeat(n) + '☆'.repeat(3 - n)
const nameOf = level => level.tier === 'own' ? level.par ? 'Màn bạn được đố' : 'Màn của bạn' : tiers.find(t => t.id === level.tier).name + ' · Màn ' + level.number

const readBest = text => { try { return Object.fromEntries(Object.entries(JSON.parse(text)).filter(([, n]) => Number.isSafeInteger(n) && n > 0).slice(-40)) } catch { return {} } }

function restore(text) {
  try {
    const { level, coop, moves } = JSON.parse(text)
    const found = levels.find(l => l.id === level)
    const game = found && moves ? replay(found, coop === true, moves) : null
    return game && !isWon(game) ? game : null
  } catch { return null }
}

function Pad({ who, coop, press, release }) {
  const label = coop ? 'Người ' + (who + 1) : 'Điều khiển'
  return <div className={'sk-pad sk-pad-' + who} role="group" aria-label={label}>
    {coop && <b aria-hidden="true">{who + 1}</b>}
    {pads.map(([dir, icon, text]) => <button type="button" key={dir} className={'sk-' + dir} aria-label={(coop ? label + ' đi ' : 'Đi ') + text}
      onPointerDown={e => { if (e.button) return; e.currentTarget.setPointerCapture(e.pointerId); press(who, dir) }}
      onPointerUp={() => release(who)} onPointerCancel={() => release(who)} onLostPointerCapture={() => release(who)}
      onContextMenu={e => e.preventDefault()}
      onClick={e => { if (!e.detail) { press(who, dir); release(who) } }}>{icon}</button>)}
  </div>
}

export default function Sokoban({ player }) {
  const keyOf = (...tag) => JSON.stringify(['sokoban', ...tag, player.type, player.name])
  const [saved, setSaved] = useState(() => restore(read(keyOf('game'))))
  const [best, setBest] = useState(() => ({ solo: readProgress(read(keyOf('solo'))), coop: readProgress(read(keyOf('coop'))) }))
  const nextIn = (tier, list) => levelsOf(tier).find(l => !list[l.id]) || levelsOf(tier)[0]
  const [game, setGame] = useState(() => saved || create(nextIn('easy', best.solo)))
  const [resume, setResume] = useState(true)
  // Màn tự vẽ và màn nhận từ link ?man=. Hai loại này không tính vào tiến độ 30 màn.
  const [asked] = useState(() => new URLSearchParams(location.search).get('man')), [gift] = useState(() => decode(asked))
  const [kind, setKind] = useState(gift ? 'gift' : 'solo')
  const [draft, setDraft] = useState(() => readDraft(read(keyOf('draft')))), [from, setFrom] = useState(draft ? 'draft' : 'sample'), [size, setSize] = useState(0)
  const [making, setMaking] = useState(false), [sent, setSent] = useState('')
  const [giftBest, setGiftBest] = useState(() => readBest(read(keyOf('gift'))))
  const [playing, setPlaying] = useState(() => (!gift && launch('nhanh')) || Boolean(launch('tiep') && saved))
  const [record, setRecord] = useState(false)
  const [redoList, setRedoList] = useState([])
  const sound = useSounds('sokoban')
  const { level, coop } = game
  const own = level.tier === 'own', testing = own && !level.par
  const map = mapOf(level), won = isWon(game), count = game.moves.length
  const done = own ? { [level.id]: giftBest[level.id] } : best[coop ? 'coop' : 'solo']
  const list = levelsOf(level.tier), idx = list.indexOf(level)
  const prevLevel = list[idx - 1], following = list[idx + 1]
  const canNext = Boolean(following && isOpen(following, done))

  // Giữ nút hoặc phím thì đi liên tục. Mỗi người một nhịp riêng để hai người bấm cùng lúc được.
  const held = useRef([null, null]), route = useRef(null)
  const stopWalk = () => { clearInterval(route.current); route.current = null }
  const go = (who, dir) => { setRedoList([]); setGame(g => step(g, who, dir)) }
  function release(who) {
    const hold = held.current[who]
    if (hold) { clearTimeout(hold.wait); clearInterval(hold.timer) }
    held.current[who] = null
  }
  function press(who, dir) {
    stopWalk()
    release(who)
    go(who, dir)
    const hold = held.current[who] = { dir }
    hold.wait = setTimeout(() => { hold.timer = setInterval(() => go(who, dir), 125) }, 230)
  }
  const halt = () => { stopWalk(); release(0); release(1) }

  useEffect(() => {
    if (!playing || won) return
    const down = e => {
      if (e.ctrlKey || e.metaKey || e.altKey || document.querySelector('dialog[open]')) return
      const dir = arrows[e.code] || letters[e.code]
      if (dir) {
        e.preventDefault()
        if (!e.repeat) press(coop && arrows[e.code] ? 1 : 0, dir)
      } else if (e.code === 'KeyZ' || e.code === 'Backspace') { e.preventDefault(); back() }
      else if (e.code === 'KeyY' && !e.repeat) { e.preventDefault(); redo() }
      else if (e.code === 'KeyH' && !e.repeat) { e.preventDefault(); hintMove() }
      else if (e.code === 'KeyR' && !e.repeat) again()
    }
    const up = e => {
      const dir = arrows[e.code] || letters[e.code], who = coop && arrows[e.code] ? 1 : 0
      if (dir && held.current[who]?.dir === dir) release(who)
    }
    const hide = () => { if (document.hidden) halt() }
    window.addEventListener('keydown', down)
    window.addEventListener('keyup', up)
    window.addEventListener('blur', halt)
    document.addEventListener('visibilitychange', hide)
    return () => {
      window.removeEventListener('keydown', down)
      window.removeEventListener('keyup', up)
      window.removeEventListener('blur', halt)
      document.removeEventListener('visibilitychange', hide)
    }
  }, [playing, won, coop, level, count > 0, redoList.length])
  useEffect(() => halt, [])

  // Âm thanh, lưu ván dở và ghi kết quả đi theo từng bước.
  const last = useRef(game)
  useEffect(() => {
    const old = last.current
    last.current = game
    if (!playing) return
    if (own) {
      if (old.level !== level || count <= old.moves.length) return
      if (won) {
        halt(); setSent('')
        const before = done[level.id]
        setRecord(Boolean(before && count < before))
        if (!testing && (!before || count < before)) {
          const { [level.id]: _, ...rest } = giftBest, next = { ...rest, [level.id]: count }
          save(keyOf('gift'), JSON.stringify(next)); setGiftBest(next)
        }
      }
      const name = won ? 'win' : placed(game) > placed(old) ? 'match' : stuck(game) && !stuck(old) ? 'miss' : game.boxes !== old.boxes && 'flip'
      if (name) sound.play(name)
      return
    }
    // Chưa đi bước nào thì chỉ bỏ ván lưu của chính màn này, giữ ván dở của màn khác.
    const kept = count ? null : restore(read(keyOf('game')))
    if (count || (kept && kept.level === level && kept.coop === coop))
      save(keyOf('game'), won || !count ? '' : JSON.stringify({ level: level.id, coop, moves: game.moves }))
    if (old.level !== level || old.coop !== coop || count <= old.moves.length) return
    if (won) {
      halt()
      sound.play('win')
      finishGame('sokoban', 1)
      const before = done[level.id]
      setRecord(Boolean(before && count < before))
      if (!before || count < before) {
        const next = { ...done, [level.id]: count }
        save(keyOf(coop ? 'coop' : 'solo'), JSON.stringify(next))
        setBest(all => ({ ...all, [coop ? 'coop' : 'solo']: next }))
      }
    } else if (placed(game) > placed(old)) sound.play('match')
    else if (stuck(game) && !stuck(old)) sound.play('miss')
    else if (game.boxes !== old.boxes) sound.play('flip')
  }, [game, playing])

  function back() {
    halt()
    setGame(g => {
      if (!g.moves) return g
      setRedoList(r => [...r, g.moves.at(-1)])
      return undo(g)
    })
  }
  function redo() {
    halt()
    if (!redoList.length || won) return
    const char = redoList.at(-1)
    setRedoList(r => r.slice(0, -1))
    const dir = char.toLowerCase(), who = char === dir ? 0 : 1
    setGame(g => step(g, who, dir))
  }
  function hintMove() {
    halt()
    if (won) return
    const sol = solutions[level.id]?.[coop ? 1 : 0]
    if (!sol) return
    setRedoList([])
    setGame(g => {
      if (sol.startsWith(g.moves) && g.moves.length < sol.length) {
        const ch = sol[g.moves.length], dir = ch.toLowerCase()
        return step(g, ch === dir ? 0 : 1, dir)
      }
      let k = 0
      while (k < g.moves.length && k < sol.length && g.moves[k] === sol[k]) k++
      return replay(level, coop, sol.slice(0, Math.min(sol.length, k + 1))) || g
    })
  }
  async function again() {
    halt()
    if (count && !won && !await askUser('Bỏ ván đang chơi và làm lại màn này từ đầu?')) return
    setRedoList([])
    setGame(create(level, coop))
  }
  async function leave() {
    halt()
    if (own) {
      if (count && !won && !await askUser(testing ? 'Dừng giải thử để sửa màn?' : 'Bỏ ván đang chơi để chọn lại?')) return
      setRedoList([]); setPlaying(false); setMaking(testing)
      setGame(create(nextIn('easy', best.solo)))
      window.scrollTo(0, 0)
      return
    }
    if (count && !won && !await askUser('Ra ngoài chọn lại? Ván này được lưu để chơi tiếp.')) return
    setSaved(restore(read(keyOf('game'))))
    setResume(true)
    setRedoList([])
    if (won && following) setGame(create(following, coop))
    setPlaying(false)
    window.scrollTo(0, 0)
  }
  function edit(next) { setDraft(next); save(keyOf('draft'), JSON.stringify(next)) }
  async function make() {
    if (from !== 'draft' && draft && !await askUser('Bản đang vẽ dở sẽ bị thay. Vẽ bản mới?')) return
    if (from !== 'draft') edit(from === 'blank' ? blank(sizes[size][0], sizes[size][1]) : sample())
    setFrom('draft'); setMaking(true)
  }
  async function share() {
    const link = location.origin + '/day-thung-vao-kho?man=' + encode(draft, count)
    if (navigator.share && matchMedia('(pointer:coarse)').matches) {
      try { return await navigator.share({ title: 'Đẩy thùng vào kho', text: 'Đố bạn đẩy hết thùng trong ' + count + ' bước!', url: link }) } catch (e) { if (e.name === 'AbortError') return }
    }
    try { await copy(link); setSent('Đã chép link, dán gửi bạn bè nhé!') } catch { setSent(link) }
  }
  function open(next) { halt(); setRedoList([]); setGame(create(next, coop)) }

  const finger = useRef(null)
  const lift = e => {
    const from = finger.current
    finger.current = null
    if (!from || coop || won) return
    const x = e.clientX - from.x, y = e.clientY - from.y
    if (Math.max(Math.abs(x), Math.abs(y)) > 22) {
      stopWalk()
      return go(0, Math.abs(x) > Math.abs(y) ? x > 0 ? 'r' : 'l' : y > 0 ? 'd' : 'u')
    }
    const box = e.currentTarget.getBoundingClientRect()
    const cell = Math.floor((e.clientX - box.left) / box.width * map.cols) + Math.floor((e.clientY - box.top) / box.height * map.rows) * map.cols
    // Chạm thùng ngay cạnh thì đẩy, chạm nền thì đi tới đó.
    const near = Object.entries({ u: -map.cols, d: map.cols, l: -1, r: 1 }).find(([, by]) => game.at[0] + by === cell)
    stopWalk()
    if (near) return go(0, near[0])
    const path = [...walk(game, 0, cell) || '']
    if (path.length) route.current = setInterval(() => { path.length ? go(0, path.shift()) : stopWalk() }, 90)
  }

  if (making && !playing) return <Maker draft={draft} change={edit} leave={() => setMaking(false)}
    test={() => { setSent(''); setRedoList([]); setGame(create(toLevel(draft))); setPlaying(true) }}/>
  if (!playing) {
    const isSaved = Boolean(saved && saved.level === level && saved.coop === coop)
    const choose = (next, both = coop) => setGame(create(next, both))
    const total = list.filter(l => done[l.id]).length
    return <StartScreen path="day-thung-vao-kho" start={() => { if (kind === 'own') return make(); setGame(kind === 'gift' ? create(gift.level) : isSaved && resume ? saved : create(level, coop)); setPlaying(true) }}>
      <Choices title="Chế độ" value={kind} columns={gift ? 2 : 3} onChange={next => { setKind(next); const both = next === 'duo'; if (next === 'solo' || both) choose(nextIn(level.tier, best[both ? 'coop' : 'solo']), both) }}
        options={[...gift ? [['gift', 'Màn bạn đố', gift.level.par + ' bước là hòa']] : [], ['solo', 'Một mình', 'Tự tính đường đi'], ['duo', 'Hai người', 'Cùng máy, phối hợp'], ['own', 'Tự vẽ màn', 'Gửi link đố bạn']]}/>
      {asked && !gift && <p className="entry-note" role="alert">Link màn chơi bị hỏng hoặc thiếu. Hãy xin lại link.</p>}
      {kind === 'gift' && <p className="entry-note">Người ra đề đẩy {mapOf(gift.level).boxes.length} thùng trong {gift.level.par} bước. {giftBest[gift.level.id] ? 'Kỷ lục của bạn: ' + giftBest[gift.level.id] + ' bước.' : 'Bạn đi ít bước hơn được không?'}</p>}
      {kind === 'own' && <>
        <Choices title="Bắt đầu từ" value={from} onChange={setFrom} options={[...draft ? [['draft', 'Bản đang vẽ', 'Vẽ tiếp']] : [], ['sample', 'Màn mẫu', 'Sửa lại cho nhanh'], ['blank', 'Bảng trống', 'Tự vẽ hết']]}/>
        {from === 'blank' && <Choices title="Cỡ bảng" value={size} onChange={setSize} options={sizes.map(([c, r, name], i) => [i, name, c + '×' + r])}/>}
        <p className="entry-note">Vẽ xong phải tự giải được một lần thì mới có link để gửi.</p>
      </>}
      {['solo', 'duo'].includes(kind) && <><Choices title="Độ khó" value={level.tier} onChange={tier => choose(nextIn(tier, done))} options={tiers.map(t => [t.id, t.name, t.note])}/>
      <div className="entry-choices"><h2>Chọn màn · đã qua {total}/{list.length}</h2></div>
      <div className="sk-levels" role="group" aria-label="Chọn màn">{list.map(l => {
        const usable = isOpen(l, done), got = done[l.id] ? starsOf(l, coop, done[l.id]) : 0
        return <button type="button" key={l.id} disabled={!usable} aria-pressed={l === level} onClick={() => choose(l)}
          aria-label={'Màn ' + l.number + (!usable ? ', chưa mở' : got ? ', ' + got + ' sao' : '')}>
          {usable ? l.number : '🔒'}<small>{usable ? stars(got) : ''}</small></button>
      })}</div>
      {isSaved && <Choices title="Ván đang dở" value={resume} onChange={setResume} options={[[true, 'Chơi tiếp', saved.moves.length + ' bước'], [false, 'Ván mới', 'Làm lại từ đầu']]}/>}
      <p className="entry-note">{coop ? 'Người 1 đỏ dùng W A S D, người 2 xanh dùng phím mũi tên. Ai đẩy thùng màu nấy.' : done[level.id] ? '🏆 Kỷ lục ' + nameOf(level) + ': ' + done[level.id] + ' bước' : 'Mốc 3 sao: tối đa ' + starLimits(level, coop)[0] + ' bước'}</p></>}
    </StartScreen>
  }

  const at = cell => ({ transform: `translate(${cell % map.cols}px,${Math.floor(cell / map.cols)}px)` })
  const cells = set => [...set].map(cell => [cell, { x: cell % map.cols, y: Math.floor(cell / map.cols) }])
  const limits = starLimits(level, coop)
  return <main className={'sk-game' + (coop ? ' sk-coop' : '')} style={{ '--cols': map.cols, '--rows': map.rows }}>
    <section className="sk-side">
      <h1>Đẩy thùng vào kho</h1>
      <div className="sk-nav">
        {!own && <button disabled={!prevLevel} aria-label="Màn trước" onClick={() => open(prevLevel)}>◀</button>}
        <ModeButton onClick={leave}>{testing ? '✎ Sửa màn' : '⚙ Đổi chế độ · ' + nameOf(level)}</ModeButton>
        {!own && <button disabled={!canNext} aria-label="Màn sau" onClick={() => open(following)}>▶</button>}
      </div>
      <div className="sk-stats">
        <div>Bước<b>{count}</b></div>
        <div>Thùng<b>{placed(game)}/{game.boxes.length}</b></div>
        <div>{own && !testing ? 'Người đố' : 'Kỷ lục'}<b>{own ? level.par || '–' : done[level.id] || '–'}</b></div>
      </div>
      <p className="sk-note" role="status">{won ? 'Xong màn!' : stuck(game) ? '⚠ Có thùng bị kẹt (viền đỏ). Bấm Đi lại để gỡ.' : testing ? 'Giải xong là có link để gửi. Số bước của bạn là mốc cho người chơi.' : `★★★ trong ${limits[0]} bước, ★★ trong ${limits[1]} bước.`}</p>
      <div className="sk-tools">
        <button disabled={!count || won} onClick={back} title="Đi lại (Z)">↶ Đi lại</button>
        <button disabled={!redoList.length || won} onClick={redo} title="Làm lại (Y)" aria-label="Làm lại">↷</button>
        {!own && <button disabled={won} onClick={hintMove} title="Gợi ý bước tiếp theo (H)" aria-label="Gợi ý bước tiếp theo">💡</button>}
        <button disabled={!count} onClick={again} title="Chơi lại (R)" aria-label="Chơi lại">⟳</button>
        <SoundButton sound={sound}/>
      </div>
      <p className="sk-keys">{coop ? 'Người 1: W A S D · Người 2: phím mũi tên. ' : 'Mũi tên / W A S D hoặc bấm vào ô. '}Z đi lại · Y làm lại{own ? '' : ' · H gợi ý'} · R chơi lại.</p>
    </section>
    <div className="sk-board">
      <svg viewBox={`0 0 ${map.cols} ${map.rows}`} role="img" aria-label={`${nameOf(level)}, ${placed(game)} trên ${game.boxes.length} thùng đã vào chỗ`}
        onPointerDown={e => { finger.current = { x: e.clientX, y: e.clientY }; e.currentTarget.setPointerCapture(e.pointerId) }}
        onPointerUp={lift} onPointerCancel={() => { finger.current = null }}>
        {cells(map.floor).map(([cell, { x, y }]) => <rect key={cell} x={x} y={y} width="1.01" height="1.01" fill={(x + y) % 2 ? '#f3e6cf' : '#ead9bb'}/>)}
        {cells(map.walls).map(([cell, { x, y }]) => <g key={cell} transform={`translate(${x} ${y})`}><Wall/></g>)}
        {cells(map.goals).map(([cell, { x, y }]) => <g key={cell} transform={`translate(${x} ${y})`}><Goal/></g>)}
        {game.boxes.map((cell, i) => <g key={level.id + i} className={'sk-move' + (!map.alive.has(cell) ? ' sk-stuck' : '')} style={at(cell)}><Box owner={ownerOf(game, i)} done={map.goals.has(cell)}/></g>)}
        {game.at.map((cell, who) => <g key={level.id + 'p' + who} className="sk-move" style={at(cell)}><Worker who={who} dir={facing(game, who)}/></g>)}
      </svg>
      {won && testing && <div className="sk-end" role="alert">
        <h2>Giải được rồi!</h2>
        <p>Mốc cho người chơi: {count} bước</p>
        <button className="primary" autoFocus onClick={share}>🔗 Gửi link đố bạn</button>
        {sent && (sent.startsWith('http') ? <input readOnly aria-label="Link màn chơi" value={sent} onFocus={e => e.target.select()}/> : <p>{sent}</p>)}
        <button onClick={leave}>✎ Sửa màn</button>
        <button onClick={again}>Giải lại</button>
      </div>}
      {won && !testing && <div className="sk-end" role="alert">
        <h2>Vào kho hết rồi!</h2>
        <strong aria-label={starsOf(level, coop, count) + ' sao'}>{stars(starsOf(level, coop, count))}</strong>
        <p>{own ? count < level.par ? 'Bạn thắng người ra đề! ' : count === level.par ? 'Hòa người ra đề! ' : 'Người ra đề đi ' + level.par + ' bước. ' : ''}{count} bước{record ? ' · Kỷ lục mới!' : ''}</p>
        {following ? <button className="primary" autoFocus onClick={() => open(following)}>Màn tiếp →</button> : !own && <p>Bạn đã tới màn cuối của mức này!</p>}
        <button onClick={again}>Chơi lại</button>
      </div>}
    </div>
    <div className="sk-pads">{(coop ? [0, 1] : [0]).map(who => <Pad key={who} who={who} coop={coop} press={press} release={release}/>)}</div>
  </main>
}
