import React from 'react'
import {businesses,beauty} from './rules.mjs'

// Màu lá theo mùa: xuân nhiều hoa, hạ xanh, thu vàng cam, đông phủ tuyết.
const leaves=[['#3f9a63','#79c25b','#bfe65c','#dcf58d'],['#27815c','#58ad53','#9fd749','#b4e563'],['#b8622c','#e58b35','#ffc04d','#ffe08a'],['#5c8f8a','#a9cfd0','#f4fbff','#ffffff']]
const petals=['#d46d82','#ff96ae','#ffc4c8','#ffd6c7']
export function Tree({x=0,y=0,s=1,pink=false,tone=1}){
 const c=pink&&tone<2?petals:leaves[tone]
 return <g transform={'translate('+x+' '+y+') scale('+s+')'}>
 <ellipse rx="20" ry="7" cx="4" fill="#2b694b44"/>
 <path d="M0 0V-24" stroke="#905834" strokeWidth="6" strokeLinecap="round"/>
 <circle cy="-25" r="18" fill={c[0]}/>
 <circle cx="-4" cy="-33" r="15" fill={c[1]}/>
 <circle cx="-9" cy="-37" r="9" fill={c[2]}/>
 <path d="M4 -20l3 -4m-6 -10l4 -4" stroke={c[3]} strokeWidth="3.5" strokeLinecap="round"/>
 </g>
}
const palette={
 house:['#fa8153','#c85239','#fff0bd'],flat:['#79c9e2','#388aae','#ffefcb'],
 school:['#ffcf50','#e98b3e','#fff0d9'],clinic:['#54bfad','#337d90','#f6f9ff'],
 office:['#9998e7','#6768a4','#dae7fb'],market:['#f5728c','#b73e62','#ffedb6'],
 factory:['#82acc9','#536997','#e6c499'],farm:['#fa6443','#b83830','#ffd690'],
 freight:['#ffbe44','#d4812f','#e2eaf4'],bistro:['#ff8548','#c44d33','#ffebc2'],
 port:['#4cc3d9','#2a7f9e','#f3f8ff'],tailor:['#ff8fb8','#c9557f','#fff0e2'],recycle:['#6fce7c','#37904f','#eefadf'],energy:['#ffd24a','#d08a1c','#e4f3ff'],build:['#ff9a4d','#c9601f','#fff0d6'],garage:['#4f8fe0','#3567ad','#eaf3ff'],airport:['#45b6c9','#2b8597','#f4fbff'],furniture:['#d69c5c','#a5713a','#fff3df']
}
function Decor({type,night}){
 const ground=<ellipse cy="4" rx="27" ry="13" fill="#fff3cf" stroke="#d3bd88" strokeWidth="1.5"/>
 if(type==='fountain')return <g strokeLinecap="round" strokeLinejoin="round">
 {ground}
 <path d="M-22 -2Q-22 11 0 11T22 -2Z" fill="#c8b7a6" stroke="#8a7563" strokeWidth="1.5"/>
 <ellipse cy="-2" rx="22" ry="9" fill="#55c4ea" stroke="#f4ead9" strokeWidth="3"/>
 <path d="M0 -3V-25" stroke="#e5d8c6" strokeWidth="6"/><ellipse cy="-25" rx="11" ry="4.5" fill="#7bdcf4" stroke="#f4ead9" strokeWidth="2.5"/>
 <path className="tw-spray" d="M0 -27V-39M-1 -35Q-15 -44 -16 -8M1 -35Q15 -44 16 -8M-1 -34Q-8 -40 -8 -3M1 -34Q8 -40 8 -3" fill="none" stroke="#e4fbff" strokeWidth="2.5"/>
 </g>
 if(type==='statue')return <g stroke="#6f6250" strokeWidth="1.5" strokeLinejoin="round">
 {ground}
 <path d="M-13 -3L0 3L13 -3V-15L0 -21L-13 -15Z" fill="#d8d0c2"/><path d="M0 3V-9L13 -15V-3Z" fill="#b9ae9c"/><path d="M-13 -15L0 -9L13 -15" fill="none"/>
 <path d="M-7 -15Q-8 -36 0 -37Q8 -36 7 -15Q0 -11 -7 -15Z" fill="#f0c04f"/>
 <path d="M6 -33L15 -50" stroke="#f0c04f" strokeWidth="5" strokeLinecap="round"/><path d="M-5 -32L-9 -21" stroke="#d9a232" strokeWidth="4.5" strokeLinecap="round"/>
 <circle cy="-43" r="7" fill="#ffd56a"/><path d="M15 -66l2.6 6 6.4 .6 -4.8 4.3 1.4 6.3 -5.6 -3.3 -5.6 3.3 1.4 -6.3 -4.8 -4.3 6.4 -.6Z" fill="#fff0a0"/>
 </g>
 if(type==='blossom')return <g stroke="#7d4b4b" strokeWidth="1.5" strokeLinecap="round">
 {ground}
 <path d="M-20 4V-36M20 4V-36" stroke="#d8483f" strokeWidth="6"/><path d="M-28 -36H28M-23 -27H23" stroke="#e85a4f" strokeWidth="6"/>
 {[[-26,-42],[-14,-45],[-2,-44],[10,-46],[24,-42],[-24,-30],[25,-31]].map(([a,b],k)=><circle key={k} cx={a} cy={b} r={k%2?7:8.5} fill={k%2?'#ffc4d3':'#ff97b4'} stroke="none"/>)}
 <circle cy="-27" r="4" fill="#ffd34f"/>
 </g>
 if(type==='parasol')return <g stroke="#6b5a45" strokeWidth="1.5" strokeLinejoin="round">
 <ellipse cy="4" rx="28" ry="13" fill="#ffe3a0" stroke="#dcb869"/>
 <path d="M0 2V-44" stroke="#f7f2e6" strokeWidth="4"/>
 <path d="M-27 -26Q-20 -50 0 -50T27 -26Q20 -31 13 -26Q7 -31 0 -26Q-7 -31 -13 -26Q-20 -31 -27 -26Z" fill="#ff6b5e"/><path d="M-13 -26Q-11 -44 0 -50Q11 -44 13 -26Q7 -31 0 -26Q-7 -31 -13 -26Z" fill="#fff6df"/>
 <path d="M6 5L20 -2L25 1L11 9Z" fill="#45b9d6"/><circle cx="-14" cy="3" r="6" fill="#ffd34f"/><path d="M-20 3h12M-14 -3v12" strokeWidth="1"/>
 </g>
 if(type==='moonlamp')return <g stroke="#7b4a2b" strokeWidth="1.5" strokeLinecap="round">
 {ground}
 {night&&<circle cy="-34" r="34" fill="#ffd65a55" stroke="none"/>}
 <path d="M0 3V-16" stroke="#8a5a36" strokeWidth="5"/><circle cy="-34" r="18" fill={night?'#fff0a0':'#ffd862'}/>
 <path d="M-5 -24Q-12 -30 -7 -38L-5 -45L-2 -39H3L6 -45L7 -37Q12 -29 5 -24Z" fill="#fffdf6"/><path d="M-3 -33v1M3 -33v1" strokeWidth="2.5"/>
 {[-20,20].map(a=><g key={a}><path d={'M'+a+' 2V-10'} strokeWidth="2"/><ellipse cx={a} cy="-14" rx="6" ry="7" fill="#f2543d"/></g>)}
 </g>
 if(type==='snowman')return <g stroke="#7f95a8" strokeWidth="1.5" strokeLinecap="round">
 <ellipse cy="4" rx="27" ry="12" fill="#eef8ff"/>
 <circle cy="-8" r="15" fill="#fff"/><circle cy="-30" r="11" fill="#fff"/>
 <path d="M-14 -12L-25 -22M14 -12L25 -20" stroke="#7e5537" strokeWidth="3"/>
 <path d="M-10 -22Q0 -16 10 -22V-18Q0 -12 -10 -18Z" fill="#e5383b" stroke="#ae2430"/><path d="M5 -17l5 11h-7Z" fill="#e5383b" stroke="#ae2430"/>
 <path d="M-4 -33v1M4 -33v1" stroke="#2f2b35" strokeWidth="3"/><path d="M0 -29L10 -27L0 -26Z" fill="#ff9838" stroke="none"/>
 <path d="M-12 -38H12M-8 -38V-51H8V-38Z" fill="#3d4763" stroke="#2c3349" strokeWidth="3"/>
 </g>
 if(type==='goldgate')return <g stroke="#a8731c" strokeWidth="1.5" strokeLinejoin="round">
 {ground}
 <path d="M-25 5V-38H-13V9Z" fill="#ffd45a"/><path d="M13 9V-38H25V5Z" fill="#eeb233"/>
 <path d="M-29 -38H29V-49H-29Z" fill="#ffe07a"/><path d="M-13 -38Q0 -24 13 -38Z" fill="#e0a02a"/>
 <path d="M-13 -49L-15 -64L-6 -57L0 -68L6 -57L15 -64L13 -49Z" fill="#ffc93c"/><circle cy="-54" r="3" fill="#e5383b"/>
 </g>
 if(type==='bench')return <g stroke="#6d4a30" strokeWidth="1.5" strokeLinejoin="round">
 <Tree x={-20} y={-5} s={.75}/>
 <path d="M-9 3v9M13 -7v9M-1 7v9M21 -3v9" strokeWidth="3"/>
 <path d="M-12 2L14 -11L24 -6L-2 8Z" fill="#d78d4c"/><path d="M-12 2V-12L14 -25V-11Z" fill="#eeaa63"/><path d="M-12 -5L14 -18" fill="none"/>
 </g>
 return <g strokeLinecap="round">
 <ellipse cy="5" rx="15" ry="7" fill="#87b557"/>
 {night&&<><ellipse cy="5" rx="38" ry="18" fill="#ffe78a55"/><circle cy="-50" r="20" fill="#ffe78a66"/></>}
 <path d="M0 5V-42" stroke="#425062" strokeWidth="5"/><path d="M-7 5H7" stroke="#425062" strokeWidth="6"/>
 <path d="M-7 -42L-10 -56H10L7 -42Z" fill={night?'#ffe867':'#fff6cf'} stroke="#425062" strokeWidth="2.5" strokeLinejoin="round"/><path d="M-12 -56L0 -64L12 -56Z" fill="#425062"/>
 {[-8,8].map(x=><circle key={x} cx={x} cy="3" r="4" fill={x<0?'#ff8fab':'#ffd24f'}/>)}
 </g>
}
// Mỗi cấp nhà có màu mái riêng để nhìn bản đồ là nhận ra.
const roofs={house:[null,['#4fb0a5','#2f7f7c','#fff4d8'],['#7d6fd0','#54489c','#fffaf0']],flat:[null,['#ffb257','#d17c35','#fdf3e2'],['#5d8fe8','#3a62ad','#e9f1ff']]}
export function Building({type,night=false,lv=0}){
 if(beauty[type])return <Decor type={type} night={night}/>
 if(type==='park')return <g>
 <Tree x={-25} y={-1} s={.95}/><Tree x={16} y={-9} pink/>
 <ellipse cy="9" rx="25" ry="11" fill="#fff6d5"/><ellipse cy="8" rx="21" ry="8" fill="#60cbea"/>
 <path d="M-10 6Q-2 -20 0 5Q4 -22 11 6M0 0V-15" fill="none" stroke="#e0fdff" strokeWidth="3"/>
 </g>
 const [roof,side,wall]=roofs[type]?.[lv]||palette[type]
 const levels=type==='flat'?[3,4,6][lv]:type==='house'?lv?2:1:type==='office'?3:type==='clinic'||type==='school'?2:1
 const h=33+(levels-1)*22
 const villa=type==='house'&&lv===2,shop=type==='market'||type==='bistro'
 return <g stroke="#704636" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round">
 <path d="M-40 3L-1 -17L50 -1L9 22Z" fill="#23554344" stroke="none"/>
 {villa&&<g><path d="M-50 -1L-3 -25L50 1L3 25Z" fill="#8fce62" stroke="#fff8e4" strokeWidth="3"/><Tree x={-34} y={-8} s={.6} pink/></g>}
 <path d="M0 19L35 1V-32L0 -14Z" fill="#a47050"/>
 <g transform="matrix(1 .5 0 1 -35 0)">
 <rect y={-h} width="35" height={h} fill={wall}/>
 <rect x="5" y="-20" width="12" height="20" rx="2" fill="#97523a"/>
 <path d="M9 -15h4v6H9Z" fill="#ffdf81"/>
 <rect x="21" y="-19" width="10" height="11" rx="2" fill={night?'#ffe456':'#76d1db'} stroke="#fff7cd" strokeWidth="2"/>
 {Array.from({length:levels-1},(_,i)=><g key={i} transform={'translate(0 '+(-40-22*i)+')'}>
 <rect x="4" width="26" height="12" rx="2" fill={night?'#ffdf67':'#6fbad4'} stroke="white"/>
 <path d="M17 0v12M3 14h29" stroke="#fff6df" strokeWidth="2"/>
 </g>)}
 {shop&&Array.from({length:5},(_,i)=><path key={i} d={'M'+(i*7)+' -32h7v9q-4 6 -7 0Z'} fill={i%2?'#fff9dc':roof} strokeWidth="1"/>)}
 </g>
 <g transform="matrix(1 -.5 0 1 0 18)">
 <rect y={-h} width="35" height={h} fill={wall}/>
 <rect y={-h} width="35" height={h} fill="#63362933" stroke="none"/>
 {Array.from({length:levels},(_,i)=><g key={i} transform={'translate(0 '+(-24-22*i)+')'}>
 <rect x="6" width="23" height="13" rx="2" fill={night?'#ffe86a':'#5898b2'} stroke="#fff2cf" strokeWidth="2"/>
 <path d="M17 0v12" stroke="#fff7dd" strokeWidth="2"/>
 </g>)}
 </g>
 <g transform={'translate(0 '+(-h)+')'}>
 {type==='factory'&&[-14,4].map(x=><g key={x} transform={'translate('+x+' -12)'}><path d="M-5 0V-31H5V0Z" fill="#ac6363"/><path d="M-5 -22H5" stroke="#fff4db" strokeWidth="7"/></g>)}
 {['house','farm','school'].includes(type)?<>
 <path d="M-41 2L-19 -25L19 -44L41 2L1 22Z" fill={side}/>
 <path d="M-19 -25L19 -44L41 2L1 22Z" fill={roof}/>
 <path d="M-41 2L-19 -25L1 22" fill="none" stroke="#fff4d2" strokeWidth="4"/>
 <path d="M-12 -12L24 -30M-6 2L30 -16" stroke={side} strokeWidth="2"/>
 <path d="M-36 0L-19 -19L-3 15Z" stroke="none" fill={wall}/>
 <circle cx="-19" cy="-4" r="5" fill={night?'#ffe65a':'#5796ad'} stroke="white"/>
 </>:<>
 <path d="M-39 -6L0 -26L39 -6V0L0 20L-39 0Z" fill={side}/>
 <path d="M-39 -6L0 -26L39 -6L0 14Z" fill={roof}/>
 <path d="M-27 -6L0 -19L26 -6L0 7Z" fill="none" stroke="#fff4c990" strokeWidth="2"/>
 </>}
 {type==='clinic'&&<path d="M-12 -6H12M0 -16V5" stroke="#fff7ed" strokeWidth="8"/>}
 {type==='flat'&&lv===2&&<><path d="M0 -6V-34" stroke="#44527a" strokeWidth="3"/><circle cy="-36" r="4" fill={night?'#ff6a5a':'#ffd24f'}/></>}
 {businesses[type]&&<g transform={'translate(0 '+(type==='farm'?-37:-21)+')'}>
 <path d="M-18 -13Q-18 -20 -10 -20H10Q18 -20 18 -13V6Q18 13 9 13H5L0 19L-5 13H-10Q-18 13 -18 6Z" fill="#fffef2" stroke="#594a3d" strokeWidth="2"/>
 <text textAnchor="middle" y="5" fontSize="22" stroke="none">{businesses[type][2]}</text>
 </g>}
 </g>
 {villa&&<g><path d="M8 22L30 11L44 18L22 29Z" fill="#58c7ea" stroke="#fffdf2" strokeWidth="2.5"/><path d="M19 22l7 -3M25 24l7 -3" stroke="#dcf8ff"/></g>}
 </g>
}
export default function TownCover(){
 return <svg viewBox="0 0 260 156" aria-hidden="true">
 <rect width="260" height="156" fill="#82dafa"/>
 <circle cx="206" cy="29" r="22" fill="#ffe778"/>
 <path d="M0 59Q60 -2 130 54T260 38V156H0Z" fill="#58b690"/>
 <path d="M0 65Q90 40 260 65V156H0Z" fill="#aedd61"/>
 <path d="M-10 85L153 166M90 169L270 79" stroke="#fff3bc" strokeWidth="31"/>
 <path d="M-10 85L153 166M90 169L270 79" stroke="#85858b" strokeWidth="22"/>
 <path d="M-10 85L153 166M90 169L270 79" stroke="#fff" strokeDasharray="8 7" strokeWidth="2"/>
 <Tree x={32} y={81}/><Tree x={221} y={76} pink/>
 <g transform="translate(85 85)"><Building type="flat"/></g>
 <g transform="translate(173 85)"><Building type="school"/></g>
 <g transform="translate(128 117) scale(1.12)"><Building type="house"/></g>
 <Tree x={15} y={141} pink/><Tree x={51} y={151} s={1.2}/><Tree x={225} y={149} s={1.4}/>
 </svg>
}
