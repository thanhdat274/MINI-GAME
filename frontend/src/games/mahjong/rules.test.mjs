import test from 'node:test'
import assert from 'node:assert/strict'
import {
  LAYOUTS,
  TILE_FACES,
  freshGame,
  isFree,
  findValidPairs,
  selectTile,
  undoMove,
  takeHint,
  shuffleRemaining,
} from './rules.mjs'

function mulberry32(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = Math.imul(a ^ (a >>> 15), 1 | a)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

test('layouts and tile faces meet specification', () => {
  assert.ok(TILE_FACES.length >= 18, 'must have at least 18 distinct tile faces')
  const byId = Object.fromEntries(LAYOUTS.map(l => [l.id, l]))

  assert.equal(byId.kim_tu_thap.count, 48)
  assert.equal(byId.kim_tu_thap.layers, 3)

  assert.equal(byId.hoa_sen.count, 60)
  assert.equal(byId.hoa_sen.layers, 3)

  assert.equal(byId.rong_bay.count, 72)
  assert.equal(byId.rong_bay.layers, 4)
})

test('3D overlap blocking on z + 1 (including half-offset)', () => {
  const base = { id: 1, x: 2, y: 2, z: 0, faceId: 'binh1', removed: false }
  const halfCover = { id: 2, x: 3, y: 3, z: 1, faceId: 'binh2', removed: false }
  const noCover = { id: 3, x: 4, y: 2, z: 1, faceId: 'binh5', removed: false }

  assert.equal(isFree([base, halfCover], base), false)
  assert.equal(isFree([base, halfCover], halfCover), true)
  assert.equal(isFree([base, noCover], base), true)

  // Removing the covering tile frees the base tile
  assert.equal(isFree([base, { ...halfCover, removed: true }], base), true)
})

test('left and right side blocking on same layer z', () => {
  const mid = { id: 1, x: 4, y: 4, z: 0, faceId: 'van1', removed: false }
  const left = { id: 2, x: 2, y: 4, z: 0, faceId: 'van3', removed: false }
  const right = { id: 3, x: 6, y: 4, z: 0, faceId: 'van5', removed: false }
  const rightHalfOffset = { id: 4, x: 6, y: 5, z: 0, faceId: 'van9', removed: false }
  const rightCornerOnly = { id: 5, x: 6, y: 6, z: 0, faceId: 'dong', removed: false }

  // Only left blocked -> free
  assert.equal(isFree([mid, left], mid), true)
  // Only right blocked -> free
  assert.equal(isFree([mid, right], mid), true)
  // Both left and right blocked -> locked
  assert.equal(isFree([mid, left, right], mid), false)
  // Half-offset vertical overlap on right still blocks
  assert.equal(isFree([mid, left, rightHalfOffset], mid), false)
  // Corner touch (dy === 2) does NOT block
  assert.equal(isFree([mid, left, rightCornerOnly], mid), true)
})

test('guaranteed solvable initial deals across all 3 layouts', () => {
  for (const layout of LAYOUTS) {
    for (let seed = 1; seed <= 5; seed++) {
      const game = freshGame(layout.id, mulberry32(seed * 101))
      assert.equal(game.tiles.length, layout.count)
      assert.ok(findValidPairs(game.tiles).length > 0, `${layout.id} seed ${seed} must have valid pairs`)

      // Verify every face appears an even number of times
      const counts = new Map()
      for (const t of game.tiles) counts.set(t.faceId, (counts.get(t.faceId) || 0) + 1)
      for (const [face, c] of counts.entries()) {
        assert.equal(c % 2, 0, `face ${face} count must be even`)
      }
    }
  }
})

test('pair removal, mismatch, locked tile, undo, hint, and shuffle', () => {
  let state = freshGame('kim_tu_thap', mulberry32(7))

  // Find a locked tile and confirm clicking it does not select
  const locked = state.tiles.find(t => !isFree(state.tiles, t))
  assert.ok(locked, 'kim_tu_thap should have locked tiles initially')
  const afterLocked = selectTile(state, locked.id)
  assert.equal(afterLocked.event, 'locked')
  assert.equal(afterLocked.selectedId, null)

  // Hint finds a valid free pair
  state = takeHint(state)
  assert.equal(state.event, 'hint')
  assert.equal(state.hintsUsed, 1)
  assert.equal(state.hintPair.length, 2)
  const [h1, h2] = state.hintPair

  // Select first tile of hinted pair
  state = selectTile(state, h1)
  assert.equal(state.selectedId, h1)
  assert.equal(state.event, 'select')
  assert.equal(state.status, 'playing')

  // Deselect by clicking same tile
  state = selectTile(state, h1)
  assert.equal(state.selectedId, null)
  assert.equal(state.event, 'deselect')

  // Select and match pair
  state = selectTile(state, h1)
  state = selectTile(state, h2)
  assert.equal(state.event, 'match')
  assert.equal(state.moves, 1)
  assert.equal(state.tiles.filter(t => !t.removed).length, 46)
  assert.equal(state.history.length, 1)

  // Undo restores both tiles
  state = undoMove(state)
  assert.equal(state.event, 'undo')
  assert.equal(state.tiles.filter(t => !t.removed).length, 48)
  assert.equal(state.history.length, 0)

  // Shuffle keeps active tile count and produces valid pairs
  state = selectTile(state, h1)
  state = selectTile(state, h2)
  state = shuffleRemaining(state, mulberry32(99))
  assert.equal(state.event, 'shuffle')
  assert.equal(state.shuffles, 1)
  assert.equal(state.tiles.filter(t => !t.removed).length, 46)
  assert.ok(findValidPairs(state.tiles).length > 0)
})

test('win detection when last pair is removed', () => {
  const miniState = {
    layoutId: 'kim_tu_thap',
    layout: LAYOUTS[0],
    tiles: [
      { id: 0, x: 0, y: 0, z: 0, faceId: 'trung', removed: false },
      { id: 1, x: 2, y: 0, z: 0, faceId: 'trung', removed: false },
    ],
    selectedId: null,
    hintPair: null,
    history: [],
    status: 'playing',
    moves: 0,
    shuffles: 0,
    hintsUsed: 0,
    event: null,
    turn: 0,
  }

  let s = selectTile(miniState, 0)
  s = selectTile(s, 1)
  assert.equal(s.status, 'won')
  assert.equal(s.event, 'won')
  assert.equal(s.tiles.every(t => t.removed), true)
})
