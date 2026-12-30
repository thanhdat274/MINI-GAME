import React, { useState } from 'react'
import StartScreen, { Choices } from '../../StartScreen'
import useSounds from '../memory/useSounds'
import { startCode } from '../../rooms'
import { Thumb } from './Board'
import Solo, { paces } from './Solo'
import Party from './Party'
import Online from './Online'
import { botLevels, dailyPicture, dayOf, fromPixels, inLevel, levels, painted, picture, styles, total } from './rules.mjs'
import { clock, load, loadPhoto, loadSave, store } from './store'
import './color.css'

const modes = [
  ['relax', 'Thư giãn', 'Tự lưu, không giới hạn'], ['timed', 'Đua giờ', 'Xong trước khi hết giờ'],
  ['careful', 'Ba trái tim', 'Sai 3 lần là thua'], ['daily', 'Tranh hôm nay', 'Mỗi ngày một tranh'],
  ['bot', 'Đấu máy', 'Tô nhanh hơn máy'], ['party', 'Cùng máy', '2–4 người lần lượt'],
  ['online', 'Online', 'Phòng 2–4 người'], ['photo', 'Ảnh của bạn', 'Biến ảnh thành tranh số']
]
const random = (level, not) => { const list = inLevel(level).filter(p => p.id !== not); return list[Math.floor(Math.random() * list.length)] }

async function pixels(file, size) {
  const image = await createImageBitmap(file), side = Math.min(image.width, image.height), canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, size, size)
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(image, (image.width - side) / 2, (image.height - side) / 2, side, side, 0, 0, size, size)
  image.close()
  return ctx.getImageData(0, 0, size, size).data
}

export default function Color({ player }) {
  const sound = useSounds('color')
  const [code] = useState(() => startCode('color')), saved = useState(() => load(player, 'menu') || {})[0]
  const [page, go] = useState(code ? 'online' : 'menu')
  const [mode, setMode] = useState(modes.some(m => m[0] === saved.mode) ? saved.mode : 'relax')
  const [level, setLevel] = useState(levels.some(l => l.id === saved.level) ? saved.level : 'small')
  const [chosen, choose] = useState(''), [pace, setPace] = useState('medium'), [people, setPeople] = useState(2), [style, setStyle] = useState('claim')
  const [resume, setResume] = useState(true), [round, setRound] = useState(null)
  const [photo, setPhoto] = useState(() => loadPhoto(player)), [file, setFile] = useState(null), [size, setSize] = useState(32), [tones, setTones] = useState(12), [problem, warn] = useState('')

  const done = load(player, 'done') || {}, today = dailyPicture(Date.now())
  const pic = mode === 'photo' ? photo : mode === 'daily' ? today : picture(chosen)
  const old = (mode === 'relax' || mode === 'photo') && loadSave(player, pic)
  const dailyBest = mode === 'daily' && load(player, 'daily', dayOf(Date.now()))?.[today.id]

  function open(next, keep = false) {
    window.scrollTo(0, 0)
    sound.prepare()
    setRound({ pic: next, resume: keep, id: (round?.id || 0) + 1 })
    go('play')
  }
  function start() {
    store(player, { mode, level }, 'menu')
    if (mode === 'online') return go('online')
    open(pic || random(level), Boolean(old && resume))
  }
  function menu() { go('menu'); setResume(true); window.scrollTo(0, 0) }
  async function convert(source, nextSize, nextTones) {
    warn('')
    try {
      const made = { ...fromPixels(await pixels(source, nextSize), nextSize, nextTones) }
      store(player, made, 'photo')
      store(player, null, 'save', 'photo')
      setPhoto({ ...made, id: 'photo', name: 'Ảnh của bạn', level: 'photo' })
    } catch { warn('Không đọc được ảnh này. Hãy thử ảnh JPG hoặc PNG khác.') }
  }

  if (page === 'online') return <Online code={code} sound={sound} settings={{ style, level, pic: chosen }} exit={menu}/>
  if (page === 'play') {
    const same = () => open(round.pic), other = () => { const next = random(round.pic.level, round.pic.id); choose(''); open(next) }
    return mode === 'party' ? <Party key={round.id} pic={round.pic} n={people} sound={sound} exit={menu} again={same} another={other}/>
      : <Solo key={round.id} {...{ mode, player, sound }} pic={round.pic} resume={round.resume} pace={mode === 'bot' || mode === 'timed' ? pace : ''} exit={menu} again={same}
        another={mode === 'photo' || mode === 'daily' ? undefined : other}/>
  }
  return <StartScreen path="to-mau-theo-so" start={start} disabled={mode === 'photo' && !photo}>
    <Choices title="Chế độ" value={mode} onChange={id => { setMode(id); setResume(true) }} columns={2} options={modes}/>
    {mode === 'online' && <Choices title="Kiểu chơi" value={style} onChange={setStyle} columns={3} options={styles}/>}
    {mode === 'party' && <Choices title="Số người" value={people} onChange={setPeople} options={[2, 3, 4].map(n => [n, n + ' người'])}/>}
    {mode === 'timed' && <Choices title="Thời gian" value={pace} onChange={setPace} options={paces.map(p => p.slice(0, 2))}/>}
    {mode === 'bot' && <Choices title="Độ khó" value={pace} onChange={setPace} options={botLevels.map(l => l.slice(0, 2))}/>}
    {mode === 'daily' && <p className="entry-note tm-today"><Thumb pic={today} className={done[today.id] ? '' : 'tm-hidden'}/>
      <span>Tranh {today.size} × {today.size} ô. {dailyBest ? 'Tốt nhất hôm nay: ' + clock(dailyBest) : 'Bạn chưa tô tranh hôm nay.'}</span></p>}
    {mode === 'photo' && <div className="entry-choices tm-photo">
      <h2>Ảnh</h2>
      <label className="tm-file">{photo ? <Thumb pic={photo}/> : <b aria-hidden="true">🖼️</b>}<span>{photo ? 'Chọn ảnh khác' : 'Chọn ảnh trong máy'}<small>Ảnh chỉ nằm trên máy này, không gửi đi đâu</small></span>
        <input type="file" accept="image/*" onChange={e => { const picked = e.target.files[0]; if (picked) { setFile(picked); convert(picked, size, tones) } }}/></label>
      {problem && <p role="alert">{problem}</p>}
    </div>}
    {mode === 'photo' && file && <>
      <Choices title="Độ chi tiết" value={size} onChange={v => { setSize(v); convert(file, v, tones) }} options={[24, 32, 48].map(n => [n, n + ' × ' + n])}/>
      <Choices title="Số màu" value={tones} onChange={v => { setTones(v); convert(file, size, v) }} options={[8, 12, 20].map(n => [n, String(n)])}/>
    </>}
    {!['daily', 'photo'].includes(mode) && <>
      <Choices title="Cỡ tranh" value={level} onChange={id => { setLevel(id); choose(''); setResume(true) }} options={levels.map(l => [l.id, l.name, l.note])}/>
      <div className="entry-choices tm-gallery"><h2>Chọn tranh</h2>
        <div role="group" aria-label="Chọn tranh">
          <button type="button" aria-pressed={!chosen} onClick={() => choose('')}><b aria-hidden="true">🎲</b><small>Ngẫu nhiên</small></button>
          {inLevel(level).map(p => {
            const part = mode === 'relax' && loadSave(player, p)
            return <button type="button" key={p.id} aria-pressed={chosen === p.id} onClick={() => { choose(p.id); setResume(true) }}>
              <Thumb pic={p} className={done[p.id] ? '' : 'tm-hidden'}/><small>{p.name}</small>
              {part ? <em>{Math.floor(painted(part.board) / total(p) * 100)}%</em> : done[p.id] ? <em aria-label={done[p.id] + ' sao'}>{'★'.repeat(done[p.id])}</em> : null}</button>
          })}
        </div></div>
    </>}
    {old && <Choices title="Tranh đang tô dở" value={resume} onChange={setResume}
      options={[[true, 'Chơi tiếp', painted(old.board) + '/' + total(pic) + ' ô · ' + clock(old.ms)], [false, 'Ván mới', 'Bỏ phần đã tô']]}/>}
  </StartScreen>
}
