import React from 'react'

const ink = '#201d35'
export const PLAYERS = ['#ff5b63', '#3d8bff']
const tints = ['#ffb1a8', '#a9ccff']

// Mỗi hình vẽ trong một ô 1×1. Hướng nhìn: u, d, l, r.
export function Worker({ who = 0, dir = 'd' }) {
  const [x, y] = { u: [0, -.1], d: [0, .03], l: [-.1, 0], r: [.1, 0] }[dir]
  return <g stroke={ink} strokeWidth=".045" strokeLinejoin="round" strokeLinecap="round">
    <ellipse cx=".5" cy=".9" rx=".26" ry=".06" fill={ink} opacity=".3" stroke="none"/>
    <path d="M.27 .86V.66q0-.14 .23-.14t.23 .14v.2z" fill={PLAYERS[who]}/>
    <circle cx=".5" cy=".4" r=".24" fill="#ffd9b0"/>
    {dir !== 'u' && <><path d={`M${.41 + x} ${.44 + y}v.03M${.59 + x} ${.44 + y}v.03`} strokeWidth=".07"/></>}
    <path d="M.24 .35a.26 .25 0 0 1 .52 0z" fill={PLAYERS[who]}/>
    {dir !== 'u' && <path d={`M${.32 + x * 1.6} .35h.36`} strokeWidth=".08"/>}
  </g>
}

// `owner` là null khi ai cũng đẩy được.
export function Box({ owner = null, done = false }) {
  return <g stroke={ink} strokeWidth=".045" strokeLinejoin="round">
    <rect x=".1" y=".1" width=".8" height=".8" rx=".08" fill={owner === null ? '#e0a458' : PLAYERS[owner]}/>
    <rect x=".22" y=".22" width=".56" height=".56" rx=".03" fill={owner === null ? '#f4c785' : tints[owner]}/>
    {owner === null ? <path d="M.22 .22l.56 .56M.78 .22l-.56 .56" stroke="#a86b2d" strokeWidth=".07"/>
      : <text x=".5" y=".655" textAnchor="middle" fontSize=".44" fontWeight="900" fill={ink} stroke="none">{owner + 1}</text>}
    {done && <><circle cx=".78" cy=".22" r=".19" fill="#37c98b"/><path d="M.69 .22l.07 .07 .12-.13" fill="none" stroke="#fff" strokeWidth=".06"/></>}
  </g>
}

export function Goal() {
  return <g><rect x=".14" y=".14" width=".72" height=".72" rx=".1" fill="#37c98b" opacity=".28"/>
    <rect x=".14" y=".14" width=".72" height=".72" rx=".1" fill="none" stroke="#1f9d69" strokeWidth=".06" strokeDasharray=".14 .1"/>
    <circle cx=".5" cy=".5" r=".1" fill="#1f9d69"/></g>
}

export function Wall() {
  return <g><rect width="1.01" height="1.01" fill="#6d63a8"/><path d="M0 .5h1M.5 0v.5M.25 .5v.5M.75 .5v.5" stroke="#4d4485" strokeWidth=".05"/>
    <rect width="1.01" height=".09" fill="#9389cf"/></g>
}
