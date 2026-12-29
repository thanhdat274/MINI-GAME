// Rules of online rooms, shared by the server and the pages.
import { applyRoll, applyMove, dropPlayer, movePath, DEFAULT_OPTIONS } from './rules.mjs'

export const ROLL_MS = 760
export const STEP_MS = 210
export const LIMITS = [10, 20, 30]
export const EMOTES = ['😂', '😱', '👏', '😭', '🔥', '😎']
export const SEAT_ORDER = [0, 2, 1, 3] // two players sit opposite each other
export const DEFAULT_ROOM = {
  capacity: 4, limit: 20, privateRoom: true, membersOnly: false, options: DEFAULT_OPTIONS
}

const flags = ['strictHome', 'fullRank', 'special']

// Returns only known, valid settings, or null
export function cleanSettings(value) {
  const { capacity, limit, privateRoom, membersOnly, options } = value || {}
  if (![2, 3, 4].includes(capacity) || !LIMITS.includes(limit)) return null
  if (typeof privateRoom !== 'boolean' || typeof membersOnly !== 'boolean' || !options) return null
  const { pawns, botLevel } = options
  if (![2, 4].includes(pawns) || !['easy', 'medium', 'hard'].includes(botLevel)) return null
  if (flags.some(key => typeof options[key] !== 'boolean')) return null
  const { strictHome, fullRank, special } = options
  return { capacity, limit, privateRoom, membersOnly, options: { pawns, strictHome, fullRank, special, botLevel, quick: options.quick === true } }
}

// There is nothing to choose: one move, or several identical pawns waiting in the yard
export const isForced = moves => moves.length === 1 || moves.every(m => m.type === 'deploy')

// Events are { type: 'roll', value }, { type: 'move', move } or { type: 'leave', seat, winner }
export function applyEvent(state, event) {
  if (event.type === 'roll') return applyRoll(state, event.value)
  if (event.type === 'move') return applyMove(state, event.move)
  return dropPlayer(state, event.seat, event.winner)
}

// How long the pages need to show an event. `state` is the game before it.
export function eventMs(state, event) {
  if (event.type === 'roll') return ROLL_MS
  return event.type === 'move' ? movePath(state, event.move).length * STEP_MS : 0
}
