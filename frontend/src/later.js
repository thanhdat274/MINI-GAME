// Hẹn giờ cho vòng hỏi máy chủ của các phòng online. Quay lại tab, mở khoá máy hoặc có mạng lại
// thì chạy ngay, không đợi hết nhịp (trình duyệt làm chậm đồng hồ của tab ẩn). Trả về hàm huỷ.
export function later(run, ms) {
  let timer, stopped = false
  const stop = () => {
    stopped = true
    clearTimeout(timer)
    document.removeEventListener('visibilitychange', wake)
    window.removeEventListener('pageshow', wake)
    window.removeEventListener('online', wake)
  }
  const fire = () => { if (!stopped) { stop(); run() } }
  function wake() { if (!document.hidden) fire() }
  // Vẫn thử định kỳ nếu trình duyệt báo sai trạng thái mạng.
  timer = setTimeout(fire, navigator.onLine === false ? Math.max(ms, 4000) : ms)
  window.addEventListener('pageshow', wake)
  document.addEventListener('visibilitychange', wake)
  window.addEventListener('online', wake)
  return stop
}

export function retryDelay(ms, failures) {
  return failures ? Math.min(6000, ms * 2 ** Math.min(failures, 4)) : ms
}

// Only for background information. Live game clocks keep their own cadence.
export function pollVisible(load, receive, interval, onError = () => {}) {
  let stopped=false, pending=false, wakeAgain=false, timer, failures=0
  async function run() {
    clearTimeout(timer)
    if (stopped || document.hidden) return
    if (pending) { wakeAgain=true; return }
    pending=true
    try {
      const data=await load()
      failures=0
      if (!stopped) receive(data)
    } catch (err) {
      failures=Math.min(failures+1,4)
      if (!stopped) onError(err)
    } finally {
      pending=false
      if (!stopped && !document.hidden) {
        const wait=Math.min(60000,interval*2**failures)
        timer=setTimeout(run,wakeAgain && failures ? 0 : wait+Math.random()*wait*.1)
      }
      wakeAgain=false
    }
  }
  const show=e=>{if(e.persisted) run()}
  window.addEventListener('online',run)
  window.addEventListener('pageshow',show)
  document.addEventListener('visibilitychange',run)
  run()
  return ()=>{
    if (stopped) return
    stopped=true
    clearTimeout(timer)
    window.removeEventListener('online',run)
    window.removeEventListener('pageshow',show)
    document.removeEventListener('visibilitychange',run)
  }
}
