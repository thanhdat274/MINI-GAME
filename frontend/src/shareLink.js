import { copy } from './games/ship/Invite'

// Gửi link màn tự vẽ: điện thoại mở bảng chia sẻ, máy tính chép link. Trả về câu báo, hoặc chính link khi không chép được.
export async function shareLink(title, text, url) {
  if (navigator.share && matchMedia('(pointer:coarse)').matches) {
    try { await navigator.share({ title, text, url }); return '' } catch (e) { if (e.name === 'AbortError') return '' }
  }
  try { await copy(url); return 'Đã chép link, dán gửi bạn bè nhé!' } catch { return url }
}
