// Chỉ một yêu cầu đang chờ. Khi mạng trở lại, bỏ qua thời gian chờ thử lại.
export function roomLoop(tick, interval, clearInput, initial=50) {
  let timer, stopped=false, pending=false, wake=false, failures=0
  function schedule(delay) {
    clearTimeout(timer)
    if (!stopped) timer=setTimeout(run,delay)
  }
  async function run() {
    if (stopped) return
    if (pending) { wake=true; return }
    pending=true
    try {
      const ok=await tick()
      if (ok==='done') return stop()
      failures=ok===false ? Math.min(5,failures+1) : 0
    } finally {
      pending=false
      const delay=failures ? Math.min(6000,Math.max(250,interval)*2**(failures-1)) : interval
      schedule(wake ? 0 : navigator.onLine===false ? 6000 : delay)
      wake=false
    }
  }
  function resume() {
    if (!document.hidden) schedule(0)
  }
  function offline() {
    clearInput?.()
    schedule(6000)
  }
  function stop() {
    if (stopped) return
    stopped=true
    clearTimeout(timer)
    window.removeEventListener('online',resume)
    window.removeEventListener('offline',offline)
    window.removeEventListener('pageshow',resume)
    document.removeEventListener('visibilitychange',resume)
  }
  window.addEventListener('online',resume)
  window.addEventListener('offline',offline)
  window.addEventListener('pageshow',resume)
  document.addEventListener('visibilitychange',resume)
  schedule(initial)
  return stop
}

export function releaseStick(pad,stick,event) {
  if (event && event.pointerId!==pad.pointer) return
  pad.pointer=null
  pad.x=pad.z=0
  if (stick.current) stick.current.style.transform=''
}

export function steerStick(pad,stick,e) {
  const el=e.currentTarget
  if (e.type==='pointerdown' && pad.pointer==null) {
    el.setPointerCapture(e.pointerId)
    pad.pointer=e.pointerId
  }
  if (pad.pointer!==e.pointerId || !stick.current) return
  const r=el.getBoundingClientRect(), radius=Math.min(r.width,r.height)*.31
  if (!radius) return
  const x=e.clientX-r.left-r.width/2, z=e.clientY-r.top-r.height/2
  const distance=Math.hypot(x,z)
  // Giữ vùng giữa yên khi ngón tay rung, vẫn đạt tốc độ tối đa ở vành ngoài.
  const speed=Math.min(1,Math.max(0,(distance/radius-.12)/.88))
  pad.x=x*speed/(distance||1)
  pad.z=z*speed/(distance||1)
  stick.current.style.transform='translate('+pad.x*radius+'px,'+pad.z*radius+'px)'
}
