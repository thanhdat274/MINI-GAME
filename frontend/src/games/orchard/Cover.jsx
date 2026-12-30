import React from 'react'
import {fruits,radius} from './rules.mjs'
export function Berry({k,x=0,y=0,r=radius(k),angle=0}){
  return <g transform={'translate('+x+' '+y+') scale('+r/50+') rotate('+angle+')'}>
    <circle r="49" fill={fruits[k][2]} stroke="#432242" strokeWidth="2.5"/>
    {k===10&&[-1,0,1].map(n=><path key={n} d={'M'+n*13+' -45 Q'+n*51+' 0 '+n*13+' 45'} stroke="#187448" strokeWidth="7" fill="none"/>)}
    {k===8&&<path d="M-34-30 30 34M-44-6 6 44M-8-46 44 6M34-30-30 34M44-6-6 44M8-46-44 6" stroke="#d98716" fill="none" strokeWidth="4"/>}
    {k===9&&<path d="M-32-35 32 35M-32 35 32-35M-46-10 10 46M-46 10 10-46M46-10-10 46M46 10-10-46" stroke="#cefac1" fill="none" strokeWidth="3"/>}
    {k===5&&<circle r="39" fill="none" stroke="#52782a" strokeDasharray="2 9" strokeWidth="7"/>}
    <path d="M-47 6Q-17 56 46 7A47 47 0 0 1-47 6" fill="#6a2047" opacity=".17"/>
    {k===8?<path d="M-20-40-26-62-9-54 0-70 9-54 26-62 20-40Z" stroke="#244631" strokeWidth="3" fill="#4fb84a"/>:k===0?<path d="M-16-42-6-35 2-43 8-34 17-36 6-24-8-25Z" fill="#404695"/>:
      <path d="M-3-40Q1-64 28-55 21-35-3-40Z" stroke="#244631" strokeWidth="3" fill="#66ca4e"/>}
    <ellipse cx="-26" cy="-25" rx="10" ry="5" transform="rotate(-38 -26 -25)" fill="white" opacity=".72"/>
    <g fill="#381e38">
      <ellipse cx="-17" cy="3" rx="5" ry="7"/><ellipse cx="17" cy="3" rx="5" ry="7"/>
      <path d="M-8 10Q0 21 8 10" stroke="#381e38" strokeWidth="4" fill="none" strokeLinecap="round"/>
    </g>
    <g fill="#fc5373" opacity=".68"><ellipse cx="-28" cy="14" rx="7" ry="4"/><ellipse cx="28" cy="14" rx="7" ry="4"/></g>
  </g>
}
export default function OrchardCover(){
 return <svg viewBox="0 0 260 156" aria-hidden="true">
   <path fill="#ffda69" d="M0 0h260v156H0z"/>
   <path d="M24 27 32 139Q32 147 43 147H217Q228 147 228 139L236 27" stroke="#442945" fill="#fff6cc" strokeWidth="6" strokeLinejoin="round"/>
   <Berry k={10} x={90} y={93} r={51} angle={-12}/><Berry k={3} x={180} y={106} r={38} angle={15}/>
   <Berry k={1} x={151} y={48} r={23}/><Berry k={0} x={134} y={129} r={15}/>
   <path d="M132 7v13m17-16v10m18-7v8" stroke="#fff" strokeWidth="5" strokeLinecap="round"/>
 </svg>
}
