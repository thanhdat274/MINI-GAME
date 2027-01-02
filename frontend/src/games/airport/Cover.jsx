import React from 'react'
import {line,Box,Tree} from '../build/Cover'

const ink={stroke:line,strokeWidth:1.8,strokeLinejoin:'round',strokeLinecap:'round'},glass='#bfe8ff'
// Màu máy bay của từng đoàn khách.
export const livery={home:['#5fcfa4','#36997a'],farm:['#8ed36b','#5a9c3f'],factory:['#ffd24a','#d3a021'],freight:['#ff9d45','#d0722a'],bistro:['#f0605a','#c03c3c'],market:['#5fcfa4','#36997a'],port:['#62b4f2','#3a82c0'],tailor:['#ff9ac4','#d3648f'],recycle:['#8ed36b','#5a9c3f'],energy:['#ffd24a','#d3a021'],build:['#ffb13d','#d0832a'],garage:['#7c9cf0','#4c69b8'],furniture:['#d69c5c','#a5713a'],town:['#a98bea','#7a5fc0']}
const hull='M-60 -33Q-62 -47 -42 -48H18Q50 -48 57 -27Q57 -12 32 -11H-22Q-52 -12 -60 -33Z'
// Máy bay mũm mĩm, mũi quay sang phải, bánh chạm đất ở y = 0.
export function Plane({c=livery.home,mark='',fly=false}){
 return <g>{!fly&&<ellipse cx="0" cy="1" rx="58" ry="8" fill="#26364a30"/>}
 <g {...ink}><path d="M4 -46L-12 -70Q-6 -74 2 -71L30 -45Z" fill={c[1]}/>
 <path d="M-52 -44L-66 -78Q-58 -84 -46 -80L-27 -47Z" fill={c[1]} transform="translate(6 -4)"/>
 {!fly&&[-16,30].map(x=><g key={x}><path d={`M${x} -12V-6`} strokeWidth="4"/><circle cx={x} cy="-5.500" r="5.500" fill="#4a4f66"/></g>)}
 <path d={hull} fill={c[1]} transform="translate(5 -4)"/><path d={hull} fill="#fffdf8"/>
 <path d="M-60 -33Q-62 -47 -42 -48H18Q34 -48 44 -40Q20 -34 -20 -35T-60 -33Z" fill={c[0]}/>
 <path d="M-52 -44L-66 -78Q-58 -84 -46 -80L-27 -47Z" fill={c[0]}/>
 <path d="M28 -44Q43 -42 49 -31H31Q26 -33 28 -44Z" fill={glass}/>
 {[-34,-19,-4,11].map(x=><rect key={x} x={x-4} y="-33" width="8" height="10" rx="4" fill={glass}/>)}
 <ellipse cx="-2" cy="-6" rx="11" ry="6" fill={c[1]}/><path d="M12 -20L-32 2Q-27 6 -18 4L32 -15Z" fill={c[0]}/></g>
 <g transform="translate(40 -21)" fill={line}><circle cx="-5" r="2"/><circle cx="5" r="2"/><path d="M-3 3.500Q0 6.500 3 3.500" fill="none" stroke={line} strokeWidth="1.700" strokeLinecap="round"/></g>
 <ellipse cx="30" cy="-17" rx="3" ry="1.800" fill="#ff9aa8"/>
 {mark&&<text x="-50" y="-57" textAnchor="middle" fontSize="15">{mark}</text>}</g>
}
export const Cloud=({x,y,s=1})=><g transform={`translate(${x} ${y}) scale(${s})`}><path d="M-36 8Q-48 -4 -32 -10Q-28 -26 -10 -20Q4 -34 18 -18Q38 -20 36 -6Q46 6 32 9Z" fill="#fff" stroke="#c3dcec" strokeWidth="1.500"/></g>
export const Crew=({x,y,c='#45b6c9'})=><g transform={`translate(${x} ${y})`}><g className="ap-bob" {...ink}><ellipse cy="3" rx="11" ry="4" fill="#26364a2b" stroke="none"/><path d="M-9 2V-10Q0 -16 9 -10V2Z" fill={c}/><path d="M-3 -12L0 -7L3 -12Z" fill="#f0605a"/><circle cy="-20" r="10" fill="#ffe0bd"/><path d="M-10 -24Q-8 -33 0 -33T10 -24Z" fill={c}/><g stroke="none" fill={line}><circle cx="-3.500" cy="-18" r="1.600"/><circle cx="4" cy="-18" r="1.600"/></g></g></g>
export const Tower=({x,y})=><g transform={`translate(${x} ${y})`} {...ink}><path d="M-10 0L-7 -50H9L12 0Z" fill="#fffdf8"/><path d="M9 -50L17 -54L20 -5L12 0Z" fill="#c3d6e2"/><path d="M-19 -50L-14 -70H16L21 -50Z" fill={glass}/><path d="M21 -50L29 -55L24 -74L16 -70Z" fill="#8ec9e8"/><path d="M-17 -70L-8 -79H26L16 -70Z" fill="#45b6c9"/><path d="M4 -79V-91"/><circle cx="4" cy="-93" r="3" fill="#f0605a"/></g>
export default function AirportCover(){
 return <svg viewBox="0 0 260 156" aria-hidden="true"><rect width="260" height="156" fill="#bfe6fb"/><circle cx="28" cy="26" r="13" fill="#ffdc5a"/><Cloud x={78} y={30} s={.7}/><Cloud x={226} y={54} s={.6}/>
 <path d="M0 98Q70 80 140 92T260 86V156H0Z" fill="#a9de8f"/>
 <g {...ink}><path d="M20 106V74H112V106Z" fill="#f4fbff"/><path d="M112 106V74L132 64V96Z" fill="#bcd6e6"/><path d="M12 74Q66 46 120 74L140 64Q84 38 34 62Z" fill="#45b6c9"/><path d="M12 74Q66 46 120 74Z" fill="#7fd6e4"/><path d="M28 82H62V98H28ZM70 82H104V98H70Z" fill={glass}/></g>
 <Tower x={166} y={106}/><path d="M0 124L260 108V156H0Z" fill="#8790a5"/><path d="M8 141L252 128" stroke="#fff" strokeWidth="4" strokeDasharray="20 14"/>
 <g transform="translate(186 62) rotate(-14) scale(.72)"><Plane c={livery.tailor} mark="🌸" fly/></g><g transform="translate(92 146) scale(.98)"><Plane c={livery.port} mark="⭐"/></g><Crew x={186} y={142}/><Tree x={238} y={116} s={.85}/></svg>
}
export {Box,Tree,line}
