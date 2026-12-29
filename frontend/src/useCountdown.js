import { useEffect, useMemo, useState } from 'react'

// Số giây còn lại, chạy bằng đồng hồ của máy giữa hai lần hỏi máy chủ nên đếm đều, không nhảy theo mạng.
// `ms` là số mili giây còn lại lúc nhận `snapshot`; không có giờ thì trả về null.
export function useCountdown(ms, snapshot) {
  const end = useMemo(() => Number.isFinite(ms) ? performance.now() + ms : null, [snapshot, ms])
  const [, tick] = useState(0)
  const running = end !== null
  useEffect(() => {
    if (end === null) return
    let timer
    function schedule() {
      const left = end - performance.now()
      if (left <= 0) return
      const seconds = Math.ceil(left / 1000)
      timer = setTimeout(refresh, Math.ceil(left - (seconds - 1) * 1000))
    }
    function refresh() {
      clearTimeout(timer)
      tick(n => n + 1)
      schedule()
    }
    schedule()
    document.addEventListener('visibilitychange', refresh)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [end])
  return running ? Math.max(0, Math.ceil((end - performance.now()) / 1000)) : null
}
