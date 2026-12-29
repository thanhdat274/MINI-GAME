// Hẹn giờ cho vòng hỏi máy chủ của các phòng online. Quay lại tab, mở khoá máy hoặc có mạng lại
// thì chạy ngay, không đợi hết nhịp (trình duyệt làm chậm đồng hồ của tab ẩn). Trả về hàm huỷ.
export function later(run, ms) {
  let timer
  const stop = () => {
    clearTimeout(timer)
    document.removeEventListener('visibilitychange', wake)
    window.removeEventListener('online', wake)
  }
  const fire = () => { stop(); run() }
  function wake() { if (!document.hidden) fire() }
  timer = setTimeout(fire, ms)
  document.addEventListener('visibilitychange', wake)
  window.addEventListener('online', wake)
  return stop
}
