import { chooseMove } from './ai.mjs'
import { inspect } from './review.mjs'

self.onmessage = ({ data }) => self.postMessage(data.played === undefined ? chooseMove(data.pos, data.options) : { ply: data.ply, ...inspect(data) })
