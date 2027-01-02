import React from 'react'
import {points} from './rules.mjs'

function Cloud({x,y}){
 return <path transform={'translate('+x+' '+y+')'} fill="#fffef1" d="M-33 7a12 12 0 0 1 12-14A19 19 0 0 1 14-9a15 15 0 0 1 18 19Q0 16-33 7"/>
}
function Star({x,y,c='#ffdf59',s=1}){
 return <path transform={'translate('+x+' '+y+') scale('+s+')'} fill={c} d="M0-22 7-8 23-5 11 6 14 22 0 14-14 22-11 6-23-5-7-8Z"/>
}
function Flower({x,y,c}){
 return <g transform={'translate('+x+' '+y+')'}><path d="M0 0v30q-22 0-19-13Q0 18 0 30q0-15 18-16Q20 30 0 30" fill="#277852" stroke="#277852" strokeWidth="3"/>
 {[0,60,120,180,240,300].map(a=><ellipse key={a} cy="-11" rx="7" ry="10" fill={c} transform={'rotate('+a+')'}/>)}<circle r="8" fill="#ffba31"/></g>
}
function Tree({x,y}){
 return <g transform={'translate('+x+' '+y+')'}><ellipse cy="72" rx="47" ry="9" fill="#47894e"/><path d="M-11 74-7 5H9L13 74" fill="#8e4b33"/>
 <circle r="52" fill="#208758"/><circle cx="-9" cy="-11" r="43" fill="#4db953"/><circle cx="-21" cy="-23" r="22" fill="#83d55c"/>
 <path d="M-39 9q10-8 17 0M12-27q9-9 16-2" fill="none" stroke="#1a8759" strokeWidth="5" strokeLinecap="round"/></g>
}
function Farm({v}){
 return <>
 <rect width="480" height="320" fill="#80d9f5"/>
 <circle cx="53" cy="46" r="25" fill={v(0)?'#ff784e':'#ffe158'}/>
 <Cloud x="168" y="53"/>{v(1)&&<circle cx="168" cy="53" r="7" fill="#7fd8f6"/>}
 <path d="M280 43q8-12 15 0q7-12 15 0M215 74q6-8 12 0q6-8 12 0" stroke="#32537a" strokeWidth="4" fill="none"/>
 {v(2)&&<path d="M283 26q6-9 12 0q6-9 12 0" stroke="#32537a" strokeWidth="4" fill="none"/>}
 <path d="M424 55Q376 76 434 91T406 129" stroke="#fff" fill="none" strokeWidth="3"/>
 <path d="M424 27l22 21-22 31-22-31Z" fill="#fb5269"/><path d="M424 27l22 21-22 31Z" fill={v(3)?'#5747be':'#ffda55'}/>
 <path fill="#4caa80" d="M0 160Q100 53 208 160Q360 32 480 148V320H0"/>
 <path fill="#91ce55" d="M0 182Q213 137 480 191V320H0"/>
 <path fill="#f4cf83" d="M223 194Q176 231 246 257T202 320H340Q383 291 291 252T261 194"/>
 <Tree x={59} y={145}/><Tree x={405} y={144}/>
 <g fill="#ff4b3d" stroke="#a13338" strokeWidth="2">{[[36,122],[88,128],[376,124],[434,160],[418,111],...v(4)?[]:[[68,152]]].map(([x,y])=><circle key={x} cx={x} cy={y} r="10"/>)}</g>
 {v(7)?<Star x={393} y={147} s={.65}/>:<circle cx="393" cy="147" r="11" fill="#ffcf36"/>}
 <path fill="#ffedbd" d="M143 139L226 83L310 139V212H143Z"/>
 <path d="M266 113V79H287V132" fill="#974438"/>
 <path d="M129 145L226 70L324 145H298L226 95L153 145Z" fill="#d13d54"/>
 <path fill="#b35e41" d="M207 212v-42a20 20 0 0 1 40 0v42"/><circle cx="238" cy="188" r="3" fill="#ffdb57"/>
 <circle cx="175" cy="133" r="11" fill={v(5)?'#f8576e':'#2486af'}/>
 <rect x="256" y="152" width="34" height="34" rx="4" fill="#429dc0" stroke="#894633" strokeWidth="4"/>
 <path stroke="#fff5cd" strokeWidth="4" d={v(6)?'M273 152v34':'M273 152v34M256 169h34'}/>
 <path fill="#72b947" d="M0 292Q130 255 191 320H0M310 320Q389 266 480 277V320"/>
 <Flower x={51} y={260} c={v(8)?'#ff5e99':'#fff'}/><Flower x={110} y={282} c="#ffdd53"/>
 <Flower x={419} y={252} c={v(11)?'#8a53d7':'#ff735b'}/>
 <path d="M146 263q25-44 55 0" fill="#f54c43"/><rect x="167" y="263" width="14" height="18" rx="4" fill="#fff1c6"/>
 {!v(9)&&<circle cx="175" cy="254" r="6" fill="white"/>}
 <ellipse cx="297" cy="272" rx="19" ry="10" fill={v(10)?'#98654a':'#fff2b5'}/>
 </>
}
function Sea({v}){
 return <>
 <rect width="480" height="320" fill="#38c9d5"/>
 <path fill="#1e9dc7" d="M0 108Q90 75 219 118T480 96V320H0"/>
 <path fill="#177ab0" d="M0 192Q132 154 262 183T480 157V320H0"/>
 <path fill="#affbfa" opacity=".25" d="M50 0h80L42 200H0M210 0h40L130 220H97M410 0h70L335 218H271"/>
 <path fill="#f2bf73" d="M0 235Q108 206 232 240T480 216V320H0"/>
 <path fill="#ffe1a1" d="M0 253Q100 230 190 262T480 241V320H0"/>
 {[[31,86],[74,81],[212,43],[264,84],[376,98],[431,113],[124,181],[312,195],[341,133],[235,209],...v(0)?[]:[[53,46]]].map(([x,y])=><circle key={x} cx={x} cy={y} r={x===53?16:7} fill="none" stroke="#cbffff" strokeWidth="3"/>)}
 {[[168,53,1],[293,40,2],[424,54,3],[68,152,4],[273,168,6],[393,147,7]].map(([x,y,i])=><g key={i} transform={'translate('+x+' '+y+') scale('+(i%2?1:-1)+' 1)'}>
 <path fill="#ff9251" d="M-18 0-40-19V19Z"/><ellipse rx="29" ry="19" fill={v(i)&&i!==4&&i!==7?['','#f35b97','#ffd141','#b494fd','','','#fb8455'][i]:i%2?'#ffbc39':'#82ec90'}/>
 {(!v(i)||i===2)&&<path d="M-8-17q-8 16 0 34" stroke="#fffbde" strokeWidth="8" fill="none"/>}
 {v(i)&&i===7&&<path d="M-19 0 0-10V10Z" fill="#bc4165"/>}
 <circle cx="13" cy="-3" r="7" fill="white"/><circle cx="15" cy="-4" r="4" fill="#162b53"/></g>)}
 <g stroke="#ed786d" strokeWidth="9" fill="none" strokeLinecap="round">{[149,164,180,195].map(x=><path key={x} d={'M'+x+' 154q-14 21 2 36t-4 23'}/>)}</g>
 <path d="M125 158a47 52 0 0 1 94 0q-12 16-24 0-12 16-24 0-12 16-24 0-12 16-22 0" fill="#ff95ac"/>
 <circle cx="158" cy="137" r="5" fill="#573566"/><circle cx="187" cy="137" r="5" fill="#573566"/>
 {v(5)&&<Star x={174} y={121} s={.5}/>}
 {[13,108,225,357,466].map(x=><path key={x} transform={'translate('+x+' 254)'} d="M0 0q-32-56-12-87Q15-63 0 0Q7-53 30-52Q36-16 0 0" fill="#2aa87a"/>)}
 <Star x={51} y={260} c={v(8)?'#a35ad4':'#ff7251'}/><Star x={297} y={272} c={v(10)?'#ff7251':'#58b3da'}/>
 {[174,419].map((x,i)=><g key={x} transform={'translate('+x+' 252)'}><path d="M-24 0a24 22 0 0 1 48 0L7 21H-7Z" fill="#fdf1df"/><path d={v(i?11:9)?'M0-19V16':'M-13-15 0 16 13-15'} stroke="#f08379" strokeWidth="5" fill="none"/></g>)}
 </>
}
function Space({v}){
 return <>
 <rect width="480" height="320" fill="#252057"/>
 <path fill="#493478" d="M0 66Q110 136 244 48T480 28V119Q371 58 244 127T0 143"/>
 {Array.from({length:56},(_,i)=><circle key={i} cx={i*83%480} cy={i*i*17%207} r={i%3+1} fill="#e2e2ff"/>)}
 <circle cx="53" cy="46" r="28" fill="#ffd677"/>{v(0)&&<circle cx="64" cy="40" r="21" fill="#252057"/>}
 <Star x={168} y={53} c={v(1)?'#ff7299':'#ffe474'}/>
 <Star x={293} y={40} c={v(2)?'#44d4f2':'#fff'}/>
 <circle cx="424" cy="54" r="33" fill="#fc9170"/><ellipse cx="424" cy="54" rx="48" ry="10" fill="none" stroke={v(3)?'#60ecdf':'#ffdf82'} strokeWidth="7" transform="rotate(-23 424 54)"/>
 <path d="M0 217Q190 171 480 214V320H0" fill="#a398d8"/>
 <path d="M0 280Q239 219 480 267V320H0" fill="#8175bc"/>
 {[51,174,297,419].map((x,i)=><g key={x}><ellipse cx={x} cy={points[i+8][1]} rx="30" ry="14" fill="#6459a1"/>{v(i+8)?(i%2?<Star x={x} y={points[i+8][1]} s={.7}/>:<path d="M-18 9-13-9 3-17 18 9Z" fill={i?'#d6b1fa':'#7af1ea'} transform={'translate('+x+' '+points[i+8][1]+')'}/>):<ellipse cx={x} cy={points[i+8][1]+4} rx="21" ry="7" fill="#9d8ccf"/>}</g>)}
 <path fill="#e6f6ff" d="M41 192Q27 112 68 80Q107 113 94 192Z"/><path fill="#ff5169" d="M48 107 68 79 88 107M40 154 18 197 43 187M95 154 116 197 94 187"/>
 <circle cx="68" cy="152" r="18" fill={v(4)?'#ffb634':'#3288be'}/><path d="M51 193 68 228 85 193" fill="#ffbc37"/>
 <path fill="#58c9ec" d="M140 133a35 36 0 0 1 70 0"/><ellipse cx="175" cy="138" rx="51" ry="15" fill="#ad8ae6"/>
 <circle cx="175" cy="134" r="10" fill={v(5)?'#f66a89':'#fff784'}/>
 <path d="M238 224V158a36 36 0 0 1 72 0V224Z" fill="#eef4ff"/><rect x="245" y="150" width="56" height="34" rx="16" fill="#202654"/>
 <g fill="#59e6ef"><circle cx="261" cy="166" r="5"/>{v(6)?<rect x="278" y="164" width="13" height="4"/>:<circle cx="284" cy="166" r="5"/>}</g>
 <path stroke="#dee5ff" strokeWidth="6" d="M370 222V119"/><path fill={v(7)?'#47d7d6':'#ff6386'} d="M373 122h61l-14 23 14 23h-61Z"/>
 <Star x={393} y={145} s={.55}/>
 </>
}
function Art({scene,targets=[]}){
 const Picture=[Farm,Sea,Space][scene]
 return <Picture v={i=>targets.includes(i)}/>
}

export default React.memo(Art)
