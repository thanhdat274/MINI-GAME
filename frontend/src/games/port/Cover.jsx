import React from 'react'

export const colors=['#ff7d6b','#ffc247','#4fbf8b','#54a9e8','#b18af0','#ff9ac0','#48c4c4','#f79345']
export const shades=['#cf4f45','#d4902a','#2f8f65','#2f79b5','#7f5cc4','#d1658f','#2b9092','#c5651f']
export function Face({x=0,y=0,s=1,sleepy=false}){
 return <g transform={'translate('+x+' '+y+') scale('+s+')'} stroke="none">
 {sleepy?<path d="M-10 0q3 3 6 0M4 0q3 3 6 0" fill="none" stroke="#45312e" strokeWidth="2.4" strokeLinecap="round"/>
 :<><circle cx="-7" r="3.4" fill="#45312e"/><circle cx="7" r="3.4" fill="#45312e"/><circle cx="-6" cy="-1.2" r="1.2" fill="#fff"/><circle cx="8" cy="-1.2" r="1.2" fill="#fff"/></>}
 <path d="M-3 4q3 4 6 0" fill="none" stroke="#45312e" strokeWidth="2" strokeLinecap="round"/>
 <ellipse cx="-13" cy="4.5" rx="3.6" ry="2.4" fill="#ff6f8caa"/><ellipse cx="13" cy="4.5" rx="3.6" ry="2.4" fill="#ff6f8caa"/>
 </g>
}
// Khối hộp nhỏ thấy mặt trên, mặt trước và cạnh phải.
export function Box({x,y,w=24,h=16,c=0}){
 return <g stroke="#4b3a3d" strokeWidth="1.4" strokeLinejoin="round">
 <path d={`M${x} ${y-h}l7 -6h${w}l-7 6Z`} fill="#fff" />
 <path d={`M${x} ${y-h}l7 -6h${w}l-7 6Z`} fill={colors[c%8]} opacity=".75"/>
 <path d={`M${x+w} ${y-h}l7 -6v${h}l-7 6Z`} fill={shades[c%8]}/>
 <rect x={x} y={y-h} width={w} height={h} fill={colors[c%8]}/>
 <path d={`M${x+w*.25} ${y-h+3}v${h-6}M${x+w*.5} ${y-h+3}v${h-6}M${x+w*.75} ${y-h+3}v${h-6}`} stroke={shades[c%8]}/>
 </g>
}
export function Ship({cls=0,own=false,load=0,sleepy=false}){
 const c=own?5:[3,0,4][cls],s=[.82,.95,1.1][cls]
 return <g transform={'scale('+s+')'} strokeLinejoin="round">
 <ellipse cy="9" rx="86" ry="9" fill="#1f6f9a55"/>
 <path d="M-78 -32L-66 -42H76L92 -38L80 -31Z" fill="#ffe9bd" stroke="#4b3a3d" strokeWidth="2"/>
 {Array.from({length:Math.min(6,load)},(_,i)=><Box key={i} x={-26+(i%3)*29+(i>2?6:0)} y={-33-(i>2?18:0)} w={26} c={i*3+cls}/>)}
 <g stroke="#4b3a3d" strokeWidth="2">
 <path d="M-68 -66l8 -7h30l-8 7Z" fill="#fff"/><path d="M-38 -66l8 -7v32l-8 7Z" fill="#d6dfe8"/>
 <rect x="-68" y="-66" width="30" height="33" fill="#fff8ea"/>
 <rect x="-63" y="-60" width="9" height="9" rx="2" fill="#7fd4ee"/><rect x="-51" y="-60" width="9" height="9" rx="2" fill="#7fd4ee"/>
 <path d="M-60 -71v-15h13v15" fill={colors[c]}/><path d="M-60 -80h13" stroke="#fff" strokeWidth="4"/>
 </g>
 <g className="pt-smoke" fill="#fff" opacity=".85"><circle cx="-54" cy="-94" r="6"/><circle cx="-63" cy="-103" r="8"/></g>
 <path d="M-80 -33H82Q96 -36 92 -28Q82 0 60 8H-58Q-76 2 -80 -33Z" fill={colors[c]} stroke="#4b3a3d" strokeWidth="2.4"/>
 <path d="M-71 -6Q-66 4 -57 7H60Q74 2 82 -9Z" fill={shades[c]}/>
 <path d="M-78 -25H88" stroke="#fff" strokeWidth="4"/>
 <circle cx="-52" cy="-12" r="5" fill="#bdf0ff" stroke="#fff" strokeWidth="2"/><circle cx="-33" cy="-12" r="5" fill="#bdf0ff" stroke="#fff" strokeWidth="2"/>
 {own&&<text x="-8" y="-6" fontSize="15" textAnchor="middle">💗</text>}
 <Face x={48} y={-14} s={1.25} sleepy={sleepy}/>
 </g>
}
export function Crane({c=1}){
 return <g stroke="#4b3a3d" strokeWidth="1.8" strokeLinejoin="round">
 <ellipse cx="4" cy="2" rx="30" ry="7" fill="#33505a44" stroke="none"/>
 <path d="M-20 0L-13 -84h6L-12 0ZM12 0L7 -84h6L20 0Z" fill={colors[c]}/>
 <path d="M-16 -32H16M-14 -56H14" stroke={shades[c]} strokeWidth="5"/>
 <path d="M-50 -98l8 -6H74l-8 6Z" fill="#fff3cf"/><rect x="-50" y="-98" width="116" height="11" fill={colors[c]}/>
 <rect x="-17" y="-122" width="34" height="26" rx="6" fill="#fffaf0"/>
 <Face y={-111} s={.85}/>
 <g className="pt-hook"><path d="M48 -87v26" strokeWidth="2.5"/><path d="M40 -61h16l3 7H37Z" fill="#ffd25a"/></g>
 </g>
}
export function Lighthouse({lv=0}){
 return <g stroke="#4b3a3d" strokeWidth="1.8" strokeLinejoin="round">
 <path d="M-46 6Q-34 -14 0 -13Q38 -14 48 6Z" fill="#7cc46a"/><path d="M-46 6Q0 20 48 6L36 15H-34Z" fill="#d9b77b"/>
 <g transform={'scale('+(1+lv*.1)+')'}>
 <path className="pt-beam" d="M0 -84L-150 -110V-60Z" fill="#fff6a566" stroke="none"/>
 <path d="M-15 -6L-10 -72H10L15 -6Q0 2 -15 -6Z" fill="#fff"/>
 <path d="M-14 -20L-12.500 -36H12.500L14 -20ZM-11 -52L-10 -66H10L11 -52Z" fill="#ff7468"/>
 <path d="M4 -72H10L15 -6L7 -3Z" fill="#45506a22" stroke="none"/>
 <rect x="-13" y="-76" width="26" height="6" fill="#ffd25a"/><rect x="-8" y="-91" width="16" height="15" fill="#fff3a1"/>
 <path d="M-13 -91L0 -104L13 -91Z" fill="#ff7468"/><Face y={-44} s={.62}/>
 </g></g>
}
export function Warehouse({lv=0}){
 const w=62+lv*13
 return <g stroke="#4b3a3d" strokeWidth="2" strokeLinejoin="round">
 <path d={`M0 -42l16 -12h${w}l-16 12Z`} fill="#8fd7ef"/><path d={`M${w} -42l16 -12v44l-16 12Z`} fill="#d99a63"/>
 <rect y="-42" width={w} height="44" fill="#ffe1a8"/>
 <path d={`M-5 -42Q${w/2} -74 ${w+5} -42Z`} fill="#57b6df"/><path d={`M${w+5} -42Q${w/2+18} -74 ${w/2+6} -60l15 -9Q${w+10} -72 ${w+21} -54Z`} fill="#3b93bd"/>
 <rect x={w/2-15} y="-25" width="30" height="27" fill="#a96f46"/><path d={`M${w/2-15} -16h30m-30 9h30`} stroke="#7e4d2d"/>
 <Face x={w/2} y={-35} s={.8}/>
 </g>
}
export const Waves=({y,n=9,w=600})=><path className="pt-wave" d={Array.from({length:n},(_,i)=>`M${(i*w/n+(y*7)%40)} ${y+(i%3)*9}q7 -6 14 0t14 0`).join('')} fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".7"/>
export default function PortCover(){
 return <svg viewBox="0 0 260 156" aria-hidden="true">
 <rect width="260" height="156" fill="#a5e6fb"/><circle cx="222" cy="24" r="15" fill="#ffe36e"/>
 <path d="M24 30q6 -13 18 -6q12 -12 21 3q13 2 7 12H22q-9 -3 2 -9Z" fill="#fff"/>
 <rect y="62" width="260" height="94" fill="#45bde0"/><path d="M0 62H260V80Q130 92 0 78Z" fill="#7bdcf0"/>
 <g transform="translate(228 72) scale(.62)"><Lighthouse/></g>
 <Waves y={88} n={5} w={260}/>
 <g transform="translate(118 124) scale(1.02)"><Ship cls={1} load={6}/></g>
 <path d="M0 130H260V156H0Z" fill="#e5cfa4"/><path d="M0 142H260V156H0Z" fill="#b08d62"/><path d="M0 130H260" stroke="#fff3d6" strokeWidth="3"/>
 <g transform="translate(216 140) scale(.72)"><Crane/></g>
 <Box x={12} y={146} c={2}/><Box x={40} y={146} c={4}/><Box x={28} y={130} c={1}/>
 </svg>
}
