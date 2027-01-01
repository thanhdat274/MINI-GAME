import React from 'react'

export function Person({id=0,role,working=false}){
 const k=Math.abs(id)%6,c=['#ef725c','#70acbd','#ffb635','#b088c7','#77bc86','#fa96aa'][k]
 const hair=['#6e4336','#aa6345','#492e32','#f6ab53','#784734','#c98259'][k]
 const skin=['#ffd9ab','#fbc49a','#d8996b'][k%3]
 return <g stroke="#603b32" strokeWidth="1.65" strokeLinejoin="round" strokeLinecap="round">
 <ellipse rx="17" ry="5.4" fill="#6b322c" opacity=".19" stroke="none"/>
 <g className={working?'bs-hop':''}>
 <path d="M-11 -9v7q5 4 10 0v-6m3 0v6q5 4 10 0v-8" fill="#633e41"/>
 <path d="M-15 -15Q-22 -6 -13 -6L-8 -12M14 -16Q21 -8 14 -6L9 -11" fill={skin}/>
 <path d="M-9 -22Q-15 -17 -13 -6Q0 -2 13 -6Q15 -17 8 -22Z" fill={role?'#fffcdf':c}/>
 {role&&<><path fill={role==='cook'?'#ff8057':'#36867e'} d="M-11 -18L-7 -18L-6 -12H6L7 -18H11V-5H-11Z"/><path d="M-3 -9H3" stroke="#fff"/></>}
 {!role&&k%2===1&&[-18,18].map(x=><circle key={x} cx={x} cy="-41" r="9" fill={hair}/>)}
 <rect x="-21" y="-55" width="42" height="38" rx="18" fill={hair}/>
 <ellipse cx="0" cy="-32" rx="20" ry="15.8" fill={skin}/>
 <path fill={hair} d="M-20 -33Q-25 -52 -4 -54Q19 -56 20 -34Q9 -34 5 -44Q3 -36 -6 -37L-4 -43Q-9 -35 -20 -33Z"/>
 <path d="M-13 -45Q-10 -49 -6 -49" stroke="white" opacity=".35" strokeWidth="3"/>
 {[-1,1].map(x=><g key={x}>
 <ellipse cx={x*13} cy="-25" rx="4" ry="2.5" fill="#f48073" stroke="none" opacity=".7"/>
 <ellipse cx={x*8} cy="-29" rx="2.2" ry="3.1" fill="#482e2d" stroke="none"/>
 <circle cx={x*8-.55} cy="-30" r=".84" fill="white" stroke="none"/>
 </g>)}
 <path d="M-2 -25Q0 -22 2 -25" fill="none"/>
 {role==='cook'?<g fill="#fffdf1"><path d="M-16 -49Q-32 -62 -15 -66Q-9 -78 4 -70Q16 -75 18 -65Q30 -58 16 -50L15 -44Q0 -48 -15 -44Z"/><path d="M-15 -49Q0 -53 16 -49M-6 -52L-8 -59M6 -52L8 -59" fill="none" stroke="#d5bdb1"/></g>:role?<path fill="#52b4a1" d="M-21 -42Q-20 -61 1 -58T21 -42Q5 -47 -21 -42Z"/>:null}
 </g></g>
}
export function Window(){
 return <g stroke="#804939" strokeWidth="2">
 <rect x="-35" y="-81" width="70" height="69" rx="5" fill="#e49a54"/>
 <rect x="-30" y="-76" width="60" height="57" rx="2" fill="#94ddeb"/>
 <path d="M-29 -32Q-17 -49 -8 -35Q5 -53 13 -39Q23 -47 29 -38V-19H-29Z" fill="#87c972" stroke="none"/>
 <path d="M-25 -49L-9 -66M9 -52L22 -65" stroke="#fff9df" opacity=".75" strokeWidth="5"/>
 <path d="M0 -76V-18M-30 -47H30" stroke="#fff2d3" strokeWidth="4"/>
 <rect x="-38" y="-19" width="76" height="8" rx="3" fill="#ffe2a0"/>
 {Array.from({length:6},(_,j)=><path key={j} transform={'translate('+(-39+j*13)+' -85)'} fill={j%2?'#fff1ce':'#ee6354'} strokeWidth="1" d="M0 0H13V15Q7 26 0 15Z"/>)}
 </g>
}
export function Pot(){
 return <g stroke="#824938" strokeWidth="1.6">
 <ellipse rx="20" ry="7" stroke="none" fill="#8d543834"/>
 <path fill="#de7650" d="M-15 -21L-11 -3Q0 4 11 -3L15 -21Z"/>
 <ellipse cy="-20" rx="17" ry="6" fill="#ffb478"/>
 {[-15,12,0].map((x,i)=><ellipse key={x} cx={x} cy={-30-i*4} rx="12" ry="15" fill={['#449e65','#74b64a','#9dcc51'][i]} stroke="#387554"/>)}
 <path fill="#fff3d3" d="M0 -36C-22 -47 0 -55 0 -43C3 -56 20 -44 0 -36Z"/>
 </g>
}
export default function BistroCover(){
 return <svg viewBox="0 0 260 156" aria-hidden="true">
 <rect width="260" height="156" fill="#ffe3a2"/>
 <g transform="translate(49 85)"><Window/></g><g transform="translate(210 85)"><Window/></g>
 <path d="M0 89H260V156H0Z" fill="#d1814d"/>
 <g transform="translate(219 133) scale(1.55)"><Pot/></g>
 <g transform="translate(52 134) scale(1.46)"><Person role="waiter" id={3}/></g>
 <g transform="translate(132 154) scale(2.04)"><Person role="cook"/></g>
 <path fill="#f65758" stroke="#fff4d4" strokeWidth="3" d="M183 57Q150 28 176 28Q187 29 185 41Q205 14 211 37Q212 50 183 57Z"/>
 <ellipse cx="130" cy="155" rx="102" ry="24" fill="#fff2c3" stroke="#9a4e36" strokeWidth="4"/>
 <text x="128" y="150" textAnchor="middle" fontSize="42">🍜</text>
 </svg>
}
