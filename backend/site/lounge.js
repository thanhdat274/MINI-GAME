// Sảnh chung: phòng đang chờ, trận đang diễn ra, tìm phòng theo mã và gợi ý kết bạn. Chỉ đọc, không lưu gì.
const plays = require('./plays')
const who = require('../core/who')
const { GAMES, RANKED_GAMES, rankOf, seasonOf } = require('../../frontend/src/progress.mjs')
const SECOND = 1000, MINUTE = 60000, HOUR = 60 * MINUTE, DAY = 24 * HOUR
const ONLINE = 50 * SECOND, WATCHING = 90 * SECOND, SHOWN = 60, SUGGESTED = 10, SEARCHED = 20

const fold = text => text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd')
const stay = room => room.slots.filter(p => p && !p.left)
// Mỗi trò: đọc trạng thái phòng thành cùng một dạng, trả về null khi phòng không nên hiện.
// `fresh`: phòng im lặng lâu hơn mức này coi như không còn ai, [đang chờ, đang chơi].
// Các phòng này để trạng thái ở cột `data` và giờ ở cột `touched`.
const shared = { field: 'data', time: 'touched' }
const readers = {
  typhu: { fresh: [30 * SECOND, 10 * MINUTE], read: r => r.game?.phase !== 'end' && {
    host:r.players[r.host].name, hostId:r.players[r.host].id, count:r.players.filter(p=>!p.left).length,
    capacity:r.capacity, playing:!!r.game, locked:!r.public, people:r.players.filter(p=>!p.left&&!p.bot) } },
  prism: { fresh: [30 * SECOND, 60 * SECOND], read: r => r.format === 2 && r.players.length && {
    host: r.players[0].name, count: r.players.length, capacity: r.rules.limit,
    playing: r.phase !== 'lobby', locked: !r.public, people: r.players } },
  guess: { fresh: [30 * SECOND, 90 * SECOND], read: r => r.phase !== 'end' && {
    host: r.names[0], count: r.ids.length, capacity: r.capacity || 2,
    playing: r.phase !== 'wait', locked: !r.public, people: r.ids.map(id => ({id})) } },
  bida: { fresh: [30 * SECOND, 10 * MINUTE], read: r => r.game.winner === null && r.left === null && { host: r.players[0].name, count: r.players.length, capacity: 2,
    playing: r.players.length > 1, locked: !r.lobby, people: r.players } },
  caro: { fresh: [30 * SECOND, 10 * MINUTE], read: r => !r.game.done && !r.left && { host: r.names[0], count: r.names.length, capacity: 2,
    playing: r.names.length > 1, locked: !r.lobby, people: r.players || [] } },
  reversi: { fresh: [30 * SECOND, 10 * MINUTE], read: r => !r.game.done && !r.left && { host: r.names[0], count: r.names.length, capacity: 2,
    playing: r.names.length > 1, locked: !r.lobby, people: r.players || [] } },
  mandarin: { fresh: [30 * SECOND, 10 * MINUTE], read: r => !r.game.done && r.left === null && { host: r.players[0].name, count: r.players.length, capacity: r.size || 2,
    playing: r.players.length === (r.size || 2), locked: !r.lobby, people: r.players } },
  marbles: { fresh: [30 * SECOND, 10 * MINUTE], read: r => !r.game.done && r.left === null && { host: r.players[0].name, count: r.players.length, capacity: 2,
    playing: r.players.length > 1, locked: !r.lobby, people: r.players } },
  bowling: { fresh: [30 * SECOND, 10 * MINUTE], read: r => { const host = r.players.filter((p, i) => p && r.tokens[i]).sort((a, b) => a.at - b.at)[0]; return host && !r.game.done && { host: host.name, hostId: host.id,
    count: r.tokens.filter(Boolean).length, capacity: r.started ? r.players.length : r.capacity, playing: r.started, locked: !r.lobby, people: r.players.filter((p, i) => p && r.tokens[i]) } } },
  archery: { fresh: [30 * SECOND, 10 * MINUTE], read: r => { const host = r.players.filter(p => p && !p.bot).sort((a, b) => a.at - b.at)[0]; return host && !r.game.done && r.left === null && { host: host.name, hostId: host.id,
    count: r.players.filter(Boolean).length, capacity: r.players.length, playing: r.started, locked: !r.lobby, people: r.players } } },
  chess: { fresh: [30 * SECOND, 10 * MINUTE], read: r => !r.over && r.left === false && { host: r.players[0].name, count: r.players.length, capacity: 2,
    playing: r.players.length > 1, locked: !r.open && !r.lobby, people: r.players } },
  xiangqi: { fresh: [30 * SECOND, 10 * MINUTE], read: r => !r.over && r.left === false && { host: r.players[0].name, count: r.players.length, capacity: 2,
    playing: r.players.length > 1, locked: !r.open && !r.lobby, people: r.players } },
  ship: { fresh: [MINUTE, MINUTE], read: r => !r.bot && r.phase !== 'done' && { host: r.names[0], count: r.names.length, capacity: 2,
    playing: r.phase !== 'lobby', locked: r.private, people: r.players } },
  ludo: { fresh: [90 * SECOND, 90 * SECOND], read: r => { const host = stay(r).find(p => !p.bot); return host && r.phase !== 'over' && { host: host.name, hostId: host.id, count: stay(r).length,
    capacity: r.settings.capacity, playing: r.phase === 'play', locked: r.settings.privateRoom, people: r.slots, watchers: r.watchers } } },
  chain: { fresh: [10 * MINUTE, 2 * MINUTE], read: r => { const host = r.slots[r.host]; return host && !(r.game && r.game.winner !== null) && { host: host.name, hostId: host.id, count: stay(r).length,
    capacity: r.capacity, playing: Boolean(r.game), locked: r.privateRoom, people: r.slots, watchers: r.watchers } } },
  snake: { fresh: [30 * SECOND, 30 * SECOND], read: r => { const active = (r.players || []).filter(p => p && !p.left); const host = active.find(p => p.seat === r.hostSeat) || active[0]; return host && r.status !== 'ended' && { host: host.name, hostId: host.id, count: active.length,
    capacity: 8, playing: r.status === 'playing', locked: !r.public, people: active } } },
  rebus: { fresh: [30 * SECOND, 30 * SECOND], read: r => { const host = r.players.find(p => p.id === r.host && !p.left); return host && r.phase !== 'over' && { host: host.name, hostId: host.id,
    count: r.players.filter(p => !p.left).length, capacity: 8, playing: r.phase !== 'lobby', locked: !r.settings.open, people: r.players } } },
  bomb: { fresh: [20 * SECOND, 20 * SECOND], read: r => { const host = r.slots.find(p => p.pid === r.host); return host && { host: host.name, hostId: host.id, count: r.slots.length,
    capacity: 4, playing: r.phase === 'play', locked: !r.public, people: r.slots } } },
  tug: { fresh: [20 * SECOND, 20 * SECOND], read: r => { const host = r.slots.find(p => p.pid === r.host); return host && { host: host.name, hostId: host.id, count: r.slots.length,
    capacity: 8, playing: r.phase === 'play', locked: !r.public, people: r.slots } } },
  chicken: { fresh: [20 * SECOND, 20 * SECOND], read: r => { const host = r.slots.find(p => p.pid === r.host); return host && { host: host.name, hostId: host.id, count: r.slots.length,
    capacity: 2, playing: r.phase === 'play', locked: !r.public, people: r.slots } } },
  sudoku: { ...shared, fresh: [30 * SECOND, MINUTE], read: r => r.ids.length && (!r.game || r.game.winner === null) && {
    host: r.names[r.host ?? 0], count: r.ids.length, capacity: 2, playing: !!r.game, locked: !r.public, people: r.ids.map(id => ({ id })) } },
  race: { ...shared, fresh: [30 * SECOND, MINUTE], read: r => !(r.game?.end) && r.ids.length && {
    host: r.users[0]?.name, count: r.ids.length, capacity: 8, playing: !!r.game, locked: !r.public, people: r.ids.map(id => ({ id })) } },
  zombie: { ...shared, fresh: [30 * SECOND, MINUTE], read: r => !(['win','loss'].includes(r.game?.phase)) && r.ids.length && {
    host: r.users[0]?.name, count: r.ids.length, capacity: 4, playing: !!r.game, locked: !r.public, people: r.ids.map(id => ({ id })) } },
  ocean: { ...shared, fresh: [30 * SECOND, MINUTE], read: r => !(r.game?.end) && r.ids.length && {
    host: r.users[0]?.name, count: r.ids.length, capacity: 20, playing: !!r.game, locked: !r.public, people: r.ids.map(id => ({ id })) } },
  football: { ...shared, fresh: [30 * SECOND, MINUTE], read: r => !(r.game?.end) && r.ids.length && {
    host: r.names[0], count: r.ids.length, capacity: 2, playing: !!r.game, locked: !r.public, people: r.ids.map(id => ({ id })) } },
  orchard: { ...shared, fresh: [30 * SECOND, MINUTE], read: r => !(r.game?.end) && r.ids.length && {
    host: r.names[0], count: r.ids.length, capacity: 2, playing: !!r.game, locked: !r.public, people: r.ids.map(id => ({ id })) } },
  fishing: { ...shared, fresh: [30 * SECOND, 2 * MINUTE], read: r => !(r.end && Date.now() >= r.end) && r.ids.length && {
    host: r.players[0]?.name, count: r.ids.length, capacity: 8, playing: !!r.end, locked: !r.public, people: r.ids.map(id => ({ id })) } },
  tower: { ...shared, fresh: [30 * SECOND, 10 * MINUTE], read: r => !(['win','loss'].includes(r.game.phase)) && r.ids.length && {
    host: r.names[0], count: r.ids.length, capacity: 4, playing: r.ids.length > 1, locked: !r.public, people: r.ids.map(id => ({ id })) } },
  kitchen: { ...shared, fresh: [30 * SECOND, MINUTE], read: r => !(r.game?.end) && r.ids.length && {
    host: r.names[0], count: r.ids.length, capacity: 4, playing: !!r.game, locked: !r.public, people: r.ids.map(id => ({ id })) } },
  blocks: { ...shared, table: 'block_rooms', fresh: [30 * SECOND, MINUTE], read: r => !(r.game?.end || r.closed) && r.ids.length && {
    host: r.names[0], count: r.ids.length, capacity: 2, playing: !!r.game, locked: !r.public, people: r.ids.map(id => ({ id })) } },
  hotel: { ...shared, fresh: [30 * SECOND, MINUTE], read: r => r.game?.phase !== 'end' && r.ids.length && {
    host: r.names[r.host??0], count: r.ids.length, capacity: 4, mode: r.mode, playing: !!r.game, locked: !r.public, people: r.ids.filter(id => !id.startsWith('bot:')).map(id => ({ id:'guest:'+id })) } },
  claw: { ...shared, fresh: [30 * SECOND, MINUTE], read: r => r.game?.phase !== 'end' && r.ids.length && {
    host: r.names[r.host??0], count: r.ids.length, capacity: 8, playing: !!r.game, locked: !r.public, people: r.ids.filter(id => !id.startsWith('bot:')).map(id => ({ id:'guest:'+id })) } },
  auction: { ...shared, fresh: [30 * SECOND, MINUTE], read: r => r.game?.phase !== 'end' && r.ids.length && {
    host: r.names[r.host??0], count: r.ids.length, capacity: 12, mode:r.mode, playing: !!r.game, locked: !r.public, people: r.ids.filter(id => !id.startsWith('bot:')).map(id => ({ id:'guest:'+id })) } },
  park: { ...shared, fresh: [30 * SECOND, MINUTE], read: r => r.game?.phase !== 'end' && r.ids.length && {
    host: r.names[r.host??0], count: r.ids.length, capacity: 4, mode:r.mode, playing: !!r.game, locked: !r.public, people: r.ids.filter(id => !id.startsWith('bot:')).map(id => ({ id:'guest:'+id })) } },
  escape: { ...shared, fresh: [30 * SECOND, MINUTE], read: r => r.game?.phase !== 'end' && r.ids.length && {
    host: r.names[r.host ?? 0], count: r.ids.length, capacity: 8, playing: !!r.game, locked: !r.public, people: r.ids.filter(id => !id.startsWith('bot:')).map(id => ({ id: 'guest:' + id })) } },
  climb: { ...shared, fresh: [30 * SECOND, MINUTE], read: r => r.game?.phase !== 'end' && r.ids.length && {
    host: r.names[r.host??0], count: r.ids.length, capacity: r.size, mode:r.mode, playing: !!r.game, locked: !r.public, people: r.ids.filter(id => !id.startsWith('bot:')).map(id => ({ id:'guest:'+id })) } },
  pirates: { ...shared, fresh: [30 * SECOND, MINUTE], read: r => r.game?.phase !== 'end' && r.ids.length && {
    host: r.names[r.host??0], count: r.ids.length, capacity: r.size, mode:r.mode, playing: !!r.game, locked: !r.public, people: r.ids.filter(id => !id.startsWith('bot:')).map(id => ({ id:'guest:'+id })) } },
  pets: { ...shared, fresh: [30 * SECOND, MINUTE], read: r => r.game?.phase !== 'end' && r.ids.length && {
    host: r.names[r.host??0], count: r.ids.length, capacity: r.size, playing: !!r.game, locked: !r.public, people: r.ids.filter(id => !id.startsWith('bot:')).map(id => ({ id:'guest:'+id })) } },
  badminton: { ...shared, fresh: [30 * SECOND, MINUTE], read: r => r.game?.phase !== 'end' && r.ids.length && {
    host: r.names[r.host??0], count: r.ids.length, capacity: r.size, playing: !!r.game, locked: !r.public, people: r.ids.filter(id => !id.startsWith('bot:')).map(id => ({ id:'guest:'+id })) } },
  siege: { ...shared, fresh: [30 * SECOND, MINUTE], read: r => r.game?.phase !== 'end' && r.ids.length && {
    host: r.names[r.host??0], count: r.ids.length, capacity: 8, playing: !!r.game, locked: !r.public, people: r.ids.filter(id => !id.startsWith('bot:')).map(id => ({ id:'guest:'+id })) } },
  rail: { ...shared, fresh: [30 * SECOND, MINUTE], read: r => r.game?.phase !== 'end' && r.ids.length && {
    host: r.names[r.host??0], count: r.ids.length, capacity: 4, playing: !!r.game, locked: !r.public, people: r.ids.filter(id => !id.startsWith('bot:')).map(id => ({ id:'guest:'+id })) } },
  robot: { ...shared, fresh: [30 * SECOND, MINUTE], read: r => r.game?.phase !== 'end' && r.ids.length && {
    host: r.names[r.host??0], count: r.ids.length, capacity: 8, playing: !!r.game, locked: !r.public, people: r.ids.filter(id => !id.startsWith('bot:')).map(id => ({ id:'guest:'+id })) } },
  blind: { ...shared, fresh: [30 * SECOND, MINUTE], read: r => r.game?.phase !== 'end' && r.ids.length && {
    host: r.names[r.host??0], count: r.ids.length, capacity: 8, playing: !!r.game, locked: !r.public, people: r.ids.filter(id => !id.startsWith('bot:')).map(id => ({ id:'guest:'+id })) } },
  dodge: { ...shared, fresh: [30 * SECOND, MINUTE], read: r => r.game?.phase !== 'end' && r.ids.length && {
    host: r.names[r.host??0], count: r.ids.length, capacity: 12, playing: !!r.game, locked: !r.public, people: r.ids.filter(id => !id.startsWith('bot:')).map(id => ({ id:'guest:'+id })) } },
  volley: { ...shared, fresh: [30 * SECOND, MINUTE], read: r => r.game?.phase !== 'end' && r.ids.length && {
    host: r.names[r.host??0], count: r.ids.length, capacity: 6, playing: !!r.game, locked: !r.public, people: r.ids.filter(id => !id.startsWith('bot:')).map(id => ({ id:'guest:'+id })) } },
  submarine: { ...shared, fresh: [30 * SECOND, MINUTE], read: r => r.game?.phase !== 'end' && r.ids.length && {
    host: r.names[r.host??0], count: r.ids.length, capacity: 8, playing: !!r.game, locked: !r.public, people: r.ids.filter(id => !id.startsWith('bot:')).map(id => ({ id:'guest:'+id })) } },
  rescue: { ...shared, fresh: [30 * SECOND, MINUTE], read: r => r.game?.phase !== 'end' && r.ids.length && {
    host: r.names[r.host??0], count: r.ids.length, capacity: 8, playing: !!r.game, locked: !r.public, people: r.ids.filter(id => !id.startsWith('bot:')).map(id => ({ id:'guest:'+id })) } },
  moving: { ...shared, fresh: [30 * SECOND, MINUTE], read: r => r.game?.phase !== 'end' && r.ids.length && {
    host: r.names[r.host??0], count: r.ids.length, capacity: 4, playing: !!r.game, locked: !r.public, people: r.ids.filter(id => !id.startsWith('bot:')).map(id => ({ id:'guest:'+id })) } },
  bridge: { ...shared, fresh: [30 * SECOND, MINUTE], read: r => r.game?.phase !== 'end' && r.ids.length && {
    host: r.names[r.host??0], count: r.ids.length, capacity: 4, playing: !!r.game, locked: !r.public, people: r.ids.filter(id => !id.startsWith('bot:')).map(id => ({ id:'guest:'+id })) } },
  timber: { ...shared, fresh: [30 * SECOND, MINUTE], read: r => r.game?.phase !== 'end' && r.ids.length && {
    host: r.names[r.host??0], count: r.ids.length, capacity: 12, playing: !!r.game, locked: !r.public, people: r.ids.filter(id => !id.startsWith('bot:')).map(id => ({ id:'guest:'+id })) } },
  festival: { ...shared, fresh: [30 * SECOND, MINUTE], read: r => r.game?.phase !== 'end' && r.ids.length && {
    host: r.names[r.host??0], count: r.ids.length, capacity: 30, playing: !!r.game, locked: !r.public, people: r.ids.filter(id => !id.startsWith('bot:')).map(id => ({ id:'guest:'+id })) } },
  loto: { ...shared, fresh: [30 * SECOND, MINUTE], read: r => r.game?.phase !== 'end' && r.ids.length && {
    host: r.names[r.host??0], count: r.ids.length, capacity: 30, playing: !!r.game, locked: !r.public, people: r.ids.filter(id => !id.startsWith('bot:')).map(id => ({ id:'guest:'+id })) } },
  tienlen: { ...shared, fresh: [30 * SECOND, MINUTE], read: r => r.game?.phase !== 'over' && r.ids.length && {
    host: r.names[r.host??0], count: r.ids.length, capacity: r.config.size, playing: !!r.game, locked: !r.public, people: r.ids.filter(id => !id.startsWith('bot:')).map(id => ({ id:'guest:'+id })) } },
  mind: { ...shared, fresh: [30 * SECOND, MINUTE], read: r => r.game?.phase !== 'end' && r.ids.length && {
    host: r.names[r.host??0], count: r.ids.length, capacity: 12, playing: !!r.game, locked: !r.public, people: r.ids.filter(id => !id.startsWith('bot:')).map(id => ({ id:'guest:'+id })) } },
  relay: { ...shared, fresh: [30 * SECOND, MINUTE], read: r => r.game?.phase !== 'end' && r.ids.length && {
    host: r.names[r.host??0], count: r.ids.length, capacity: 12, playing: !!r.game, locked: !r.public, people: r.ids.filter(id => !id.startsWith('bot:')).map(id => ({ id:'guest:'+id })) } },
  detective: { ...shared, fresh: [30 * SECOND, MINUTE], read: r => r.game?.phase !== 'end' && r.ids.length && {
    host: r.names[r.host??0], count: r.ids.length, capacity: 6, playing: !!r.game, locked: !r.public, people: r.ids.filter(id => !id.startsWith('bot:')).map(id => ({ id:'guest:'+id })) } },
  defuse: { ...shared, fresh: [30 * SECOND, MINUTE], read: r => r.game?.phase !== 'end' && r.ids.length && {
    host: r.names[r.host??0], count: r.ids.length, capacity: 6, playing: !!r.game, locked: !r.public, people: r.ids.filter(id => !id.startsWith('bot:')).map(id => ({ id:'guest:'+id })) } },
  lion: { ...shared, fresh: [30 * SECOND, MINUTE], read: r => r.game?.phase !== 'end' && r.ids.length && {
    host: r.names[r.host??0], count: r.ids.length, capacity: 6, playing: !!r.game, locked: !r.public, people: r.ids.filter(id => !id.startsWith('bot:')).map(id => ({ id:'guest:'+id })) } },
  haunt: { ...shared, fresh: [30 * SECOND, MINUTE], read: r => r.game?.phase !== 'end' && r.ids.length && {
    host: r.names[r.host??0], count: r.ids.length, capacity: 6, playing: !!r.game, locked: !r.public, people: r.ids.filter(id => !id.startsWith('bot:')).map(id => ({ id:'guest:'+id })) } },
  spot: { ...shared, fresh: [30 * SECOND, MINUTE], read: r => r.game?.phase !== 'end' && r.ids.length && {
    host: r.names[r.host??0], count: r.ids.length, capacity: 8, playing: !!r.game, locked: !r.public, people: r.ids.filter(id => !id.startsWith('bot:')).map(id => ({ id:'guest:'+id })) } },
  beat: { ...shared, fresh: [30 * SECOND, MINUTE], read: r => r.game?.phase !== 'end' && r.ids.length && {
    host: r.names[r.host??0], count: r.ids.length, capacity: 8, playing: !!r.game, locked: !r.public, people: r.ids.filter(id => !id.startsWith('bot:')).map(id => ({ id:'guest:'+id })) } },
  ...Object.fromEntries([['quiz',20],['meowboom',5],['codenames',4]].map(([id,capacity])=>[id,{
    ...shared, fresh:[30*SECOND,MINUTE], read:r=>r.game?.phase!=='end' && r.ids.length && {
      host:r.names[r.host??0], count:r.ids.length, capacity, playing:!!r.game, locked:!r.public,
      people:r.ids.filter(x=>!x.startsWith('bot:')).map(x=>({id:'guest:'+x}))
    }
  }])),
  baucua: { ...shared, fresh: [30 * SECOND, MINUTE], read: r => r.game?.phase !== 'end' && r.ids.length && {
    host: r.names[r.host??0], count: r.ids.length, capacity: 6, playing: !!r.game, locked: !r.public, people: r.ids.filter(id => !id.startsWith('bot:')).map(id => ({ id:'guest:'+id })) } },
  props: { ...shared, fresh: [30 * SECOND, MINUTE], read: r => r.game?.phase !== 'end' && r.ids.length && {
    host: r.names[r.host??0], count: r.ids.length, capacity: 12, playing: !!r.game, locked: !r.public, people: r.ids.filter(id => !id.startsWith('bot:')).map(id => ({ id:'guest:'+id })) } },
  chase: { ...shared, fresh: [30 * SECOND, MINUTE], read: r => r.game?.phase !== 'end' && r.ids.length && {
    host: r.names[r.host??0], count: r.ids.length, capacity: 20, playing: !!r.game, locked: !r.public, people: r.ids.filter(id => !id.startsWith('bot:')).map(id => ({ id:'guest:'+id })) } },
  stick: { ...shared, fresh: [30 * SECOND, MINUTE], read: r => r.game?.phase !== 'end' && r.ids.length && {
    host: r.names[r.host??0], count: r.ids.length, capacity: 8, playing: !!r.game, locked: !r.public, people: r.ids.filter(id => !id.startsWith('bot:')).map(id => ({ id:'guest:'+id })) } },
  moto: { ...shared, fresh: [30 * SECOND, MINUTE], read: r => r.game?.phase !== 'end' && r.ids.length && {
    host: r.names[r.host ?? 0], count: r.ids.length, capacity: 12, mode: r.mode, playing: !!r.game, locked: !r.public,
    people: r.ids.filter(id => !id.startsWith('bot:')).map(id => ({ id: 'guest:' + id })) } },
  dash: { ...shared, fresh: [30 * SECOND, MINUTE], read: r => r.game?.phase !== 'end' && r.ids.length && {
    host: r.names[r.host??0], count: r.ids.length, capacity: 30, playing: !!r.game, locked: !r.public, people: r.ids.filter(id => !id.startsWith('bot:')).map(id => ({ id:'guest:'+id })) } },
  ink: { ...shared, fresh: [30 * SECOND, MINUTE], read: r => r.game?.phase !== 'end' && r.ids.length && {
    host: r.names[r.host??0], count: r.ids.length, capacity: r.mode*2||12, mode:r.mode, playing: !!r.game, locked: !r.public, people: r.ids.filter(id => !id.startsWith('bot:')).map(id => ({ id:'guest:'+id })) } },
  penguin: { ...shared, fresh: [30 * SECOND, MINUTE], read: r => r.game?.phase !== 'end' && r.ids.length && {
    host: r.names[r.host??0], count: r.ids.length, capacity: 16, playing: !!r.game, locked: !r.public, people: r.ids.filter(id => !id.startsWith('bot:')).map(id => ({ id:'guest:'+id })) } },
  color: { ...shared, fresh: [30 * SECOND, MINUTE], read: r => r.game?.phase !== 'end' && r.ids.length && {
    host: r.names[r.host??0], count: r.ids.length, capacity: 4, playing: !!r.game, locked: !r.public, people: r.ids.filter(id => !id.startsWith('bot:')).map(id => ({ id:'guest:'+id })) } },
  wolves: { ...shared, table: 'wolf_rooms', fresh: [30 * SECOND, 10 * MINUTE], read: r => r.game.phase !== 'end' && r.ids.length && {
    host: r.game.names[0], count: r.ids.length, capacity: 50, playing: r.game.phase !== 'lobby', locked: !r.public, people: r.ids.filter(id => !id.startsWith('bot:')).map(id => ({ id: 'guest:' + id })) } }
}
const WATCHABLE = ['ludo', 'chain']

module.exports = function lounge(db, clock = Date.now) {
  const all = plays(db) // Tạo view `plays`.
  const tables = new Set(db.prepare("SELECT name FROM sqlite_master WHERE type='table'").all().map(t => t.name))
  const lists = Object.entries(readers).map(([game, reader]) => ({
    time: 'updated', table: game === 'guess' ? 'wordshow' : game + '_rooms',
    field: game === 'guess' ? 'data' : 'state', ...reader, game
  })).filter(({table}) => tables.has(table))
  // Trang chủ hỏi liên tục và mỗi câu SQL là một lần gọi mạng khi dùng Turso, nên gộp mọi trò và RP mùa vào một câu.
  // ?1 là giờ hiện tại, ?2 là mốc còn online, ?3 là đầu mùa hiện tại, ?4 là cuối mùa hiện tại.
  const rankedIn = RANKED_GAMES.map(g => `'${g}'`).join(',')
  const { rpExpr } = plays
  const head = [
    `SELECT 'online' AS game,NULL AS code,NULL AS state,count(*) AS updated FROM people WHERE seen>?2`,
    `SELECT 'place',place,NULL,count(*) FROM people WHERE seen>?2 GROUP BY place`,
    `SELECT 'rp',player,NULL,max(0,sum(${rpExpr})) FROM plays WHERE online AND src IN (${rankedIn}) AND finished>=?3 AND finished<?4 GROUP BY player`
  ]
  const part = ({ game, fresh, table, field, time }) =>
    `SELECT * FROM (SELECT '${game}',code,${field} AS state,${time} AS updated FROM ${table} WHERE ${time}>?1-${Math.max(...fresh)} ORDER BY updated DESC LIMIT 100)`
  const liveFor = selected => db.prepare([...head, ...selected.map(part)].join(' UNION ALL '))
  // Turso từ chối câu gộp quá nhiều SELECT ("too many terms in compound SELECT"), nên luôn hỏi theo từng cụm.
  const CHUNK = 20
  const chunks = list => Array.from({ length: Math.ceil(list.length / CHUNK) || 1 }, (_, i) => list.slice(i * CHUNK, (i + 1) * CHUNK))
  const prepared = new Map()
  const broken = new Set()
  // Chỉ cụm đầu mang theo phần người online và RP.
  function query(list, first) {
    const key = first + ':' + list.map(r => r.game)
    if (!prepared.has(key)) prepared.set(key, db.prepare([...(first ? head : []), ...list.map(part)].join(' UNION ALL ')))
    return prepared.get(key)
  }
  // Một bảng phòng hỏng (thiếu cột, dữ liệu lạ) không được làm sập cả sảnh: cụm lỗi thì thử từng trò rồi bỏ trò hỏng.
  function ask(match, ...args) {
    const selected = lists.filter(r => !broken.has(r.game) && (!match || r.game === match.game))
    return chunks(selected).flatMap((list, i) => {
      const params = i ? args.slice(0, 1) : args // Cụm sau chỉ có ?1.
      try { return query(list, !i).all(...params) } catch (error) {
        if (error.offline) throw error
        const good = list.filter(one => {
          try { query([one], true).all(...args); return true } catch (bad) {
            if (bad.offline) throw bad
            broken.add(one.game)
            console.error('Sảnh bỏ qua trò ' + one.game + ': ' + bad.message)
            return false
          }
        })
        if (good.length === list.length) throw error
        return good.length || !i ? query(good, !i).all(...params) : []
      }
    })
  }
  // Tìm phòng theo mã cũng phải chia cụm.
  const where = [...lists.map(({ game, table, time }) => `SELECT '${game}' AS game FROM ${table} WHERE code=?1 AND ${time}>?2-${HOUR}`),
    ...(tables.has('parties') ? [`SELECT 'party' AS game FROM parties WHERE code=?1 AND updated>?2-${6 * HOUR}`] : [])]
  const places = chunks(where).map(part => db.prepare(part.join(' UNION ALL ')))
  const place = { all: (...args) => places.flatMap(q => q.all(...args)) }
  const known = `(SELECT CASE WHEN sender=?1 THEN target ELSE sender END FROM friends WHERE sender=?1 OR target=?1)`
  const met = db.prepare(`SELECT p.*,count(DISTINCT a.src||a.game) AS games FROM plays a JOIN plays b ON a.src=b.src AND a.game=b.game AND b.player<>a.player
    JOIN people p ON p.player=b.player WHERE a.player=?1 AND a.online AND b.online AND b.player NOT IN ${known}
    GROUP BY p.player ORDER BY games DESC,p.seen DESC LIMIT ${SUGGESTED}`)
  const favorite = db.prepare("SELECT src FROM plays WHERE player=? AND src<>'daily' GROUP BY src ORDER BY count(*) DESC,max(finished) DESC LIMIT 1")
  const alike = db.prepare(`SELECT p.* FROM people p WHERE p.player<>?1 AND p.seen>?3 AND p.player NOT IN ${known}
    AND p.player IN (SELECT player FROM plays WHERE src=?2 AND finished>?3) ORDER BY p.seen DESC LIMIT ${SUGGESTED * 2}`)
  const recent = db.prepare(`SELECT p.* FROM people p WHERE p.player<>?1 AND p.seen>?2 AND p.player NOT IN ${known} ORDER BY p.seen DESC LIMIT ${SUGGESTED * 2}`)
  const everyone = db.prepare('SELECT * FROM people WHERE player<>? ORDER BY seen DESC LIMIT 3000')
  const links = db.prepare('SELECT CASE WHEN sender=?1 THEN target ELSE sender END AS player,ok,sender=?1 AS sent FROM friends WHERE sender=?1 OR target=?1')

  function rooms(id, now, match) {
    const s = seasonOf(now)
    const rows = ask(match, now, now - ONLINE, s.start, s.end), online = rows.find(r => r.game === 'online').updated
    const rpMap = new Map(rows.filter(r => r.game === 'rp').map(r => [r.code, Number(r.updated) || 0]))
    const myRp = rpMap.get(id) || 0
    const places = Object.fromEntries(rows.filter(r => r.game === 'place' && GAMES[r.code]).map(r => [r.code, Number(r.updated)]))
    const found = rows.filter(r => !['online', 'place', 'rp'].includes(r.game)).flatMap(({ game, code, state, updated }) => {
      const { fresh, read } = readers[game]
      let room
      try { room = read(JSON.parse(state)) } catch (error) { console.error('Sảnh bỏ qua phòng ' + game + ' ' + code + ': ' + error.message); return [] }
      if (['auction','park','climb','pirates','moto','hotel','ink'].includes(game) && match?.game===game && match.mode!=null && room?.mode!==match.mode) return []
      if (!room || updated <= now - fresh[Number(room.playing)] || (!room.playing && room.count >= room.capacity)) return []
      const { host, count, capacity, playing, people } = room, mine = people.some(p => p?.id === id && !p.left)
      const locked = Boolean(room.locked) && !mine
      const hostId = room.hostId || people.find(p => p?.id && !p.left && !p.bot)?.id, hostRp = hostId ? (rpMap.get(hostId) || 0) : 0
      const rpDiff = Math.abs(hostRp - myRp)
      // Phòng riêng chỉ cho biết là có, không lộ mã và tên người chơi.
      return [{ game, count, capacity, playing, locked, mine, updated, rpDiff, ...(!locked && { code, host, hostTier: rankOf(hostRp),
        watch: playing && !mine && WATCHABLE.includes(game), viewers: (room.watchers || []).filter(w => now - w.seen < WATCHING).length }) }]
    })
    if(match){
      const best=found.filter(r=>r.game===match.game && (!match.size || match.size===r.capacity) && !r.locked && !r.mine && !r.playing && (!match.strict || r.rpDiff<=60))
        .sort((a,b)=>a.rpDiff-b.rpDiff || a.updated-b.updated)[0]
      return {code:best?.code, rp:myRp, gap:best?.rpDiff}
    }
    const visible=found.sort((a, b) => a.locked - b.locked || b.mine - a.mine || (!a.playing && !b.playing ? a.rpDiff - b.rpDiff : 0) || b.updated - a.updated)
      .map(({ updated, rpDiff, ...room }) => room)
    return { online, places, waiting: visible.filter(r => !r.playing).slice(0, SHOWN), playing: visible.filter(r => r.playing).slice(0, SHOWN) }
  }

  const card = (row, now, more) => ({ code: row.code, name: row.name, guest: !row.player.startsWith('user:'), online: now - row.seen < ONLINE, ...more })
  function suggest(id, now) {
    const people = new Map(), game = favorite.get(id)?.src
    const add = (rows, reason) => { for (const row of rows) if (people.size < SUGGESTED && !people.has(row.player)) people.set(row.player, card(row, now, { reason: reason(row) })) }
    add(met.all(id), row => `Đã chơi cùng ${row.games} ván`)
    if (game) add(alike.all(id, game, now - 30 * DAY), () => 'Cũng hay chơi ' + GAMES[game].name)
    add(recent.all(id, now - DAY), row => now - row.seen < ONLINE ? 'Đang online' : 'Mới ghé Chơi Vui')
    return [...people.values()]
  }
  function search(id, text, now) {
    const status = new Map(links.all(id).map(l => [l.player, l.ok ? 'friend' : l.sent ? 'sent' : 'asked']))
    const find = fold(text), rank = row => { const name = fold(row.name); return name === find ? 0 : name.startsWith(find) ? 1 : 2 }
    return everyone.all(id).filter(row => row.code === text || fold(row.name).includes(find))
      .sort((a, b) => rank(a) - rank(b)).slice(0, SEARCHED)
      .map(row => card(row, now, { status: status.get(row.player) || null }))
  }

  return (action, body, member, send, guest) => {
    const me = who(body, member, guest), now = clock()
    if (me.error) return send({ error: me.error }, me.status)
    if (action === 'match' && Object.hasOwn(readers,body.game)) return send(rooms(me.id,now,{game:body.game,mode:body.mode,strict:body.strict===true,size:(body.game==='badminton'&&[2,4].includes(body.size)||body.game==='pets'&&[2,10].includes(body.size))?body.size:null}))
    if (action === 'rooms') return send(rooms(me.id, now))
    if (action === 'suggest') return send({ people: suggest(me.id, now) })
    if (action === 'search') {
      const text = typeof body.text === 'string' ? body.text.trim().replace(/^@/, '') : ''
      if (text.length < 2 || text.length > 20) return send({ error: 'Hãy nhập từ 2 đến 20 ký tự.' }, 400)
      return send({ people: search(me.id, text, now) })
    }
    if (action === 'code') {
      const code = typeof body.code === 'string' ? body.code.trim().toUpperCase() : ''
      const matches = /^(?:[0-9A-Z]{6}|\d{8})$/.test(code) ? place.all(code, now).filter(r=>!body.game || r.game===body.game) : []
      if (matches.length > 1) return send({ error: 'Mã trùng giữa nhiều trò. Hãy vào từ trang của trò hoặc dùng liên kết mời.' }, 409)
      const game = matches[0]?.game
      return game ? send({ game, code }) : send({ error: 'Không tìm thấy phòng. Kiểm tra lại mã.' }, 404)
    }
    return send({ error: 'Yêu cầu không hợp lệ.' }, 400)
  }
}
