import React from 'react'
export const colors=['','#4ad9ee','#ffcc49','#bb80ff','#ff954d','#54dc98','#ff698e','#66a0ff','#ec82dc','#a7da59','#ffcc49','#54dc98','#4ad9ee','#ff954d','#4ad9ee','#ffcc49','#bb80ff','#54dc98','#ff5f6d','#5b8dff','#ff954d','#82859d']
export default function BlocksCover(){
 return <svg viewBox="0 0 260 156" aria-hidden="true">
   <rect width="260" height="156" fill="#44318b"/>
   <path fill="#302059" d="M33 0H227V156H33Z"/>
   {['00033300','00003000','00000000','40000002','41110022','46600022','44655077'].map((line,y)=>[...line].map((v,x)=>v!=='0'&&
    <g key={x} transform={'translate('+(39+x*23)+' '+(7+y*22)+')'}>
     <rect width="23" height="22" rx="5" fill={colors[v]} stroke="#241638" strokeWidth="2"/>
     <path d="M5 6H17" stroke="white" opacity=".6" strokeWidth="3" strokeLinecap="round"/>
     <path d="M4 17H19" stroke="#311d56" opacity=".25" strokeWidth="4"/>
    </g>))}
   <path d="M131 59v36m-12-11 12 12 12-12" fill="none" stroke="#fff" strokeWidth="5" strokeLinecap="round" strokeLinejoin="round"/>
 </svg>
}
