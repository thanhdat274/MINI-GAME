import Machine from './Machine'
import React, { useEffect, useRef, useState } from 'react'
import StartScreen from '../../StartScreen'
import ModeButton from '../../ModeButton'
import GameSelect from '../../ui/GameSelect'
import SegmentedControl from '../../ui/SegmentedControl'
import { post, errorText } from '../../site'
import { askUser } from '../../ask'
import useGameSounds from '../../useGameSounds'
import SoundButton from '../../SoundButton'
import flip from '../memory/audio/flip.mp3'
import match from '../memory/audio/match.mp3'
import {visits} from '../airport/visit.mjs'
import {rates} from '../furniture/decor.mjs'
import BusinessWallet from '../BusinessWallet'
import { products } from '../farm/rules.mjs'
import { specials } from '../farm/supply.mjs'
import { lines, formulas, rawIds, price, slots, seconds, advance } from './rules.mjs'
import './factory.css'

const tabs = ['Dây chuyền', 'Nguyên liệu', 'Thành phẩm']
const lineIcons = ['⚙️', '🔥', '🥛', '🧃']

export default function Factory() {
  const sound = useGameSounds('factory:sound', { flip, match })
  const params = new URLSearchParams(location.search)
  const initialTab = params.get('tab') === 'raw' ? 1 : params.get('tab') === 'out' ? 2 : 0
  const [s, set] = useState(null)
  const [tab, setTab] = useState(initialTab)
  const [lineIdx, setLineIdx] = useState(3)
  const [rawPick, setRawPick] = useState(rawIds[0])
  const [rawQty, setRawQty] = useState('1')
  const [outPick, setOutPick] = useState(-1)
  const [busy, lock] = useState(false)
  const [error, warn] = useState('')
  const [notice, tell] = useState('')
  const [now, setNow] = useState(0)
  const offset = useRef(0), seq = useRef(0), pending = useRef(false), state = useRef(null)

  async function send(op, data = {}, silent = false) {
    if (pending.current) return
    const id = ++seq.current
    if (!silent) { pending.current = true; lock(true); warn(''); tell('') }
    try {
      const r = await post('factory/' + op, { ...data, rev: state.current?.g?.rev })
      if (seq.current !== id) return
      offset.current = r.now - Date.now()
      setNow(r.now)
      state.current = r
      set(r)
      if (r.message) tell(r.message)
      if (op === 'boost') sound.play('match')
      else if (op !== 'sync') sound.play('flip')
    } catch (e) {
      if (seq.current === id) warn(errorText(e))
    } finally {
      if (seq.current === id) { pending.current = false; lock(false) }
    }
  }

  useEffect(() => {
    if (!s) return
    const sync = () => { if (!document.hidden) send('sync', {}, true) }
    const poll = setInterval(sync, 6000)
    document.addEventListener('visibilitychange', sync)
    return () => { clearInterval(poll); document.removeEventListener('visibilitychange', sync) }
  }, [!!s])

  useEffect(() => {
    if (!s) return
    const timer = setInterval(() => {
      const cur = state.current
      if (!cur || document.hidden) return
      const t = Date.now() + offset.current
      setNow(t)
      if (advance(cur.g, t)) {
        sound.play('match')
        send('sync', {}, true)
      }
    }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 1000 : 120)
    return () => clearInterval(timer)
  }, [!!s])

  async function menu() {
    if (!await askUser('Quay về màn hình bắt đầu? Các dây chuyền vẫn chạy khi bạn rời trang.')) return
    seq.current++; state.current = null; set(null); warn(''); tell(''); lock(false); pending.current = false
  }

  if (!s) {
    return <StartScreen path="quan-ly-nha-may-che-bien" disabled={busy} start={() => { sound.prepare(); send('sync') }}>
      <small>Nhà máy mới có 2 cà rốt để thử máy ép. Bốn dây chuyền vẫn chạy khi bạn rời trang.</small>
      {error && <p role="alert">{error}</p>}
    </StartScreen>
  }

  const { g, bag = [] } = s
  const line = g.lines[lineIdx]
  const lineFormulas = formulas.map((r, idx) => ({ ...r, idx })).filter(r => r.line === lineIdx)
  const upgradeCost = price(line.lv)
  const maxSlots = slots(line.lv)
  const farmRawOptions = rawIds.filter(id => (bag[id] || 0) > 0)
  const chosenRaw = farmRawOptions.includes(rawPick) ? rawPick : farmRawOptions[0]
  const maxImport = chosenRaw !== undefined ? Math.min(bag[chosenRaw] || 0, 100) : 0
  const finishedIds = products.flatMap((_, idx) => (g.bag[idx] || 0) > 0 ? [idx] : [])
  const chosenOut = finishedIds.includes(outPick) ? outPick : finishedIds[0]

  const stockOf = id => (id < 16 ? g.raw[id] : g.bag[id]) || 0

  return <main className="fc-game">
    <ModeButton onClick={menu}>⚙ Đổi chế độ</ModeButton>
    <div className="fc-top">
      <BusinessWallet amount={g.coins} game="factory"/>
      <b>Đã làm {g.made} món · 🚚 {g.shipped} đã giao{g.uniform>0&&` · 👕 ${g.uniform} mẻ nhanh`}{g.green>0&&` · 🔩 ${g.green} mẻ nhanh`}{g.power>0&&` · ⚡ ${g.power} mẻ nhanh`}{g.wing>0&&` · 🏗️ tầng ${g.wing}`}{g.care>Date.now()&&' · 🔧 mẻ mới nhanh 12%'}{g.tour>0&&` · ✈️ ${g.tour} mẻ thêm ${visits.factory[1]} xu`}{g.decor>0&&` · 🪑 4 mẻ thêm ${rates[g.decor]} xu thuê`}</b>
      <SoundButton sound={sound}/>
    </div>
    <div className="fc-tabs">
      <SegmentedControl size="sm" fullWidth ariaLabel="Mục nhà máy" value={tab} onChange={k => { setTab(k); warn(''); tell('') }} options={tabs.map((label, k) => [k, label])}/>
    </div>
    {(error || notice) && <div className="fc-alert" role="status">{error || notice}</div>}
    <fieldset className="fc-body" disabled={busy}>
      {tab === 0 && <>
        <div className="fc-lines">
          {lines.map((name, idx) => {
            const l = g.lines[idx]
            return <button key={name} aria-pressed={lineIdx === idx} onClick={() => setLineIdx(idx)}>
              <span>{name}</span>
              <Machine index={idx} running={!!l.queue.length} icon={products[l.queue.length?formulas[l.queue[0].recipe].out:[16,18,19,21][idx]][0]}/>
              <small>Cấp {l.lv + 1} · {l.queue.length}/{slots(l.lv)} mẻ</small>
            </button>
          })}
        </div>
        <div className="fc-stage">
          <div className="fc-head">
            <h2>{lineIcons[lineIdx]} {lines[lineIdx]} · Cấp {line.lv + 1}</h2>
            <button disabled={!upgradeCost || g.coins < upgradeCost} onClick={() => send('upgrade', { i: lineIdx })}>
              {upgradeCost ? `Nâng cấp · ${upgradeCost} xu` : 'Đã tối đa'}
            </button>
          </div>
          <div className="fc-queue">
            {line.queue.length === 0 && <p className="fc-empty">Dây chuyền đang trống. Chọn công thức bên dưới để xếp mẻ.</p>}
            {line.queue.map((job, idx) => {
              const r = formulas[job.recipe]
              const total = Math.max(1, job.end - job.start)
              const prog = idx === 0 ? Math.max(0, Math.min(1, (now - job.start) / total)) : 0
              const left = Math.max(0, Math.ceil((job.end - now) / 1000))
              const inGreen = idx === 0 && !job.boost && prog >= 0.25 && prog <= 0.75
              return <div key={job.start + '-' + idx} className="fc-job">
                <div className="fc-job-info">
                  <b>{products[r.out][0]} {products[r.out][1]}{r.yield > 1 ? ` ×${r.yield}` : ''}</b>
                  <small>{idx === 0 ? `Còn ${left}s` : 'Đang chờ'}</small>
                </div>
                {idx === 0 && <div className="fc-bar">
                  <div className="fc-green"/>
                  <div className="fc-fill" style={{ width: `${Math.round(prog * 100)}%` }}/>
                </div>}
                <div className="fc-job-actions">
                  {idx === 0 && <button className="primary" disabled={!inGreen} onClick={() => send('boost', { i: lineIdx, recipe: job.start })}>
                    {job.boost ? 'Đã tăng tốc' : inGreen ? '⚡ Tăng tốc -20%' : 'Chờ vùng xanh'}
                  </button>}
                  {idx === line.queue.length - 1 && job.start > now && <button onClick={() => send('cancel', { i: lineIdx, recipe: job.start })}>Hủy mẻ</button>}
                </div>
              </div>
            })}
          </div>
          <div className="fc-recipes">
            {lineFormulas.map(r => {
              const enough = r.parts.every(([id, n]) => stockOf(id) >= n)
              const canQueue = enough && line.queue.length < maxSlots
              return <div key={r.idx} className="fc-recipe">
                <div>
                  <b>{products[r.out][0]} {products[r.out][1]}{r.yield > 1 ? ` ×${r.yield}` : ''} · {seconds(r, line.lv)}s</b>
                  <small>{r.parts.map(([id, n]) => `${products[id][0]} ${products[id][1]} ${stockOf(id)}/${n}`).join(' + ')}</small>
                </div>
                <button disabled={!canQueue} onClick={() => send('produce', { i: lineIdx, recipe: r.idx, count: 1 })}>Xếp mẻ</button>
              </div>
            })}
          </div>
        </div>
      </>}
      {tab === 1 && <div className="fc-panel">
        <h2>Kho nguyên liệu nhà máy</h2>
        <div className="fc-grid">
          {rawIds.map(id => <div key={id} className="fc-chip"><span>{products[id][0]} {products[id][1]}</span><b>× {g.raw[id] || 0}</b></div>)}
        </div>
        <h3>Nhập từ kho Nông trại</h3>
        {farmRawOptions.length > 0 ? <div className="fc-import">
          <GameSelect
            ariaLabel="Nguyên liệu từ nông trại"
            value={chosenRaw}
            options={farmRawOptions.map(id => [id, `${products[id][0]} ${products[id][1]} (trại còn ${bag[id]})`])}
            onChange={v => { setRawPick(v); setRawQty('1') }}
          />
          <input type="number" min="1" max={maxImport} aria-label="Số lượng nhập" value={rawQty} onChange={e => setRawQty(e.target.value)}/>
          <button className="primary" disabled={!Number.isInteger(Number(rawQty)) || Number(rawQty) < 1 || Number(rawQty) > maxImport} onClick={() => send('import', { i: chosenRaw, count: Number(rawQty) })}>Nhập kho</button>
        </div> : <p className="fc-empty">Kho nông trại chưa có nguyên liệu phù hợp. <a href="/nong-trai-vui-ve">Thu hoạch ở Nông trại ↗</a></p>}
        <div className="fc-links"><a href="/van-chuyen-hang-hoa?don=raw">🚚 Chở nguyên liệu bằng xe tải ↗</a></div>
      </div>}
      {tab === 2 && <div className="fc-panel">
        <h2>Kho thành phẩm</h2>
        {finishedIds.length > 0 ? <>
          <div className="fc-grid">
            {finishedIds.map(id => <div key={id} className="fc-chip"><span>{products[id][0]} {products[id][1]}</span><b>× {g.bag[id]}</b></div>)}
          </div>
          <div className="fc-import fc-output">
            <GameSelect
              ariaLabel="Chọn thành phẩm để giao"
              value={chosenOut}
              options={finishedIds.map(id => [id, `${products[id][0]} ${products[id][1]} × ${g.bag[id]}`])}
              onChange={setOutPick}
            />
            {chosenOut !== undefined && <div className="fc-links">
              {specials[chosenOut] && <a href={`/van-chuyen-hang-hoa?don=factory&to=bistro&item=${chosenOut}`}>🍽️ Chở tới Nhà hàng ↗</a>}
              <a href={`/van-chuyen-hang-hoa?don=factory&to=market&item=${chosenOut}`}>🛒 Chở tới Siêu thị ↗</a>
              <a href={`/van-chuyen-hang-hoa?don=factory&to=town&item=${chosenOut}`}>🏡 Giao tới thị trấn ↗</a>
              <a href={`/van-chuyen-hang-hoa?don=factory&to=harbor&item=${chosenOut}`}>⚓ Chở ra cảng ↗</a>
              {chosenOut === 16 && <a href="/xuong-may-hanh-phuc?tab=kho">🧵 Làm hồ vải ở xưởng may ↗</a>}
            </div>}
          </div>
        </> : <p className="fc-empty">Chưa có thành phẩm nào. Hãy chạy dây chuyền để sản xuất.</p>}
      </div>}
    </fieldset>
  </main>
}
