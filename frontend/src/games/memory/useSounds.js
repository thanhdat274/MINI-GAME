import useGameSounds from '../../useGameSounds'
import flip from './audio/flip.mp3'
import match from './audio/match.mp3'
import miss from './audio/miss.mp3'
import win from './audio/win.mp3'

const key = 'memory:sound'
const files = { flip, match, miss, win }
export default function useSounds(game='memory') { return useGameSounds(game+':sound', files, key) }
