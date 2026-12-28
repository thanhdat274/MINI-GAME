import React from 'react'
import { P, N, B, R, Q, K } from './rules.mjs'

export const PIECE_NAMES = { [P]: 'tốt', [N]: 'mã', [B]: 'tượng', [R]: 'xe', [Q]: 'hậu', [K]: 'vua' }
export const pieceName = piece => PIECE_NAMES[Math.abs(piece)] + (piece > 0 ? ' trắng' : ' đen')

const Foot = () => <path d="M10.5 40v-3.500q0-3 3-3h18q3 0 3 3V40z"/>
const SHAPES = {
  [P]: <><path d="M15 33.500q5-5 5-12h5q0 7 5 12z"/><path d="M16.5 21.500h12"/><circle cx="22.5" cy="14.5" r="6.5"/><Foot/></>,
  [R]: <><path d="M15.5 33.5 17 20h11l1.5 13.500z"/><path d="M12.5 8.500h5.500v3.500h2.500V8.500h4v3.500H27V8.500h5.500V17L29 20.500H16L12.5 17z"/><Foot/></>,
  [N]: <>
    <path d="M14.5 33.500c0-7 6-8.5 7-13.5-3 3-6 2.5-8 5.5-1.5 1.5-5-.5-5-3.5 2-4 4-6 5.5-9.500L15 6.500l4 3.500c10-.5 14.5 8 12.5 23.500z"/>
    <circle className="chess-detail" cx="18" cy="15" r="1"/><path className="chess-detail" d="M24.5 13.500q4 4.5 3.5 13"/><Foot/>
  </>,
  [B]: <><path d="M16 33.5 19 26h7l3 7.500z"/><path d="M22.5 9.500c6 5 8 11 5 16.500h-10c-3-5.5-1-11.5 5-16.500z"/><circle cx="22.5" cy="7.5" r="2.5"/><path className="chess-detail" d="M22.5 15v7M19 18.500h7"/><Foot/></>,
  [Q]: <><path d="M14.5 33.5 9.5 14.500l7 8L18 10l4.5 11L27 10l1.5 12.5 7-8-5 19z"/><circle cx="9" cy="12.5" r="2.3"/><circle cx="18" cy="8" r="2.3"/><circle cx="27" cy="8" r="2.3"/><circle cx="36" cy="12.5" r="2.3"/><path className="chess-detail" d="M16.5 29.500h12"/><Foot/></>,
  [K]: <><path d="M20.7 4h3.600v3h3v3.600h-3V16h-3.600v-5.400h-3V7h3z"/><path d="M14.5 33.500C8.5 27 8 18 15 17c4-.5 6.5 2 7.5 5 1-3 3.5-5.5 7.5-5 7 1 6.5 10 .5 16.500z"/><path className="chess-detail" d="M22.5 22v7M16.5 29.500h12"/><Foot/></>
}

export default function Piece({ piece }) {
  return <svg className={'chess-piece ' + (piece > 0 ? 'white' : 'black')} viewBox="0 0 45 45" aria-hidden="true">
    {SHAPES[Math.abs(piece)]}
  </svg>
}
