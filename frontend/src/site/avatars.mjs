// Ảnh đại diện là một con vật trên một màu nền và khung tùy chọn, lưu dạng "con-màu" hoặc "con-màu-khung". Máy chủ dùng lại tệp này để kiểm tra.
export const FACES = ['🦊', '🐱', '🐼', '🐰', '🐻', '🐯', '🐸', '🐵', '🐧', '🦉', '🐙', '🦄', '🐷', '🐶', '🐲', '👾']
export const COLORS = ['#ffda50', '#c9baff', '#79ddc5', '#ff9db0', '#9ad6f7', '#ffc79c']
export const FRAMES = [
  { id: 0, name: 'Mặc định', stars: 0, icon: '⬜' },
  { id: 1, name: 'Vàng rực', stars: 5, icon: '🌟' },
  { id: 2, name: 'Cầu vồng', stars: 15, icon: '🌈' },
  { id: 3, name: 'Kim cương', stars: 30, icon: '💎' },
  { id: 4, name: 'Lửa cháy', stars: 50, icon: '🔥' },
  { id: 5, name: 'Hoàng gia', stars: 80, icon: '👑' }
]

export function validAvatar(value) {
  const [, face, color, frame] = typeof value === 'string' && value.match(/^(\d{1,2})-(\d)(?:-(\d))?$/) || []
  return Boolean(face && FACES[face] && COLORS[color] && (frame === undefined || FRAMES[frame]))
}
export function parseAvatar(value, code) {
  const raw = avatarOf(value, code).split('-').map(Number)
  return [raw[0], raw[1], raw[2] || 0]
}
export const frameAllowed = (value, stars) => {
  const [, , , frame] = typeof value === 'string' && value.match(/^(\d{1,2})-(\d)(?:-(\d))?$/) || []
  return !frame || (FRAMES[frame] && stars >= FRAMES[frame].stars)
}
// Chưa chọn ảnh thì suy ra từ mã bạn bè, nên mỗi người có một hình cố định.
export const avatarOf = (value, code) => validAvatar(value) ? value : `${Number(code) % FACES.length}-${Number(code) % COLORS.length}-0`
