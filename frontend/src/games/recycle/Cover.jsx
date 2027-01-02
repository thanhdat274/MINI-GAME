import React from 'react'
import {bins} from './rules.mjs'
import {Face} from '../port/Cover'

const line='#4b3a3d'
// Các phần nhận được sau khi tháo rời, trùng thứ tự với `trash`.
export const partNames={21:['Vỏ hộp sữa','Ống hút'],22:['Ly nhựa','Trân châu'],23:['Vỏ xe nhựa','Cục pin'],24:['Hũ thủy tinh','Nắp sắt'],25:['Hộp giấy','Nơ vải']}
const Battery=()=><><path d="M-10 -34h20v8h-20Z" fill="#dfe5ec"/><rect x="-18" y="-27" width="36" height="62" rx="7" fill="#3f4a5c"/><path d="M-18 -6h36V28q0 7 -7 7h-22q-7 0 -7 -7Z" fill="#ffb93d"/><path d="M8 -26h3q7 0 7 7V28q0 7 -7 7h-3Z" fill="#0002" stroke="none"/><path d="M0 -20v9m-4 -4.500h8" stroke="#fff" strokeWidth="3"/><Face y={11}/></>
const Straw=()=><path d="M-22 36L8 -18L30 -28" fill="none" stroke="#ff7d9c" strokeWidth="8" strokeLinecap="round"/>
const Jar=({c='#bff0e6'})=><><path d="M-22 -22Q-30 -14 -30 -4V26Q-30 36 -20 36H20Q30 36 30 26V-4Q30 -14 22 -22Z" fill={c}/><path d="M18 -20Q30 -14 30 -4V26Q30 36 20 36H12Q22 30 22 14V-8Z" fill="#3f9c8c55" stroke="none"/><path d="M-21 -6V20" stroke="#fff" strokeWidth="5" strokeLinecap="round"/><Face y={10} s={1.2}/></>
const Lid=()=><><ellipse cy="8" rx="32" ry="13" fill="#8d97a8"/><ellipse rx="32" ry="13" fill="#d8dfe8"/><ellipse rx="22" ry="8" fill="none"/></>
const Milk=()=><><path d="M-22 -16L-8 -34H22L10 -16Z" fill="#fff"/><path d="M10 -16L22 -34V20L10 36Z" fill="#5f9ecb"/><path d="M-22 -16H10V36H-22Z" fill="#9fd6f7"/><path d="M-22 14q8 -8 16 0t16 0V36H-22Z" fill="#fff"/><Face x={-6} y={2}/></>
const Cup=({full})=><><path d="M-24 -18H24L17 36H-17Z" fill={full?'#e9bd8c':'#d9f3fb'}/>{full&&[[-10,28],[0,30],[9,27],[-5,21],[5,20]].map(([x,y],k)=><circle key={k} cx={x} cy={y} r="5" fill="#4a322c" stroke="none"/>)}<path d="M14 -18H24L17 36H10Z" fill="#0001" stroke="none"/><path d="M-27 -18Q-24 -32 0 -32T27 -18Z" fill="#fff"/><Face y={2}/></>
const Car=()=><><path d="M-38 20V4Q-36 -4 -24 -6L-14 -24H14L26 -6Q38 -4 38 6V20Z" fill="#ff7d6b"/><path d="M-16 -6L-9 -18H-1V-6ZM5 -6V-18H11L19 -6Z" fill="#c8f0ff"/><path d="M-38 12H38V20H-38Z" fill="#cf4f45"/><circle cx="-20" cy="22" r="10" fill="#4a4a58"/><circle cx="20" cy="22" r="10" fill="#4a4a58"/><circle cx="-20" cy="22" r="4" fill="#fff"/><circle cx="20" cy="22" r="4" fill="#fff"/><Face y={5} s={.8}/></>
const Gift=({bow})=><><path d="M-28 -8L-18 -18H32L24 -8Z" fill="#ffe7bd"/><path d="M24 -8L32 -18V26L24 36Z" fill="#c98b4f"/><path d="M-28 -8H24V36H-28Z" fill="#f2bd7c"/>{bow&&<path d="M-7 -8H4V36H-7Z" fill="#ff86ae"/>}<Face x={-2} y={14}/>{bow&&<Bow y={-18} s={.62}/>}</>
const Bow=({y=0,s=1})=><g transform={`translate(0 ${y}) scale(${s})`}><path d="M-4 4L-18 32L-6 26L0 34L2 6ZM4 4L18 32L8 26L0 34Z" fill="#e0668f"/><path d="M0 0Q-16 -26 -34 -18Q-38 6 -30 14Q-14 14 0 0Q16 -26 34 -18Q38 6 30 14Q14 14 0 0Z" fill="#ff9cc0"/><circle r="9" fill="#ff6f9f"/></g>
const draw=[
 ()=><><path d="M-3 -38L-6 -18Q-34 -10 -36 26Q-20 6 -6 4Q-8 24 2 38Q12 20 9 2Q24 6 36 24Q36 -8 8 -18L6 -38Z" fill="#ffdc4f"/><path d="M8 -18Q36 -8 36 24Q24 6 9 2Z" fill="#dfa92d" stroke="none"/><path d="M-3 -38H6V-31H-4Z" fill="#8a6132"/><Face y={-7} s={.9}/></>,
 ()=><><path d="M2 -30Q4 -40 12 -42" fill="none" strokeWidth="4"/><path d="M-28 -24Q0 -38 28 -24Q22 -12 11 -6Q7 4 13 14Q25 18 26 28Q0 42 -26 28Q-25 18 -13 14Q-7 4 -11 -6Q-22 -12 -28 -24Z" fill="#fff4cd"/><path d="M-28 -24Q0 -38 28 -24Q24 -16 16 -11Q0 -20 -16 -11Q-24 -16 -28 -24ZM-26 28Q-25 21 -18 17Q0 26 18 17Q25 21 26 28Q0 42 -26 28Z" fill="#f4645f"/><Face y={2} s={.75}/></>,
 ()=><><path d="M-10 0H24" strokeWidth="6"/><path d="M-4 -14V14M6 -12V12M16 -9V9" strokeWidth="5" strokeLinecap="round"/><path d="M22 0L38 -15V15Z" fill="#dce7ee"/><path d="M-10 -18Q-38 -14 -38 3Q-34 18 -10 18Q-4 0 -10 -18Z" fill="#eef5f8"/><Face x={-22} y={0} s={.7}/></>,
 ()=><><path d="M-34 32L-20 18" strokeWidth="5"/><path d="M-24 22Q-36 -22 32 -34Q36 28 -24 22Z" fill="#f09a3c"/><path d="M-24 22Q20 2 32 -34Q36 28 -24 22Z" fill="#cc6f26" stroke="none"/><path d="M-22 20L24 -26M-6 5V-14M8 -9V-24M-4 3H16" fill="none" stroke="#ffe0a8"/><Face x={-3} y={-2} s={.8}/></>,
 ()=><><path d="M-30 -2L-20 -14L-10 -2L0 -14L10 -2L20 -14L30 -2Q32 36 0 36T-30 -2Z" fill="#fff6ea"/><path d="M20 -14L30 -2Q32 36 0 36Q22 24 20 -14Z" fill="#e2cdb8" stroke="none"/><Face y={12} s={1.1}/></>,
 ()=><><path d="M-32 -24L-24 -32H34L28 -24Z" fill="#fff"/><path d="M28 -24L34 -32V26L28 34Z" fill="#b6bcc6"/><path d="M-32 -24H28V34H-32Z" fill="#f4f2ec"/><path d="M-25 -15H21" strokeWidth="6" stroke="#6b7482"/><path d="M-25 20H-4M-25 27H-4M3 20H21M3 27H21" stroke="#a9b0bb" strokeWidth="3"/><Face x={-2} y={4}/></>,
 ()=><><path d="M-30 -10L-18 -22H34L24 -10Z" fill="#ffe4b8"/><path d="M24 -10L34 -22V24L24 36Z" fill="#a86f3c"/><path d="M-30 -10H24V36H-30Z" fill="#d9a066"/><path d="M-10 -10H4V4H-10Z" fill="#ffe4b8"/><Face x={-3} y={16} s={1.1}/></>,
 ()=><><path d="M-22 -26H22L15 36H-15Z" fill="#fff"/><path d="M-20 -8H20L16 20H-16Z" fill="#c98b5b"/><path d="M12 -26H22L15 36H8Z" fill="#0001" stroke="none"/><path d="M-26 -34H26V-26H-26Z" fill="#8fd0a5"/><Face y={5}/></>,
 ()=><><path d="M-8 -42H8V-32H-8Z" fill="#ff8a5c"/><path d="M-8 -32H8Q9 -22 18 -16V30Q18 37 10 37H-10Q-18 37 -18 30V-16Q-9 -22 -8 -32Z" fill="#a9e2fb"/><path d="M8 -28Q9 -22 18 -16V30Q18 37 10 37H6Q11 20 10 -10Z" fill="#4f9fca66" stroke="none"/><path d="M-18 -8H18V18H-18Z" fill="#fff"/><path d="M-12 -18V-12" stroke="#fff" strokeWidth="4"/><Face y={4}/></>,
 ()=><><path d="M-34 -6L-26 -16H36L30 -6Z" fill="#ffd35c"/><path d="M-30 -2H28L23 32H-25Z" fill="#d7f2fa"/><path d="M18 -2H28L23 32H14Z" fill="#6fb8d155" stroke="none"/><path d="M-36 -8H32V0H-36Z" fill="#ffb93d"/><Face x={-1} y={14} s={1.1}/></>,
 ()=><><path d="M-26 -38H-16V-20Q0 -12 16 -20V-38H26V30Q0 42 -26 30Z" fill="#ffc2d6"/><path d="M16 -38H26V30Q18 34 10 35Q18 10 16 -20Z" fill="#dd89a8" stroke="none"/><Face y={6} s={1.1}/></>,
 ()=><><path d="M-18 -28L-14 -36H14L18 -28V28L14 36H-14L-18 28Z" fill="#ff6f6b"/><path d="M8 -36H14L18 -28V28L14 36H8Z" fill="#b93e44" stroke="none"/><ellipse cy="-36" rx="14" ry="4" fill="#e7ecf2"/><path d="M-18 12Q0 2 18 14V24Q0 12 -18 22Z" fill="#fff" stroke="none"/><Face y={-10}/></>,
 ()=><><ellipse cx="18" cy="-32" rx="18" ry="9" fill="#e7ecf2" transform="rotate(-35 18 -32)"/><path d="M-26 -18V28Q-26 37 0 37T26 28V-18Z" fill="#bcc6d3"/><path d="M14 -12H26V28Q26 34 14 36Z" fill="#78849a" stroke="none"/><path d="M-26 0H26V20Q0 28 -26 20Z" fill="#8fce5f"/><ellipse cy="-18" rx="26" ry="8" fill="#56606f"/><Face y={9}/></>,
 ()=><><path d="M4 2Q16 16 4 36" fill="none" strokeWidth="13"/><path d="M4 2Q16 16 4 36" fill="none" stroke="#c3cbd6" strokeWidth="8" strokeLinecap="round"/><ellipse cx="-4" cy="-18" rx="18" ry="23" fill="#dfe6ee"/><path d="M4 -38Q16 -30 13 -12Q9 4 -4 5Q10 -12 4 -38Z" fill="#96a2b4" stroke="none"/><Face x={-5} y={-18} s={.85}/></>,
 ()=><><path d="M-7 -42H7V-20Q18 -14 18 -2V30Q18 37 10 37H-10Q-18 37 -18 30V-2Q-18 -14 -7 -20Z" fill="#7ccf9a"/><path d="M3 -40H7V-20Q18 -14 18 -2V30Q18 37 10 37H6Q11 14 9 -4Z" fill="#35855a88" stroke="none"/><path d="M-9 -42H9V-35H-9Z" fill="#c98b5b"/><path d="M-18 2H18V22H-18Z" fill="#fff3cf"/><Face y={11}/></>,
 ()=><><Jar c="#ffc8b8"/><path d="M-25 -32H25V-21H-25Z" fill="#fff"/><path d="M-15 -32V-21M-5 -32V-21M5 -32V-21M15 -32V-21" stroke="#e58a8a"/></>,
 ()=><><path d="M-10 -38H16V2Q16 12 4 18L-18 34Q-34 38 -34 24Q-34 16 -24 11L-10 2Z" fill="#9fc8ff"/><path d="M8 -38H16V2Q16 12 4 18L-18 34Q-26 36 -30 32Q4 18 6 2Z" fill="#5f8ed0" stroke="none"/><path d="M-10 -38H16V-26H-10Z" fill="#fff"/><path d="M-10 -14H16" stroke="#fff" strokeWidth="5"/><Face x={-9} y={15} s={.8}/></>,
 ()=><><path d="M-16 -34Q0 -22 16 -34L38 -20L28 2L18 -4V36H-18V-4L-28 2L-38 -20Z" fill="#c4a1f2"/><path d="M8 -30L16 -34L38 -20L28 2L18 -4V36H8Z" fill="#8c66c4" stroke="none"/><path d="M-12 20h12v10h-12Z" fill="#ffe06b" strokeDasharray="3 2"/><path d="M18 20l-9 4l9 5" fill="#fff"/><Face y={0}/></>,
 Battery,
 ()=><><path d="M-12 20H12V32Q12 38 0 38T-12 32Z" fill="#b7c0cc"/><path d="M-12 20Q-14 10 -22 2Q-32 -14 -22 -28Q-12 -40 0 -40T22 -28Q32 -14 22 2Q14 10 12 20Z" fill="#fff1a6"/><path d="M10 -38Q34 -28 22 2Q14 10 12 20H6Q20 -4 10 -38Z" fill="#e8c34c88" stroke="none"/><path d="M-12 26H12" strokeWidth="2"/><Face y={-12} s={1.1}/></>,
 ()=><><path d="M-6 -42H8V-32H-6Z" fill="#fff"/><path d="M-14 -22Q-14 -32 0 -32T14 -22Z" fill="#dfe5ec"/><path d="M-18 -22H18V36H-18Z" fill="#7cc4e8"/><path d="M8 -22H18V36H8Z" fill="#3c7ea6" stroke="none"/><path d="M0 -14L13 8H-13Z" fill="#ffe06b"/><path d="M0 -7v7" strokeWidth="3"/><Face y={20} s={.9}/></>,
 ()=><><g transform="translate(6 -14) scale(.7)"><Straw/></g><Milk/></>,
 ()=><Cup full/>,
 ()=><><Car/><g transform="translate(18 -30) scale(.36) rotate(20)"><Battery/></g></>,
 ()=><><Jar/><g transform="translate(0 -28) scale(.86)"><Lid/></g></>,
 ()=><Gift bow/>
]
const parts={21:[Milk,Straw],22:[()=><Cup/>,()=><>{[[-16,16],[2,20],[18,14],[-8,2],[10,0],[0,-14]].map(([x,y],k)=><circle key={k} cx={x} cy={y} r="11" fill="#5d3f36"/>)}<Face y={4} s={.8}/></>],23:[Car,Battery],24:[Jar,()=><g transform="translate(0 4)"><Lid/></g>],25:[()=><Gift/>,Bow]}
// Món rác 2.5D, vẽ quanh gốc tọa độ trong khung 90×90. `part` là phần đã tháo rời.
export function Trash({i,dirty,part}){
 const Draw=part===undefined?draw[i]:parts[i][part]
 return <g stroke={line} strokeWidth="2.400" strokeLinejoin="round"><Draw/>
 {dirty&&<g stroke="none"><path d="M-22 12q-3 -9 6 -10q9 -3 10 6q0 9 -8 9q-7 1 -8 -5ZM6 24q0 -7 8 -6q8 2 5 9q-4 6 -9 4q-4 -2 -4 -7ZM5 -24q5 -5 10 0q3 7 -4 8q-8 0 -6 -8Z" fill="#8a6a3be0"/><g className="rc-fly" fill="#5a4a35"><circle cx="-34" cy="-30" r="3"/><circle cx="32" cy="-34" r="3"/><circle cx="38" cy="-8" r="2.500"/></g></g>}
 </g>
}
export function Bin({k,open=false}){
 const [icon,,a,b]=bins[k]
 return <g stroke={line} strokeWidth="2.400" strokeLinejoin="round">
 <ellipse cx="3" cy="38" rx="31" ry="6" fill="#4b3a3d33" stroke="none"/>
 <path d="M-26 -12L-18 -20H32L24 -12Z" fill="#55484b"/><path d="M24 -12L32 -20L27 28L20 36Z" fill={b}/><path d="M-26 -12H24L20 36H-22Z" fill={a}/>
 <path d="M-27 -14H25V-7H-27Z" fill={b}/>
 <g transform={open?'translate(-4 -12) rotate(-24 -26 -14)':''}><path d="M-29 -20L-20 -29H35L27 -20Z" fill={a}/><path d="M-29 -20H27V-14H-29Z" fill={b}/><path d="M-4 -29V-34H10V-29" fill="none"/></g>
 <Face y={4} s={.95}/><text x="-1" y="29" fontSize="17" textAnchor="middle" stroke="none">{icon}</text>
 </g>
}
export function Press({c=['#7fd48b','#3f9a57'],run=false}){
 return <g stroke={line} strokeWidth="2.200" strokeLinejoin="round">
 <ellipse cx="8" cy="3" rx="60" ry="9" fill="#4b3a3d33" stroke="none"/>
 <path d="M-28 -74L-36 -96H22L14 -74Z" fill="#ffe3a3"/><path d="M14 -74L22 -96L32 -102L24 -80Z" fill="#d0963d"/><path d="M-36 -96L-26 -102H32L22 -96Z" fill="#6b5a45"/>
 <path d="M-42 -64L-30 -75H42L32 -64Z" fill="#e6fbe4"/><path d="M32 -64L42 -75V-9L32 2Z" fill={c[1]}/><rect x="-42" y="-64" width="74" height="66" rx="5" fill={c[0]}/>
 <rect x="-34" y="-57" width="36" height="25" rx="8" fill="#fff8e6"/><Face x={-16} y={-46} s={.82} sleepy={!run}/>
 <g transform="translate(17 -43)"><g className={run?'rc-gear':''}><path d="M-3 -12h6l1 4l4 -2l4 4l-2 4l3 2v5l-4 1l1 4l-5 3l-3 -3l-3 3l-5 -3l1 -4l-4 -1v-5l3 -2l-2 -4l4 -4l4 2Z" fill="#ffd35c" strokeWidth="1.600"/><circle r="3.500" cy="2" fill="#fff"/></g></g>
 <path d="M-34 -24H24V-6H-34Z" fill="#4f5b57"/><path className={run?'rc-belt':''} d="M-31 -15H22" stroke="#dbe7df" strokeWidth="4" strokeDasharray="7 6"/>
 <path d="M28 -18H62L54 -8H28Z" fill="#c9d3da"/><path d="M34 -8V2M52 -8V2" strokeWidth="4"/>
 </g>
}
export function Truck({load=0}){
 return <g stroke={line} strokeWidth="2.200" strokeLinejoin="round">
 <ellipse cx="2" cy="6" rx="66" ry="9" fill="#4b3a3d33" stroke="none"/>
 <path d="M-60 -50L-50 -60H20L12 -50Z" fill="#c9f2cd"/><path d="M12 -50L20 -60V-8L12 -2Z" fill="#37904f"/><path d="M-60 -50H12V-4H-60Z" fill="#6fce7c"/>
 <text x="-24" y="-17" fontSize="28" textAnchor="middle" stroke="none">♻️</text>
 {load>0&&<g transform="translate(-22 -66) scale(.42)"><Trash i={8}/></g>}{load>1&&<g transform="translate(-44 -64) scale(.4)"><Trash i={6}/></g>}{load>2&&<g transform="translate(0 -66) scale(.4)"><Trash i={11}/></g>}
 <path d="M16 -38H40Q50 -36 54 -20H60V-4H16Z" fill="#ffd35c"/><path d="M22 -33H38Q45 -31 47 -21H22Z" fill="#bdeaf7"/><Face x={36} y={-12} s={.7}/>
 {[-42,-10,40].map(x=><g key={x}><circle cx={x} cy="-1" r="10" fill="#4a4a58"/><circle cx={x} cy="-1" r="4" fill="#fff"/></g>)}
 </g>
}
export default function RecycleCover(){
 return <svg viewBox="0 0 260 156" aria-hidden="true">
 <rect width="260" height="156" fill="#c9f0fb"/><circle cx="222" cy="28" r="15" fill="#ffe06b"/>
 <path d="M0 76Q60 44 124 72T260 62V156H0Z" fill="#a9df8c"/><path d="M0 102Q130 84 260 102V156H0Z" fill="#8bcf74"/>
 <path d="M26 30q6 -12 18 -6q12 -10 20 4q14 2 8 12H28q-10 -3 -2 -10Z" fill="#fff"/>
 <g transform="translate(128 112) scale(.98)"><Press run/></g>
 <path d="M8 124H252L240 140H-4Z" fill="#8b98a3" stroke={line} strokeWidth="2"/><path d="M14 131H238" stroke="#e8eef2" strokeWidth="3" strokeDasharray="10 8"/>
 {[[8,38,0],[0,78,-1],[11,188,0],[15,226,-1]].map(([i,x,y])=><g key={i} transform={`translate(${x} ${108+y}) scale(.52)`}><Trash i={i}/></g>)}
 <text x="130" y="152" fontSize="15" textAnchor="middle">🌱 📦 🔩 🏺</text>
 </svg>
}
