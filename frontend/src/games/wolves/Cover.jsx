import React from 'react'
export default function Cover(){
 return <svg viewBox="0 0 260 156" aria-hidden="true">
  <path fill="#292152" d="M0 0H260V156H0Z"/>
  <circle cx="137" cy="73" r="71" fill="#61477d"/>
  <circle cx="137" cy="73" r="60" fill="#ffdb94"/>
  {[18,55,78,217,243,193,34].map((x,i)=><path key={x} fill="#fff7cf" transform={'translate('+x+' '+(12+i*39%59)+')'} d="M0-5 1-1 4 0 1 1 0 5-1 1-4 0-1-1Z"/>)}
  <path fill="#80548b" d="M0 99 52 63 115 109 192 69 260 108V156H0Z"/>
  {[0,21,44,66,193,219,246].map((x,i)=><path key={x} fill="#191a40" transform={'translate('+x+' 158) scale('+(1+i*7%5/4)+')'} d="M0-54-10-29-6-31-15-12-9-16-20 0H20L9-16 15-12 6-31 10-29Z"/>)}
  <path fill="#151632" d="M0 141Q62 133 85 120L80 122 99 97 94 99 105 71 96 44 117 59 127 36 144 47 160 24 171 29 161 60 154 69 158 83 181 110 170 106 193 140 260 147V156H0Z"/>
  <path fill="#464074" d="M103 54 116 63 111 73ZM154 70 139 80 163 108 149 101 169 133 177 128 165 99 173 104 153 82Z"/>
  <path fill="#ffbf52" d="M126 59 137 56 132 62Z"/>
 </svg>
}
