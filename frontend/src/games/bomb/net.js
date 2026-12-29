// Kết nối phòng online: hỏi máy chủ đều đặn, bắt tay WebRTC để các máy nói chuyện thẳng với nhau.
// Mạng nào chặn nối thẳng thì gói tin đi vòng qua máy chủ, chậm hơn nhưng vẫn chơi được.
import { post } from '../../site.js'

// Máy chủ STUN chỉ giúp mỗi máy biết địa chỉ của mình; dữ liệu ván không đi qua đó.
const ICE = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }] }
const TRY_FOR = 9000, TRIES = 3
const newId = () => Math.random().toString(36).slice(2, 12)

// Trình duyệt làm chậm đồng hồ của thẻ bị ẩn, còn Worker thì không. Nhờ vậy chủ phòng đổi thẻ ván vẫn chạy.
export function ticker(run, ms) {
  try {
    const url = URL.createObjectURL(new Blob([`setInterval(()=>postMessage(0),${ms})`], { type: 'text/javascript' }))
    const worker = new Worker(url)
    worker.onmessage = run
    return () => { worker.terminate(); URL.revokeObjectURL(url) }
  } catch {
    const id = setInterval(run, ms)
    return () => clearInterval(id)
  }
}

export function connect({ game = 'bomb', seat, onRoom, onPacket, onGone, onTrouble }) {
  const conn = newId(), peers = new Map(), letters = new Map()
  let room = null, busy = false, nextAt = 0, stopped = false, fails = 0, urgent = false
  const isHost = () => room?.host === room?.me

  function drop(pid) {
    const peer = peers.get(pid)
    if (!peer) return
    peers.delete(pid)
    peer.pc?.close()
  }
  function build(pid, id) {
    const old = peers.get(pid)
    drop(pid)
    const pc = new RTCPeerConnection(ICE)
    const ch = pc.createDataChannel('van', { negotiated: true, id: 0, ordered: false, maxRetransmits: 0 })
    const peer = { pc, ch, id, open: false, at: performance.now(), tries: (old?.tries || 0) + 1, theirs: old?.theirs }
    peers.set(pid, peer)
    ch.onopen = () => { peer.open = true; peer.tries = 0 }
    ch.onclose = () => {
      if (stopped || peers.get(pid) !== peer) return
      peer.open = false
      peer.at = -Infinity
      urgent = true
    }
    ch.onmessage = e => { if (peers.get(pid) === peer) receive(pid, e.data) }
    return peer
  }
  function receive(pid, text) {
    // Gói đi vòng có thể được trả về nhiều lần; phần ván tự bỏ gói cũ.
    try { onPacket(pid, JSON.parse(text)) } catch (error) { console.error(error) }
  }
  const gathered = pc => new Promise(done => {
    if (pc.iceGatheringState === 'complete') return done()
    pc.addEventListener('icegatheringstatechange', () => pc.iceGatheringState === 'complete' && done())
    setTimeout(done, 1500)
  })
  function letter(dst, kind, data) { letters.set(dst + kind, { dst, kind, data }) }
  async function answerTo(peer, dst, type) {
    await peer.pc.setLocalDescription()
    await gathered(peer.pc)
    if (stopped || peers.get(dst) !== peer) return
    letter(dst, 'sig', JSON.stringify({ id: peer.id, type, sdp: peer.pc.localDescription.sdp }))
    urgent = true
  }
  async function signal(src, text) {
    const d = JSON.parse(text), peer = peers.get(src)
    if (d.type === 'offer' && isHost()) {
      if (peer?.id === d.id) return
      const made = build(src, d.id)
      await made.pc.setRemoteDescription({ type: 'offer', sdp: d.sdp })
      await answerTo(made, src, 'answer')
    } else if (d.type === 'answer' && !isHost() && src === room.host && peer?.id === d.id && peer.pc.signalingState === 'have-local-offer')
      await peer.pc.setRemoteDescription({ type: 'answer', sdp: d.sdp })
  }
  const quietly = work => Promise.resolve(work).catch(error => console.warn('WebRTC:', error.message))

  // Khách luôn là bên gọi trước; chủ phòng đổi máy hoặc mở lại trang thì gọi lại từ đầu.
  function dial() {
    for (const pid of peers.keys()) if (isHost() ? !room.slots.some(p => p.pid === pid) : pid !== room.host) drop(pid)
    if (isHost() || typeof RTCPeerConnection === 'undefined') return
    const host = room.slots.find(p => p.pid === room.host), peer = peers.get(room.host)
    if (!host?.conn || !host.online) return
    if (peer?.theirs === host.conn) {
      if (peer.open || performance.now() - peer.at < TRY_FOR || peer.tries >= TRIES) return
    } else if (peer) peer.tries = 0
    const made = build(host.pid, newId())
    made.theirs = host.conn
    quietly(answerTo(made, host.pid, 'offer'))
  }
  const others = () => room ? room.slots.filter(p => p.pid !== room.me && (isHost() ? p.online : p.pid === room.host)) : []
  const relayed = () => others().some(p => !peers.get(p.pid)?.open)

  async function sync() {
    if (busy || stopped) return
    busy = true
    urgent = false
    const mail = [...letters.values()]
    letters.clear()
    try {
      const next = await post(game + '/sync', { ...seat, conn, mail })
      if (stopped) return
      fails = 0
      onTrouble(false)
      if (!take(next)) return
      for (const m of next.mail || []) m.kind === 'sig' ? quietly(signal(m.src, m.data)) : receive(m.src, m.data)
    } catch (error) {
      if (stopped) return
      if (error.status === 403 || error.status === 404) { stop(); onGone(error.message); return }
      for (const m of mail) if (m.kind === 'sig' && !letters.has(m.dst + m.kind)) letters.set(m.dst + m.kind, m)
      if (++fails > 2) onTrouble(true)
    } finally {
      busy = false
      const linking = [...peers.values()].some(p => !p.open && performance.now() - p.at < TRY_FOR)
      nextAt = performance.now() + (fails ? Math.min(4000, 500 * fails) : room?.phase === 'play' ? (relayed() ? 90 : 2500) : linking ? 400 : 1200)
    }
  }
  function take(next) {
    // Trả lời của hai lệnh có thể về ngược thứ tự.
    if (room && next.version < room.version) return false
    room = next
    onRoom(room)
    // Lần đầu tạo kết nối trình duyệt có thể khựng một lúc, nên để phòng hiện ra trước.
    setTimeout(() => { if (!stopped) dial() }, 60)
    return true
  }
  function wake() {
    if (stopped || document.hidden) return
    if (busy) urgent = true
    else sync()
  }
  function reconnect() {
    for (const peer of peers.values()) if (!peer.open) {
      peer.tries = 0
      peer.at = -Infinity
    }
    wake()
  }
  window.addEventListener('online', reconnect)
  document.addEventListener('visibilitychange', wake)
  const halt = ticker(() => { if (!busy && (urgent || performance.now() >= nextAt)) sync() }, 50)
  function stop() {
    if (stopped) return
    stopped = true
    window.removeEventListener('online', reconnect)
    document.removeEventListener('visibilitychange', wake)
    halt()
    for (const pid of [...peers.keys()]) drop(pid)
  }
  return {
    stop,
    async call(action, body = {}) {
      const next = await post(game + '/' + action, { ...seat, ...body })
      if (!stopped && next.version) take(next)
      return next
    },
    send(packet) {
      if (!room) return
      const text = JSON.stringify(packet)
      for (const p of others()) {
        const { ch, open } = peers.get(p.pid) || {}
        if (open && ch.readyState === 'open' && ch.bufferedAmount < 65536) try { ch.send(text) } catch { /* Gói sau sẽ bù. */ }
      }
      if (relayed()) letter(isHost() ? '*' : room.host, 'net', text)
    },
    // true: nối thẳng, false: đi vòng.
    direct: pid => Boolean(peers.get(pid)?.open)
  }
}
