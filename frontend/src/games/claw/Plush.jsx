import React from 'react'
const ink='#34244e'
// Hình thú bông 2D cho bộ sưu tập, theo đúng con vật và màu của mẫu 3D.
const ears=[
 c=>[-1,1].map(s=><circle key={s} cx={50+s*25} cy="22" r="13" fill={c}/>),
 c=>[-1,1].map(s=><ellipse key={s} cx={50+s*15} cy="15" rx="8" ry="20" fill={c}/>),
 c=>[-1,1].map(s=><path key={s} d={`M${50+s*32} 36L${50+s*29} 6L${50+s*7} 21Z`} fill={c}/>),
 c=>[-1,1].map(s=><circle key={s} cx={50+s*17} cy="21" r="13" fill={c}/>),
 (c,front)=>front&&[-1,1].map(s=><ellipse key={s} cx={50+s*33} cy="42" rx="9" ry="20" fill="#824735"/>),
 c=>[-1,1].map(s=><path key={s} d={`M${50+s*32} 31L${50+s*32} 9L${50+s*10} 20Z`} fill="#ff8898"/>),
 c=>[-1,1].map(s=><path key={s} d={`M${50+s*33} 36L${50+s*31} 4L${50+s*8} 21Z`} fill={ink}/>),
 ()=><path d="M40 20Q38 5 47 13Q50 0 55 13Q64 6 60 20Z" fill="#ff613e"/>
]
export default function Plush({toy}){
 const {color,animal,tier}=toy,frog=animal===3,pig=animal===5,ey=frog?21:41
 return <svg className="clawPlush" viewBox="0 0 100 100" aria-hidden="true"><g stroke={ink} strokeWidth="3" strokeLinejoin="round">
  {animal!==4&&ears[animal](color)}
  <ellipse cx="50" cy="79" rx="24" ry="19" fill={color}/><ellipse cx="50" cy="81" rx="13" ry="12" fill="#fff4d9" stroke="none"/>
  <ellipse cx="50" cy="43" rx="36" ry="27" fill={color}/>
  {animal===4&&ears[4](color,true)}
  <g stroke="none"><circle cx="35" cy={ey} r="4.5" fill={ink}/><circle cx="65" cy={ey} r="4.5" fill={ink}/>
  <ellipse cx="27" cy="52" rx="5" ry="3" fill="#ff7d84"/><ellipse cx="73" cy="52" rx="5" ry="3" fill="#ff7d84"/>
  {animal===7?<path d="M42 47H58L50 58Z" fill="#ff8b21"/>:<><ellipse cx="50" cy="51" rx={pig?12:10} ry="8" fill={pig?'#ff8898':'#fff4d9'}/>
  {pig?<><circle cx="46" cy="51" r="2" fill={ink}/><circle cx="54" cy="51" r="2" fill={ink}/></>:<ellipse cx="50" cy="48" rx="4" ry="2.6" fill={ink}/>}</>}</g>
  {tier>=2&&<path d="M50 70L36 63V77ZM50 70L64 63V77Z" fill="#ff4a67"/>}
  {tier===4&&<path d="M34 19L31 2L43 10L50 0L57 10L69 2L66 19Z" fill="#ffc52e"/>}
 </g></svg>
}
