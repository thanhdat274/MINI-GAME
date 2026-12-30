import React from 'react'
export default function Cover({g}){
 const tier=g?.tier??2
 const width=144+tier*24
 return <svg viewBox="0 0 260 156" aria-hidden="true">
 <path fill="#88dfed" d="M0 0H260V156H0Z"/>
 <circle cx="219" cy="28" r="17" fill="#fff2af"/>
 <path fill="white" d="M9 23q1-8 10-7 9-17 22 1 11-1 11 6ZM160 14q2-7 9-6 12-14 20 1 8 0 9 5Z"/>
 {[0,27,51,177,208,238].map((x,i)=><g key={x} transform={'translate('+x+' '+(40+i*19%36)+')'}><rect width="32" height="95" rx="3" fill={i%2?'#72b1ca':'#8ac2d1'}/><path d="M6 7h6v9H6Zm14 0h6v9h-6Z" fill="#c5eef2"/></g>)}
 <path fill="#ffdbac" d="M0 121H260V156H0Z"/>
 <ellipse cx="130" cy="139" rx="118" ry="9" fill="#d99876"/>
 <g stroke="#342c52" strokeWidth="2.2" strokeLinejoin="round">
 <rect x={130-width/2} y="39" width={width} height="97" rx="4" fill="#ffcb54"/>
 <rect x={139-width/2} y="74" width={width-18} height="53" fill="#82dfe4"/>
 <path fill="#35a9bc" stroke="none" d={'M'+(140-width/2)+' 126h'+(width-20)+'V96Z'}/>
 {[0,1].map(j=><g key={j} transform={'translate('+(j?165:146-width/2)+' 82)'}>
 {[0,1].map(y=><g key={y} transform={'translate(0 '+y*18+')'}><rect x="-2" y="12" width={width/2-48} height="4" fill="#ffedbd" strokeWidth="1"/>
 {Array.from({length:tier+2},(_,i)=><rect key={i} x={i*12} y={i%2*3} width="8" height={12-i%2*3} rx="2" strokeWidth="1" fill={['#ff6250','#ffcc2e','#f9f7fa','#5eca55'][(i+j+y)%4]}/>)}</g>)}</g>)}
 <path fill="#316483" d="M103 73H157V136H103Z"/>
 <path fill="#b6f2ed" d="M108 77H152V135H108ZM130 77V135"/>
 <path strokeWidth="3" strokeLinecap="round" d="M125 103v8M135 103v8"/>
 {Array.from({length:11},(_,i)=>{
 const w=(width+14)/11
 return <path key={i} transform={'translate('+(123-width/2+w*i)+' 49)'} fill={i%2?'#fff2d9':'#f85657'} d={'M0 0h'+w+'v16a'+w/2+' 8 0 0 1 -'+w+' 0Z'}/>
 })}
 <rect x={125-width/2} y="34" width={width+10} height="17" rx="5" fill="#e73649"/>
 <rect x="81" y="16" width="98" height="32" rx="10" fill={g?.owned.neon?'#522582':'#254169'} stroke={g?.owned.neon?'#ff79eb':'#fff0ad'}/>
 </g>
 <text x="130" y="38" textAnchor="middle" fontSize="17" fontWeight="1000" fill="#fff5bd" letterSpacing="1">MART</text>
 {(!g||g.owned.plants)&&[130-width/2,130+width/2].map(x=><g key={x} transform={'translate('+x+' 137)'} stroke="#36294c" strokeWidth="2">
 <path fill="#ec7541" d="M-10-17H10L7 0H-7Z"/><circle cy="-26" r="14" fill="#249768"/><circle cx="-4" cy="-31" r="8" stroke="none" fill="#80d356"/></g>)}
 </svg>
}
