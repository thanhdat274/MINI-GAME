// { nick, avatar } của người chơi trên trình duyệt này. nick chỉ có khi đã đổi tên trong hồ sơ.
export async function accountInfo() {
  const response = await fetch('/api/me', { signal: AbortSignal.timeout?.(8000) })
  const data = await response.json()
  if (!response.ok) throw new Error(data.error || 'Không thể xử lý yêu cầu.')
  return data
}
