import { useEffect, useMemo, useState } from 'react'

// Số giây còn lại, chạy bằng đồng hồ của máy giữa hai lần hỏi máy chủ nên đếm đều, không nhảy theo mạng.
// `ms` là số mili giây còn lại lúc nhận `snapshot`; không có giờ thì trả về null.
export function useCountdown(ms, snapshot) {
  const end = useMemo(() => Number.isFinite(ms) ? performance.now() + ms : null, [snapshot])
  const [, tick] = useState(0)
  const running = end !== null
  useEffect(() => {
    if (!running) return
    const timer = setInterval(() => tick(n => n + 1), 200)
    return () => clearInterval(timer)
  }, [running])
  return running ? Math.max(0, Math.ceil((end - performance.now()) / 1000)) : null
}
