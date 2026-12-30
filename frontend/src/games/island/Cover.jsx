import React from 'react'
export function Palm(){
 return <g strokeLinejoin="round">
 <path d="M-6 16Q2 4 0-10L6-10Q10 3 2 16Z" fill="#a96232" stroke="#713e26" strokeWidth="1.4"/>
 <path d="M-2 11 4 12M0 5 6 6M2-1 6 0" stroke="#f3ac54" strokeWidth="2"/>
 <path fill="#12734b" d="M3-8Q-18-19-20 2L-9-5-10-1 2-6Q-9-3-7 7L2 2 6-6Q9 5 20 3L16-3 22-2Q22-14 3-8"/>
 <path fill="#34aa4b" d="M3-10Q-5-25-18-13L-8-12-11-9 1-7Q-12-8-14 0L2-6 8-5 17-3 12-9 22-9Q15-21 4-10"/>
 <path fill="#92d641" d="M-15-14Q-3-21 3-10L-5-14-5-12ZM3-9Q16-23 20-12L12-14Z"/>
 <circle cx="0" cy="-6" r="3.3" fill="#784024"/><circle cx="6" cy="-7" r="3.2" fill="#c97e36"/>
 </g>
}
export function Explorer({shirt='#ff6243'}){
 return <g stroke="#51362a" strokeWidth="1.4">
 <path strokeWidth="5" strokeLinecap="round" d="M-4 9V14M4 9V14"/>
 <rect x="-8" y="-1" width="16" height="12" rx="5" fill={shirt}/>
 <rect x="-9" y="-11" width="18" height="15" rx="6" fill="#ffca88"/>
 <path fill="#ffd667" d="M-13-8Q-15-11-9-12L-7-18Q0-21 7-18L9-12Q15-11 13-8Q0-5-13-8"/>
 <path stroke="#ad562f" strokeWidth="3" d="M-8-13Q0-10 8-13"/>
 <path strokeWidth="2.5" strokeLinecap="round" d="M-4-4V-2M4-4V-2"/>
 </g>
}
export default function Cover(){
 return <svg viewBox="0 0 260 156" aria-hidden="true">
 <path fill="#ffb96a" d="M0 0H260V156H0Z"/>
 <circle cx="168" cy="63" r="42" fill="#fff6a7"/>
 <path fill="#f28763" d="M0 75 35 57 56 70 90 53 118 80 196 78 235 54 260 68V90H0Z"/>
 <path fill="#0789ac" d="M0 79H260V156H0Z"/>
 <ellipse cx="125" cy="124" rx="126" ry="29" fill="#48dfdc"/>
 <ellipse cx="129" cy="119" rx="111" ry="26" fill="#ffe18c" stroke="#fff6ca" strokeWidth="3"/>
 <ellipse cx="113" cy="109" rx="86" ry="19" fill="#7abe45"/>
 <g transform="translate(63 72) scale(2.5)"><Palm/></g>
 <g transform="translate(104 86) scale(1.5)"><Palm/></g>
 <path d="M153 116 184 64 222 117Z" fill="#b46d41"/><path d="M184 65 185 115H151Z" fill="#683a2b"/>
 <path d="M146 97 184 57 227 97 200 91 192 96 173 90 151 100Z" fill="#f8c249" stroke="#97542c" strokeWidth="3"/>
 <g transform="translate(126 103) scale(1.65)"><Explorer/></g>
 <path fill="none" stroke="#553d42" strokeWidth="2" d="M128 17q5-2 9 4 4-6 9-4M207 32q6-3 10 4 6-7 13-4"/>
 </svg>
}
