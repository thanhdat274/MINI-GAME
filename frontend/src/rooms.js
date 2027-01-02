import { goTo } from './navigation.js'
import { askUser } from './ask'
// Mở hoặc vào phòng của bất kỳ trò nào từ trang chung. Trang của trò đọc ghế trong sessionStorage rồi tự vào phòng.
import { GAMES, roomLink } from './progress.mjs'
import { defaults } from './games/ship/rules.mjs'
import { DEFAULT_ROOM } from './games/ludo/online.mjs'
import { getPlayer, post } from './site'

const rooms = {
  bida: ['bida', {}],
  typhu: ['typhu', {}],
  prism: ['prism', {}],
  guess: ['wordshow', { mode: 'bomb' }],
  caro: ['caro', {}],
  reversi: ['reversi', {}],
  mandarin: ['mandarin', {}],
  marbles: ['marbles', {}],
  bowling: ['bowling', { size: 2, frames: 10 }],
  archery: ['archery', { range: 'r70', rule: 'set' }],
  chess: ['chessRoom', { minutes: 10 }],
  xiangqi: ['xiangqi-room', { minutes: 10 }],
  ship: ['ship', { rules: defaults, private: true }],
  ludo: ['ludo-room', { settings: DEFAULT_ROOM }],
  chain: ['chain-room', { capacity: 8, limit: 20, language: 'vi', mode: 'classic', lives: 2, privateRoom: true, speedUp: true }],
  snake: ['snake-room', { mode: 'endless' }],
  bomb: ['bomb-room', {}],
  rebus: ['rebus-room', { settings: {} }],
  tug: ['tug-room', {}],
  chicken: ['chicken-room', {}],
  claw: ['claw-room', {}],
  auction: ['auction-room', {}],
  park: ['park-room', {}],
  escape: ['escape-room', {}],
  climb: ['climb-room', {}],
  pirates: ['pirates-room', {}],
  pets: ['pets-room', {}],
  badminton: ['badminton-room', {}],
  siege: ['siege-room', {}],
  rail: ['rail-room', {}],
  robot: ['robot-room', {}],
  blind: ['blind-room', {}],
  dodge: ['dodge-room', {}],
  volley: ['volley-room', {}],
  submarine: ['submarine-room', {}],
  rescue: ['rescue-room', {}],
  moving: ['moving-room', {}],
  bridge: ['bridge-room', {}],
  timber: ['timber-room', {}],
  festival: ['festival-room', {}],
  loto: ['loto-room', {}],
  tienlen: ['tienlen-room', {}],
  mind: ['mind-room', {}],
  relay: ['relay-room', {}],
  detective: ['detective-room', {}],
  defuse: ['defuse-room', {}],
  lion: ['lion-room', {}],
  haunt: ['haunt-room', {}],
  spot: ['spot-room', {}],
  beat: ['beat-room', {}],
  props: ['props-room', {}],
  chase: ['chase-room', {}],
  stick: ['stick-room', {}],
  moto: ['moto-room', {}],
  dash: ['dash-room', {}],
  ink: ['ink-room', {}],
  penguin: ['penguin-room', {}],
  color: ['color-room', {}],
  wolves: ['wolves-room', {}],
  fishing: ['fishing-room', {}],
  tower: ['tower-room', {}],
  hotel: ['hotel-room', {}],
  kitchen: ['kitchen-room', {}],
  race: ['race-room', {}],
  sudoku: ['sudoku-room', {}],
  zombie: ['zombie-room', {}],
  football: ['football-room', {}],
  orchard: ['orchard-room', {}],
  ocean: ['ocean-room', {}],
  quiz: ['quiz-room', {}], codenames: ['codenames-room', {}], meowboom: ['meowboom-room', {}],
  baucua: ['baucua-room', {}],
  blocks: ['blocks-room', {}]
}
// Các trò này nhận người chơi bằng cookie khách nên ghế chỉ cần mã phòng.
const byCookie = new Set(['claw', 'auction', 'park', 'escape', 'climb', 'pirates', 'pets', 'badminton', 'siege','rail','robot','blind','dodge','volley','submarine','rescue','moving','bridge','timber', 'festival', 'loto', 'tienlen', 'mind','relay','detective','defuse','lion','haunt','spot','beat','props','chase', 'stick', 'moto', 'dash', 'ink', 'penguin', 'color', 'wolves', 'fishing', 'tower', 'hotel', 'kitchen', 'race', 'zombie', 'football', 'orchard', 'ocean', 'blocks', 'quiz', 'meowboom', 'codenames', 'baucua', 'sudoku'])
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
// Mã trong link mời, hoặc phòng đang ngồi dở. Có mã thì trò vào thẳng phòng.
export const startCode = game => new URLSearchParams(location.search).get('phong')?.match(/^\d{6}$/)?.[0] || seatOf(game)?.code || ''
export function holdSeat(game, code) {
  if (code) sessionStorage.setItem(keyOf(game), JSON.stringify({ code }))
  else sessionStorage.removeItem(keyOf(game))
}
// Vào phòng công khai đang chờ, chưa có thì mở phòng công khai mới.
export async function joinAny(game, data = {}) {
  const { code } = await post('lounge/match', { game, ...(['auction','park','climb','pirates','moto','hotel','ink'].includes(game)&&{mode:data.mode}), ...(['badminton','pets'].includes(game)&&{size:data.size}) })
  if (code) try { return await post(game + '/join', { ...data, code }) } catch (err) { if (![403,404,409].includes(err.status)) throw err }
  return post(game + '/create', { ...data, public: true })
}
// Mỗi thẻ trình duyệt chỉ giữ một ghế cho mỗi trò. Trả về false khi người chơi muốn ở lại phòng cũ.
async function free(game, code, quiet) {
  const seat = seatOf(game)
  if (!seat || seat.code === code) return true
  const state = await post(apiOf(game) + (byCookie.has(game) ? '/join' : '/state'), seat).catch(err => { if ([403,404,410].includes(err.status)) return null; throw err })
  if (state && state.phase !== 'end' && !quiet && !await askUser(`Bạn đang ở một phòng ${GAMES[game].name} khác. Rời phòng đó?`)) return false
  if (state) await post(apiOf(game) + '/leave', { ...seat, version: state.version }).catch(err => { if (![403,404,410].includes(err.status)) throw err })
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
export async function enterRoom(game, code, quiet, inviteId) {
  if (!await free(game, code, quiet)) return
  if (game==='typhu' && inviteId) return goTo(roomLink(game,code)+'&id='+encodeURIComponent(inviteId))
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
    if (!await free(game, null)) return
    const room = await post(apiOf(game) + '/create', { ...rooms[game][1], public: true })
    if (game === 'guess') return enterRoom(game, room.code)
    return sit(game, room)
  }
  if (game === 'snake') {
    if (!sessionStorage.getItem('snake:seat')) {
      const {code,seat}=await post('snake/quick',rooms.snake[1])
      sessionStorage.setItem('snake:seat',JSON.stringify({code,seat}))
    }
    goTo('/ran-san-moi')
    return
  }
  if (!await free(game, null)) return
  if (byCookie.has(game)) return sit(game, await joinAny(game))
  let room
  if (game === 'chain') {
    room = await post('chain/create', { ...rooms.chain[1], privateRoom: false })
  } else room = await post(game + '/quick', game === 'ship' ? { rules: defaults } : rooms[game][1])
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
  return [Object.keys(GAMES).find(game => (GAMES[game].path === route || GAMES[game].path === route.replace(/-[23]d$/, ''))), code]
}
