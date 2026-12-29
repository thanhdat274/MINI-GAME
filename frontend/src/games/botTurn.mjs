// Tính nước ngay khi đổi lượt. Hủy cả kết quả đang chờ khi hoàn tác hoặc rời ván.
export function botTurn(create, payload, fallback, done, delay=500) {
  const start = performance.now()
  let worker, watchdog, timer, finished=false
  function stop() {
    worker?.terminate()
    clearTimeout(watchdog)
  }
  function finish(move) {
    if(finished) return
    finished=true
    stop()
    timer=setTimeout(()=>done(move),Math.max(0,delay-(performance.now()-start)))
  }
  function recover() {
    if(!finished) finish(fallback())
  }
  try {
    worker=create()
    worker.onmessage=({data})=>finish(data)
    worker.onerror=e=>{ e.preventDefault(); recover() }
    worker.onmessageerror=recover
    watchdog=setTimeout(recover,10000)
    worker.postMessage(payload)
  } catch { recover() }
  return ()=>{ finished=true; stop(); clearTimeout(timer) }
}
