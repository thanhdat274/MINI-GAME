import React from 'react'
export default function Cover(){
 return <svg viewBox="0 0 260 156" aria-hidden="true">
 <rect width="260" height="156" fill="#54cbef"/>
 <circle cx="208" cy="40" r="29" fill="#ffef96"/>
 <path d="M0 83Q70 68 139 80T260 78V156H0Z" fill="#159fc5"/>
 <path d="M0 107Q70 92 136 106T260 101V156H0Z" fill="#ffe192"/>
 <path d="M16 120Q20 49 46 30" fill="none" stroke="#875239" strokeWidth="10"/>
 <path d="M44 31Q23 0 1 27Q20 19 39 36Q13 27 6 61Q26 39 43 41Q76 43 74 69Q89 46 56 34Q79 21 99 42Q86 8 52 27Q63 10 72 5Q51 2 44 31Z" fill="#147e67"/>
 <g transform="rotate(-9 130 110)" stroke="#273859">
 {Array.from({length:17},(_,i)=><path key={i} d={'M'+(40+12*i)+' 78v48'}/>)}
 {[78,90,102,114,126].map(y=><path key={y} d={'M39 '+y+'H234'}/>)}
 <path d="M39 78H234" stroke="white" strokeWidth="7"/>
 <path d="M39 69v68m195-68v68" strokeWidth="7"/>
 </g>
 <g transform="rotate(22 134 62)" stroke="#1d3362" strokeWidth="3.5">
 <circle cx="134" cy="62" r="47" fill="#fff9e7"/>
 <path d="M113 20Q102 49 134 62Q133 29 163 25Q141 7 113 20Z" fill="#ffbf24"/>
 <path d="M134 62Q159 46 180 65Q177 95 149 106Q164 86 134 62Z" fill="#256ddb"/>
 <path d="M134 62Q111 89 89 73Q99 112 149 106Q159 85 134 62Z" fill="#ffbf24"/>
 <path d="M99 31Q95 63 126 70M148 52Q152 39 174 40M102 95Q124 98 143 76" fill="none"/>
 </g></svg>
}
