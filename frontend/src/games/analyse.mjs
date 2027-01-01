// Chấm song song nhiều thế cờ nhưng luôn chừa lại nhân cho trang. Mỗi việc trong `jobs` có `ply`.
// `spawn` mở worker, `fast` chấm nhanh ngay trên trang khi trình duyệt chặn worker. Trả về hàm dừng.
export function analyse(jobs, spawn, fast, report) {
  jobs = jobs.slice()
  const workers = []
  let stopped = false
  class Fallback {
    terminate() {}
    postMessage(job) { setTimeout(() => this.onmessage({ data: { ply: job.ply, ...fast(job) } })) }
  }
  const one = worker => {
    const job = jobs.shift()
    if (!job) return worker.terminate()
    worker.onmessage = ({ data }) => { if (!stopped) { report(data); one(worker) } }
    worker.onerror = () => {
      worker.terminate()
      if (!stopped) report({ ply: job.ply, ...fast(job) })
      if (!stopped) setTimeout(() => { if (!stopped) one(new Fallback()) })
    }
    worker.postMessage(job)
  }
  const count = Math.max(1, Math.min(4, (navigator.hardwareConcurrency || 2) - 1))
  for (let i = 0; i < count; i++) {
    const worker = spawn()
    workers.push(worker)
    one(worker)
  }
  return () => { stopped = true; workers.forEach(worker => worker.terminate()) }
}
