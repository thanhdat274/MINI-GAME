// Vẽ kết quả thử thách và Đêm hội thành ảnh để gửi bạn bè. Không vẽ đáp án.
import { DAILY, GAMES, scoreText } from '../progress.mjs'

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
  const step = Math.min(158, Math.floor(640 / Math.max(1, items.length)))
  const cardH = Math.min(142, step - 14), small = cardH < 100
  items.forEach((item, i) => {
    const top = 325 + i * step
    pen.beginPath()
    pen.roundRect(60, top, 960, cardH, 30)
    pen.fillStyle = item.over ? 'white' : '#fff0b3'
    pen.fill()
    pen.strokeStyle = ink
    pen.lineWidth = 6
    pen.stroke()
    const mine = item.ranking.find(row => row.mine)
    if (cardH < 80) { // Nhiều thử thách thì mỗi cái một dòng.
      const line = top + Math.round(cardH * 0.68), size = Math.round(cardH * 0.54)
      text(DAILY[item.kind].icon, 90, line, size + 6)
      text(DAILY[item.kind].name, 160, line, size, ink, 'left', 360)
      text(item.over ? scoreText(item.kind, item) : 'Chưa chơi', 540, line, size - 2, '#6636cd', 'left', 310)
      if (mine) text('Hạng ' + mine.position, 990, line, size, ink, 'right', 130)
      return
    }
    text(DAILY[item.kind].icon, 100, top + Math.round(cardH * 0.68), small ? 44 : cardH < 125 ? 56 : 68)
    text(DAILY[item.kind].name, 220, top + Math.round(cardH * 0.44), small ? 29 : cardH < 125 ? 36 : 40, ink, 'left', 560)
    text(item.over ? scoreText(item.kind, item) : 'Chưa chơi', 220, top + Math.round(cardH * 0.84), small ? 27 : cardH < 125 ? 32 : 36, '#6636cd', 'left', 560)
    if (mine) text('Hạng ' + mine.position, 980, top + Math.round(cardH * 0.62), 40, ink, 'right', 200)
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

function drawParty(room) {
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
  text('🎉 TỔNG KẾT ĐÊM HỘI CHƠI VUI', 540, 105, 44, '#7444eb', 'center')
  const lineup = room.rounds.map(r => `${GAMES[r.game]?.icon || ''} ${GAMES[r.game]?.name || r.game}`).join(' → ')
  text(lineup, 540, 170, 30, ink, 'center', 960)
  const ranked = room.members.map((m, i) => ({ ...m, i })).sort((a, b) => b.points - a.points || (b.wins || 0) - (a.wins || 0))
  const mvp = ranked[0]
  if (mvp) {
    pen.beginPath()
    pen.roundRect(60, 215, 960, 128, 28)
    pen.fillStyle = '#b9f3df'
    pen.fill()
    pen.strokeStyle = ink
    pen.lineWidth = 6
    pen.stroke()
    text(`👑 MVP: ${mvp.name}`, 540, 276, 48, ink, 'center', 900)
    text(`${mvp.points} điểm · ${mvp.wins || 0} vòng thắng`, 540, 322, 32, '#0b7a57', 'center', 900)
  }
  const medals = ['🥇', '🥈', '🥉', '4.', '5.']
  ranked.slice(0, 5).forEach((m, i) => {
    const top = 376 + i * 114
    pen.beginPath()
    pen.roundRect(60, top, 960, 98, 24)
    pen.fillStyle = i === 0 ? '#ffffff' : '#fffdf6'
    pen.fill()
    pen.strokeStyle = ink
    pen.lineWidth = 5
    pen.stroke()
    text(medals[i], 100, top + 64, 42)
    text(m.name, 190, top + 62, 38, ink, 'left', 480)
    text(`${m.points} điểm · ${m.wins || 0} thắng`, 980, top + 62, 34, '#6636cd', 'right', 320)
  })
  text(`Mã hội ${room.code} · Chơi Vui`, 540, 1020, 34, ink, 'center')
  return new Promise((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('no image')), 'image/png'))
}

export async function sharePartyPoster(room) {
  const file = new File([await drawParty(room)], `dem-hoi-${room.code}.png`, { type: 'image/png' })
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
