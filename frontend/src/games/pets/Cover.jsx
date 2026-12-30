import React from 'react'
const coats=['#70df99','#ff9361','#61ceff','#ffd956','#b1df62','#ff7165','#8ba8ff','#ffbe64','#47cba9','#f36077','#51dedf','#ecc060']
export function Pet({id,form=0}){
 const c=coats[id],kind=id%4
 return <svg viewBox="0 0 154 150" aria-hidden="true">
 <ellipse cx="78" cy="136" rx="52" ry="8" fill="#15234833"/>
 <g stroke="#21324a" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" fill={c}>
 {form>0&&<path fill={form===2?'#ffdc70':'#f9f6ec'} d="M66 121Q15 121 5 66L30 79 18 45 76 95 139 43 123 81 149 65Q132 128 88 121Z"/>}
 <path d="M100 111Q144 106 135 64Q163 122 99 129Z"/>
 <path d="M49 91Q24 140 61 134L77 129 96 135Q128 138 105 90Z"/>
 <ellipse cx="77" cy="112" rx="19" ry="17" fill="#fff1d9" stroke="none"/>
 {kind===0?<path d="M65 51Q22 51 20 10Q56 12 75 40Q79 13 127 12Q121 46 86 52Z"/>:kind===1?<path d="M35 73L13 17Q48 12 63 44H94Q103 15 141 17L119 71Z"/>:kind===2?<path d="M46 59Q-6 27 14 84L44 97H113L144 82Q156 31 113 52Z"/>:<path d="M38 70L8 37 38 40 30 8 72 52H87L124 8 119 42 148 34 113 75Z"/>}
 {id>=8&&<path fill="#ffebad" d="M42 55L32 11 63 48H96L119 9 113 58Z"/>}
 <path d="M25 77C25 19 128 19 128 77C134 122 19 122 25 77Z"/>
 <path fill="#fff4d9" stroke="none" d="M32 79Q43 56 77 78Q110 56 121 79C129 113 26 113 32 79Z"/>
 <path fill="#fff2b6" d={['M77 64Q57 46 82 41Q94 54 77 64Z','M78 39L88 57 76 64 66 56Z','M62 52Q74 37 93 48L77 61Z','M83 37L64 55H75L71 67 91 49H79Z'][kind]} strokeWidth="2"/>
 {[51,102].map(x=><g key={x}><ellipse cx={x} cy="77" rx="7" ry={id>=4?10:8} fill="#192838"/><circle cx={x+2} cy="73" r="4" fill="white" stroke="none"/><ellipse cx={x} cy="93" rx="8" ry="3" fill="#ff9d93" stroke="none"/></g>)}
 <path d="M67 88Q72 96 77 88Q82 96 87 88" strokeWidth="3" fill="none"/>
 {id>=4&&<path d="M47 110Q78 130 107 110L92 127 77 120 62 129Z" fill="#fa6f63" strokeWidth="3"/>}
 {form===2&&<path fill="#ffdf5a" d="M54 35L48 9 67 20 77 3 88 20 107 9 100 35Z"/>}
 </g></svg>
}
export default function PetsCover(){
 return <svg viewBox="0 0 260 156" aria-hidden="true">
 <rect width="260" height="156" fill="#228887"/>
 <circle cx="130" cy="78" r="75" fill="#ffdf89"/>
 <path fill="#125856" d="M0 15Q35 13 60 75L14 58 65 130 207 127 243 61 196 87Q228 26 260 25V156H0Z"/>
 {[2,1,0].map((id,i)=><svg key={id} x={[0,152,62][i]} y={i===2?4:49} width={i===2?136:108} height={i===2?148:108}><Pet id={id} form={i===2?2:0}/></svg>)}
 </svg>
}
