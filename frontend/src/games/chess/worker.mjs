import { chooseMove } from './ai.mjs'

self.onmessage = ({ data }) => self.postMessage(chooseMove(data.pos, data.options))
