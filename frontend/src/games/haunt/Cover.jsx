import React from 'react'
export default function Cover(){
 return <svg viewBox="0 0 260 156" aria-hidden="true">
 <rect width="260" height="156" fill="#16162e"/>
 <path fill="#344362" d="M0 0h260l-99 55H97Z"/>
 <path fill="#29384c" d="M0 156v-12l98-45h62l100 45v12"/>
 <path fill="#316475" d="M0 68l98 7v24L0 144M260 68l-99 7v24l99 45"/>
 {[0,1].map(i=><g key={i} transform={i?'translate(260) scale(-1 1)':undefined}>
 <path d="M12 13 49 32V115L12 133ZM64 39 84 49V101L64 111Z" fill="#111126"/>
 <path d="M19 30 42 41V64L19 60ZM68 50 80 55V71L68 68Z" fill="#49a2c5"/>
 <path d="M0 156 104 100M75 156 117 100" stroke="#101629" strokeWidth="4"/></g>)}
 <path d="M94 10H166L156 20H104ZM111 31H149L144 36H116Z" fill="#87fff1"/>
 <path d="M84 156Q105 129 103 79Q102 46 132 46Q165 50 158 96L181 156" fill="#0c0e24"/>
 <path d="M91 155Q110 140 114 105L144 101Q151 131 169 155L141 142L129 154L113 143Z" fill="#b7e7df"/>
 <ellipse cx="130" cy="88" rx="19" ry="26" fill="#effdee"/>
 <path d="M109 82Q117 51 141 63L150 82L132 71L126 83L122 74Z" fill="#0c0e24"/>
 <path stroke="#f13954" strokeWidth="5" d="M116 87l9 3m10 0 9-3"/>
 <ellipse cx="130" cy="101" rx="4" ry="6" fill="#22213b"/>
 <path fill="#fff09a" opacity=".36" d="M0 156L106 74L154 128L45 156Z"/>
 </svg>
}
