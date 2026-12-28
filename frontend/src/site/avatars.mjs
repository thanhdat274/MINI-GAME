// Ảnh đại diện là một con vật trên một màu nền, lưu dạng "con-màu". Máy chủ dùng lại tệp này để kiểm tra.
export const FACES = ['🦊', '🐱', '🐼', '🐰', '🐻', '🐯', '🐸', '🐵', '🐧', '🦉', '🐙', '🦄', '🐷', '🐶', '🐲', '👾']
export const COLORS = ['#ffda50', '#c9baff', '#79ddc5', '#ff9db0', '#9ad6f7', '#ffc79c']

export function validAvatar(value) {
  const [, face, color] = typeof value === 'string' && value.match(/^(\d{1,2})-(\d)$/) || []
  return Boolean(face && FACES[face] && COLORS[color])
}
// Chưa chọn ảnh thì suy ra từ mã bạn bè, nên mỗi người có một hình cố định.
export const avatarOf = (value, code) => validAvatar(value) ? value : `${Number(code) % FACES.length}-${Number(code) % COLORS.length}`
