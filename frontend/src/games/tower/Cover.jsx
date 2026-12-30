import React from 'react'
import {types} from './rules.mjs'
export function Castle(){
 return <g stroke="#33233b" strokeWidth="3" strokeLinejoin="round">
  <path d="M-34 25V-15H34V25Z" fill="#aca9c5"/>
  {[-24,24].map(x=><g key={x} transform={'translate('+x+' 0)'}>
   <path d="M-13 25V-23H13V25Z" fill="#f4deb4"/>
   <path d="M-18-20 0-49 18-20Z" fill="#ee4b61"/>
   <path d="M0-12V1" strokeWidth="6"/>
  </g>)}
  <path d="M-18 24V-31H-5V-20H5V-31H18V24Z" fill="#fff0cf"/>
  <path d="M-9 24V10Q0-7 9 10V24Z" fill="#78474c"/>
  <path d="M0-31V-68L28-58 0-49" fill="#ffbb32"/>
 </g>
}
export function Tower({t}){
 const color=types[t.kind][5]
 return <g stroke="#30213d" strokeWidth="3" strokeLinejoin="round">
  <ellipse cy="18" rx="29" ry="10" fill="#22243e55" stroke="none"/>
  <path d="M-20 17-15-17H15L20 17Q0 27-20 17Z" fill="#cec5b3"/>
  <path d="M-23 9V19Q0 30 23 19V9Z" fill={color}/>
  <rect x="-23" y="-22" width="46" height="29" rx="10" fill={color}/>
  {t.kind<2?<g transform={'translate(0 -8) rotate('+t.angle*57.3+')'}>
    <rect x="0" y={t.kind?-9:-5} width="33" height={t.kind?18:10} rx="3" fill="#43415a"/>
    <circle r="12" fill="#f1dfae"/>
    {!t.kind&&<path d="M12-18Q35 0 12 18" fill="none" stroke="#9b542e" strokeWidth="5"/>}
   </g>:<path d="M0-41 14-22 0-6-14-22Z" fill={color} stroke="white"/>}
  <g fill="#fff5ac" strokeWidth="1">{Array.from({length:t.level},(_,i)=><circle key={i} cx={(i-(t.level-1)/2)*11} cy="16" r="4"/>)}</g>
 </g>
}
export default function TowerCover(){
 return <svg viewBox="0 0 260 156" aria-hidden="true">
  <path d="M0 0H260V156H0Z" fill="#7ad4e8"/>
  <circle cx="185" cy="46" r="33" fill="#fff199"/>
  <path d="M0 106 68 28 129 93 178 49 260 100V156H0Z" fill="#529e91"/>
  <path d="M0 110Q126 70 260 106V156H0Z" fill="#9ad55e"/>
  <path d="M110 107 191 156H83Z" fill="#ffdc8c"/>
  <g transform="translate(126 83) scale(1.4)"><Castle/></g>
  <g transform="translate(44 109) scale(1.22)"><Tower t={{kind:0,angle:-.4,level:2}}/></g>
  <g transform="translate(214 110) scale(1.2)"><Tower t={{kind:3,angle:0,level:3}}/></g>
 </svg>
}
