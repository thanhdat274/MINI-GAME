import React from 'react'
import {fish,tier} from './rules.mjs'
export function Fish({id}){
 const color=fish[id][2]
 return <g stroke="#152947" strokeWidth="2.6" strokeLinejoin="round">
  <path d="M-28 1-54-18-50 2-54 19Z" fill={color}/>
  <path d="M-20-10Q-16-30 7-26L18-10M-19 10Q-14 29 10 24L18 10" fill={color}/>
  <g transform={'scale(1 '+[1,1.2,.8,1.15,.88,1.25][id%6]+')'}>
   <path d="M-35 0Q-12-31 17-18 32-13 38 0 9 39-35 0Z" fill={color}/>
   <path d="M-27 5Q3 17 35 0 9 34-27 5Z" stroke="none" fill="#ffffff88"/>
   {id%3===0?<path d="M-16-13Q-8-4-16 11M-2-18Q6-2-2 17" fill="none" stroke="#ffffff99" strokeWidth="6"/>:
   <g stroke="none" fill="#ffffff99"><circle cx="-14" cy="-5" r="4"/><circle cy="-11" r="3"/><circle cx="-6" cy="1" r="2.5"/></g>}
   <path d="M5 4Q1 16-12 10Q-6 0 5 4Z" fill={color}/>
   <circle cx="20" cy="-5" r="7" fill="white"/><circle cx="22" cy="-5" r="3.4" fill="#192747" stroke="none"/>
   <path d="M26 5q3 4 7 0" fill="none" strokeWidth="1.8"/>
   {id===16&&<path d="M35-3 59-6 36 1" fill={color}/>}
   {id===12&&<path d="M14-20Q7-39 27-32" fill="none"/>}
   {tier(id)===2&&<path d="M1-19-4-34 7-28 13-39 18-27 29-32 24-16Z" fill="#ffe159"/>}
  </g>
 </g>
}
export default function FishingCover(){
 return <svg viewBox="0 0 260 156" aria-hidden="true">
  <path fill="#83e1dd" d="M0 0h260v156H0z"/>
  <circle cx="176" cy="59" r="46" fill="#ffea90"/>
  <path d="M0 83 49 39 110 81 132 64 176 89 225 47 260 64V156H0Z" fill="#319e98"/>
  <path d="M0 82Q149 65 260 81V156H0Z" fill="#197baf"/>
  <path d="M0 120Q40 103 85 124T168 117T260 103V156H0Z" fill="#42c9df"/>
  <g transform="translate(118 74) rotate(-26) scale(1.85)"><Fish id={5}/></g>
  <path d="M197 0V86" stroke="#183755" strokeWidth="3"/>
  <rect x="187" y="78" width="20" height="34" rx="10" fill="#fff" stroke="#153457" strokeWidth="3"/>
  <path d="M189 94v-6a8 8 0 0 1 16 0v6" fill="#ff525b"/>
  <path d="M166 114h56M34 127h38M113 134h21" stroke="#e4ffff" strokeWidth="5" strokeLinecap="round"/>
 </svg>
}
