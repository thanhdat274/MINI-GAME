// Chủ phòng đổi cấu hình ở phòng chờ: khách không đổi được, giá trị lạ bị bỏ qua, mọi người cùng thấy luật mới.
const test = require('node:test')
const assert = require('node:assert/strict')
const { DatabaseSync } = require('node:sqlite')

// [trò, thiết lập lúc tạo phòng, luật mới, giá trị sai, cách đọc nếu luật không nằm ngay trong phản hồi]
const games = [
  ['auction', { mode: 3 }, { mode: 5, days: 10 }, { mode: 0, days: 99 }],
  ['badminton', { size: 2 }, { goal: 21, sets: 3, court: 2 }, { goal: 1, sets: 2, court: 9 }],
  ['claw', {}, { theme: 2, rounds: 8 }, { theme: 7, rounds: 100 }],
  ['park', { mode: 3 }, { mode: 4 }, { mode: 0 }],
  ['penguin', {}, { arena: 'donut' }, { arena: 'x' }],
  ['pets', { size: 2 }, { size: 10 }, { size: 3 }],
  ['timber', { mode: 0 }, { mode: 4, seconds: 30 }, { mode: 1, seconds: 1 }],
  ['color', {}, { style: 'race', level: 'auto' }, { style: 'x', level: '__proto__' }],
  ['ocean', {}, { map: 4 }, { map: 5 }],
  ['race', {}, { track: 1 }, { track: -1 }],
  ['kitchen', {}, { shop: 1, shift: 1 }, { shop: 99, shift: 'a' }],
  ['fishing', {}, { water: 1 }, { water: 99 }],
  ['zombie', {}, { map: 1, level: 1, endless: true }, { map: 99, level: 99, endless: 'x' }, r => r.rule]
]
for (const [id, first, next, bad, rules = r => r] of games) test('đổi cấu hình phòng: ' + id, () => {
  const db = new DatabaseSync(':memory:')
  const api = require('../games/' + id + '/' + id)(db)
  let code
  const call = (op, who, data = {}) => {
    let out
    api(op, { code, name: 'P' + who, ...data }, 'khach-' + who, (r, status = 200) => { out = { status, r: JSON.parse(JSON.stringify(r)) } })
    return out
  }
  const now = who => { const r = rules(call('sync', who).r); return Object.fromEntries(Object.keys(next).map(k => [k, r[k]])) }
  code = call('create', 0, first).r.code
  assert.equal(call('join', 1).status, 200)
  const before = now(0)
  assert.notDeepEqual(before, next)
  call('configure', 1, next)
  assert.deepEqual(now(0), before, 'khách không được đổi')
  call('configure', 0, bad)
  assert.deepEqual(now(0), before, 'giá trị sai bị bỏ qua')
  assert.equal(call('configure', 0, next).status, 200)
  assert.deepEqual(now(1), next, 'khách thấy luật mới')
  assert.equal(call('start', 0).status, 200)
  call('configure', 0, before)
  assert.notDeepEqual(now(0), before, 'đang chơi thì không đổi được')
  db.close()
})
