import React from 'react'
const paint=['#ff614f','#39bddd','#ffc837','#8458ba']
export function Ride({id}){
 return <svg aria-hidden="true" viewBox="0 0 100 88" className={'parkArt ride'+id}>
 <ellipse cx="50" cy="79" rx="41" ry="6" fill="#20685a44"/>
 <g stroke="#233554" strokeWidth="2.6" strokeLinejoin="round" strokeLinecap="round">
 {id===0&&<>
 <path d="M25 78L50 37 75 78M16 79H84" fill="none" strokeWidth="6"/>
 <g className="parkWheel">
 <circle cx="50" cy="37" r="30" stroke="#b8324f" strokeWidth="5" fill="#ffeab233"/>
 {Array.from({length:8},(_,i)=><g key={i} transform={'rotate('+i*45+' 50 37)'}><path d="M50 37V7"/><rect x="43" y="2" width="14" height="11" rx="5" fill={paint[i%4]}/></g>)}
 <circle cx="50" cy="37" r="7" fill="#ffdc6b"/></g></>}
 {id===1&&<>
 <path d="M50 13V2L64 6 50 10M18 30V75M50 30V75M82 30V75" fill="#ff574a"/>
 <path d="M9 33L50 11 91 33V41H9Z" fill="#ff7861"/>
 <path d="M24 33L50 11 42 33M60 33L50 11 78 33" fill="#ffeac0" stroke="none"/>
 {[17,49].map((x,i)=><g key={i} transform={'translate('+x+' 48)'}><path d="M4 18V7L19 8 21 0 29 7 24 12 20 11 17 19V13H9L7 19" fill={i?'#ffc832':'white'}/></g>)}
 <rect x="8" y="71" width="84" height="9" rx="4" fill="#ffbc3c"/></>}
 {id===2&&<>
 <path d="M15 78V33M33 78V20M52 78V48M77 78V57M8 78H93" fill="none" strokeWidth="4"/>
 <path d="M4 53Q20 -14 48 35T96 28" stroke="#ed4549" strokeWidth="7" fill="none"/>
 <g className="parkCar"><rect x="14" y="6" width="26" height="12" rx="4" fill="#ffdf60"/><circle cx="20" cy="20" r="3"/><circle cx="35" cy="20" r="3"/></g></>}
 {id===3&&<>
 <rect x="42" y="8" width="16" height="70" fill="#ffc946"/>
 <path d="M44 11L56 28 44 43 56 59 44 75" fill="none"/>
 <rect x="32" y="6" width="36" height="11" rx="5" fill="#e35e5b"/>
 <rect className="parkDrop" x="22" y="20" width="56" height="14" rx="5" fill="#6ce2fc"/>
 <rect x="17" y="73" width="66" height="7" fill="#ff783c"/></>}
 {id===4&&<>
 <path d="M12 79L49 8 88 79M50 11V59" strokeWidth="5" fill="none"/>
 <path d="M9 42Q50 70 91 42Q57 106 9 42Z" fill="#ffba52"/>
 <path d="M9 76Q19 67 30 76T50 76T70 76T90 76" fill="none" stroke="#148acd" strokeWidth="6"/></>}
 {id===5&&<>
 <rect x="5" y="28" width="90" height="51" rx="14" fill="#fff3c6"/>
 {[0,1].map(i=><g key={i} transform={'translate('+(14+37*i)+' '+(39+12*i)+')'}><rect width="31" height="20" rx="9" fill={paint[i]}/><circle cx="16" cy="9" r="6" fill="#18364c"/><path d="M14 0V-28"/></g>)}</>}
 {(id===6||id===7)&&<>
 <rect x="20" y="34" width="60" height="44" fill="#ffdf89"/><rect x="26" y="40" width="48" height="23" fill="#364d64"/>
 <path d="M13 37L22 20H78L87 37Z" fill={id===6?'#ff739c':'#20c1aa'}/>
 {[28,48,68].map(x=><path key={x} d={'M'+x+' 21v14'} stroke="#fff" strokeWidth="7"/>)}
 {id===6?<><path d="M40 11H60L50 30Z" fill="#ce8550"/><circle cx="50" cy="11" r="10" fill="#ffc9e7"/></>:<rect x="30" y="6" width="40" height="15" rx="7" fill="#ffbc45"/>}
 <rect x="14" y="60" width="72" height="9" rx="4" fill="#fff9ec"/></>}
 {id===8&&<>
 <ellipse cx="50" cy="66" rx="44" ry="14" fill="#63b965"/>
 {[23,49,76].map((x,i)=><g key={i}><path d={'M'+x+' 65V33'} stroke="#86402c" strokeWidth="6"/><circle cx={x} cy={i===1?23:37} r="18" fill={i===1?'#ffd0da':'#52c882'}/><circle cx={x} cy={64-i*2} r="6" fill={paint[i]}/></g>)}</>}
 {id===9&&<>
 <path d="M50 17V3L65 9 50 12" fill="#ffdd50"/>
 <path d="M10 78V40L50 15 90 40V78Z" fill="#e04b58"/>
 <path d="M22 77V40L50 15 35 40V77M66 77V40L50 15 78 40V77" fill="#fff4db"/>
 <path d="M7 40H93M38 78L50 46 62 78Z" fill="#203451"/></>}
 </g></svg>
}
export default function ParkCover(){
 return <svg viewBox="0 0 260 156" aria-hidden="true"><rect width="260" height="156" fill="#64d1e6"/><circle cx="197" cy="42" r="30" fill="#fff4ac"/>
 <path d="M0 95Q78 41 135 90T260 65V156H0Z" fill="#75ce8b"/>
 <path d="M0 125Q108 87 260 120V156H0Z" fill="#bce785"/>
 <svg width="159" height="139" x="0" y="5"><Ride id={0}/></svg>
 <svg width="125" height="110" x="130" y="37"><Ride id={9}/></svg></svg>
}
