import { computerMove, turningPoint } from './rules.mjs'
self.onmessage = ({ data: { game, level, seed, history } }) =>
  self.postMessage(history ? turningPoint(history) : computerMove(game, level, seed))
