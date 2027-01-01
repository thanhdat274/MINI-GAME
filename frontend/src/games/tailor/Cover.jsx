import React from 'react'
import {colors,outline,trims} from './rules.mjs'
import {Face} from '../port/Cover'

const line='#4b3a3d'
const path=p=>'M'+p.map(v=>v.join(' ')).join('L')+'Z'
// Chỗ đặt mặt cười trên từng mẫu.
const faces=[[100,112],[100,84],[100,58],[100,128],[100,94],[100,76],[78,112],[100,140]]
// Chi tiết riêng của từng mẫu, vẽ trên mặt vải.
function Detail({i,c}){
 const dark=colors[c][2]
 return <g fill="none" stroke={dark} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
 {i===0&&<><path d="M76 32q24 24 48 0" stroke="#fff" strokeWidth="7"/><path d="M64 181h72"/></>}
 {i===1&&<><path d="M100 132l37 -3M100 150l40 -3" stroke="#fff" strokeWidth="9"/><path d="M104 178v19m12 -19v19m12 -19v19m12 -19v19"/><ellipse cx="100" cy="53" rx="44" ry="11" fill={dark} stroke="#fff"/></>}
 {i===2&&<><rect x="82" y="66" width="36" height="30" rx="6" fill="#fff8"/><path d="M66 31h9m50 0h9" stroke="#ffe06b" strokeWidth="9"/></>}
 {i===3&&<><path d="M62 67h76" stroke="#fff" strokeWidth="9"/><path d="M28 176q18 12 36 4t36 8t36 -8t36 -4" stroke="#fff"/></>}
 {i===4&&<><path d="M80 28q20 -24 40 0" strokeWidth="8"/><rect x="70" y="136" width="60" height="44" rx="10" fill="#fff6"/><path d="M84 148h32" stroke="#ffe06b" strokeWidth="6"/></>}
 {i===5&&<><ellipse cx="100" cy="146" rx="26" ry="31" fill="#fff8" stroke="none"/><path d="M46 41l10 12m98 -12l-10 12"/></>}
 {i===6&&<><path d="M100 56V196" stroke="#fff"/><path d="M118 92h.1m-.1 30h.1m-.1 30h.1" stroke="#ffe06b" strokeWidth="11"/><path d="M68 29l32 30l32 -30" stroke="#fff" strokeWidth="9"/></>}
 {i===7&&<><path d="M84 22h32" stroke="#fff" strokeWidth="9"/><path d="M104 30q20 18 18 52" stroke="#ffe06b"/><path d="M70 196q30 -16 60 0" stroke="#fff"/></>}
 </g>
}
// Món đồ 2.5D: lớp vải dày phía sau, mặt vải sáng phía trước.
export function Garment({i,color=0,trim,face=true,plain=false}){
 const p=path(outline(i))
 return <g strokeLinejoin="round">
 <path d={p} transform="translate(8 9)" fill={colors[color][2]} stroke={line} strokeWidth="10"/>
 <path d={p} transform="translate(8 9)" fill={colors[color][2]} stroke={colors[color][2]} strokeWidth="5"/>
 <path d={p} fill={colors[color][1]} stroke={line} strokeWidth="10"/>
 <path d={p} fill={colors[color][1]} stroke={colors[color][1]} strokeWidth="5"/>
 {!plain&&<><Detail i={i} c={color}/>
 <path d={p} fill="none" stroke="#fff" strokeWidth="2" strokeDasharray="5 6" opacity=".8" transform="translate(7 8) scale(.93)"/>
 {face&&<Face x={faces[i][0]} y={faces[i][1]} s={1.5}/>}
 {trim!==undefined&&<text x={faces[i][0]+(i===1?-38:0)} y={faces[i][1]+(i===1?18:47)} fontSize="26" textAnchor="middle">{trims[trim][0]}</text>}</>}
 </g>
}
export function Cloth({i,color=0,trim}){
 return <svg className="sw-cloth" viewBox="0 0 210 226" aria-hidden="true"><Garment {...{i,color,trim}}/></svg>
}
const fur=[['#6f6a86','#4e4a66'],['#fff3ee','#d9c0bd'],['#c68a5a','#99633b'],['#8fd17a','#5a9c4c'],['#ffe27a','#dcae3d'],['#ff9c55','#cf6a2c']]
export function Animal({who=0,color=4}){
 const [a,b]=fur[who]
 return <g stroke={line} strokeWidth="2" strokeLinejoin="round">
 <ellipse cy="3" rx="26" ry="7" fill="#4b3a3d33" stroke="none"/>
 <path d="M-12 0v-9h8v9ZM4 0v-9h8v9Z" fill={b}/>
 <path d="M-19 -8Q-23 -40 0 -41Q23 -40 19 -8Q0 1 -19 -8Z" fill={colors[color][1]}/>
 <path d="M8 -38Q23 -36 19 -8Q14 -5 9 -4Q15 -22 8 -38Z" fill={colors[color][2]} stroke="none"/>
 {who===1?<><path d="M-15 -70Q-22 -108 -11 -106Q-2 -104 -5 -72ZM15 -70Q22 -108 11 -106Q2 -104 5 -72Z" fill={a}/><path d="M-12 -77Q-15 -98 -10 -98Q-6 -96 -8 -77ZM12 -77Q15 -98 10 -98Q6 -96 8 -77Z" fill="#ffb3c4" stroke="none"/></>
 :who===2?<><circle cx="-18" cy="-74" r="9" fill={a}/><circle cx="18" cy="-74" r="9" fill={a}/><circle cx="-18" cy="-74" r="4" fill={b} stroke="none"/><circle cx="18" cy="-74" r="4" fill={b} stroke="none"/></>
 :who===3?<><circle cx="-13" cy="-77" r="9" fill={a}/><circle cx="13" cy="-77" r="9" fill={a}/></>
 :who===4?<path d="M-8 -78q-4 -12 4 -9q3 -10 8 0q9 -2 4 9Z" fill="#f4645f"/>
 :<><path d="M-24 -62L-22 -88L-6 -76ZM24 -62L22 -88L6 -76Z" fill={a}/><path d="M-20 -71l1 -9l7 6ZM20 -71l-1 -9l-7 6Z" fill="#ffb3c4" stroke="none"/></>}
 <ellipse cy="-56" rx="26" ry="23" fill={a}/>
 <path d="M12 -76Q30 -66 25 -49Q19 -36 6 -34Q24 -50 12 -76Z" fill={b} opacity=".55" stroke="none"/>
 {who===5&&<path d="M-22 -46Q0 -62 22 -46Q12 -33 0 -33Q-12 -33 -22 -46Z" fill="#fff6ea" stroke="none"/>}
 <Face y={-58} s={1.15}/>
 {who===4&&<path d="M-5 -53L5 -53L0 -46Z" fill="#ff9a3d"/>}
 </g>
}
export function Machine({c=4,run=false}){
 return <g stroke={line} strokeWidth="2" strokeLinejoin="round">
 <ellipse cx="6" cy="4" rx="54" ry="9" fill="#4b3a3d33" stroke="none"/>
 <path d="M-38 2v-24h7v24ZM32 2v-24h7v24Z" fill="#8a5a3a"/>
 <path d="M-46 -22l10 -9H56l-10 9Z" fill="#ffdcaa"/><path d="M46 -22l10 -9v8l-10 9Z" fill="#b97a4b"/><rect x="-46" y="-22" width="92" height="8" fill="#e5a66d"/>
 <path d="M-34 -26V-34H34V-26Z" fill={colors[c][2]}/>
 <path d="M14 -34V-54H-20V-46H-32V-62Q-32 -70 -24 -70H24Q34 -70 34 -60V-34Z" fill={colors[c][1]}/>
 <path d="M28 -69Q34 -68 34 -60V-34H26Z" fill={colors[c][2]} stroke="none"/>
 <g className={run?'sw-needle':''}><path d="M-26 -46v11" strokeWidth="3"/></g>
 <circle cx="37" cy="-54" r="8" fill="#ffe06b"/><path d="M-6 -70v-9h10v9" fill="#fff"/><path d="M-9 -79h16" strokeWidth="4"/>
 <Face x={4} y={-61} s={.72} sleepy={!run}/>
 </g>
}
export default function TailorCover(){
 return <svg viewBox="0 0 260 156" aria-hidden="true">
 <rect width="260" height="156" fill="#ffe3d3"/><path d="M0 0H260V96H0Z" fill="#ffd0d9"/>
 {Array.from({length:9},(_,i)=><path key={i} d={`M${i*32+6} 0V96`} stroke="#ffe0e4" strokeWidth="9"/>)}
 <path d="M0 96H260V156H0Z" fill="#e9b787"/><path d="M0 96H260V103H0Z" fill="#fff4e4"/>
 <ellipse cx="128" cy="134" rx="96" ry="17" fill="#ff9fc0"/><ellipse cx="128" cy="131" rx="96" ry="17" fill="#ffc6da"/>
 <path d="M14 22Q130 42 246 22" fill="none" stroke="#a9714d" strokeWidth="3"/>
 {[[0,2,40],[3,6,98],[5,1,154],[7,3,212]].map(([i,c,x])=><g key={x} transform={`translate(${x-22} 27) scale(.23)`}><Garment i={i} color={c}/></g>)}
 <g transform="translate(66 132) scale(.78)"><Animal who={1} color={6}/></g>
 <g transform="translate(130 134) scale(.98)"><Machine c={7} run/></g>
 <g transform="translate(204 132) scale(.78)"><Animal who={5} color={5}/></g>
 <path d="M104 101Q84 82 96 70T82 52" fill="none" stroke="#f4645f" strokeWidth="2.500" strokeDasharray="6 4"/>
 </svg>
}
