import { chooseMove } from './ai.mjs'
import { chooseDark } from './dark.mjs'

self.onmessage = ({ data }) => self.postMessage((data.game.deal ? chooseDark : chooseMove)(data.game, data.options))
