import React from 'react'
import { RANKS, SUITS, isRed, nameOf, rankOf, suitOf } from './rules.mjs'

export default function Card({ card, small }) {
  const rank = RANKS[rankOf(card)], suit = SUITS[suitOf(card)] + '\uFE0E'
  return <span className={'tl-card' + (isRed(card) ? ' tl-red' : '') + (small ? ' tl-small' : '')} role="img" aria-label={nameOf(card)}>
    <b>{rank}<i>{suit}</i></b><em>{suit}</em>
  </span>
}
