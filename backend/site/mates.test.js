const test = require('node:test')
const assert = require('node:assert/strict')
const { Worker, isMainThread, parentPort, workerData } = require('node:worker_threads')
const { createGame, current, legalMoves, play, result } = require('../../frontend/src/games/chess/rules.mjs')
const mates = require('./daily-mates.json')
const PARTS = 4

const mating = g => legalMoves(current(g)).some(m => result(play(g, m))?.reason === 'mate')
function wrong([fen, from, to]) {
  const game = createGame(fen)
  const keys = legalMoves(current(game)).filter(m => {
    const after = play(game, m), replies = legalMoves(current(after))
    return !result(after) && replies.length && replies.every(x => mating(play(after, x)))
  })
  return [...new Set(keys.map(m => m.from + '-' + m.to))].join() !== from + '-' + to
}

if (!isMainThread) parentPort.postMessage(mates.filter((_, i) => i % PARTS === workerData).filter(wrong))
else test('366 thế cờ đều có đúng một nước đầu dẫn tới chiếu hết sau 2 nước', async () => {
  assert.equal(mates.length, 366)
  const parts = await Promise.all(Array.from({ length: PARTS }, (_, workerData) => new Promise((resolve, reject) =>
    new Worker(__filename, { workerData }).on('message', resolve).on('error', reject))))
  assert.deepEqual(parts.flat(), [])
})
