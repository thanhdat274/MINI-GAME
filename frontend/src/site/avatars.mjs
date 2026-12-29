// Ảnh đại diện có hai dạng, máy chủ dùng lại tệp này để kiểm tra:
// - con vật trên nền màu: "con-màu" hoặc "con-màu-khung"
// - tranh tự vẽ 16×16: "px:<256 ký tự>-<khung>", mỗi ký tự là một màu trong INKS, dấu chấm là ô trống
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
// Chỉ thêm màu vào cuối: đổi thứ tự là đổi màu mọi tranh đã lưu.
export const INKS = [
  ['a', '#201d35', 'Đen'], ['b', '#ffffff', 'Trắng'], ['c', '#9a97ab', 'Xám nhạt'], ['d', '#5c5870', 'Xám đậm'],
  ['e', '#6b3a20', 'Nâu đậm'], ['f', '#b5713a', 'Nâu'], ['g', '#f7cfa5', 'Da sáng'], ['h', '#e0a070', 'Da ngăm'],
  ['i', '#a5673f', 'Da nâu'], ['j', '#ff9db0', 'Hồng'], ['k', '#e5484d', 'Đỏ'], ['l', '#ff8a3d', 'Cam'],
  ['m', '#ffda50', 'Vàng'], ['n', '#7ac74f', 'Xanh lá'], ['o', '#2f8f5b', 'Lục đậm'], ['p', '#79ddc5', 'Bạc hà'],
  ['q', '#9ad6f7', 'Xanh trời'], ['r', '#3f7fe0', 'Xanh dương'], ['s', '#2b3a8c', 'Xanh đậm'], ['t', '#c9baff', 'Tím nhạt'],
  ['u', '#7444eb', 'Tím'], ['v', '#b03a8c', 'Tím hồng'], ['w', '#fff3d6', 'Kem'], ['x', '#d99a00', 'Vàng sẫm']
]
export const SIZE = 16
export const EMPTY = '.'
export const BLANK = EMPTY.repeat(SIZE * SIZE)
export const SLOTS = 3

const PIXELS = /^[a-x.]{256}$/
export const validPixels = value => typeof value === 'string' && PIXELS.test(value) && value !== BLANK

// Tách chuỗi đã lưu thành từng phần, sai dạng thì trả null.
function split(value) {
  if (typeof value !== 'string') return null
  if (value.startsWith('px:')) {
    const [, pixels, frame] = value.match(/^px:([a-x.]{256})-(\d)$/) || []
    return validPixels(pixels) && FRAMES[frame] ? { face: 0, color: 0, frame: Number(frame), pixels } : null
  }
  const [, face, color, frame = 0] = value.match(/^(\d{1,2})-(\d)(?:-(\d))?$/) || []
  return face && FACES[face] && COLORS[color] && FRAMES[frame] ? { face: Number(face), color: Number(color), frame: Number(frame), pixels: '' } : null
}
export const validAvatar = value => Boolean(split(value))
export const frameAllowed = (value, stars) => {
  const avatar = split(value)
  return Boolean(avatar) && stars >= FRAMES[avatar.frame].stars
}
// Chưa chọn ảnh thì suy ra từ mã bạn bè, nên mỗi người có một hình cố định.
export const parseAvatar = (value, code) => split(value) ||
  { face: (Number(code) || 0) % FACES.length, color: (Number(code) || 0) % COLORS.length, frame: 0, pixels: '' }
export const writeAvatar = ({ face, color, frame, pixels }) => pixels ? `px:${pixels}-${frame}` : `${face}-${color}-${frame}`

// Gộp các ô liền nhau cùng màu trên một hàng để vẽ ít hình hơn.
export function runsOf(pixels) {
  const runs = []
  for (let i = 0; i < pixels.length; i++) {
    const last = runs.at(-1), ink = pixels[i]
    if (ink === EMPTY) continue
    if (last && last.ink === ink && last.end === i && i % SIZE) { last.end++; last.w++ }
    else runs.push({ x: i % SIZE, y: Math.floor(i / SIZE), w: 1, ink, end: i + 1 })
  }
  return runs
}
// Tô các ô trên đường thẳng từ ô này đến ô kia, để kéo nhanh không bị đứt nét.
export function drawLine(pixels, from, to, ink) {
  const next = [...pixels], [x0, y0, x1, y1] = [from % SIZE, Math.floor(from / SIZE), to % SIZE, Math.floor(to / SIZE)]
  const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1
  for (let i = 0; i <= steps; i++) next[Math.round(y0 + (y1 - y0) * i / steps) * SIZE + Math.round(x0 + (x1 - x0) * i / steps)] = ink
  return next.join('')
}
// Đổ màu cả vùng liền nhau cùng màu với ô được chọn.
export function fillArea(pixels, at, ink) {
  const old = pixels[at], next = [...pixels], queue = [at]
  if (old === ink) return pixels
  while (queue.length) {
    const i = queue.pop()
    if (next[i] !== old) continue
    next[i] = ink
    if (i % SIZE) queue.push(i - 1)
    if (i % SIZE < SIZE - 1) queue.push(i + 1)
    if (i >= SIZE) queue.push(i - SIZE)
    if (i < SIZE * (SIZE - 1)) queue.push(i + SIZE)
  }
  return next.join('')
}

// Nửa trái của tranh mẫu, nửa phải là ảnh gương. B nền, H tóc, S da, N cổ, E mắt, C má, M miệng, T áo.
const SAMPLES = [
  ['BBBBBBBB', 'BBBBBHHH', 'BBBBHHHH', 'BBBHHHHH', 'BBBHHHHH', 'BBBHHSSS', 'BBBHSSSS', 'BBBHSSES', 'BBBSSSES', 'BBBSSCSS', 'BBBBSSSM', 'BBBBBSSS', 'BBBBBBNN', 'BBBTTTNN', 'BBTTTTTT', 'BBTTTTTT'],
  ['BBBBBBBB', 'BBBBHHHH', 'BBBHHHHH', 'BBHHHHHH', 'BBHHHHSS', 'BBHHHSSS', 'BBHHSSSS', 'BBHHSSES', 'BBHHSSES', 'BBHHSCSS', 'BBHHSSSM', 'BBHHHSSS', 'BBHHHBNN', 'BBHHTTNN', 'BBHTTTTT', 'BBTTTTTT'],
  ['BBBBBBHH', 'BBBBBHHH', 'BBBBBBHH', 'BBBBHHHH', 'BBBHHHHH', 'BBBHHHSS', 'BBBHSSSS', 'BBBHSSES', 'BBBSSSES', 'BBBSSCSS', 'BBBBSSSM', 'BBBBBSSS', 'BBBBBBNN', 'BBBTTTNN', 'BBTTTTTT', 'BBTTTTTT'],
  ['BBBBBBBB', 'BBBHBBBB', 'BBBHHBBB', 'BBBHHHHH', 'BBBHHHHH', 'BBHHHHHH', 'BBHHHEHH', 'BBHHHEHH', 'BBHHCHHM', 'BBHHHHHH', 'BBBHHHHH', 'BBBBTTTT', 'BBBBHHHH', 'BBBHHHHH', 'BBBHHHHH', 'BBBHHHHH']
]
const TONES = { B: 'mpqtjw', H: 'aefxkv', T: 'kroul', S: 'ghi' }
export function samplePixels(random = Math.random) {
  const pick = list => list[Math.floor(random() * list.length)]
  const tone = { E: 'a', M: 'k', C: 'j' }
  for (const key in TONES) tone[key] = pick(TONES[key])
  tone.N = tone.S
  const rows = pick(SAMPLES)
  if (rows === SAMPLES[3]) { tone.H = pick('cflb'); tone.M = 'a' }
  return rows.map(row => row + [...row].reverse().join('')).join('').replace(/./g, key => tone[key])
}
