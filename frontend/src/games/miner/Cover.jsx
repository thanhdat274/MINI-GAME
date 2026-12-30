import React from 'react'
export function Ore({kind,x=0,y=0,scale=1}){
  return <g transform={'translate('+x+' '+y+') scale('+scale+')'} stroke="#381d32" strokeWidth="2.8" strokeLinejoin="round">
    {kind==='gem'?<>
      <path d="M-18-4-10-14H10L18-4 0 16Z" fill="#4af6ff"/>
      <path d="M-18-4H18L0 16Z" fill="#2389fa" strokeWidth="1"/>
      <path d="M-7-4 0-14 7-4 0 16Z" fill="#c5ffff" stroke="none"/>
    </>:kind==='bag'?<>
      <path d="M-7-13-13-23H13L7-13Q37 21 0 21T-7-13Z" fill="#e96a42"/>
      <path d="M-11-13H11" stroke="#ffdb6e" strokeWidth="5"/>
      <text y="13" textAnchor="middle" stroke="none" fill="white" fontSize="23" fontWeight="900">?</text>
    </>:kind==='mouse'||kind==='thief'?<>
      <path d="M-13 6Q-28 10-27-5" fill="none" stroke="#c98d95" strokeWidth="4"/>
      <ellipse cy="3" rx="17" ry="11" fill="#a7a0b8"/><circle cx="9" cy="-7" r="6" fill="#d7a9b6"/>
      <circle cx="14" cy="1" r="2" fill="#241829" stroke="none"/>
      {kind==='thief'&&<path d="M-12-10-7-17H5L10-10-1 2Z" fill="#4af6ff"/>}
    </>:kind==='tnt'?<>
      <rect x="-17" y="-20" width="34" height="40" rx="6" fill="#e2433f"/>
      <path d="M-17-8H17M-17 10H17" stroke="#7d2230"/>
      <text y="6" textAnchor="middle" stroke="none" fill="white" fontSize="14" fontWeight="900">TNT</text>
    </>:<g transform={'scale('+(kind==='nugget'?.55:kind==='rock'?.82:1)+')'}>
      <path d="M-31-6-18-26 3-31 25-19 32 3 17 25-9 30-30 13Z" fill={kind==='rock'?'#877c90':'#ffbd21'}/>
      <path d="M-28-5-17-24 3-29 22-18 2-15-10-5Z" stroke="none" fill={kind==='rock'?'#c6b7c8':'#fff4a0'}/>
      <path d="M-28 11-5 14 16 4 23-15 30 3 16 23-9 28Z" stroke="none" fill={kind==='rock'?'#51485c':'#e57818'}/>
      {kind!=='rock'&&<path d="M-13-21-10-12-1-9-10-6-13 4-16-6-25-9-16-12Z" fill="white" stroke="none"/>}
    </g>}
  </g>
}
export function Hook(){
  return <g fill="#bddde4" stroke="#301f34" strokeWidth="3" strokeLinejoin="round">
    <path d="M-5-14H5V-6L18 6 8 21 10 8 0 1-10 8-8 21-18 6-5-6Z"/>
    <circle r="6" fill="#ff973d"/>
  </g>
}
export default function MinerCover(){
  return <svg viewBox="0 0 260 156" aria-hidden="true">
    <path fill="#582942" d="M0 0H260V156H0Z"/>
    <path fill="#874339" d="M0 16 74 75 37 0H201L162 69 260 15V117L165 94 209 156H60L92 99 0 128Z"/>
    <Ore kind="gem" x={42} y={109} scale={1.45}/><Ore kind="nugget" x={215} y={56} scale={1.6}/>
    <path d="M96 0 123 60" stroke="#ffd283" strokeWidth="7"/>
    <Ore kind="gold" x={138} y={104} scale={1.45}/>
    <g transform="translate(121 55) rotate(-24) scale(2)"><Hook/></g>
  </svg>
}
