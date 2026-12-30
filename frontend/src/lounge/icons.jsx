import React from 'react'

// Hình 2D nét mềm cho từng trò, khung 48×48.
const line = { stroke: '#201d35', strokeWidth: 2.4, strokeLinejoin: 'round', strokeLinecap: 'round' }
const art = {
  bida: ['#1e6b4a', <>
    <circle cx="24" cy="24" r="16" fill="#18181b" stroke="#201d35" strokeWidth="2.4"/>
    <circle cx="19" cy="18" r="4" fill="#fff" opacity="0.22"/>
    <circle cx="24" cy="24" r="7.5" fill="#fff"/>
    <text x="24" y="28" textAnchor="middle" fontSize="11" fontWeight="900" fill="#18181b">8</text></>],
  typhu: ['#6bdac2',<g {...line}><path d="M10 22h28v18H10z" fill="#fff4c3"/><path d="M5 22L24 6l19 16z" fill="#ff875f"/><path d="M20 40V28h8v12" fill="#ffc146"/></g>],
  caro: ['#79ddc5', <>
    <path d="M10 12 22 24M22 12 10 24" stroke="#201d35" strokeWidth="7.5" strokeLinecap="round"/><path d="M10 12 22 24M22 12 10 24" stroke="#ff5c7a" strokeWidth="3.6" strokeLinecap="round"/>
    <circle cx="32" cy="31" r="7.5" fill="none" stroke="#201d35" strokeWidth="7.500"/><circle cx="32" cy="31" r="7.5" fill="none" stroke="#fffdf6" strokeWidth="3.6"/></>],
  mandarin: ['#dd8a5c', <g {...line}>
    <path d="M6 24a18 13 0 0 1 36 0 18 13 0 0 1-36 0z" fill="#fff3df"/><path d="M24 11v26M12 24h24" fill="none"/>
    <ellipse cx="11.500" cy="24" rx="4" ry="5.500" fill="#7444eb"/><ellipse cx="36.500" cy="24" rx="4" ry="5.500" fill="#7444eb"/>
    <g fill="#ffda50"><circle cx="20" cy="18.500" r="2"/><circle cx="29" cy="18.500" r="2"/><circle cx="19" cy="30" r="2"/><circle cx="29.500" cy="30" r="2"/></g></g>],
  marbles: ['#dfae74', <g {...line}>
    <circle cx="26" cy="22" r="14" fill="none" stroke="#fffdf6" strokeWidth="2.8"/>
    <circle cx="26" cy="22" r="5" fill="#f5a623"/><circle cx="33" cy="17" r="4" fill="#e63e64"/>
    <circle cx="14" cy="35" r="7" fill="#19a974"/><circle cx="12" cy="33" r="1.8" fill="#fffdf6" stroke="none"/></g>],
  bowling: ['#c9baff', <g {...line}>
    <path d="M31 41c-3 0-4.500-2.500-4-6.500 0-4 2.500-5 2.500-9s-3.500-5.500-3.500-10.500C26 11 28 8 31 8s5 3 5 7c0 5-3.500 6.500-3.500 10.500s2.500 5 2.500 9c.5 4-1 6.500-4 6.500z" fill="#fffdf6"/><path d="M28 21h6" stroke="#e0325c"/>
    <circle cx="17" cy="31" r="11" fill="#2f7bff"/><path d="M17 26h.01M21.500 28h.01M17.500 31h.01" strokeWidth="3.400"/></g>],
  archery: ['#a9dff7', <g {...line}>
    <circle cx="30" cy="20" r="14" fill="#fffdf6"/><circle cx="30" cy="20" r="9.500" fill="#39a8ea"/><circle cx="30" cy="20" r="5" fill="#ff5c7a"/>
    <path d="M7 42 29 21" stroke="#201d35" strokeWidth="4"/><path d="M4 39l5-1 2 5-3 3zM29 21l-6 1.500 4.500 4.500z" fill="#ffda50"/></g>],
  chess: ['#ff9db0', <g {...line} fill="#fffdf6">
    <path d="M15 35c0-7 7-9 8-14-3 3-6 2.500-8 5.500-1.500 1.500-5-.5-5-3.500 2-4 4-6 5.500-9.500L15 8l5 3.500c10-.5 15 9 13 23.500z"/><rect x="11" y="34" width="26" height="7" rx="3"/><circle cx="20" cy="17.500" r="1.300" fill="#201d35" stroke="none"/></g>],
  xiangqi: ['#f3b663', <g {...line}>
    <circle cx="24" cy="26" r="16" fill="#a86f38"/><circle cx="24" cy="23" r="16" fill="#fff3d9"/><circle cx="24" cy="23" r="11.500" fill="none" stroke="#c0182b" strokeWidth="1.800"/>
    <path d="M24 15v16M18 19v8M18 19h12v8M17 29h14" fill="none" stroke="#c0182b" strokeWidth="2.200"/></g>],
  ship: ['#6fc3f2', <g {...line}>
    <path d="M24 9v10M24 10l9 3-9 3z" fill="#ff5c7a"/><path d="M14 27v-8h18v8z" fill="#fffdf6"/><circle cx="19.500" cy="23" r="1.600" fill="#201d35" stroke="none"/><circle cx="26.500" cy="23" r="1.600" fill="#201d35" stroke="none"/>
    <path d="M6 27h36l-5 11H12z" fill="#ffda50"/><path d="M5 40q4.750-4 9.500 0t9.500 0 9.500 0 9.500 0" fill="none" stroke="#fffdf6" strokeWidth="3"/></g>],
  ludo: ['#ffe082', <g {...line}>
    <path d="M13 40c0-9 5-10 6-16h10c1 6 6 7 6 16z" fill="#ff5c7a"/><circle cx="24" cy="16" r="8" fill="#ff5c7a"/><path d="M20 13q2-2.500 5-2" fill="none" stroke="#fffdf6"/></g>],
  chain: ['#ffab87', <g {...line}>
    <path d="M8 9h22a4 4 0 0 1 4 4v9a4 4 0 0 1-4 4H18l-6 5v-5H8a4 4 0 0 1-4-4v-9a4 4 0 0 1 4-4z" fill="#fffdf6"/><path d="M22 22h18a4 4 0 0 1 4 4v7a4 4 0 0 1-4 4v5l-6-5H22a4 4 0 0 1-4-4v-7a4 4 0 0 1 4-4z" fill="#8750ec"/>
    <path d="M25 29.500h12" stroke="#fffdf6"/><path d="M11 16h13" stroke="#7444eb"/></g>],
  bomb: ['#a5e07a', <g {...line}><path d="M28 17q3-8 9-6" fill="none"/><circle cx="21" cy="27" r="13" fill="#201d35"/><circle cx="16" cy="22" r="3" fill="#fffdf6" stroke="none"/><circle cx="38" cy="11" r="4" fill="#ffda50"/></g>],
  snake: ['#1d1842', <g {...line}>
    <path d="M10 34 C16 36, 17 22, 24 21 C31 20, 30 31, 37 22" fill="none" stroke="#3bf5b5" strokeWidth="7"/>
    <circle cx="37" cy="20" r="4.5" fill="#3bf5b5" stroke="#1d1842" strokeWidth="1.8"/>
    <circle cx="38.5" cy="18.8" r="1.1" fill="#fff" stroke="none"/><circle cx="38.5" cy="21.2" r="1.1" fill="#fff" stroke="none"/>
    <circle cx="15" cy="14" r="3" fill="#ffda50" stroke="none"/><circle cx="32" cy="36" r="2.5" fill="#ff5c8a" stroke="none"/></g>],
  rebus: ['#ffc4e1', <g {...line}>
    <rect x="6" y="9" width="24" height="21" rx="4" fill="#fffdf6"/><circle cx="13" cy="16" r="2.6" fill="#ffda50"/><path d="M7 27l7-7 5 5 4-4 6 6" fill="#79ddc5"/>
    <rect x="24" y="23" width="18" height="17" rx="4" fill="#8750ec"/><path d="M29 36l4-9 4 9M30.500 33.500h5" fill="none" stroke="#fffdf6"/></g>],
  prism: ['#26204c', <g transform="rotate(-15 24 24)"><rect x="11" y="6" width="26" height="36" rx="5" fill="#d83254" stroke="white" strokeWidth="3"/><text x="24" y="31" fontSize="20" fill="white" textAnchor="middle">7</text></g>],
  guess: ['#bdf6db', <text x="24" y="33" fontWeight="900" fontSize="26" fill="#352566" textAnchor="middle">A?</text>],
  tug: ['#a9dcf7', <g {...line}>
    <path d="M3 22H45" strokeWidth="7"/><path d="M3 22H45" stroke="#c98d4b" strokeWidth="3"/>
    <path d="M20 17h8v11l3 12-7-5-7 5 3-12z" fill="#ff5c7a"/><path d="M9 14v17" stroke="#c92549" strokeWidth="4"/><path d="M39 14v17" stroke="#2367d1" strokeWidth="4"/></g>],
  chicken: ['#1b2160', <g {...line}>
    <path d="M12 14q-4-8 2-7 3-6 7 0 6-1 3 7z" fill="#f0364b" transform="translate(6 -1)"/>
    <path d="M12 22c0-7 5-11 12-11s12 4 12 11-5 10-12 10-12-3-12-10z" fill="#fff"/><path d="M12 20q-8-8-9 1 4 5 9 4M36 20q8-8 9 1-4 5-9 4" fill="#fff"/>
    <path d="M20 23h8l-4 6z" fill="#ffb020"/><circle cx="19" cy="19" r="1.800" fill="#201d35" stroke="none"/><circle cx="29" cy="19" r="1.800" fill="#201d35" stroke="none"/><path d="M24 44v-6M14 43v-5M34 43v-5" stroke="#4fe6ff"/></g>]
}
export default function GameIcon({ game }) {
  const [color, shape] = art[game]
  return <svg className="lounge-icon" viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" rx="11" fill={color}/>{shape}</svg>
}
