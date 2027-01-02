import React from 'react'

export const line='#3d3f5c'
// Khối 2.5D, tâm đáy ở gốc tọa độ. Màu gồm mặt trên, mặt trái, mặt phải.
export const Box=({w,h,x=0,y=0,c})=><g transform={`translate(${x} ${y})`} stroke={line} strokeWidth="1.8" strokeLinejoin="round">
 <path d={`M${-w} 0L0 ${w/2}V${w/2-h}L${-w} ${-h}Z`} fill={c[1]}/><path d={`M${w} 0L0 ${w/2}V${w/2-h}L${w} ${-h}Z`} fill={c[2]}/><path d={`M${-w} ${-h}L0 ${w/2-h}L${w} ${-h}L0 ${-w/2-h}Z`} fill={c[0]}/></g>
// Tường sáng, tường tối, mái sáng, mái tối của từng loại công trình.
const paint={home:['#fff1d0','#e6c78f','#ff8a72','#d9604a'],farm:['#fff','#e0d3c0','#e8574a','#b93a31'],factory:['#dfe8f2','#a9b8cb','#5f8fc4','#3f6797'],freight:['#ffe6b8','#dcb56c','#ffb13d','#d0832a'],bistro:['#fff0e0','#e8c6a4','#ff8548','#c95a2a'],market:['#eaf7ee','#b5d6c0','#3fae7c','#2a7f59'],port:['#fff','#cfdbe8','#e8574a','#b93a31'],tailor:['#fff0f5','#eac3d3','#ff8fb8','#c9557f'],recycle:['#eefadf','#bfdca5','#6fb04f','#4b8434'],energy:['#fff6d2','#e0c77c','#ffcb3d','#cf8f1b'],garage:['#eaf3ff','#b7cbe3','#4f8fe0','#3567ad'],airport:['#f4fbff','#bcd6e6','#45b6c9','#2b8597'],furniture:['#fff3df','#e8c79c','#c98646','#98602c'],town:['#f1ebff','#c9b9ec','#9a7be0','#7455bb']}
const Face=({x,y})=><g transform={`translate(${x} ${y})`}><circle cx="-5" r="2" fill={line}/><circle cx="5" r="2" fill={line}/><path d="M-3 3.500Q0 6.500 3 3.500" fill="none" stroke={line} strokeWidth="1.700" strokeLinecap="round"/></g>
// Nhà hoàn chỉnh, hoặc phần thô có giàn giáo khi `bare`. Cỡ lớn thì cao và rộng hơn.
export function Building({source,size=0,bare=false}){
 const [wall,shade,roof,dark]=bare?['#e3ddd3','#b9b1a4','#cfc7ba','#a39a8c']:paint[source],w=32+size*5,floor=23,h=floor*(size+1)+5
 const side=dir=><g transform={`translate(0 ${w/2}) skewY(${dir<0?26.565:-26.565})`} stroke={line} strokeWidth="1.500">
  {Array.from({length:size+1},(_,f)=>[.3,.7].map(k=>!(dir<0&&!f)&&<rect key={f+':'+k} x={dir*w*k-5} y={-f*floor-20} width="10" height="12" rx="2" fill={bare?'#7c8296':'#9fdcff'}/>))}
  {dir<0&&(bare?<rect x={-w/2-7} y="-20" width="14" height="20" fill="#7c8296"/>:<><Face x={-w/2} y={-16}/><path d={`M${-w/2-6} 0v-6q6 -5 12 0v6Z`} fill="#a9714d"/></>)}</g>
 return <g strokeLinejoin="round" strokeLinecap="round"><ellipse cx="4" cy="4" rx={w+9} ry={w/2+6} fill="#26364a2b"/>
 <Box w={w} h={h} c={[bare?'#d5cdc0':roof,wall,shade]}/>{side(-1)}{side(1)}
 {bare?<g stroke="#d9952f" strokeWidth="3" fill="none"><path d={`M${-w-5} 4V${-h-10}M0 ${w/2+6}V${w/2-h-8}M${w+5} 4V${-h-10}`}/>{Array.from({length:size+2},(_,f)=><path key={f} d={`M${-w-5} ${-f*floor}L0 ${w/2+2-f*floor}L${w+5} ${-f*floor}`} strokeWidth="2.200"/>)}</g>
 :source==='port'?<g stroke={line} strokeWidth="1.800"><path d={`M-13 ${-h-4}V${-h-28}H13V${-h-4}Q0 ${-h+5} -13 ${-h-4}Z`} fill="#fff"/><path d={`M-13 ${-h-13}H13V${-h-20}H-13Z`} fill={roof}/><path d={`M-17 ${-h-28}L0 ${-h-43}L17 ${-h-28}Z`} fill="#ffd45c"/></g>
 :source==='factory'||source==='energy'?<g><Box w={11} h={20} x={w*.3} y={-h-3} c={[roof,wall,dark]}/><Box w={9} h={10} x={-w*.35} y={-h} c={['#ffd45c','#f0b13a','#cf8f1b']}/></g>
 :<g stroke={line} strokeWidth="1.800"><path d={`M${-w-4} ${-h+1}L0 ${w/2-h+3}L0 ${-h-w*.62}Z`} fill={roof}/><path d={`M${w+4} ${-h+1}L0 ${w/2-h+3}L0 ${-h-w*.62}Z`} fill={dark}/><path d={`M0 ${-h-w*.62}v-9l10 4l-10 4`} fill="#ffd45c"/></g>}</g>
}
// Cần cẩu tháp, chân ở gốc tọa độ. Móc lắc nhẹ.
export const Crane=()=><g stroke={line} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
 <Box w={17} h={8} c={['#dfe5ee','#c3ccd8','#98a4b8']}/><path d="M-6 -6V-128H6V-6Z" fill="#ffc43d"/><path d="M-6 -12L6 -28L-6 -44L6 -60L-6 -76L6 -92L-6 -108L6 -124" fill="none"/>
 <path d="M-46 -134H92L86 -126H-46Z" fill="#ffc43d"/><path d="M-4 -134L0 -156L4 -134M0 -156L74 -134M0 -156L-40 -134" fill="none"/><path d="M-46 -136H-28V-116H-46Z" fill="#98a4b8"/><path d="M5 -126H23V-106H5Z" fill="#9fdcff"/>
 <g className="cx-hook"><path d="M70 -126V-88" fill="none"/><path d="M58 -88H82V-76H58Z" fill="#e0764f"/></g></g>
export const Tree=({x,y,s=1})=><g transform={`translate(${x} ${y}) scale(${s})`} stroke={line} strokeWidth="1.800"><ellipse cx="2" cy="2" rx="14" ry="5" fill="#26364a2b" stroke="none"/><path d="M-3 2V-10H3V2Z" fill="#a9714d"/><circle cy="-19" r="13" fill="#5fae52"/><circle cx="-4" cy="-23" r="4" fill="#8ed36b" stroke="none"/></g>
export const Worker=({x,y})=><g transform={`translate(${x} ${y})`}><g className="cx-bob" stroke={line} strokeWidth="1.700" strokeLinejoin="round"><path d="M-8 2V-9Q0 -15 8 -9V2Z" fill="#ff9a4d"/><circle cy="-18" r="9" fill="#ffe0bd"/><path d="M-11 -20Q-9 -31 0 -31T11 -20Z" fill="#ffd21f"/><g stroke="none" fill={line}><circle cx="-3.500" cy="-16" r="1.500"/><circle cx="3.500" cy="-16" r="1.500"/></g></g></g>
export default function BuildCover(){
 return <svg viewBox="0 0 260 156" aria-hidden="true"><rect width="260" height="156" fill="#cfe9fb"/><circle cx="226" cy="28" r="14" fill="#ffdc5a"/>
 <path d="M20 40q8 -14 24 -5q14 -10 24 4q16 2 10 14H22q-13 -3 -2 -13Z" fill="#fff"/><path d="M0 92Q70 66 140 86T260 78V156H0Z" fill="#a9de8f"/><path d="M0 118Q130 96 260 116V156H0Z" fill="#e8c68c"/>
 <g transform="translate(58 128) scale(.8)"><Crane/></g><g transform="translate(150 122)"><Building source="town" size={1}/></g><g transform="translate(217 126) scale(.9)"><Building source="farm"/></g><g transform="translate(95 138) scale(.72)"><Building source="market" size={1} bare/></g>
 <Worker x={185} y={148}/><Tree x={242} y={146} s={.8}/><Tree x={18} y={142} s={.9}/></svg>
}
