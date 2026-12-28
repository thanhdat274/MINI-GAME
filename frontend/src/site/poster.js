// Vẽ kết quả thử thách thành ảnh để gửi bạn bè. Không vẽ đáp án.
import { DAILY, scoreText } from '../progress.mjs'

const ink = '#201d35'
export const dateText = day => new Date(day * 86400000).toLocaleDateString('vi-VN', { timeZone: 'UTC', day: '2-digit', month: '2-digit', year: 'numeric' })

function draw({ day, name, streak, items }) {
  const canvas = document.createElement('canvas'), pen = canvas.getContext('2d')
  canvas.width = canvas.height = 1080
  const font = getComputedStyle(document.body).fontFamily
  const text = (value, x, y, size, color = ink, align = 'left', limit = 960) => {
    pen.font = `bold ${size}px ${font}`
    pen.fillStyle = color
    pen.textAlign = align
    pen.fillText(value, x, y, limit)
  }
  pen.fillStyle = '#ffda50'
  pen.fillRect(0, 0, 1080, 1080)
  text('Thử thách ngày ' + dateText(day), 540, 110, 44, '#7444eb', 'center')
  text(name, 540, 215, 84, ink, 'center')
  if (streak > 1) text(`🔥 ${streak} ngày liên tiếp`, 540, 285, 38, ink, 'center')
  items.forEach((item, i) => {
    const top = 340 + i * 200
    pen.beginPath()
    pen.roundRect(60, top, 960, 170, 34)
    pen.fillStyle = item.over ? 'white' : '#fff0b3'
    pen.fill()
    pen.strokeStyle = ink
    pen.lineWidth = 6
    pen.stroke()
    text(DAILY[item.kind].icon, 100, top + 112, 76)
    text(DAILY[item.kind].name, 220, top + 72, 40, ink, 'left', 560)
    text(item.over ? scoreText(item.kind, item) : 'Chưa chơi', 220, top + 128, 38, '#6636cd', 'left', 560)
    const mine = item.ranking.find(row => row.mine)
    if (mine) text('Hạng ' + mine.position, 980, top + 100, 44, ink, 'right', 200)
  })
  text('Chơi Vui · Cùng một đề, bạn làm được không?', 540, 1020, 36, ink, 'center')
  return new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('no image')), 'image/png'))
}

export async function sharePoster(data) {
  const file = new File([await draw(data)], 'thu-thach-ngay.png', { type: 'image/png' })
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try { return await navigator.share({ files: [file] }) }
    catch (err) { if (err.name === 'AbortError') return }
  }
  const link = document.createElement('a')
  link.href = URL.createObjectURL(file)
  link.download = file.name
  link.click()
  setTimeout(() => URL.revokeObjectURL(link.href), 10000)
}
