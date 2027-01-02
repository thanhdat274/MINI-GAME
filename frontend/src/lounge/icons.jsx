import {Bird} from '../games/penguin/Cover'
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
  reversi: ['#2fae7d', <g stroke="#201d35" strokeWidth="3"><circle cx="17" cy="17" r="9.500" fill="#fffdf6"/><circle cx="31" cy="31" r="9.500" fill="#fffdf6"/><circle cx="24" cy="24" r="9.500" fill="#2b2742"/></g>],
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
    <path d="M20 23h8l-4 6z" fill="#ffb020"/><circle cx="19" cy="19" r="1.800" fill="#201d35" stroke="none"/><circle cx="29" cy="19" r="1.800" fill="#201d35" stroke="none"/><path d="M24 44v-6M14 43v-5M34 43v-5" stroke="#4fe6ff"/></g>],
  claw: ['#ee849c', <g {...line} fill="#ffda80"><circle cx="11" cy="13" r="8"/><circle cx="37" cy="13" r="8"/><circle cx="24" cy="26" r="17"/><path d="M16 22h3m10 0h3M21 30h6" strokeWidth="4"/></g>],
  auction: ['#bc603d', <g {...line} fill="#ffda80"><path d="M5 14L24 5 43 14V34L24 44 5 34ZM5 14L24 24 43 14M24 24V44"/></g>],
  park: ['#167e90', <g {...line} strokeWidth="3"><circle cx="24" cy="20" r="16" fill="#ffe088"/><path d="M12 43L24 20 36 43M9 43H39M8 20H40M24 4V20" fill="none"/></g>],
  escape: ['#ffd98a', <g {...line} fill="#ffda50"><path fill="none" d="M15 21V15a9 9 0 0 1 18 0V21"/><rect x="9" y="21" width="30" height="21" rx="5"/><circle cx="24" cy="29" r="3" fill="#201d35"/><path d="M24 31V36"/></g>],
  climb: ['#82cdec', <g {...line} fill="#477166"><path d="M3 41L22 6 44 41Z"/><path fill="white" d="M13 23L22 6 33 24 23 19 20 25Z"/></g>],
  pirates: ['#116d94', <g {...line} fill="#ffce72"><path d="M6 30h36l-7 10H13ZM23 28V6L5 27ZM27 10v16h15Z"/></g>],
  pets: ['#188870', <g {...line} fill="#ffedb1"><circle cx="13" cy="19" r="5"/><circle cx="24" cy="12" r="5"/><circle cx="35" cy="19" r="5"/><path d="M10 35Q24 9 38 35Q40 44 24 39Q8 44 10 35Z"/></g>],
  badminton: ['#037c77', <g {...line}><ellipse cx="27" cy="19" rx="10" ry="14" transform="rotate(35 27 19)" fill="#fff"/><path d="M20 30L10 43M23 11l10 9M19 17l11 10M32 10L20 25" strokeWidth="3"/></g>],
  siege: ['#4d419b',<path {...line} fill="#ffcc54" d="M6 39V10h6v6h6v-6h5v12h3V10h5v6h5v-6h6v29z"/>],
  rail: ['#197c78',<g {...line}><rect x="10" y="5" width="28" height="31" rx="7" fill="#ffbc34"/><path d="M14 20h20M17 36l-6 7m20-7 6 7M17 28h2m10 0h2"/></g>],
  robot: ['#83e6ff',<g {...line}><rect x='6' y='12' width='34' height='26' rx='7' fill='#fff'/><path d='M23 5v7M15 21v4M31 21v4M17 32h12'/></g>],
  blind: ['#84edce',<g {...line}><circle cx='23' cy='23' r='18' fill='#fff'/><path d='M31 10L27 27 14 36 19 19Z' fill='#ff785a'/></g>],
  dodge: ['#ffbc79',<g {...line}><circle cx='28' cy='22' r='14' fill='#ff6348'/><path d='M5 13h7M2 21h9M6 30h6M21 13q11 4 9 19'/></g>],
  volley: ['#8bdcf6',<g {...line}><circle cx='23' cy='23' r='18' fill='#ffdf68'/><path d='M19 6Q14 17 23 23Q32 16 40 19M23 23Q20 35 11 36'/></g>],
  submarine: ['#64c7ef',<g {...line}><rect x='5' y='16' width='37' height='20' rx='10' fill='#ffbe38'/><path d='M23 16V8h8M12 26h5m5 0h5m5 0h5'/></g>],
  rescue: ['#ce4227',<path fill='#fff' d='M12 2Q22 12 19 18Q12 26 5 18Q2 13 9 7L9 12Q14 8 12 2Z'/>],
  moving: ['#197c78',<g {...line}><path d="M4 13h24v21H4zm24 6h9l7 8v7H28z" fill="#ffbc34"/><circle cx="13" cy="35" r="4"/><circle cx="36" cy="35" r="4"/></g>],
  bridge: ['#116477', <path {...line} d="M5 32h38M6 32L16 12l9 20 8-20 10 20M16 12h17"/>],
  timber: ['#11796e', <g {...line} fill="#ffcf85"><path d="M8 10h32v8H8zM12 20h24v8H12zM8 30h32v8H8z"/></g>],
  festival: ['#986dfe', <g {...line}><path fill="#ffd04a" d="M12 9h24v8q0 11-12 14-12-3-12-14Z"/><path d="M24 30v8M16 39h16M12 13H6q0 10 8 10M36 13h6q0 10-8 10" fill="none" strokeWidth="3"/></g>],
  loto: ['#ff8a5c', <g {...line}><rect x="6" y="19" width="36" height="22" rx="4" fill="#fff6dc"/><path d="M18 19v22M30 19v22M6 30h36" fill="none"/><circle cx="24" cy="13" r="8" fill="#ffd04a"/><path d="M9 24h6v3H9zM33 34h6v3h-6z" fill="#e8404f" stroke="none"/></g>],
  tienlen: ['#e7c988', <g {...line} fill="#fffdf6"><rect x="7" y="12" width="18" height="26" rx="3" transform="rotate(-14 16 25)"/><rect x="22" y="11" width="18" height="26" rx="3" transform="rotate(10 31 24)"/><path fill="#c4232e" stroke="none" d="M31 31q-9-7-6-11 3-3 6 1 3-4 6-1 3 4-6 11Z"/></g>],
  mind: ['#cebaff',<g {...line}><circle cx='15' cy='25' r='11' fill='#fff'/><circle cx='31' cy='25' r='11' fill='#ffacbf'/><path d='M23 5v5M9 8l4 4M37 8l-4 4'/></g>],
  relay: ['#ffcd85', <g {...line}><rect x="5" y="6" width="33" height="29" rx="7" fill="#fff"/><path d="M11 16h19M11 23h10"/><path d="M23 41l3-10 12-12 6 6-12 12z" fill="#e48542"/></g>],
  detective: ['#ffc878', <g {...line}><circle cx="20" cy="20" r="14" fill="#ace9e8"/><path d="M30 30 43 43" strokeWidth="6"/></g>],
  defuse: ['#85dfd5', <g {...line}><circle cx="24" cy="26" r="16" fill="#24344d"/><path d="M24 26V15m0 11 8 4" stroke="#ffce62" strokeWidth="4"/><path d="M19 5h10"/></g>],
  lion: ['#ffcd58', <g {...line}><rect x="10" y="5" width="28" height="38" rx="5" fill="#e83031"/><circle cx="24" cy="23" r="8" fill="#ffd461"/></g>],
  haunt: ['#9981df', <g {...line}><path fill="white" d="M8 40V21a16 16 0 1 1 32 0v19l-8-6-8 6-8-6z"/><path d="M18 19v5m12-5v5"/></g>],
  spot: ['#ffdb82', <g {...line}><circle cx="20" cy="20" r="13" fill="#89e8fa"/><path d="M30 30L42 42" strokeWidth="6"/></g>],
  beat: ['#bc99ff', <path fill="#46267d" d="M14 10L38 5V32a7 7 0 1 1-5-7V14l-14 3v19a7 7 0 1 1-5-7Z"/>],
  props: ['#93e5cd', <g {...line}><path fill="#2abe79" d="M20 30V9a4 4 0 0 1 8 0v10h5v-6h6v9h-3v3h-8v5z"/><path fill="#ff8958" d="M12 29h24l-4 14H16z"/></g>],
  chase: ['#94e4fc', <g {...line}><path fill="white" d="M6 23l8-11h20l8 11v12H6z"/><path fill="#376ac8" d="M7 23h34v8H7z"/><path stroke="#fa4052" strokeWidth="5" d="M20 9h8"/></g>],
  stick: ['#ffb971', <g {...line}><circle cx="22" cy="10" r="5" fill="#232042"/><path d="M9 25l12-7 9 5 9-9M21 18l3 11 12 3 3 9M24 29l-11 11" fill="none" strokeWidth="4"/></g>],
  moto: ['#ffb765', <g {...line}><circle cx="12" cy="33" r="7" fill="#fff"/><circle cx="37" cy="33" r="7" fill="#fff"/><path d="M6 22l13 1 6 6 6-8 6 12M31 21l-3-7h6" fill="none" strokeWidth="4"/><circle cx="21" cy="9" r="5" fill="#f04b3a"/><path d="M20 15l-4 8" strokeWidth="4"/></g>],
  dash: ['#78d5ff', <g {...line}><circle cx="27" cy="10" r="5" fill="#ffd832"/><path d="M9 24l9-7 10 5 10-4M23 19l-6 11 12 2 4 9M17 30l-5 7H5" fill="none" strokeWidth="4"/></g>],
  color: ['#c9e8ff', <g stroke="#201d35" strokeWidth="2" strokeLinejoin="round"><path d="M9 9h20v20H9z" fill="#fffdf6"/><path d="M9 9h10v10H9z" fill="#ff6b6b"/><path d="M19 19h10v10H19z" fill="#ffda50"/><path d="m22 32 14-17 5 4-14 17-7 3z" fill="#7444eb"/></g>],
  ink: ['#077cf9', <g fill="#ff6334"><circle cx="23" cy="25" r="15"/><circle cx="40" cy="9" r="5"/><circle cx="6" cy="13" r="4"/></g>],
  penguin: ['#62d6ef', <g transform="translate(24 25)"><Bird/></g>],
  wolves: ['#6b5bb5', <g {...line}><circle cx="35" cy="12" r="5" fill="#ffe58a"/><path d="M12 12l7 6h10l7-6 1 16-13 13L11 28z" fill="#c9cbe0"/><path d="M20 33l4 4 4-4z" fill="#201d35"/><path d="M17 25l4 2M31 25l-4 2" fill="none"/></g>],
  fishing: ['#7fd6f2', <g {...line}><path d="M8 40L30 8q10 2 9 18" fill="none"/><path d="M39 26v5" fill="none"/><path d="M13 32q8-8 17 0l5-4v9l-5-3q-9 7-17-2z" fill="#ff9a5c"/></g>],
  tower: ['#a9d98a', <g {...line}><path d="M13 41V20h22v21z" fill="#e4dcc8"/><path d="M10 21V9h6v5h5V9h6v5h5V9h6v12z" fill="#ffda50"/><path d="M20 41V31h8v10z" fill="#8a5a3c"/></g>],
  hotel: ['#7fc4f5', <g {...line}><path fill="#fff3d6" d="M11 41V13h26v28z"/><path fill="#ff6f7d" d="M8 13h32l-4-7H12z"/><path fill="#ffd04a" d="M16 18h5v6h-5zM27 18h5v6h-5z"/><path fill="#5a7be0" d="M19 41V30h10v11z"/></g>],
  kitchen: ['#ffb27a', <g {...line}><circle cx="22" cy="25" r="14" fill="#4a4660"/><path d="M34 31l8 8" strokeWidth="5"/><path d="M14 25q0-8 8-7t8 7-8 7-8-7z" fill="#fff"/><circle cx="22" cy="25" r="3.500" fill="#ffc83d"/></g>],
  quiz: ['#ffd97c', <text x="8" y="34" fontSize="28">🔔</text>],
  codenames: ['#8dcfff', <text x="8" y="34" fontSize="28">🕵️</text>],
  meowboom: ['#ffb294', <text x="8" y="34" fontSize="28">🐱</text>],
  baucua: ['#ff9a8a', <g {...line}><circle cx="24" cy="26" r="15" fill="#fffdf6"/><circle cx="19" cy="24" r="4" fill="#ffc83d"/><circle cx="29" cy="24" r="4" fill="#7ed957"/><circle cx="24" cy="32" r="4" fill="#ff5b63"/></g>],
  sudoku: ['#c7b8ff', <g {...line}><rect x="9" y="9" width="30" height="30" rx="4" fill="#fff"/><path d="M19 9v30M29 9v30M9 19h30M9 29h30" strokeWidth="2"/></g>],
  race: ['#8fa8ff', <g {...line}><path d="M6 30l5-9 9-2 5-7h9l4 8 5 3v8H6z" fill="#ff5c5c"/><circle cx="15" cy="32" r="5" fill="#fff"/><circle cx="34" cy="32" r="5" fill="#fff"/></g>],
  zombie: ['#b7a3e8', <g {...line}><path d="M12 14q12-10 24 0v18l-5 8H17l-5-8z" fill="#9bd86a"/><circle cx="19" cy="22" r="4" fill="#fff"/><circle cx="30" cy="22" r="2.500" fill="#e33"/><path d="M17 32h14M21 30v4M27 30v4" fill="none"/></g>],
  orchard: ['#ffd88a', <g {...line}><path d="M7 20a17 17 0 0 0 34 0z" fill="#37b878"/><path d="M12 20a12 12 0 0 0 24 0z" fill="#ff5b63"/><path d="M20 25v2M28 25v2M24 28v2"/></g>],
  football: ['#7fd68c', <g {...line}><circle cx="24" cy="24" r="16" fill="#fff"/><path d="M24 16l8 6-3 9H19l-3-9z" fill="#201d35"/><path d="M24 16V8M32 22l7-3M29 31l5 6M19 31l-5 6M16 22l-7-3" fill="none"/></g>],
  ocean: ['#4fb3e8', <g {...line}><path d="M6 24q14-17 27 0l9-8v16l-9-8q-13 17-27 0z" fill="#ffb03b"/><circle cx="14" cy="22" r="1.800" fill="#201d35"/><circle cx="7" cy="12" r="2" fill="#fff"/></g>],
  blocks: ['#ffd37a', <g {...line}><path d="M8 28h10v12H8zM18 28h11v12H18zM29 28h11v12H29z" fill="#7d5cff"/><path d="M18 16h11v12H18z" fill="#7d5cff"/><path d="M29 6h11v10H29z" fill="#ff6b8a"/></g>]
}
export default function GameIcon({ game }) {
  const [color, shape] = art[game]
  return <svg className="lounge-icon" viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" rx="11" fill={color}/>{shape}</svg>
}
