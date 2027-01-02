import React from 'react'
export default function TilesCover(){
  return <svg viewBox="0 0 260 156" aria-hidden="true">
    <path fill="#103855" d="M0 0h260v156H0z"/>
    <g transform="translate(130 8) scale(1 .55) rotate(45)">
      {Array.from({length:25},(_,i)=>[2,6,12,13,22].includes(i)?null:
        <rect key={i} x={i%5*35} y={Math.floor(i/5)*35} width="32" height="32" rx="5" fill={i===8||i===16?'#73ffd3':'#bbecff'} stroke="#5cafce" strokeWidth="2"/>)}
    </g>
    {[80,180].map((x,i)=><g key={x} transform={'translate('+x+' 63)'}>
      <circle r="18" fill={i?'#ff7526':'#265ae7'} stroke="white" strokeWidth="2"/>
      <circle cx="-5" cy="-7" r="5" fill="white" opacity=".55"/>
    </g>)}
  </svg>
}
