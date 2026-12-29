import { goTo } from './navigation.js'
// Mở hoặc vào phòng của bất kỳ trò nào từ trang chung. Trang của trò đọc ghế trong sessionStorage rồi tự vào phòng.
import { GAMES, roomLink } from './progress.mjs'
import { defaults } from './games/ship/rules.mjs'
import { DEFAULT_ROOM } from './games/ludo/online.mjs'
import { getPlayer, post } from './site'

const rooms = {
  typhu: ['typhu', {}],
  prism: ['prism', {}],
  guess: ['wordshow', { mode: 'bomb' }],
  caro: ['caro', {}],
  mandarin: ['mandarin', {}],
  marbles: ['marbles', {}],
  archery: ['archery', { range: 'r70', rule: 'set' }],
  chess: ['chessRoom', { minutes: 10 }],
  xiangqi: ['xiangqi-room', { minutes: 10 }],
  ship: ['ship', { rules: defaults, members: false, private: true }],
  ludo: ['ludo-room', { settings: DEFAULT_ROOM }],
  chain: ['chain-room', { capacity: 8, limit: 20, language: 'vi', mode: 'classic', lives: 2, privateRoom: true, membersOnly: false, speedUp: true }],
  snake: ['snake-room', { mode: 'endless' }],
  bomb: ['bomb-room', {}],
  rebus: ['rebus-room', { settings: {} }],
  tug: ['tug-room', {}],
  chicken: ['chicken-room', {}]
}
export const ROOM_GAMES = Object.keys(rooms)
const apiOf = game => game === 'guess' ? 'wordshow' : game
export const keyOf = game => {
  const { type, name } = getPlayer()
  if (game === 'prism') return 'prism:' + JSON.stringify([type, name])
  return JSON.stringify([rooms[game][0], type, name])
}

export function seatOf(game) {
  try { return JSON.parse(sessionStorage.getItem(keyOf(game))) } catch { return null }
}
// Mỗi thẻ trình duyệt chỉ giữ một ghế cho mỗi trò. Trả về false khi người chơi muốn ở lại phòng cũ.
async function free(game, code, quiet) {
  const seat = seatOf(game)
  if (!seat || seat.code === code) return true
  const state = await post(apiOf(game) + '/state', seat).catch(err => { if (err.status) return null; throw err })
  if (state && state.phase !== 'end' && !quiet && !window.confirm(`Bạn đang ở một phòng ${GAMES[game].name} khác. Rời phòng đó?`)) return false
  if (state) await post(apiOf(game) + '/leave', { ...seat, version: state.version }).catch(() => {})
  sessionStorage.removeItem(keyOf(game))
  return true
}
export async function openRoom(game, quiet) {
  if (!await free(game, null, quiet)) return null
  const { code, token } = await post(apiOf(game) + '/create', rooms[game][1])
  sessionStorage.setItem(keyOf(game), JSON.stringify({ code, token }))
  return code
}
export async function closeRoom(game) {
  const seat = seatOf(game)
  if (!seat) return
  sessionStorage.removeItem(keyOf(game))
  await post(apiOf(game) + '/leave', seat).catch(() => {})
}
// Người đang giữ ghế trong phòng thì về thẳng trang trò, người mới thì đi qua link mời.
export async function enterRoom(game, code, quiet) {
  if (!await free(game, code, quiet)) return
  if (game === 'guess') return goTo(roomLink(game, code))
  // Link Nối từ chỉ điền sẵn mã, nên ở đây ngồi vào ghế luôn.
  if (game === 'chain' || game === 'prism') {
    if (!seatOf(game)) {
      const { token } = await post(game + '/join', { code })
      sessionStorage.setItem(keyOf(game), JSON.stringify({ code, token }))
    }
    goTo(game === 'prism' ? '/UNO' : roomLink(game, code))
    return
  }
  goTo(seatOf(game)?.code === code ? '/' + GAMES[game].path : roomLink(game, code))
}
// Tìm trận: ghép với người đang chờ, chưa có ai thì mở phòng công khai.
export async function quickRoom(game) {
  if (game === 'typhu' || game === 'prism' || game === 'guess') {
    const { waiting } = await post('lounge/rooms')
    const found = waiting.find(r => r.game === game && !r.locked && !r.mine)
    if (found) return enterRoom(game, found.code)
    if (!await free(game, null)) return
    const room = await post(apiOf(game) + '/create', { ...rooms[game][1], public: true })
    if (game === 'guess') return enterRoom(game, room.code)
    return sit(game, room)
  }
  if (game === 'snake') {
    const { waiting } = await post('lounge/rooms')
    const found = waiting.find(r => r.game === 'snake' && !r.locked && !r.mine)
    goTo(found ? roomLink('snake', found.code) : '/ran-san-moi')
    return
  }
  if (!await free(game, null)) return
  let room
  if (game === 'chain') {
    const { waiting } = await post('lounge/rooms')
    const found = waiting.find(r => r.game === 'chain' && !r.locked && !r.mine && (!r.membersOnly || getPlayer().type === 'user'))
    // Phòng có thể vừa đầy hoặc vừa bắt đầu, khi đó mở phòng mới.
    room = found && await post('chain/join', { code: found.code }).catch(err => { if (err.status) return null; throw err })
    room ||= await post('chain/create', { ...rooms.chain[1], privateRoom: false })
  } else room = await post(game + '/quick', game === 'ship' ? { rules: defaults, members: false } : rooms[game][1])
  sit(game, room)
}
export async function watchRoom(game, code) {
  if (!await free(game, code)) return
  if (seatOf(game)?.code !== code) return sit(game, await post(game + '/watch', { code }))
  goTo('/' + GAMES[game].path)
}
function sit(game, { code, token }) {
  sessionStorage.setItem(keyOf(game), JSON.stringify({ code, token }))
  goTo('/' + GAMES[game].path)
}
// Link mời dạng /ban-tau?phong=123456 → [trò, mã].
export function readLink(path) {
  const [route, code] = path.replace(/^#?\//, '').split(/\?(?:phong|room)=/)
  return [Object.keys(GAMES).find(game => GAMES[game].path === route.replace(/-[23]d$/, '')), code]
}
