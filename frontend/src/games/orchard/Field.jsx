import React from 'react'
import {fruits,boxes,line} from './rules.mjs'
import {Berry} from './Cover'
export function Icon({k}){
 return <svg viewBox="-54 -60 108 114" aria-label={fruits[k][0]}><title>{fruits[k][0]}</title><Berry k={k} r={50}/></svg>
}
// Hình trong hộp, dùng cho ván một mình và đấu online.
export default function Field({g,effects}){
 return <>
  <path fill={g.danger?'#ffb6ad':'#ffe6a2'} d={'M0 0H360V'+line+'H0Z'}/>
  {boxes[g.box][2]>0&&[0,360-boxes[g.box][2]].map(x=><rect key={x} x={x} width={boxes[g.box][2]} height="510" fill="#8a5a44"/>)}
  {boxes[g.box][3].map(([x,y,r])=><circle key={x} cx={x} cy={y} r={r} fill="#8a5a44" stroke="#593447" strokeWidth="3"/>)}
  <path d={'M0 '+line+'H360'} stroke="#d63349" strokeDasharray="7 5" strokeWidth="2"/>
  <g opacity={g.cool>0?.38:1}>
    <path d={'M'+g.aim+' 40V510'} stroke="#87542b" opacity=".48" strokeWidth="2" strokeDasharray="3 6"/>
    <Berry k={g.current} x={g.aim} y={40}/>
  </g>
  {g.balls.map(b=><Berry key={b.id} k={b.k} x={b.x} y={b.y} angle={24*Math.sin(b.angle)}/>)}
  {effects.map(e=><text key={e.id} x={Math.max(64,Math.min(296,e.x))} y={e.y-65*(1-e.life)} opacity={Math.min(1,3*e.life)}>{e.combo>1?'×'+e.combo+'  ':''}+{e.points}</text>)}
  {!!g.danger&&<text x="180" y="108">Sắp tràn! {(2-g.danger).toFixed(1)}s</text>}
 </>
}
