import {computerMove} from './rules.mjs'
self.onmessage=({data:{game,level}})=>self.postMessage(computerMove(game,level))
