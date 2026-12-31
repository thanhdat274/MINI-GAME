import React,{memo} from 'react'
import {home,evenServe,inBox,progress,position,windowOf,shots} from './rules.mjs'
import Weather from '../../Weather'
import {Shuttle} from './Cover'
const palette=[['#1e86b6','#ffe5a2','#277a85'],['#171542','#874db3','#30316d'],['#773f90','#ffbb77','#744466']]
const Arena=memo(function Arena({court}){
 const [sky,light,hill]=palette[court]
 return <g>
 <defs>
 <linearGradient id="birdSky" x2="0" y2="1"><stop stopColor={sky}/><stop offset="1" stopColor={light}/></linearGradient>
 <pattern id="birdFence" width="10" height="9" patternUnits="userSpaceOnUse"><path d="M0 9V0H10" stroke="#fff" strokeWidth="1.2" fill="none"/></pattern>
 </defs>
 <rect width="960" height="360" fill="url(#birdSky)"/>
 <circle cx="745" cy="121" r="63" fill="#fff3bf" opacity=".9"/>
 {Array.from({length:32},(_,i)=><circle key={i} cx={37*i%960} cy={i*67%177} r={i%3+1} fill="white" opacity=".45"/>)}
 <path fill={hill} opacity=".6" d="M0 206L133 97 224 171 278 141 504 267 654 155 689 188 821 85 960 161V365H0Z"/>
 <path fill={hill} d="M0 164L188 258 304 202 448 260 534 205 657 249 960 141V350H0Z"/>
 <path fill="#15344f" d="M0 248L337 290H623L960 248V352H0Z"/>
 {Array.from({length:86},(_,i)=><circle key={i} cx={i%43*23} cy={267+Math.min(41,Math.abs(i%43)*3,(42-i%43)*3)+Math.floor(i/43)*17} r="6" fill={['#ffc672','#98dede','#f48e85','#eee'][i*17%4]} opacity=".7"/>)}
 <path fill="#102b48" d="M0 328H960V475H0Z"/>
 <path d="M38 346H922L960 447H0Z" fill="#12877d"/>
 <path d="M10 399H950L960 447H0Z" fill="#10726f"/>
 <path d="M20 438L54 352H906L940 438ZM480 352V438M320 352L310 438M640 352L650 438M37 395H923" stroke="#adffe5" strokeWidth="3" fill="none"/>
 <path d="M468 278L492 292V431L468 356Z" fill="#163346"/>
 <path d="M468 278L492 292V431L468 356Z" fill="url(#birdFence)" stroke="#abd5db" strokeWidth="2"/>
 <path d="M468 278L492 292V431" fill="none" stroke="white" strokeWidth="6"/>
 </g>
})
function Athlete({x,floor,i,active,jump,angle,run,label}){
 const shirt=['#36cfff','#ff8651','#3879ff','#ff515c'][i],dir=i%2?-1:1
 return <g transform={'translate('+x+' '+floor+')'}>
 <ellipse rx="39" ry="8" fill="#063a4b77"/>
 <g transform={'translate(0 '+(-jump)+') scale('+dir+' 1)'} stroke="#132644" strokeLinecap="round" strokeLinejoin="round">
 <path d={'M-5 -42L'+(-19-run)+' -7M4 -42L'+(17+run)+' -7'} strokeWidth="15"/>
 <path d={'M'+(-24-run)+' -5h15M'+(12+run)+' -5h15'} strokeWidth="9" stroke="white"/>
 <path d="M-18 -66L-31 -42" strokeWidth="12" stroke="#ffbd88"/>
 <path d="M-20 -38L-18 -70Q0 -84 18 -70L21 -38Z" strokeWidth="4" fill={shirt}/>
 <path d="M-15 -60L0 -50L15 -60" stroke="white" strokeWidth="5" fill="none"/>
 <g transform={'translate(12 -65) rotate('+angle+')'}>
 <path d="M0 0L28 9" stroke="#ffbe8e" strokeWidth="12"/>
 <path d="M27 11L57 -28" strokeWidth="6"/>
 <ellipse transform="rotate(38 62 -37)" cx="62" cy="-37" rx="14" ry="21" strokeWidth="4" fill="url(#birdFence)" stroke="#ffde75"/>
 </g>
 <circle cy="-97" r="28" fill="#ffbf90" strokeWidth="4"/>
 <path d="M-26 -88Q-37 -109 -20 -122L-26 -129Q15 -136 29 -112L6 -115L-11 -102L-18 -90Z" fill="#233454" strokeWidth="3"/>
 <path d="M-26 -108H26" stroke={shirt} strokeWidth="8"/>
 <circle cx="14" cy="-96" r="3"/><path d="M10 -85h7" strokeWidth="3"/>
 </g>
 <text y={-142-jump} textAnchor="middle" fontWeight="900" fontSize="22" fill={active?'#ffef66':'white'} stroke="#123049" strokeWidth="5" paintOrder="stroke">{active?'▼ ':''}{label.slice(0,11)}</text>
 </g>
}
export default function Court({g,t,names,court}){
 const u=progress(g,t),p=position(g,t),a=position(g,t-18)
 const ready=u>=windowOf(g),before=t<g.at
 return <div className="layers">
 <svg viewBox="0 0 960 475" aria-hidden="true"><Arena court={court}/></svg>
 <svg viewBox="0 0 960 475" aria-label="Sân cầu lông">
 {names.map((name,i)=>{
  const active=g.receiver===i,dir=i%2?-1:1
  const x=home(i,g.size)
  // Lúc giao cầu đứng đúng ô: ô phải của đội Xanh ở gần người xem, của đội Cam ở phía xa.
  const spot=i<2?382:411,right=inBox(g,i%2,true)===i&&(g.size===4||evenServe(g)),box=right===(i%2===0)?411:382
  const floor=g.serving===undefined||g.rally?spot:box+(spot-box)*u
  const move=active?Math.min(1,u/windowOf(g)):0
  const follow=g.hitter===i?Math.max(0,1-u*3):0
  const weight=move+follow
  const contact=active?position(g,Math.max(t,g.at+g.ms*windowOf(g))):{x:g.from,y:g.y}
  const dy=contact.y-floor+65
  const jump=Math.max(0,-dy-60)
  const arm=Math.asin(Math.max(-1,Math.min(1,(dy+jump)/72)))
  const angle=-30+weight*(61+arm*180/Math.PI)+Math.sin(follow*Math.PI)*80
  const reach=contact.x-dir*(12+72*Math.cos(arm))
  const px=Math.max(48,Math.min(912,x+(reach-x)*weight))
  return <Athlete key={i} i={i} floor={floor} label={name} active={active} x={px} jump={jump*weight} angle={angle} run={Math.sin(u*28)*7*Math.sin(weight*Math.PI)} />
 })}
 {!before&&<>
 {Array.from({length:10},(_,i)=>{
 const v=position(g,t-i*14)
 return <circle key={i} cx={v.x} cy={v.y} r={(11-i)*(g.kind===3?1.8:1)} opacity={.75-i*.07} fill={['#f8ffcf','#9fffe9','#ff8152','#e286ff'][g.kind]}/>
 })}
 <Shuttle {...p} a={Math.atan2(p.y-a.y,p.x-a.x)*180/Math.PI} s={1.35}/>
 <circle cx={g.to} cy="395" r="13" fill="none" stroke="#ffeb76" strokeWidth="4"/>
 </>}
 <Weather kind={g.weather} w={960} h={475} right={g.wind>0}/>
 {g.weather===1&&<g transform={'translate(480 '+(before?116:92)+')'}><g className="wxSign"><rect x="-74" y="-22" width="148" height="32" rx="16" fill="#102543cc"/><text textAnchor="middle" fontSize="18" fontWeight="800" fill="#fff">{(g.wind>0?'Gió ':'')+(g.wind>0?'→→→':'←←←').slice(0,Math.abs(g.wind)>.75?3:2)+(g.wind>0?'':' Gió')}</text></g></g>}
 <g transform="translate(480 36)">
 <rect x="-210" y="-28" width="420" height="50" rx="25" fill="#102543dd"/>
 <text textAnchor="middle" fontSize="24" fontWeight="900" y="6" fill={ready?'#95ffe1':'white'}>{before?g.reason||'Chuẩn bị giao cầu':shots[g.kind]+'  ·  '+(ready?'ĐÁNH NGAY':'Chờ cầu sang')}</text>
 {before&&g.server!==undefined&&<text textAnchor="middle" fontSize="18" fontWeight="800" y="46" fill="white" stroke="#102543" strokeWidth="5" paintOrder="stroke">{names[g.server].slice(0,14)} giao từ ô {evenServe(g)?'phải':'trái'}, chéo sân</text>}
 </g>
 </svg>
 </div>
}
