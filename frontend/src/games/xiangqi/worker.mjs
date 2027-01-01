import { chooseMove } from './ai.mjs'
import { chooseDark } from './dark.mjs'
import { inspect } from './review.mjs'

self.onmessage = ({ data }) => self.postMessage(data.ply === undefined ? (data.game.deal ? chooseDark : chooseMove)(data.game, data.options)
  : { ply: data.ply, ...inspect(data) })
