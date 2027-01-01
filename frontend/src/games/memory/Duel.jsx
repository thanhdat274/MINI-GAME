import React, { useEffect, useRef, useState } from 'react'
import ModeButton from '../../ModeButton'
import { askUser } from '../../ask'
import { read, save } from '../../storage'
import SoundButton from '../../SoundButton'
import BotSay from '../../site/BotSay'
import { CardBack } from './Memory'
import { columnsOf, pickPictures } from './pictures'
import useSounds from './useSounds'
import { botPick, deal, flip, minds, over, settle, specials, winner } from './duelRules.mjs'

export default function Duel({ player, bot, size, group, theme, special, first, leave, restart }) {
  const sound = useSounds()
  const mind = minds.find(m => m.id === bot)
  const [pictures] = useState(() => pickPictures(theme, size))
  const [game, setGame] = useState(() => deal(size, special, first, Math.random, group))
  const { deck, owner, open, peek, turn, scores, event, moves } = game
  const done = over(game), best = winner(game)
  const word = group === 3 ? 'bộ ba' : 'cặp'
  const key = JSON.stringify(['memory-duel', player.type, player.name, bot, ...group === 3 ? [3] : []])
  const [wins, setWins] = useState(() => Number(read(key)) || 0)
  const names = [player.nick || (bot ? 'Bạn' : 'Người 1'), bot ? 'Máy' : 'Người 2']
  const columns = columnsOf(deck.length)
  const counted = useRef(false)
  const act = i => setGame(g => flip(g, i, mind?.keep))

  useEffect(() => {
    if (!moves) return
    sound.play(event === 'match' ? 'match' : event === 'miss' ? 'miss' : 'flip')
  }, [moves])
  useEffect(() => {
    if (!done || counted.current) return
    counted.current = true
    sound.play(bot && best === 1 ? 'miss' : 'win', .4)
    if (bot && best === 0) { save(key, String(wins + 1)); setWins(wins + 1) }
  }, [done])
  useEffect(() => {
    if (done) return
    const waiting = open.length === group || peek.length
    if (!waiting && !(bot && turn === 1)) return
    const timer = setTimeout(() => setGame(g => waiting ? settle(g) : flip(g, botPick(g), mind.keep)), peek.length ? 1600 : waiting ? 1100 : 800)
    return () => clearTimeout(timer)
  }, [game, done])

  const quit = async action => { if (!moves || done || await askUser('Bỏ ván đang chơi?')) action() }
  const status = done ? best === null ? 'Hòa nhau!' : bot ? best ? 'Máy thắng ván này.' : 'Bạn thắng rồi!' : names[best] + ' thắng!'
    : specials[event] ? specials[event][1] + ': ' + specials[event][2] + '.'
    : event === 'match' ? 'Trúng ' + word + ', ' + names[turn] + ' được lật tiếp!' : 'Lượt của ' + names[turn]
  return <main className="memory">
    <aside>
      <h1>Lật ảnh</h1>
      <p>Mỗi lượt lật {group} thẻ. Lật trúng {word} thì được đi tiếp. Ai nhiều điểm hơn khi hết thẻ là thắng.</p>
      <ModeButton onClick={() => quit(leave)}>⚙ Đổi chế độ · {bot ? 'Đấu máy ' + mind.name.toLowerCase() : 'Cùng máy'}{group === 3 && ' · Bộ ba'}</ModeButton>
      <div className="memory-actions">
        <button id="restart" onClick={() => quit(restart)}>↻ Chơi lại</button>
        {bot && <div id="best">🏆 Đã thắng {wins} ván</div>}
      </div>
      {special && <ul className="memory-specials">{Object.values(specials).map(([icon, name, text]) => <li key={name}>{icon} <b>{name}</b>: {text}</li>)}</ul>}
      {bot && <BotSay companion mood={done ? best === 0 ? 'win' : 'lose' : moves ? 'play' : 'start'} beat={Math.floor(moves / 10)}/>}
    </aside>
    <section aria-label="Bàn lật ảnh">
      <div className="memory-duel">
        {names.map((name, t) => <div key={t} className={!done && turn === t ? 'on' : ''}><span>{name}</span><b>{scores[t]}</b></div>)}
        <SoundButton sound={sound}/>
      </div>
      <div id="board" style={{'--columns': columns,'--memory-rows': Math.ceil(deck.length/columns)}}>{deck.map((card, i) => {
        const taken = owner[i] !== null, visible = taken || open.includes(i) || peek.includes(i)
        const [icon, name] = specials[card] || [pictures[card], pictures[card]]
        return <button key={i} className={taken ? owner[i] < 0 ? 'used' : 'pair by' + owner[i] : ''} aria-pressed={visible}
          disabled={visible || done || open.length === group || peek.length > 0 || Boolean(bot) && turn === 1}
          aria-label={visible ? name : 'Thẻ ' + (i + 1)} onClick={() => act(i)}>
          <span className="card-turn" aria-hidden="true">
            <span className="card-back"><CardBack/></span>
            <span className="card-face">{visible ? icon : ''}</span>
          </span>
        </button>
      })}</div>
      <div className="hint" role="status">{status}</div>
      {done && <button className="primary memory-again" onClick={restart}>↻ Chơi lại</button>}
    </section>
  </main>
}
