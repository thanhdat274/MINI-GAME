import React from 'react'
export function Box({gold=false}){
 return <svg className="auctionBox" viewBox="0 0 118 92" aria-hidden="true">
 <ellipse cx="59" cy="80" rx="50" ry="8" fill="#1016294a"/>
 <g stroke="#41271d" strokeWidth="3" strokeLinejoin="round">
 <path fill={gold?'#ffbe26':'#bd7040'} d="M12 28L57 9 105 24V70L62 86 12 71Z"/>
 <path fill={gold?'#ffe679':'#eaa553'} d="M12 28L62 43V86L12 71Z"/>
 <path fill="#ffdb8b" d="M12 28L57 9 105 24 62 43Z"/>
 <path d="M12 40L62 55 105 36M62 43V86" fill="none"/>
 {gold?<path d="M25 30V74M50 40V82M77 37V79M94 32V74" stroke="#854329" strokeWidth="6"/>:<path fill="#fff2c5" strokeWidth="1.5" d="M28 33L74 14 88 18 42 37V53L28 49Z"/>}
 <path fill="#23374c" d="M77 48L91 43V57L77 62Z"/>
 </g>
 <text x="30" y="72" fontWeight="1000" fontSize="23" fill="#562c25">?</text>
 </svg>
}
export default function AuctionCover(){
 return <svg viewBox="0 0 260 156" aria-hidden="true">
 <rect width="260" height="156" fill="#193251"/>
 <path d="M0 0H260L209 37H51ZM0 156L53 99H207L260 156" fill="#32607a"/>
 <path stroke="#79aec6" strokeWidth="4" d="M18 0V131M241 0V131M11 10H248M11 22H248"/>
 <path d="M55 15H204L247 146H14Z" fill="#ffca5e" opacity=".15"/>
 <svg x="6" y="50" width="127" height="100"><Box/></svg>
 <svg x="113" y="37" width="146" height="115"><Box gold/></svg>
 <g transform="translate(126 43) rotate(30)" stroke="#2a1930" strokeWidth="4">
 <rect x="-6" y="0" width="12" height="77" rx="6" fill="#c07338"/>
 <rect x="-32" y="-14" width="64" height="30" rx="5" fill="#e88b49"/>
 {[-31,21].map(x=><rect key={x} x={x} y="-19" width="12" height="40" rx="4" fill="#ffdf69"/>)}
 </g>
 </svg>
}
