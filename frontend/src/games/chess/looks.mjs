// Giao diện mở khóa bằng sao, dùng chung cho máy chủ và trang. Màu 3D lấy từ cùng bảng này.
export const BOARDS = {
  violet: { name: 'Tím mộng', stars: 0, light: '#fff3d6', dark: '#9b82e3', frame: '#2b2650' },
  wood: { name: 'Gỗ ấm', stars: 2, light: '#f3dcb4', dark: '#b9804f', frame: '#4d2e1c' },
  forest: { name: 'Rừng xanh', stars: 5, light: '#f1f3d8', dark: '#6fa35f', frame: '#22402b' },
  ocean: { name: 'Đại dương', stars: 9, light: '#e3f4fb', dark: '#5a9fc9', frame: '#123a56' },
  candy: { name: 'Kẹo dâu', stars: 14, light: '#fff0f3', dark: '#ee8fa9', frame: '#6b2140' }
}
export const PIECES = {
  classic: { name: 'Cổ điển', stars: 0, white: ['#fffdf6', '#201d35'], black: ['#3a3266', '#15122b', '#d9d0ff'] },
  ruby: { name: 'Hồng ngọc', stars: 3, white: ['#ffffff', '#4a1524'], black: ['#a81c42', '#3a0615', '#ffd0dc'] },
  jade: { name: 'Ngọc bích', stars: 7, white: ['#eafff4', '#0d3b2c'], black: ['#0f6b50', '#04261c', '#b9f5dd'] },
  royal: { name: 'Hoàng gia', stars: 12, metal: 0.75, white: ['#ffd658', '#4a3200'], black: ['#5b6478', '#14181f', '#e6ecf7'] },
  frost: { name: 'Băng giá', stars: 20, metal: 0.3, white: ['#dff6ff', '#13405c'], black: ['#1d4f8f', '#071c38', '#c4e4ff'] }
}
export const STAR_RULES = 'Thắng nhân vật máy lần đầu được 2 ⭐, ván thắng đầu tiên mỗi ngày được 1 ⭐. Sao dùng chung với các trò khác và không bị trừ khi mở khóa.'

export const lookStyle = ({ board, pieces }) => {
  const b = BOARDS[board] || BOARDS.violet, p = PIECES[pieces] || PIECES.classic
  return { '--light': b.light, '--dark': b.dark, '--white': p.white[0], '--white-line': p.white[1],
    '--black': p.black[0], '--black-line': p.black[1], '--black-detail': p.black[2] }
}

// Elo: ván đầu thay đổi nhanh hơn để sớm về đúng sức.
export const START_RATING = 1200
export function newRating(mine, other, result, games) {
  const expected = 1 / (1 + 10 ** ((other - mine) / 400))
  return Math.max(100, Math.round(mine + (games < 10 ? 40 : 20) * ((result + 1) / 2 - expected)))
}
