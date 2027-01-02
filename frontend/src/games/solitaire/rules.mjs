export const SUITS = ['S', 'H', 'C', 'D']
export const SUIT_SYMBOL = { S: '♠', H: '♥', C: '♣', D: '♦' }
export const RANK_LABEL = { 1: 'A', 11: 'J', 12: 'Q', 13: 'K' }

export const isRed = suit => suit === 'H' || suit === 'D'
export const rankText = rank => RANK_LABEL[rank] || String(rank)

export function createDeck() {
  const deck = []
  for (const suit of SUITS) {
    for (let rank = 1; rank <= 13; rank++) {
      deck.push({ id: `${suit}${rank}`, suit, rank, faceUp: false })
    }
  }
  return deck
}

export function shuffle(list, rng = Math.random) {
  const arr = list.map(c => ({ ...c }))
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[arr[i], arr[j]] = [arr[j], arr[i]]
  }
  return arr
}

export function dealGame(drawCount = 1, rng = Math.random) {
  const deck = shuffle(createDeck(), rng)
  const tableau = Array.from({ length: 7 }, () => [])
  let idx = 0
  for (let col = 0; col < 7; col++) {
    for (let row = 0; row <= col; row++) {
      tableau[col].push({ ...deck[idx++], faceUp: row === col })
    }
  }
  const stock = deck.slice(idx).map(c => ({ ...c, faceUp: false }))
  return {
    stock,
    waste: [],
    foundations: [[], [], [], []],
    tableau,
    drawCount: drawCount === 3 ? 3 : 1,
    moves: 0,
    score: 0,
    won: false,
  }
}

export function cloneState(state) {
  return {
    ...state,
    stock: state.stock.map(c => ({ ...c })),
    waste: state.waste.map(c => ({ ...c })),
    foundations: state.foundations.map(f => f.map(c => ({ ...c }))),
    tableau: state.tableau.map(col => col.map(c => ({ ...c }))),
  }
}

export function isWon(state) {
  return state.foundations.every(f => f.length === 13)
}

export function canPlaceOnFoundation(card, foundation) {
  if (!card) return false
  if (foundation.length === 0) return card.rank === 1
  const top = foundation[foundation.length - 1]
  return top.suit === card.suit && card.rank === top.rank + 1
}

export function canPlaceOnTableau(card, column) {
  if (!card) return false
  if (column.length === 0) return card.rank === 13
  const top = column[column.length - 1]
  return top.faceUp && isRed(top.suit) !== isRed(card.suit) && card.rank === top.rank - 1
}

export function drawFromStock(state) {
  if (state.won) return null
  const next = cloneState(state)
  if (next.stock.length > 0) {
    const count = Math.min(next.drawCount, next.stock.length)
    for (let i = 0; i < count; i++) {
      const card = next.stock.pop()
      card.faceUp = true
      next.waste.push(card)
    }
    next.moves += 1
    return next
  }
  if (next.waste.length > 0) {
    next.stock = next.waste.reverse().map(c => ({ ...c, faceUp: false }))
    next.waste = []
    next.moves += 1
    next.score = Math.max(0, next.score - (next.drawCount === 1 ? 20 : 0))
    return next
  }
  return null
}

function flipTopIfNeeded(col) {
  if (col.length > 0 && !col[col.length - 1].faceUp) {
    col[col.length - 1].faceUp = true
    return true
  }
  return false
}

export function moveWasteToFoundation(state, fIndex) {
  if (state.waste.length === 0) return null
  const card = state.waste[state.waste.length - 1]
  if (!canPlaceOnFoundation(card, state.foundations[fIndex])) return null
  const next = cloneState(state)
  next.foundations[fIndex].push(next.waste.pop())
  next.moves += 1
  next.score += 10
  next.won = isWon(next)
  return next
}

export function moveWasteToTableau(state, tIndex) {
  if (state.waste.length === 0) return null
  const card = state.waste[state.waste.length - 1]
  if (!canPlaceOnTableau(card, state.tableau[tIndex])) return null
  const next = cloneState(state)
  next.tableau[tIndex].push(next.waste.pop())
  next.moves += 1
  next.score += 5
  return next
}

export function moveTableauToFoundation(state, tIndex, fIndex) {
  const col = state.tableau[tIndex]
  if (!col || col.length === 0) return null
  const card = col[col.length - 1]
  if (!card.faceUp || !canPlaceOnFoundation(card, state.foundations[fIndex])) return null
  const next = cloneState(state)
  next.foundations[fIndex].push(next.tableau[tIndex].pop())
  const flipped = flipTopIfNeeded(next.tableau[tIndex])
  next.moves += 1
  next.score += 10 + (flipped ? 5 : 0)
  next.won = isWon(next)
  return next
}

export function moveTableauToTableau(state, fromCol, cardIndex, toCol) {
  if (fromCol === toCol) return null
  const source = state.tableau[fromCol]
  if (!source || cardIndex < 0 || cardIndex >= source.length) return null
  const moving = source[cardIndex]
  if (!moving.faceUp) return null
  if (!canPlaceOnTableau(moving, state.tableau[toCol])) return null
  const next = cloneState(state)
  const chunk = next.tableau[fromCol].splice(cardIndex)
  next.tableau[toCol].push(...chunk)
  const flipped = flipTopIfNeeded(next.tableau[fromCol])
  next.moves += 1
  next.score += flipped ? 5 : 0
  return next
}

export function moveFoundationToTableau(state, fIndex, tIndex) {
  const pile = state.foundations[fIndex]
  if (!pile || pile.length === 0) return null
  const card = pile[pile.length - 1]
  if (!canPlaceOnTableau(card, state.tableau[tIndex])) return null
  const next = cloneState(state)
  next.tableau[tIndex].push(next.foundations[fIndex].pop())
  next.moves += 1
  next.score = Math.max(0, next.score - 15)
  return next
}

export function autoMoveToFoundation(state, source) {
  if (source.type === 'waste') {
    for (let f = 0; f < 4; f++) {
      const next = moveWasteToFoundation(state, f)
      if (next) return next
    }
    return null
  }
  if (source.type === 'tableau') {
    const col = state.tableau[source.col]
    if (!col || source.index !== col.length - 1) return null
    for (let f = 0; f < 4; f++) {
      const next = moveTableauToFoundation(state, source.col, f)
      if (next) return next
    }
  }
  return null
}

export function canAutoComplete(state) {
  if (state.won) return false
  if (state.stock.length > 0 || state.waste.length > 0) return false
  return state.tableau.every(col => col.every(c => c.faceUp))
}

export function stepAutoComplete(state) {
  let best = null
  for (let col = 0; col < 7; col++) {
    const pile = state.tableau[col]
    if (pile.length === 0) continue
    const card = pile[pile.length - 1]
    for (let f = 0; f < 4; f++) {
      if (canPlaceOnFoundation(card, state.foundations[f])) {
        if (!best || card.rank < best.rank) best = { col, f, rank: card.rank }
        break
      }
    }
  }
  if (!best) return null
  return moveTableauToFoundation(state, best.col, best.f)
}

export function findHint(state) {
  if (state.won) return null
  // 1. Tableau -> Foundation
  for (let col = 0; col < 7; col++) {
    const pile = state.tableau[col]
    if (pile.length === 0) continue
    const card = pile[pile.length - 1]
    for (let f = 0; f < 4; f++) {
      if (canPlaceOnFoundation(card, state.foundations[f])) {
        return {
          from: { type: 'tableau', col, index: pile.length - 1 },
          to: { type: 'foundation', index: f },
          label: `Đưa ${rankText(card.rank)}${SUIT_SYMBOL[card.suit]} lên ô nền`,
        }
      }
    }
  }
  // 2. Waste -> Foundation
  if (state.waste.length > 0) {
    const card = state.waste[state.waste.length - 1]
    for (let f = 0; f < 4; f++) {
      if (canPlaceOnFoundation(card, state.foundations[f])) {
        return {
          from: { type: 'waste' },
          to: { type: 'foundation', index: f },
          label: `Đưa ${rankText(card.rank)}${SUIT_SYMBOL[card.suit]} từ bài rút lên ô nền`,
        }
      }
    }
  }
  // 3. Tableau -> Tableau (ưu tiên mở lá úp hoặc gom cột)
  for (let from = 0; from < 7; from++) {
    const pile = state.tableau[from]
    const firstUp = pile.findIndex(c => c.faceUp)
    if (firstUp === -1) continue
    const card = pile[firstUp]
    for (let to = 0; to < 7; to++) {
      if (from === to) continue
      if (!canPlaceOnTableau(card, state.tableau[to])) continue
      // Tránh đẩy K từ cột không có lá úp sang cột trống vô nghĩa
      if (card.rank === 13 && firstUp === 0 && state.tableau[to].length === 0) continue
      return {
        from: { type: 'tableau', col: from, index: firstUp },
        to: { type: 'tableau', col: to },
        label: `Chuyển ${rankText(card.rank)}${SUIT_SYMBOL[card.suit]} từ cột ${from + 1} sang cột ${to + 1}`,
      }
    }
  }
  // 4. Waste -> Tableau
  if (state.waste.length > 0) {
    const card = state.waste[state.waste.length - 1]
    for (let to = 0; to < 7; to++) {
      if (canPlaceOnTableau(card, state.tableau[to])) {
        return {
          from: { type: 'waste' },
          to: { type: 'tableau', col: to },
          label: `Đặt ${rankText(card.rank)}${SUIT_SYMBOL[card.suit]} xuống cột ${to + 1}`,
        }
      }
    }
  }
  // 5. Draw from stock / recycle
  if (state.stock.length > 0 || state.waste.length > 0) {
    return {
      from: { type: 'stock' },
      to: { type: 'waste' },
      label: state.stock.length > 0 ? 'Rút thêm bài từ chồng rút' : 'Xoay lại chồng bài rút',
    }
  }
  return null
}
