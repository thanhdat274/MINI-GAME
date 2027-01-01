import { launch, saveView, viewOf } from '../../returnPlay'
import ModeButton from '../../ModeButton'
import { askUser } from '../../ask'
import { finishGame } from '../../results'
import React, { useState, useEffect, useMemo, useRef } from 'react'
import { read, save } from '../../storage'
import useGameSounds from '../../useGameSounds'
import { CAST, botNamed } from '../../bots.mjs'
import BotSay from '../../site/BotSay'
import { moment } from '../../feel'
import { COLORS } from './board.mjs'
import { DEFAULT_OPTIONS, createGame, getLegalMoves, chooseBotMove } from './rules.mjs'
import { isForced } from './online.mjs'
import { inviteCode, storedSeat } from './api'
import usePlay from './usePlay'
import OnlineRoom from './OnlineRoom'
import Setup from './Setup'
import Result from './Result'
import Table from './Table'
import './ludo.css'

const files = {
  roll: new URL('./audio/roll.wav', import.meta.url).href,
  hop: new URL('./audio/hop.wav', import.meta.url).href,
  kick: new URL('./audio/kick.wav', import.meta.url).href,
  bonus: new URL('./audio/bonus.wav', import.meta.url).href,
  home: new URL('./audio/home.wav', import.meta.url).href,
  win: new URL('./audio/win.wav', import.meta.url).href
}

const NO_MOVES = []
const BOTS = ['meo', 'tho', 'gau', 'cao']

function readJson(key, fallback) {
  try { return JSON.parse(read(key)) || fallback } catch { return fallback }
}

function defaultSlots(playerName) {
  return COLORS.map((color, i) => ({
    colorIdx: i,
    name: i === 0 && playerName ? playerName.slice(0, 18) : CAST[BOTS[i]].name,
    isBot: i > 0,
    active: true
  }))
}

export default function Ludo({ player }) {
  const keys = useMemo(() => {
    const key = part => JSON.stringify(['ludo', part, player.type, player.name])
    return { setup: key('setup'), match: key('match'), record: key('record') }
  }, [player.type, player.name])

  const [viewMode, showView] = useState(() => viewOf(player, 'ca-ngua'))
  const setViewMode = view => { showView(view); saveView(player, 'ca-ngua', view) }
  const [invite, setInvite] = useState(inviteCode)
  const [online, setOnline] = useState(() => Boolean(invite || (!launch('tiep') && storedSeat(player))))
  const [prefs] = useState(() => readJson(keys.setup, {}))
  const [slots, setSlots] = useState(() => prefs.slots?.map((slot, i) => ( // các ô đã lưu với tên cũ
    slot.isBot && slot.name === `Máy ${COLORS[i].name}` ? { ...slot, name: CAST[BOTS[i]].name } : slot)) || defaultSlots(player.nick))
  const [options, setOptions] = useState({ ...DEFAULT_OPTIONS, ...prefs.options })
  const [fast, setFast] = useState(Boolean(prefs.fast))
  const [record, setRecord] = useState(() => readJson(keys.record, { played: 0, won: 0, streak: 0 }))
  const [saved, setSaved] = useState(() => readJson(keys.match, null))
  const [state, setState] = useState(() => launch('tiep') && saved?.players?.[saved.turn] && saved.phase!=='over' ? saved : null)
  const [say, setSay] = useState(null) // { bot, mood, beat }
  const sound = useGameSounds('ludo:sound', files)
  const speed = fast ? 0.5 : 1

  const speak = (next, before) => {
    const bot = i => i >= 0 && next.players[i].isBot && botNamed(next.players[i].name)
    const grew = stat => next.players.findIndex((p, i) => p.stats[stat] > before.players[i].stats[stat])
    const kicker = bot(grew('kicks')), victim = bot(grew('kicked'))
    if (next.phase === 'over') {
      const first = next.players.findIndex(p => p.id === next.winner)
      if (bot(first)) setSay({ bot: bot(first), mood: 'win', beat: 0 })
      else moment({ burst: '🎉' })
    } else if (kicker || victim) setSay(old => ({ bot: kicker || victim, mood: kicker ? 'good' : 'bad', beat: (old?.beat || 0) + 1 }))
  }
  const play = usePlay(state, sound, speed, next => {
    speak(next, state)
    setState(next)
    const humans = next.players.filter(p => !p.isBot)
    if (next.phase !== 'over' || !humans.length) return
    finishGame('ludo', next.winner === humans[0].id ? 1 : -1)
    if (humans.length !== 1) return
    const won = next.winner === humans[0].id
    const updated = { played: record.played + 1, won: record.won + won, streak: won ? record.streak + 1 : 0 }
    setRecord(updated)
    save(keys.record, JSON.stringify(updated))
  })
  const { task } = play
  const current = state?.players[state.turn]
  const humanTurn = Boolean(state) && !task && !current.isBot
  const canRoll = humanTurn && state.phase === 'roll'

  const legalMoves = useMemo(
    () => (state?.phase === 'move' ? getLegalMoves(state, state.dice) : NO_MOVES),
    [state]
  )
  const choices = humanTurn ? legalMoves : NO_MOVES

  const startMatch = () => {
    const players = slots.filter(s => s.active)
      .map(s => ({ ...s, name: s.name.trim() || COLORS[s.colorIdx].name }))
    if (players.length < 2) return
    sound.prepare()
    play.stop()
    const bot = players.filter(p => p.isBot).map(p => botNamed(p.name)).find(Boolean)
    setSay(bot ? { bot, mood: 'start', beat: 0 } : null)
    setState(createGame(players, options))
  }

  const latest = useRef(null) // Máy vẫn đi tiếp trong lúc hộp hỏi đang mở.
  latest.current = state
  const openSetup = async () => {
    if (state.phase !== 'over' && !await askUser('Dừng ván này để đổi chế độ? Ván được lưu, bạn chơi tiếp lúc nào cũng được.')) return
    const now = latest.current
    setSaved(now.phase === 'over' ? null : now)
    play.stop()
    setState(null)
  }

  const startRoll = () => play.start({ type: 'roll', value: Math.floor(Math.random() * 6) + 1 })
  const startMove = move => play.start({ type: 'move', move })
  const roll = () => { if (canRoll) startRoll() }
  const selectPawn = pawnIdx => {
    const move = choices.find(m => m.pawnIdx === pawnIdx)
    if (move) startMove(move)
  }

  // Bots play on their own. A human move is automatic when there is nothing to choose.
  useEffect(() => {
    if (!state || task || state.phase === 'over') return
    if (!current.isBot && (state.phase === 'roll' || !isForced(legalMoves))) return
    const delay = state.skipped ? 1000 : current.isBot ? 480 : 420
    const timer = setTimeout(() => {
      if (state.phase === 'roll') startRoll()
      else startMove(current.isBot ? chooseBotMove(state, legalMoves) : legalMoves[0])
    }, delay * speed)
    return () => clearTimeout(timer)
  }, [state, task, speed])

  useEffect(() => {
    if (state) save(keys.match, JSON.stringify(state.phase === 'over' ? null : state))
  }, [state])

  useEffect(() => {
    save(keys.setup, JSON.stringify({ slots, options, fast }))
  }, [slots, options, fast])

  // An invite link opened while this page is already showing
  useEffect(() => {
    const onHash = () => {
      const code = inviteCode()
      if (!code) return
      setInvite(code)
      setOnline(true)
    }
    window.addEventListener('popstate', onHash)
    return () => window.removeEventListener('popstate', onHash)
  }, [])

  if (online) {
    return <OnlineRoom {...{ player, sound, viewMode, setViewMode, invite, options }} exit={() => setOnline(false)} />
  }

  if (!state) {
    return (
      <Setup
        {...{ viewMode, setViewMode, slots, setSlots, options, setOptions, record, saved }}
        onResume={() => { sound.prepare(); setState(saved) }}
        onStart={startMatch}
        onOnline={() => { sound.prepare(); setOnline(true) }}
      />
    )
  }

  return (
    <Table
      {...{ state, play, choices, canRoll, viewMode, setViewMode, sound }}
      notice={say && <BotSay {...say} />}
      onRoll={roll}
      onSelectPawn={selectPawn}
      actions={<>
        <button type="button" className="ludo-reset-btn" aria-pressed={fast} onClick={() => setFast(!fast)}>
          {fast ? '⏩ Nhanh' : '▶ Thường'}
        </button>
        <ModeButton onClick={openSetup}>⚙ Đổi chế độ</ModeButton>
      </>}
      result={state.phase === 'over' && (
        <Result state={state}>
          <button type="button" className="ludo-start-btn" onClick={startMatch}>Chơi lại</button>
          <button type="button" className="ludo-reset-btn" onClick={openSetup}>⚙ Đổi chế độ</button>
        </Result>
      )}
    />
  )
}
