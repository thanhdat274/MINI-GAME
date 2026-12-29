import { useEffect, useRef, useState } from 'react'
import { read, save } from '../../storage'
import { dayOf } from '../ship/progress.mjs'
import { award, today } from './challenges.mjs'

function load(key) {
  try { return JSON.parse(read(key)) } catch { return null }
}
const day = () => dayOf(Date.now())

// Sao, nhiệm vụ và kiểu bàn lưu trên trình duyệt này.
export default function useRewards(player) {
  const key = 'oaq:rewards:' + player.type + ':' + player.name
  const [state, display] = useState(() => today(load(key), day()))
  const latest = useRef(state)
  function update(next) {
    latest.current = next
    save(key, JSON.stringify(next))
    display(next)
  }
  useEffect(() => {
    const refresh = () => update(today(latest.current, day()))
    refresh()
    const timer = setInterval(refresh, 30000)
    window.addEventListener('focus', refresh)
    return () => {
      clearInterval(timer)
      window.removeEventListener('focus', refresh)
    }
  }, [])
  function earn(kind, when = day(), round) {
    const current = today(latest.current, day())
    if (when !== current.day || (round && current.round === round)) return
    update(award(round ? { ...current, round } : current, kind))
  }
  return { state, earn, equip: style => update({ ...today(latest.current, day()), style }) }
}
