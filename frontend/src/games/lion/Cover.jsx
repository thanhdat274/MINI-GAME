import React from 'react'
import {Mask} from './Parade'
export default function Cover(){
 return <svg viewBox="0 0 260 156" aria-hidden="true">
 <path fill="#a61c31" d="M0 0H260V156H0Z"/>
 <circle cx="128" cy="84" r="77" fill="#ffc54a"/>
 {[25,232].map(x=><g key={x} transform={'translate('+x+' 49)'}><path stroke="#ffbc46" strokeWidth="4" d="M0-50V55"/><ellipse rx="19" ry="25" fill="#f74b30" stroke="#ffda74" strokeWidth="3"/><ellipse rx="10" ry="25" fill="#fe7a37"/></g>)}
 <g transform="translate(124 79) rotate(-12) scale(.83)"><Mask mouth={7}/></g>
 </svg>
}
