import {computerMove} from './rules.mjs'
self.onmessage=({data:{game,level,seed}})=>self.postMessage(computerMove(game,level,seed))
