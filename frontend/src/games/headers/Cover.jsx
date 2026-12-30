import React from 'react'
export function Player({p,red=false}){
 const shirt=red?'#ff5364':'#3998ff',hair=red?'#652947':'#272442'
 const move=Math.sin(p.stride||0)*10*Math.min(1,Math.abs(p.vx||0)/100)
 const kick=p.kick?Math.sin(p.kick/.22*Math.PI):0
 return <g transform={'translate('+p.x+' '+p.y+') scale('+(red?-1:1)+' 1)'} stroke="#1d1c38" strokeWidth="3.5" strokeLinejoin="round" strokeLinecap="round">
  {[-1,1].map(i=><g key={i} transform={'translate('+(i*(12+move)+(i===1?kick*31:0))+' '+(i===1?-kick*23:0)+')'}>
    <path d="M-5-25H6V-7H-5Z" fill="white"/>
    <path d="M-8-11Q1-16 14-9L17-2H-8Z" fill="#30304e"/>
    <path d="M-6-4H14" stroke={shirt} strokeWidth="3"/>
  </g>)}
  <rect x="-21" y="-49" width="42" height="32" rx="9" fill={shirt}/>
  <path d="M-18-24H18" stroke="#fff" strokeWidth="4"/>
  <path d="M-19-39-25-28M19-39 25-28" stroke={shirt} strokeWidth="10"/>
  <circle cx="-25" cy="-24" r="6" fill="#ffb884"/><circle cx="25" cy="-24" r="6" fill="#ffb884"/>
  <g transform={'rotate('+(-kick*9)+' 0 -76)'}>
   <rect x="-40" y="-115" width="80" height="79" rx="32" fill={red?'#ca8056':'#ffba7f'}/>
   <circle cx="-36" cy="-66" r="8" fill={red?'#ca8056':'#ffba7f'}/>
   <path d={red?'M-37-70Q-55-83-41-99Q-48-119-24-115Q-12-133 3-119Q22-130 29-113Q48-112 41-90L21-96 13-88-5-98-18-87-27-91Z':'M-35-68-45-92-36-93-45-106-21-107-24-124 0-114 21-124 19-114Q47-117 40-91L24-100 6-87 6-97-15-86-21-94Z'} fill={hair}/>
   <path d="M-37-90Q-6-105 38-98" stroke={shirt} strokeWidth="7" fill="none"/>
   <ellipse cx="-5" cy="-71" rx="9" ry="11" fill="white"/><ellipse cx="25" cy="-71" rx="8" ry="10" fill="white"/>
   <ellipse cx="-1" cy="-70" rx="3" ry="5" fill="#211938"/><ellipse cx="28" cy="-70" rx="3" ry="5" fill="#211938"/>
   <path d="M-15-86 4-80M17-80 31-86M6-53Q14-48 22-56" fill="none"/>
  </g>
 </g>
}
export function Ball({b}){
 return <g transform={'translate('+b.x+' '+b.y+') rotate('+(b.angle*57.3)+')'} fill="#1b2140">
  <circle r="18" fill="#fff" stroke="#1b2140" strokeWidth="2.4"/>
  <path d="M0-7 7-2 4 6-4 6-7-2Z"/>
  {[0,72,144,216,288].map(a=><g key={a} transform={'rotate('+a+')'}><path d="M-6-16 0-12 6-16 0-18Z"/><path d="M0-12V-6" stroke="#1b2140"/></g>)}
 </g>
}
export default function FootballCover(){
 return <svg viewBox="0 0 260 156" aria-hidden="true">
  <path fill="#63cef6" d="M0 0H260V156H0Z"/>
  <path fill="#3677ad" d="M0 54Q130 109 260 54V156H0Z"/>
  <path fill="#70d881" d="M0 112H260V156H0Z"/>
  <Player p={{x:60,y:145,kick:.1}}/><Player red p={{x:202,y:145}}/>
  <g transform="translate(130 53) scale(1.35)"><Ball b={{x:0,y:0,angle:.2}}/></g>
  <path stroke="white" strokeWidth="4" d="M120 88 115 110M132 85 128 99"/>
 </svg>
}
const turf=[['#48bd87','#36ac78'],['#d5f1ff','#b3dff6'],['#f6d793','#e9c177'],['#a5a8c4','#8d90ad']]
export const Stadium=React.memo(function Stadium({pitch=0}){
 return <>
  <defs>
    <linearGradient id="pitchSky" x2="0" y2="1"><stop stopColor={['#193b83','#2a63a8','#2aa3e0','#05071c'][pitch]}/><stop offset="1" stopColor={['#ec8c99','#cdeeff','#ffe2a8','#34315f'][pitch]}/></linearGradient>
    <pattern id="fansFC" width="65" height="40" patternUnits="userSpaceOnUse">
      <rect width="65" height="40" fill="#253667"/>
      {['#ff8d9b','#82beff','#eadab9','#827ebe','#e67a77','#63b8e5'].map((c,i)=><circle key={c} cx={10+i%3*21} cy={i<3?9:29} r="6" fill={c}/>)}
    </pattern>
    <pattern id="netFC" width="12" height="12" patternUnits="userSpaceOnUse"><path d="M0 0H12V12" fill="none" stroke="white" strokeWidth="2"/></pattern>
  </defs>
  <rect width="800" height="420" fill="url(#pitchSky)"/>
  <circle cx="399" cy="132" r="73" fill={pitch===3?'#5aa7ef':'#ffdc9c'}/>
  <path d="M0 85 94 154 196 127 322 193 570 124 709 155 800 90V300H0Z" fill="#47538d"/>
  <path d="M0 153Q400 245 800 153V310H0Z" fill="url(#fansFC)" stroke="#8b93d3" strokeWidth="9"/>
  <path fill="#193456" d="M0 277H800V320H0Z"/>
  <text x="400" y="302" textAnchor="middle" fontSize="19" fontWeight="900" fill="#ffeb8c">★　CHƠI VUI　★</text>
  {Array.from({length:10},(_,i)=><rect key={i} x={80*i} y="312" width="80" height="108" fill={turf[pitch][i%2]}/>)}
  <g stroke="#caffd9" strokeWidth="3" fill="none"><path d="M400 312V420M0 370H800"/><ellipse cx="400" cy="370" rx="98" ry="29"/></g>
  {[0,1].map(i=><g key={i} transform={i?'translate(800 0) scale(-1 1)':undefined}>
    <path d="M90 188V52" stroke="#242850" strokeWidth="10"/>
    <rect x="48" y="33" width="84" height="42" rx="6" fill="#1d284e"/>
    {Array.from({length:8},(_,j)=><circle key={j} cx={60+20*(j%4)} cy={45+18*Math.floor(j/4)} r="7" fill="#fffde1"/>)}
    <path d="M48 66 133 66 378 324H115Z" fill="white" opacity=".09"/>
    <path d="M0 228H55V370H0Z" fill="url(#netFC)"/>
    <path stroke="white" strokeWidth="10" d="M0 228H55V370" fill="none" strokeLinejoin="round"/>
    <circle cx="55" cy="228" r="6" fill={i?'#ff5a69':'#338aff'}/>
  </g>)}
 </>
})
