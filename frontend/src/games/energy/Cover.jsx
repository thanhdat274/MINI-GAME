import React from 'react'

export const line='#3d3f5c'
const Face=({x,y,s=1})=><g transform={`translate(${x} ${y}) scale(${s})`} stroke="none"><circle cx="-7" r="2.6" fill={line}/><circle cx="7" r="2.6" fill={line}/><path d="M-4 4Q0 8 4 4" fill="none" stroke={line} strokeWidth="2" strokeLinecap="round"/><ellipse cx="-12" cy="5" rx="3.2" ry="2" fill="#ff9db0"/><ellipse cx="12" cy="5" rx="3.2" ry="2" fill="#ff9db0"/></g>
// Trạm phát điện, chân đặt ở gốc tọa độ. Cấp cao thì to và nhiều chi tiết hơn.
export function Plant({kind,lv=1,run=true,dust=false}){
 return <g stroke={line} strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round">
 <ellipse cx="4" cy="2" rx="38" ry="12" fill="#26364a33" stroke="none"/>
 <g transform={`scale(${.86+lv*.07})`}>
 {kind==='sun'&&<>{(lv>2?[-24,2,28]:lv>1?[-16,18]:[0]).map((x,k)=><g key={x} transform={`translate(${x} ${k*4-(lv-1)*3}) scale(${lv>2?.68:lv>1?.82:1.1})`}>
  <path d="M-3 0V-20M5 0V-20" strokeWidth="4"/><path d="M-32 -20L-16 -50H34L20 -20Z" fill="#3f86d8"/><path d="M-32 -20L20 -20V-15H-32Z" fill="#2b5a9c"/>
  <path d="M-24 -35H27M-14 -20L0 -50M4 -20L17 -50" stroke="#bfe3ff" strokeWidth="1.8"/><path d="M-20 -24L-10 -44" stroke="#fff" strokeWidth="3" opacity=".7"/></g>)}</>}
 {kind==='wind'&&<><path d="M-6 0L-3 -66H3L6 0Z" fill="#fff"/><path d="M1 -66H3L6 0H2Z" fill="#cfd9e6" stroke="none"/>
  <g transform="translate(0 -68)"><g className={run?'en-turn':''}>{[0,120,240].map(a=><path key={a} transform={`rotate(${a})`} d="M0 0Q9 -12 4 -38Q-5 -30 0 0Z" fill={['#8fd0ff','#ffd45c','#ff9db0'][a/120]}/>)}</g><circle r="5" fill="#fff"/></g>
  {lv>1&&<path d="M-15 0H15L10 -11H-10Z" fill="#ffd45c"/>}{lv>2&&<path d="M-5 -30H5" stroke="#ff7d6b" strokeWidth="5"/>}</>}
 {kind==='bio'&&<><path d="M18 -4V-54H30V-4" fill="#e9dcc6"/><path d="M17 -50H31V-56H17Z" fill="#ff8f6b"/>
  <path d="M-34 -2V-22Q-30 -50 -6 -50T22 -22V-2Z" fill="#8ed36b"/><path d="M8 -46Q22 -40 22 -22V-2H10Z" fill="#5fa547" stroke="none"/><path d="M-34 -14H22" strokeWidth="1.8"/><Face x={-7} y={-28}/>
  {lv>1&&<path d="M-34 -6H22" stroke="#ffd45c" strokeWidth="5"/>}{lv>2&&<path d="M-6 -50v-10M-6 -60q8 -6 10 2q-5 5 -10 -2Z" fill="#8ed36b"/>}
  {run&&<g className="en-puff" fill="#ffffffcc" stroke="none"><circle cx="25" cy="-66" r="6"/><circle cx="31" cy="-76" r="8"/></g>}</>}
 {kind==='water'&&<><path d="M-38 -6L-30 -44H30L38 -6Z" fill="#c3ccd8"/><path d="M-30 -44L-22 -50H38L30 -44Z" fill="#eef3f8"/><path d="M30 -44L38 -50L45 -12L38 -6Z" fill="#8d98ab"/>
  {(lv>1?[-20,0,20]:[-12,12]).map(x=><g key={x}><path d={`M${x-7} -32H${x+7}V-6H${x-7}Z`} fill="#58bdf0"/>{run&&<path className="en-flow" d={`M${x-2} -30V-6M${x+3} -30V-6`} stroke="#d9f4ff" strokeWidth="2" strokeDasharray="5 5"/>}</g>)}
  <path d="M-42 -6Q-20 -14 0 -6T44 -6Q46 6 0 8T-42 -6Z" fill="#6fcdf5"/>{lv>2&&<path d="M-26 -50V-62L-12 -57L-26 -53" fill="#ff7d6b"/>}</>}
 {kind==='earth'&&<><path d="M-38 0L-14 -46H14L38 0Z" fill="#b98a6a"/><path d="M4 -46H14L38 0H18Z" fill="#8e6348" stroke="none"/><path d="M-14 -46Q-10 -36 -5 -40T6 -38T14 -46Z" fill="#ff8a4a"/><Face x={-3} y={-20}/>
  {lv>1&&<path d="M-32 -2V-18H-20V-2Z" fill="#dfe6ee"/>}{lv>2&&<path d="M20 -2V-20H32V-2Z" fill="#dfe6ee"/>}{run&&<g className="en-puff" fill="#ffffffcc" stroke="none"><circle cy="-56" r="7"/><circle cx="8" cy="-67" r="9"/></g>}</>}
 {dust&&<g fill="#9a7b55" stroke="none" opacity=".75"><circle cx="-14" cy="-22" r="6"/><circle cx="8" cy="-32" r="5"/><circle cx="18" cy="-13" r="6"/><circle cx="-4" cy="-9" r="4"/></g>}
 </g></g>
}
// Nhà nhỏ, có điện thì cửa sổ sáng và mặt cười.
export function House({on,c=0}){
 const [roof,side]=[['#ff8a72','#d9604a'],['#7cc4e8','#4a93bd'],['#ffc65c','#d99a2b'],['#b79af0','#8a69cb'],['#8ed36b','#5fa547'],['#f7a0c8','#cb6f9b']][c%6]
 return <g stroke={line} strokeWidth="1.8" strokeLinejoin="round">
 <ellipse cx="2" cy="16" rx="21" ry="5" fill="#26364a33" stroke="none"/>
 <path d="M-16 -4H10V16H-16Z" fill={on?'#fff3c4':'#d5d8e2'}/><path d="M10 -4L18 -9V10L10 16Z" fill={on?'#f0cf82':'#a9aec0'}/>
 <path d="M-20 -3L-4 -21H8L14 -3Z" fill={roof}/><path d="M14 -3L8 -21L21 -9L20 -7Z" fill={side}/>
 <path d="M-12 1H-5V8H-12ZM-1 1H6V8H-1Z" fill={on?'#ffd21f':'#6c7390'} strokeWidth="1.4"/><path d="M-6 16V11H0V16Z" fill="#a9714d" strokeWidth="1.4"/>
 {on&&<path className="en-glow" d="M-23 -16l-5 -3M-15 -24l-3 -5M25 -20l5 -3" stroke="#ffb300" strokeWidth="2.5" strokeLinecap="round" fill="none"/>}</g>
}
export function Station(){
 return <g stroke={line} strokeWidth="1.800" strokeLinejoin="round"><ellipse cx="2" cy="16" rx="21" ry="5" fill="#26364a33" stroke="none"/>
 <path d="M-15 -14L-9 -20H19L13 -14Z" fill="#fff1b0"/><path d="M13 -14L19 -20V10L13 16Z" fill="#cf8f1b"/><path d="M-15 -14H13V16H-15Z" fill="#ffcb3d"/><path d="M1 -11L-8 3H-1L-4 13L7 -2H0Z" fill="#fff"/></g>
}
// Pin trữ điện, `v` từ 0 tới 1.
export function Battery({v=0}){
 const h=92*Math.max(0,Math.min(1,v))
 return <g stroke={line} strokeWidth="2.500" strokeLinejoin="round"><ellipse cx="4" cy="4" rx="40" ry="11" fill="#26364a33" stroke="none"/>
 <path d="M-12 -104V-114H12V-104" fill="#8d98ab"/><path d="M-30 -96L-20 -104H36L28 -96Z" fill="#fff"/><path d="M28 -96L36 -104V-6L28 2Z" fill="#8d98ab"/><path d="M-30 -96H28V2H-30Z" fill="#e6ecf3"/>
 <path d={`M-25 -2V${-2-h}H23V-2Z`} fill={v<.2?'#ff8a72':v<.95?'#7fd66b':'#ffcb3d'} stroke="none"/><path d="M-25 -33H23M-25 -64H23" strokeWidth="1.500" opacity=".4"/><Face x={-1} y={-46} s={1.15}/></g>
}
export default function EnergyCover(){
 return <svg viewBox="0 0 260 156" aria-hidden="true">
 <rect width="260" height="156" fill="#cdeafc"/><circle cx="36" cy="30" r="16" fill="#ffdc5a"/>
 <path d="M150 34q10 -16 28 -6q14 -12 26 4q18 2 12 16H150q-14 -4 0 -14Z" fill="#fff"/>
 <path d="M0 82Q60 54 130 78T260 68V156H0Z" fill="#a6de8c"/><path d="M0 110Q130 90 260 108V156H0Z" fill="#86cb70"/>
 <path d="M52 106Q92 138 128 112T204 116" fill="none" stroke={line} strokeWidth="6"/><path className="en-flow" d="M52 106Q92 138 128 112T204 116" fill="none" stroke="#ffcb3d" strokeWidth="3" strokeDasharray="8 5"/>
 <g transform="translate(50 108)"><Plant kind="sun" lv={1}/></g><g transform="translate(128 112) scale(1.1)"><Plant kind="wind" lv={2}/></g>
 <g transform="translate(205 112) scale(1.35)"><House on c={0}/></g><g transform="translate(168 134)"><House on c={1}/></g><g transform="translate(88 138)"><House on c={4}/></g><g transform="translate(232 138)"><House on c={3}/></g>
 </svg>
}
