const { randomInt } = require('node:crypto')
const { OPTIONS, SEATS, play, start, tick, winners } = require('../../../frontend/src/games/baucua/online.mjs')
const table = require('../../site/table')

// Xúc xắc lắc ở máy chủ sau khi hết giờ đặt, trình duyệt không đoán trước được.
const rng = () => randomInt(2 ** 40) / 2 ** 40

module.exports = db => table(db, {
  id: 'baucua', seats: SEATS, options: OPTIONS, winners,
  play: (g, i, d) => d.round === g.round && play(g, i, d),
  begin: (r, bots, now) => start(r.ids.length, r, bots, now, rng),
  tick: (g, now) => tick(g, now, rng),
  view: g => g
})
