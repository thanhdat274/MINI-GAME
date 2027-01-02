import React from 'react'
export default function Cover(){
 return <svg viewBox="0 0 260 156" aria-hidden="true">
 <rect width="260" height="156" fill="#192347"/>
 <path fill="#2d508d" d="M0 0h155L89 156H0z"/>
 <path fill="#782e5a" d="M260 0H158L94 156h166z"/>
 <g fill="none" stroke="#ffffff40" strokeWidth="3"><path d="M0 8l120 65L0 44m260-32L130 82l130-35M0 143l112-48m148 37l-108-33"/></g>
 <g stroke="#111933" strokeWidth="4" strokeLinejoin="round">
 {[0,1].map(i=><g key={i} transform={i?'translate(260 0) scale(-1 1) rotate(-9 65 80)':'rotate(-9 65 80)'}>
 <path d="M7 160l7-56 38-21 45 11 13 66" fill={i?'#ff4d54':'#379aff'}/>
 <rect x="32" y="33" width="76" height="66" rx="16" fill={i?'#ff7948':'#59d9ff'}/>
 <path fill="#213054" d="M47 53l61 11-5 22-55-8Z"/>
 <path d="M60 64l38 7" stroke={i?'#ffcf4a':'#52ffff'} strokeWidth="7"/>
 <path d="M49 43L22 7l7 54 14 8M77 31l11-16 3 20" fill="#ffe384"/>
 <rect x="8" y="91" width="44" height="40" rx="8" fill={i?'#f94f52':'#3590ff'}/>
 <rect x="43" y="102" width="68" height="33" rx="8" fill="#50597d"/>
 <rect x="93" y="97" width="21" height="43" rx="5" fill="#c9daee"/>
 <path d="M55 110v16m11-16v16m11-16v16"/>
 </g>)}
 <path d="M148 9l-40 72h20l-16 66 43-81h-19z" stroke="#fff7bc" fill="#ffcc32"/>
 </g></svg>
}
