import React from 'react'
import {line,Box,Tree} from '../build/Cover'

const ink={stroke:line,strokeWidth:1.8,strokeLinejoin:'round',strokeLinecap:'round'},glass='#bfe8ff'
// Khối xe 2.5D: kéo hình bên hông lùi ra sau để thấy nóc và độ dày.
const Solid=({d,c,thin})=><g {...ink}>{(thin?[[4,-3]]:[[13,-9],[9,-6],[5,-3.500]]).map(([x,y],k)=><path key={x} d={d} transform={`translate(${x} ${y})`} fill={c[1]} stroke={k?c[1]:line}/>)}<path d={d} fill={c[0]}/></g>
const Wheel=({x,r=11})=><g transform={`translate(${x} ${-r})`}><circle r={r} fill="#4a4f66" {...ink}/><circle r={r*.45} fill="#e9eef6"/><path d={`M${-r*.45} 0H${r*.45}M0 ${-r*.45}V${r*.45}`} stroke="#98a4b8" strokeWidth="1.500"/></g>
const Face=({x,y})=><g transform={`translate(${x} ${y})`} fill={line}><circle cx="-5" r="2"/><circle cx="5" r="2"/><path d="M-3 3.500Q0 6.500 3 3.500" fill="none" stroke={line} strokeWidth="1.700" strokeLinecap="round"/></g>
const cab='M12 -11V-54H30Q36 -54 38 -46L42 -32Q48 -30 48 -24V-11Z',cabGlass='M20 -32V-47H29Q32 -47 33 -43L36 -32Z'
const van='M-46 -11V-52Q-46 -58 -40 -58H22Q30 -58 34 -48L39 -32Q47 -30 47 -22V-11Z',vanGlass='M15 -32V-50H23Q27 -50 29 -45L33 -32Z'
// Mỗi dáng xe: các khối, kính, bánh xe, chỗ vẽ mặt cười, chỗ dán hình và phần vẽ thêm.
const shapes={
 bug:{body:['M-44 -11V-24Q-42 -33 -28 -35Q-20 -56 2 -56Q22 -55 28 -35Q45 -33 45 -20V-11Z'],glass:'M-21 -36Q-15 -49 -2 -50V-36ZM4 -36V-50Q17 -49 21 -36Z',wheels:[-25,26],face:[33,-25],mark:[0,-18]},
 trike:{body:['M-36 -13V-36H-12L-4 -54H26Q34 -52 34 -40V-13Z'],glass:'M-4 -36L1 -47H22V-36Z',wheels:[-24,22],face:[-24,-27],mark:[8,-19]},
 icecream:{body:[van],glass:vanGlass+'M-36 -48H4V-32H-36Z',wheels:[-27,28],face:[32,-23],mark:[-16,-19],more:<g {...ink}><path d="M-15 -84H3L-6 -64Z" fill="#f3b952"/><circle cx="-6" cy="-88" r="10" fill="#ffc2da"/></g>},
 open:{body:['M-47 -11V-28Q-45 -34 -34 -34H34Q48 -32 48 -18V-11Z'],wheels:[-27,28],face:[35,-24],mark:[0,-20],more:<g {...ink}><path d="M12 -35L2 -55" strokeWidth="4" stroke="#8fc9ee"/><path d="M-26 -35V-47Q-20 -51 -14 -47V-35Z" fill="#a9714d"/></g>},
 camper:{body:[van],glass:vanGlass+'M-37 -48H-22V-34H-37ZM-14 -48H2V-34H-14Z',wheels:[-27,28],face:[32,-23],mark:[-12,-20],more:<g {...ink}><path d="M-34 -64H16V-72H-34Z" fill="#8ed36b"/><path d="M-46 -29H38" stroke="#fff" strokeWidth="3"/></g>},
 fire:{body:['M-48 -11V-38H12V-11Z',cab],glass:cabGlass,wheels:[-30,28],face:[36,-22],mark:[-18,-24],more:<g {...ink}><path d="M-44 -50L16 -60M-44 -43L16 -53M-34 -52V-45M-18 -54V-47M-2 -57V-50" stroke="#e9eef6" strokeWidth="3"/><rect x="18" y="-63" width="12" height="8" rx="3" fill="#62b4f2"/></g>},
 race:{body:['M-48 -9V-20L-30 -24Q-12 -42 6 -35L20 -25L49 -18V-9Z'],glass:'M-12 -28Q-6 -36 4 -31L10 -26Z',wheels:[-28,29],face:[31,-17],mark:[-20,-17],more:<path d="M-50 -38H-30V-32H-50ZM-42 -32V-22" fill="#ffd45c" {...ink}/>},
 royal:{body:['M-46 -11V-34H-20V-58H20V-34H42Q49 -32 49 -22V-11Z'],glass:'M-14 -36V-52H-3V-36ZM3 -36V-52H14V-36Z',wheels:[-28,30],face:[36,-24],mark:[0,-20],more:<path d="M-4 -68V-80L2 -74L7 -83L12 -74L18 -80V-68Z" fill="#ffd45c" {...ink}/>},
 scooter:{body:['M-36 -14V-28H-6Q2 -18 12 -18L22 -46H30L36 -14Z'],wheels:[-24,28],face:[-22,-21],mark:[12,-12],more:<path d="M18 -50H32M-34 -33H-10" strokeWidth="6" {...ink} stroke="#7a4a2c"/>},
 tractor:{body:['M-4 -16V-36H38Q44 -35 44 -26V-16Z','M-36 -16V-60H0V-16Z'],glass:'M-29 -35V-53H-7V-35Z',wheels:[[-24,17],[30,10]],face:[30,-27],mark:[10,-24],more:<path d="M22 -38V-54" {...ink} strokeWidth="5"/>},
 forklift:{body:['M-38 -11V-34H10V-11Z'],wheels:[-26,2],face:[-14,-23],mark:[-30,-22],more:<g {...ink} fill="none" strokeWidth="4"><path d="M-30 -35V-62H6L12 -35"/><path d="M20 -6V-68M20 -8H48"/><path d="M26 -12H46V-32H26Z" fill="#f3c98b" strokeWidth="1.800"/></g>},
 truck:{body:['M-49 -11V-62H6V-11Z',cab],glass:cabGlass,wheels:[-32,28],face:[36,-22],mark:[-22,-36],two:true},
 dump:{body:['M-48 -18V-50H4L10 -18Z',cab],glass:cabGlass,wheels:[-30,28],face:[36,-22],mark:[-22,-31],two:true,more:<path d="M-42 -52Q-32 -68 -20 -62Q-8 -70 0 -52Z" fill="#c99b5c" {...ink}/>},
 crane:{body:['M-48 -11V-30H10V-11Z',cab],glass:cabGlass,wheels:[-32,28],face:[36,-22],mark:[-16,-20],more:<g {...ink}><path d="M-36 -32L-26 -32L30 -84L24 -90Z" fill="#ffc43d"/><path d="M27 -86V-66" fill="none"/><circle cx="27" cy="-62" r="4" fill="#e9eef6"/></g>},
 van:{body:[van],glass:vanGlass,wheels:[-27,28],face:[32,-23],mark:[-16,-34]},
 ladder:{body:[van],glass:vanGlass,wheels:[-27,28],face:[32,-23],mark:[-16,-34],more:<path d="M-40 -66H20M-40 -72H20M-32 -72V-66M-18 -72V-66M-4 -72V-66M10 -72V-66" {...ink} stroke="#d9952f" strokeWidth="2.600"/>},
 bus:{body:['M-52 -11V-58Q-52 -64 -46 -64H42Q49 -64 50 -56L52 -11Z'],glass:'M-45 -54H-28V-36H-45ZM-23 -54H-6V-36H-23ZM-1 -54H16V-36H-1ZM23 -54H42L45 -36H23Z',wheels:[-30,30],face:[39,-24],mark:[0,-24]}
}
const kinds={home:['scooter','#5fcfa4','#36997a','🏠'],farm:['tractor','#f0605a','#c03c3c','🌾'],factory:['forklift','#ffd24a','#d3a021',''],freight:['truck','#ff9d45','#d0722a','📦'],bistro:['icecream','#fff0d2','#d8bf94','🍜'],market:['van','#5fcfa4','#36997a','🛒'],port:['crane','#62b4f2','#3a82c0',''],tailor:['van','#ff9ac4','#d3648f','🧵'],recycle:['dump','#8ed36b','#5a9c3f','♻️'],energy:['ladder','#ffd24a','#d3a021','⚡'],build:['dump','#ffb13d','#d0832a',''],airport:['forklift','#45b6c9','#2b8597','🧳'],furniture:['truck','#d69c5c','#a5713a','🪵'],town:['bus','#a98bea','#7a5fc0','🏡']}
const old=['bug','trike','icecream','open','camper','fire','race','royal']
// Xe hoàn chỉnh, hoặc xe hỏng xám bụi khi `bare`.
export function Car({source,classic,paint,mark='',bare=false}){
 const k=kinds[source],name=k?k[0]:old[classic],v=shapes[name],c=bare?['#c9c3ba','#9a9388']:paint||[k[1],k[2]]
 return <g><ellipse cx="5" cy="1" rx="58" ry="9" fill="#26364a30"/>
 {v.body.map((d,i)=><Solid key={i} thin={name==='scooter'} d={d} c={v.two&&!i&&!bare?['#fff6e6','#dccbb0']:c}/>)}
 {v.glass&&<path d={v.glass} fill={bare?'#8b93a5':glass} {...ink}/>}{v.more}
 {v.wheels.map((w,i)=>Array.isArray(w)?<Wheel key={i} x={w[0]} r={w[1]}/>:<Wheel key={i} x={w}/>)}
 <g transform={`translate(${v.face})`}><Face x={0} y={0}/></g>
 {(mark||k?.[3]&&!bare)&&<text x={v.mark[0]} y={v.mark[1]+5} textAnchor="middle" fontSize="15">{mark||k[3]}</text>}
 {bare&&<path d="M-30 -26l8 6M-34 -20l8 2M2 -28l7 -5" stroke="#7d756a" strokeWidth="2" strokeLinecap="round"/>}</g>
}
// Bánh răng, tâm ở gốc tọa độ, một răng nằm đúng hướng 0 độ.
export function gearPath(r,n,tall=.17){
 const at=(a,d)=>(Math.cos(a)*d).toFixed(3)+' '+(Math.sin(a)*d).toFixed(3),step=2*Math.PI/n
 return 'M'+Array.from({length:n},(_,k)=>{const a=k*step;return [at(a-step*.32,r-tall),at(a-step*.15,r+tall),at(a+step*.15,r+tall),at(a+step*.32,r-tall)].join('L')}).join('L')+'Z'
}
export const Mechanic=({x,y,c='#4f8fe0'})=><g transform={`translate(${x} ${y})`}><g className="gx-bob" {...ink}><ellipse cy="3" rx="11" ry="4" fill="#26364a2b" stroke="none"/><path d="M-9 2V-10Q0 -16 9 -10V2Z" fill={c}/><circle cy="-20" r="10" fill="#ffe0bd"/><path d="M-11 -21Q-10 -33 0 -33T11 -21L17 -20Z" fill={c}/><g stroke="none" fill={line}><circle cx="-3.500" cy="-18" r="1.600"/><circle cx="4" cy="-18" r="1.600"/></g><path d="M10 -8L17 -17" stroke="#98a4b8" strokeWidth="4"/></g></g>
export default function GarageCover(){
 return <svg viewBox="0 0 260 156" aria-hidden="true"><rect width="260" height="156" fill="#cfe9fb"/><circle cx="232" cy="24" r="13" fill="#ffdc5a"/>
 <path d="M0 96Q70 74 140 90T260 84V156H0Z" fill="#a9de8f"/><path d="M0 122Q130 104 260 120V156H0Z" fill="#c9cfdb"/>
 <g {...ink}><path d="M26 118V52H176V118Z" fill="#eaf3ff"/><path d="M176 118V52L204 40V106Z" fill="#b7cbe3"/><path d="M18 54L46 34H212L184 54Z" fill="#4f8fe0"/><path d="M38 118V68H98V118ZM108 118V68H166V118Z" fill="#5a6580"/><path d="M38 68H98V76H38ZM108 68H166V76H108Z" fill="#ffd45c"/></g>
 <g fill="#f3a93c" stroke={line} strokeWidth=".09" strokeLinejoin="round"><path transform="translate(116 32) scale(17)" d={gearPath(1,10)}/><path transform="translate(146 22) scale(11) rotate(18)" d={gearPath(1,10)}/></g><circle cx="116" cy="32" r="6" fill="#fff"/><circle cx="146" cy="22" r="4" fill="#fff"/>
 <g transform="translate(74 140) scale(.85)"><Car classic={0} paint={['#f0605a','#c03c3c']} mark="🌸"/></g><g transform="translate(190 146) scale(.82)"><Car source="town"/></g><Mechanic x={132} y={144}/><Tree x={244} y={120} s={.9}/></svg>
}
export {Box,Tree,line}
