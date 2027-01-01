import React from 'react'
import { read, save } from '../../storage'
import { BALL_COLORS, isNine, isStripe, lowestBall } from './rules.mjs'
import { isCarom } from './carom.mjs'

// Bàn 3D là mặc định; máy không có WebGL 2 hoặc người chơi chọn 2D thì dùng bàn cũ.
let fits
const webgl = () => fits ??= Boolean(document.createElement('canvas').getContext('webgl2'))
export const tableView = () => read('bida-view') === '2d' || !webgl() ? '2d' : '3d'
export const saveView = view => save('bida-view', view)
export const VIEW_OPTIONS = [['3d', 'Bàn 3D', 'Nhìn từ sau cây cơ'], ['2d', 'Bàn 2D', 'Nhìn từ trên, nhẹ máy']]

// Dãy bi trên bảng tỉ số: bi đã vào lỗ thì mờ đi.
export default function Strip({ game }) {
  if (isCarom(game)) return null
  const left = game.balls.filter(b => b.id && !b.pocketed).map(b => b.id), next = isNine(game) ? lowestBall(game.balls) : null
  return <div className="bida-strip" role="img" aria-label={`Trên bàn còn ${left.length} bi`}>
    {game.balls.filter(b => b.id).map(b => b.id).sort((a, b) => a - b).map(id => <i key={id} className={isStripe(id) ? 'stripe' : ''} data-gone={!left.includes(id) || undefined} data-next={id === next || undefined}
      style={{ '--ball-c': BALL_COLORS[id] }}><b>{id}</b></i>)}
  </div>
}
