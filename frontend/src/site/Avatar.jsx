import React from 'react'
import { COLORS, FACES, INKS, SIZE, parseAvatar, runsOf } from './avatars.mjs'

const HEX = Object.fromEntries(INKS)

export const Pixels = React.memo(({ value }) => <svg className="pf-pixels" viewBox={`0 0 ${SIZE} ${SIZE}`} shapeRendering="crispEdges" aria-hidden="true">
  {runsOf(value).map(run => <rect key={run.end} x={run.x} y={run.y} width={run.w} height="1" fill={HEX[run.ink]}/>)}
</svg>)

export function Avatar({ value, code, small }) {
  const { face, color, frame, pixels } = parseAvatar(value, code)
  return <span className={'pf-face' + (small ? ' small' : '') + (pixels ? ' drawn' : '') + (frame ? ' pf-frame-' + frame : '')}
    style={pixels ? undefined : { background: COLORS[color] }} aria-hidden="true">{pixels ? <Pixels value={pixels}/> : FACES[face]}</span>
}
