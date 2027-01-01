import React from 'react'
import {businesses} from './rules.mjs'

export function Tree({x=0,y=0,s=1,pink=false}){
 return <g transform={'translate('+x+' '+y+') scale('+s+')'}>
 <ellipse rx="20" ry="7" cx="4" fill="#2b694b44"/>
 <path d="M0 0V-24" stroke="#905834" strokeWidth="6" strokeLinecap="round"/>
 <circle cy="-25" r="18" fill={pink?'#d46d82':'#27815c'}/>
 <circle cx="-4" cy="-33" r="15" fill={pink?'#ff96ae':'#58ad53'}/>
 <circle cx="-9" cy="-37" r="9" fill={pink?'#ffc4c8':'#9fd749'}/>
 <path d="M4 -20l3 -4m-6 -10l4 -4" stroke={pink?'#ffd6c7':'#b4e563'} strokeWidth="3.5" strokeLinecap="round"/>
 </g>
}
const palette={
 house:['#fa8153','#c85239','#fff0bd'],flat:['#79c9e2','#388aae','#ffefcb'],
 school:['#ffcf50','#e98b3e','#fff0d9'],clinic:['#54bfad','#337d90','#f6f9ff'],
 office:['#9998e7','#6768a4','#dae7fb'],market:['#f5728c','#b73e62','#ffedb6'],
 factory:['#82acc9','#536997','#e6c499'],farm:['#fa6443','#b83830','#ffd690'],
 freight:['#ffbe44','#d4812f','#e2eaf4'],bistro:['#ff8548','#c44d33','#ffebc2'],
 port:['#4cc3d9','#2a7f9e','#f3f8ff'],tailor:['#ff8fb8','#c9557f','#fff0e2']
}
export function Building({type,night=false}){
 if(type==='park')return <g>
 <Tree x={-25} y={-1} s={.95}/><Tree x={16} y={-9} pink/>
 <ellipse cy="9" rx="25" ry="11" fill="#fff6d5"/><ellipse cy="8" rx="21" ry="8" fill="#60cbea"/>
 <path d="M-10 6Q-2 -20 0 5Q4 -22 11 6M0 0V-15" fill="none" stroke="#e0fdff" strokeWidth="3"/>
 </g>
 const [roof,side,wall]=palette[type]
 const levels=type==='flat'||type==='office'?3:type==='clinic'||type==='school'?2:1
 const h=33+(levels-1)*22
 const shop=type==='market'||type==='bistro'
 return <g stroke="#704636" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round">
 <path d="M-40 3L-1 -17L50 -1L9 22Z" fill="#23554344" stroke="none"/>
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
 {businesses[type]&&<g transform={'translate(0 '+(type==='farm'?-37:-21)+')'}>
 <path d="M-18 -13Q-18 -20 -10 -20H10Q18 -20 18 -13V6Q18 13 9 13H5L0 19L-5 13H-10Q-18 13 -18 6Z" fill="#fffef2" stroke="#594a3d" strokeWidth="2"/>
 <text textAnchor="middle" y="5" fontSize="22" stroke="none">{businesses[type][2]}</text>
 </g>}
 </g></g>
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
