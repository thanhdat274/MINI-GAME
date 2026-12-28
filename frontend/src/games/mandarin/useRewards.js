import { useEffect, useRef, useState } from 'react'
import { read, save } from '../../storage'
import { post } from '../../site'
import { dayOf } from '../ship/progress.mjs'
import { award, today } from './challenges.mjs'

function load(key) {
  try { return JSON.parse(read(key)) } catch { return null }
}
const id = () => Array.from(crypto.getRandomValues(new Uint32Array(4)), n => n.toString(16).padStart(8, '0')).join('')
const day = () => dayOf(Date.now())

export default function useRewards(player) {
  const account = player.type === 'user'
  const legacy = 'oaq:rewards:' + player.type + ':' + player.name
  const key = account ? 'oaq:cloud:' + player.name : legacy
  const [data] = useState(() => {
    const cached = load(key)
    if (account && cached?.state) return cached
    const old = load(legacy)
    return { state: today(old, day()), pending: account && old ? [{ id: id(), kind: 'import', proof: old }] : [] }
  })
  const [state, display] = useState(() => today(data.state, day()))
  const [status, setStatus] = useState(account ? 'Đang đồng bộ…' : '')
  const busy = useRef(false)
  const live = useRef(false)
  function persist() {
    save(key, JSON.stringify(account ? data : data.state))
    if (live.current) display(data.state)
  }
  async function sync() {
    if (busy.current || !account || !live.current) return
    busy.current = true
    let rejected = false
    try {
      do {
        const event = data.pending[0]
        try {
          const remote = await post('mandarin/progress', { ...player, event })
          if (!live.current) return
          if (event) data.pending.shift()
          if (!data.pending.length) data.state = remote
        } catch (err) {
          if (!live.current) return
          if (!event || err.status !== 422) throw err
          data.pending.shift()
          rejected = true
          persist()
          if (!data.pending.length) data.state = await post('mandarin/progress', player)
        }
        if (!live.current) return
        persist()
      } while (data.pending.length)
      setStatus(rejected ? 'Có kết quả chưa được xác nhận.' : '✓ Đã đồng bộ tài khoản')
    } catch (err) {
      if (live.current) setStatus(err.status === 401 ? 'Cần đăng nhập lại để đồng bộ.' : 'Chưa đồng bộ · Sẽ tự thử lại')
    } finally { busy.current = false }
  }
  useEffect(() => {
    live.current = true
    function refresh() {
      data.state = today(data.state, day())
      persist()
      sync()
    }
    refresh()
    const timer = setInterval(refresh, 30000)
    window.addEventListener('focus', refresh)
    window.addEventListener('online', refresh)
    return () => {
      live.current = false
      clearInterval(timer)
      window.removeEventListener('focus', refresh)
      window.removeEventListener('online', refresh)
    }
  }, [])
  function earn(kind, when = day(), round, proof) {
    const current = today(data.state, day())
    if (when !== current.day || (round && current.round === round)) return
    data.state = kind === 'style' ? { ...current, style: proof } :
      award(round ? { ...current, round } : current, kind)
    if (account) {
      data.pending.push({ id: id(), kind, day: when, round, proof })
      setStatus('Đang lưu…')
    }
    persist()
    sync()
  }
  return { state, earn, equip: style => earn('style', day(), null, style), status, sync }
}
