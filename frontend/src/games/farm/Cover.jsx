import React from 'react'
function Tree({x,y,s=1}){
 return <g transform={'translate('+x+' '+y+') scale('+s+')'}>
 <ellipse cy="1" rx="14" ry="3" fill="#43894e"/>
 <path d="M-2 0-3-20H3L2 0" fill="#9f5532"/>
 <circle cy="-22" r="14" fill="#217753"/>
 <circle cx="-4" cy="-27" r="12" fill="#4dad4d"/>
 <circle cx="-7" cy="-31" r="6" fill="#81cd4d"/>
 {[-8,2,7].map((a,i)=><circle key={i} cx={a} cy={-22-i%2*7} r="2.5" fill="#ff5341"/>)}
 </g>
}
export default function Cover({built=[],pens=[]}){
 return <svg viewBox="0 0 260 156" aria-hidden="true">
 <path fill="#70d9f7" d="M0 0H260V156H0Z"/>
 <circle cx="193" cy="34" r="23" fill="#fff1ac"/>
 <circle cx="193" cy="34" r="18" fill="#ffda54"/>
 <path fill="#fff" d="M13 31a7 7 0 0 1 9-8 11 11 0 0 1 21 2q10-1 10 6Zm104 11q0-9 9-7 14-19 25 0 10-1 10 7Zm85-20q0-6 7-6 9-14 18 0 7 0 7 6Z"/>
 <path fill="#4cb696" d="M0 71Q40 45 91 68T186 62Q220 43 260 54V156H0Z"/>
 <path fill="#94d943" d="M0 76Q66 52 136 80Q201 55 260 66V156H0Z"/>
 <path fill="#67ba45" d="M0 89Q111 73 260 98V156H0Z"/>
 <path fill="#f8c36b" d="M126 93Q107 114 147 120T143 156H92Q170 137 120 126T113 93Z"/>
 <path fill="#ffe093" d="M120 94Q105 115 139 121T128 156H102Q172 137 126 126T114 94Z"/>
 <Tree x={8} y={91}/><Tree x={40} y={78} s={.8}/><Tree x={245} y={91} s={1.3}/>
 <g stroke="#734432" strokeWidth="2" strokeLinejoin="round">
 <path fill="#d34138" d="M56 98V65L77 43H122V98Z"/>
 <path fill="#435172" d="M50 71 60 44 81 32H123L102 70Z"/>
 <path fill="#fb6050" d="M93 98V65L101 45 124 32 145 45 155 66V98Z"/>
 <path fill="none" stroke="#fff4da" strokeWidth="5" d="M90 69 100 45 124 31 146 45 158 69"/>
 <path fill="#a52f30" stroke="#fff4da" strokeWidth="3" d="M110 98V71H138V98ZM110 71 138 98M110 98 138 71M118 49H130V60H118Z"/>
 <path fill="#a6edff" stroke="#fff4da" strokeWidth="3" d="M65 75H81V86H65Z"/>
 <path fill="#fff7df" d="M185 85 191 43H204L211 85Z"/>
 <path fill="#eb553a" d="M185 48 197 31 210 48Z"/>
 <path fill="#81452b" d="M195 85V75Q198 70 201 75V85Z"/>
 <g transform="translate(198 50)"><g className="farmBlades">
 {[0,90,180,270].map(a=><path key={a} transform={'rotate('+a+')'} fill="#ffedbb" strokeWidth="1.3" d="M0 0V-27H7V-9H0Z"/>)}
 <circle r="3.4" fill="#ffb932"/></g></g>
 </g>
 <g stroke="#fff1ce" strokeWidth="3">
 <path d="M0 95H51M0 101H51M164 90H260M164 96H260"/>
 {Array.from({length:17},(_,i)=>i<4||i>10?<path key={i} d={'M'+(i*16+2)+' 85v21'}/>:null)}
 </g>
 <Tree x={31} y={110} s={1.2}/>
 <path fill="#b97339" d="M11 118 86 110 110 141 1 152Z"/>
 {[0,1,2].map(i=><g key={i} transform={'translate(0 '+i*10+') rotate(-6 38 121)'}>
 <path d="M12 121H89" stroke="#87462a" strokeWidth="4" strokeLinecap="round"/>
 {[19,36,53,70,86].map(x=><g key={x} transform={'translate('+x+' 117)'}><path fill="#ff9632" d="M-4-1H4L0 6Z"/><path d="M0 0-5-5M0 0V-7M0 0 5-5" stroke="#236d43" strokeWidth="2.6"/></g>)}
 </g>)}
 <ellipse cx="230" cy="141" rx="48" ry="17" fill="#fde395"/>
 <ellipse cx="231" cy="142" rx="45" ry="15" fill="#44c7df"/>
 <path stroke="#c8ffff" strokeWidth="1.7" strokeLinecap="round" d="M198 139h13m8 9h17m10-11h9"/>
 {pens.length?pens.map((v,i)=>v&&<text key={i} x={155+i*24} y={119+i%2*6} fontSize="20">{['🐔','🐄','🐷','🐑'][i]}</text>):<text x="160" y="124" fontSize="27">🐄 🐔</text>}
 {built.map((v,i)=>v&&<text key={i} x={[75,5,142][i]} y={[124,109,96][i]} fontSize="24">{['💦','🌾','🏪'][i]}</text>)}
 </svg>
}
